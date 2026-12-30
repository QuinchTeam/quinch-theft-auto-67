import assert from "node:assert/strict"
import { createServer } from "node:http"
import { setTimeout as wait } from "node:timers/promises"
import { matchMaker, Server } from "@colyseus/core"
import { Client } from "@colyseus/sdk"
import { WebSocketTransport } from "@colyseus/ws-transport"
import { receivePreferences } from "../../client/src/preferences/profile.js"
import type { Database } from "../../server/database.js"
import { readPreferences } from "../../server/preferences.js"
import { worldRoom } from "../../server/room.js"
import type { WorldState } from "../../server/state.js"
import { createStore } from "../../server/store.js"
import type { Effect } from "../../shared/actions.js"
import { controlVersion } from "../../shared/battle.js"
import { cityY, fifth } from "../../shared/bgc/roads.js"
import { tickMs } from "../../shared/time.js"
import { voiceFrameMs, voiceSamples } from "../../shared/voice.js"
import { PLAYER_LIMIT } from "../../shared/world-info.js"

// Full room on loopback. Both ends share one Node event loop. The store
// simulates a slow write without credentials, a database or a live player.
const visual = process.argv.includes("--browser") ? await import("./browser.js") : undefined
const http = createServer()
const server = new Server({
  greet: false,
  gracefullyShutdown: false,
  express: visual?.gameClient,
  transport: new WebSocketTransport({ server: http }),
})
const ticks: number[] = [], intervals: number[] = [], patches: number[] = []
const writes: number[] = []
const effects = new Map<string, number>()
let measuring = false, lastPatch = 0, frames = 0, changes = 0, payloadBytes = 0
let browserTravel = 0
const writeLatencyMs = 80
const changingSettings = !process.argv.includes("--no-settings")
// Exercise the production batch serializer, substituting only the SQL call.
const store = createStore({
  async $executeRaw(_query: TemplateStringsArray, payload: string) {
    if (measuring) payloadBytes += Buffer.byteLength(payload)
    await wait(writeLatencyMs)
  },
} as unknown as Database)
const World = worldRoom({
  async loadFire() { return true },
  async saveFire() {},
  async loadTraveler(id) {
    if (id === visual?.viewerId) return { position: { x: fifth, z: 990, floorY: cityY } }
    const index = Number(id)
    const x = fifth + (index - (PLAYER_LIMIT - 1) / 2) * 1.8
    const weapon = index % 2 ? 4 : 3
    const rune = weapon === 4 ? "arcane" : "brute"
    return {
      position: { x, z: 1000, floorY: cityY },
      preferences: readPreferences({ weapon, runes: { mini: rune, superRune: rune, extra: "" } }),
    }
  },
  async saveTravelers(batch) {
    if (measuring) writes.push(batch.length)
    await store.saveTravelers(batch)
  },
}, async (_, headers) => {
  const id = headers.get("x-sample-player") ?? visual?.viewerId
  assert.ok(id)
  return { id, name: "Traveler " + id }
})

function distribution(samples: number[]) {
  assert.ok(samples.length)
  samples.sort((a, b) => a - b)
  const at = (p: number) => +samples[Math.ceil(samples.length * p) - 1].toFixed(2)
  return { count: samples.length, p50: at(0.5), p95: at(0.95), p99: at(0.99), max: at(1) }
}

server.define("world", class extends World {
  override setTimestep(callback?: (ms: number) => void, delay?: number) {
    if (!callback) return super.setTimestep(callback, delay)
    super.setTimestep((ms) => {
      const start = performance.now()
      callback(ms)
      if (measuring) {
        ticks.push(performance.now() - start)
        intervals.push(ms)
      }
    }, delay)
  }
})
let viewer: Awaited<ReturnType<typeof import("./browser.js").joinBrowser>> | undefined
await server.listen(0, "127.0.0.1")
try {
  await matchMaker.createRoom("world", {})
  const address = http.address()
  assert.ok(address && typeof address === "object")
  const endpoint = "http://127.0.0.1:" + address.port
  viewer = await visual?.joinBrowser(endpoint)
  const clients = PLAYER_LIMIT - (viewer ? 1 : 0)
  const rooms = await Promise.all(Array.from({ length: clients }, async (_, i) => {
    const client = new Client(endpoint, { headers: { "x-sample-player": String(i) } })
    const room = await client.join<WorldState>("world", { preferences: {} })
    room.reconnection.enabled = false
    room.onMessage("battle", () => {})
    room.onMessage("boss", () => {})
    room.onMessage("effect", ({ kind }: Effect) => {
      if (measuring && i === 0) effects.set(kind, (effects.get(kind) ?? 0) + 1)
    })
    room.onMessage("voice", () => { if (measuring) frames++ })
    room.onStateChange(() => {
      if (i !== 0) return
      const now = performance.now()
      if (measuring && lastPatch) patches.push(now - lastPatch)
      if (measuring && visual) {
        for (const player of room.state.players.values()) {
          if (player.name === "Traveler " + visual.viewerId)
            browserTravel = Math.max(browserTravel, Math.hypot(player.x - fifth, player.z - 990))
        }
      }
      lastPatch = now
    })
    await receivePreferences(room)
    room.send("mic", true)
    return room
  }))
  const samples = new Uint8Array(voiceSamples).fill(37)
  const voice = setInterval(() => {
    for (const room of rooms) room.sendBytes("voice", samples)
  }, voiceFrameMs)
  try {
    // Warm caches for 2 seconds, then sample 10 seconds of movement, attacks,
    // continuous voice and concurrent camera adjustments.
    let cpu = process.cpuUsage(), start = performance.now()
    for (let turn = -40; turn < 200; turn++) {
      if (turn === 0) {
        await viewer?.start()
        measuring = true
        cpu = process.cpuUsage()
        start = performance.now()
      }
      for (const room of rooms) {
        const p = room.state.players.get(room.sessionId)!
        const input = { life: controlVersion(p), weapon: p.weapon, yaw: 0, pitch: 0.04 }
        const trigger = p.weapon === 3 ? 1 : turn + 41
        if (p.weapon === 3 && turn === -40) room.send("input", { ...input, action: "down", trigger })
        if (turn % 4 === 0) {
          if (p.weapon === 4) {
            room.send("input", { ...input, action: "down", trigger })
            room.send("input", { ...input, action: "up", trigger })
          }
          if (changingSettings) {
            room.send("preferences", { cameraRadius: 7 + Math.cos(turn / 15) })
            if (measuring) changes++
          }
        }
        const z = Math.floor(turn / 20) % 2 ? -1 : 1
        room.send("input", { ...input, action: "move", x: 0, z, sprint: true, trigger })
      }
      await wait(tickMs)
    }
    measuring = false
    const elapsedMs = Math.round(performance.now() - start)
    const used = process.cpuUsage(cpu)
    const frameMs = await viewer?.stop()
    if (viewer) assert.ok(browserTravel > 1, "No movement from the browser reached the room")
    assert.ok(rooms.every((room) => room.state.players.size === PLAYER_LIMIT))
    assert.ok(frames && effects.has("bullet") && effects.has("beam") && writes.length)
    console.log(JSON.stringify({
      players: PLAYER_LIMIT, elapsedMs, processCpuMs: Math.round((used.user + used.system) / 1000),
      stepBudgetMs: tickMs, simulationMs: distribution(ticks),
      tickIntervalMs: distribution(intervals), clientPatchIntervalMs: distribution(patches),
      ...(frameMs && {
        browserFrameMs: distribution(frameMs), framesOver33ms: frameMs.filter((n) => n > 33.34).length,
        maxBrowserDisplacement: +browserTravel.toFixed(2),
      }),
      ticksOverBudget: ticks.filter((duration) => duration > tickMs).length,
      effectsAtOneClient: Object.fromEntries(effects), relayedVoiceFrames: frames,
      settingsMessages: changes, writeLatencyMs, writeBatches: writes.length, payloadBytes,
      rowsWritten: writes.reduce((sum, count) => sum + count, 0),
    }, null, 2))
  } finally {
    clearInterval(voice)
    await Promise.allSettled(rooms.map((room) => room.leave()))
  }
} finally {
  await viewer?.close()
  await server.gracefullyShutdown(false)
}
