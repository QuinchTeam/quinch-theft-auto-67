import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { setTimeout as wait } from "node:timers/promises"
import { Client, type Room } from "@colyseus/sdk"
import { unstable_dev } from "wrangler"
import { receivePreferences } from "../client/src/preferences/profile.js"
import type { WorldState } from "../server/state.js"
import { damage, type BattleEvent, type BeaconView } from "../shared/battle.js"
import type { PlayerPreferences } from "../shared/preferences.js"
import { emptyRunes, type RuneLoadout } from "../shared/runes.js"
import { voiceSamples, type VoiceFrame } from "../shared/voice.js"

async function eventually(check: () => boolean | Promise<boolean>) {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (await check()) return
    await wait(50)
  }
  assert.fail("Timed out waiting for the local Worker to synchronize the room.")
}

export async function checkWorker(databaseUrl: string) {
  assert.equal(new URL(databaseUrl).hostname, "127.0.0.1")
  const temp = mkdtempSync(join(tmpdir(), "game-worker-"))
  const config = join(temp, "wrangler.json")
  const origin = "https://game.example.com"
  // Reuse the deployed Worker and bindings, isolating both config and secrets
  // from any local .dev.vars and removing production routes and static files.
  const deployed = JSON.parse(readFileSync("wrangler.jsonc", "utf8"))
  const main = resolve(deployed.main)
  writeFileSync(config, JSON.stringify({
    ...deployed, main, routes: undefined, assets: undefined, secrets: undefined,
    vars: { DATABASE_URL: databaseUrl, BETTER_AUTH_URL: origin, BETTER_AUTH_SECRET: randomUUID() + randomUUID() },
  }), { mode: 0o600 })
  try {
    const worker = await unstable_dev(main, {
      config, local: true, persist: false, logLevel: "error",
      experimental: { forceLocal: true, disableDevRegistry: true, disableExperimentalWarning: true, watch: false },
    })
    const base = `http://127.0.0.1:${worker.port}`
    const rooms = new Set<Room<unknown, WorldState>>()
    try {
      const info = await fetch(base + "/api/world")
      assert.deepEqual(await info.json(), { auth: "better-auth", online: 0 })
      async function register(name: string) {
        const response = await fetch(base + "/api/auth/sign-up/email", {
          method: "POST",
          headers: { origin, "content-type": "application/json" },
          body: JSON.stringify({ name, email: randomUUID() + "@example.com", password: randomUUID() }),
        })
        assert.equal(response.status, 200)
        const cookie = response.headers.getSetCookie().map((item) => item.split(";")[0]).join("; ")
        return new Client(base, { headers: { Origin: origin, Cookie: cookie } })
      }
      const profiles = new Map<string, PlayerPreferences>()
      async function enter(client: Client, onBattle: (event: BattleEvent) => void = () => {}, runes?: RuneLoadout) {
        const room = await client.join<WorldState>("world", { runes, preferences: { stamps: 5 } })
        room.reconnection.enabled = false
        room.onMessage("battle", onBattle)
        rooms.add(room)
        profiles.set(room.sessionId, await receivePreferences(room))
        await eventually(() => room.state?.players?.has(room.sessionId))
        return room
      }

      await assert.rejects(new Client(base, { headers: { Origin: origin } }).join("world"), { code: 401 })
      await assert.rejects(new Client(base, { headers: { Origin: "https://other.example.com" } }).join("world"), { code: 403 })
      const first = await register("Luna")
      const second = await register("Sol")
      let home: BeaconView | undefined
      const watchHome = (event: BattleEvent) => {
        if (event.kind === "beacons") home = event.nearby.find((point) => point.mine)
      }
      const build = { mini: "behemoth", superRune: "behemoth", extra: "arcane" } as const
      const [one, two] = await Promise.all([enter(first, watchHome, build), enter(second)])
      assert.equal(profiles.get(one.sessionId)?.stamps, 5)
      assert.deepEqual(profiles.get(two.sessionId)?.runes, emptyRunes)
      assert.equal(one.roomId, two.roomId)
      await eventually(() => one.state.players.size === 2 && two.state.players.size === 2)
      const joined = one.state.dayTick
      await eventually(() => one.state.dayTick !== joined && one.state.dayTick === two.state.dayTick)
      assert.equal(two.state.players.get(one.sessionId)?.name, "Luna")
      assert.equal(one.state.bosses.size, 4)
      assert.equal(two.state.bosses.get("ogre")?.move, "idle")
      one.onMessage("effect", () => {})
      two.onMessage("effect", () => {})
      one.send("input", { action: "equip", weapon: 5, life: 0 })
      one.send("input", { action: "down", weapon: 5, life: 0, trigger: 1 })
      const keep = setInterval(() =>
        one.send("input", { action: "move", x: 0, z: 0, weapon: 5, life: 0, trigger: 1 }), 100)
      try {
        await eventually(() => two.state.players.get(one.sessionId)?.spinning === true)
      } finally {
        clearInterval(keep)
      }
      one.send("input", { action: "up", weapon: 5, life: 0, trigger: 1 })
      await eventually(() => two.state.players.get(one.sessionId)?.spinning === false)
      const settings = { mix: { muted: true, music: 8, effects: 79, ambience: 12 },
        destination: "Pantalan Pier", magnification: 16, cameraRadius: 10.75 }
      one.send("preferences", settings)
      one.send("character", { character: "Camie", skin: "Pool Party" })
      one.send("character", "Quinch")
      two.send("character", "Deniel")
      one.send("chat", "Meet by the fire")
      await eventually(() => two.state.players.get(one.sessionId)?.character === "Quinch")
      await eventually(() => one.state.players.get(two.sessionId)?.character === "Deniel")
      await eventually(() => [...two.state.chat.values()].some((line) =>
        line.kind === "message" && line.name === "Luna" && line.text === "Meet by the fire"))
      const voices: VoiceFrame[] = []
      two.onMessage("voice", (frame: VoiceFrame) => voices.push(frame))
      const samples = new Uint8Array(voiceSamples).fill(37)
      assert.equal(two.state.players.get(one.sessionId)?.micOn, false)
      one.send("mic", true)
      await eventually(() => two.state.players.get(one.sessionId)?.micOn === true)
      one.sendBytes("voice", samples)
      await eventually(() => voices.length > 0)
      assert.deepEqual(voices, [{ speaker: one.sessionId, samples }])
      one.send("mic", false)
      await eventually(() => two.state.players.get(one.sessionId)?.micOn === false)
      const before = one.state.fireLit
      one.send("fire")
      await eventually(() => two.state.fireLit !== before)
      two.send("fire")
      await eventually(() => one.state.fireLit === before)
      const initial = one.state.players.get(one.sessionId)!.z
      one.send("input", { action: "move", x: 0, z: -1, life: 0 })
      await eventually(() => two.state.players.get(one.sessionId)!.z < initial - 0.4)
      one.send("input", { action: "stop", life: 0 })

      one.send("input", { action: "summon", phase: "start", life: 0 })
      const summoning = setInterval(() => one.send("input", { action: "summon", phase: "held", life: 0 }), 250)
      try {
        await eventually(() => !!home)
      } finally {
        clearInterval(summoning)
      }
      const remote = () => two.state.players.get(one.sessionId)!
      one.send("input", { action: "move", x: 0, z: -1, life: 0 })
      await eventually(() => remote().z < home!.z - 0.4)
      one.send("input", { action: "recall", life: 0 })
      await eventually(() => remote().recallMs > 0)
      await eventually(() => remote().teleports === 1)
      // A late weapon change from the old position must be ignored. The
      // crouch input sent after it proves that both packets were processed.
      one.send("input", { action: "equip", weapon: 3, life: 0 })
      one.send("input", { action: "move", x: 0, z: 0, stance: "crouch", life: 1 })
      await eventually(() => remote().stance === "crouch")
      assert.equal(remote().weapon, 5)
      assert.equal(remote().deaths, 0)
      // Beacon messages use doubles. The replicated position uses float32.
      const landingZ = Math.fround(home!.z)
      assert.equal(remote().z, landingZ)
      const placed = home!
      one.send("input", { action: "move", x: 0, z: -1, life: 1 })
      await eventually(() => remote().z < landingZ - 0.6)
      one.send("input", { action: "stop", life: 1 })
      // Damage the beacon after the owner has stepped clear. Reconnecting
      // must neither repair it nor replace the owner's separate logout spot.
      const shooter = two.state.players.get(two.sessionId)!
      const yaw = Math.atan2(placed.x - shooter.x, placed.z - shooter.z)
      two.send("input", { action: "equip", weapon: 3, life: 0 })
      two.send("input", { action: "down", weapon: 3, life: 0, yaw, pitch: -0.16 })
      two.send("input", { action: "up", weapon: 3, life: 0 })
      await eventually(() => home?.health === placed.health - damage.bullet)
      const damaged = home!
      await one.leave()
      rooms.delete(one)
      await eventually(() => two.state.players.size === 1)
      assert.equal(two.state.chat.get(String(two.state.chatSequence))?.kind, "left")
      home = undefined
      const back = await enter(first, watchHome, emptyRunes)
      const rejoined = () => back.state.players.get(back.sessionId)!
      const restored = profiles.get(back.sessionId)!
      assert.deepEqual(restored, {
        ...profiles.get(one.sessionId), ...settings, character: "Quinch", weapon: 5, runes: build,
        skins: { ...profiles.get(one.sessionId)!.skins, Camie: "Pool Party" },
      })
      assert.equal(rejoined().character, "Quinch")
      assert.equal(rejoined().weapon, 5)
      assert.equal(rejoined().micOn, false)
      assert.equal(rejoined().maxHealth, 2750)
      assert.equal(rejoined().shield, 725)
      await eventually(() => two.state.players.get(back.sessionId)?.shield === 725)
      assert.ok(rejoined().z < landingZ - 0.5)
      back.send("sightings")
      await eventually(() => !!home)
      assert.notEqual(home!.key, placed.key)
      assert.deepEqual(home, { ...damaged, key: home!.key })
      back.send("input", { action: "recall", life: 0 })
      await eventually(() => rejoined().teleports === 1)
      assert.equal(rejoined().z, landingZ)

      await Promise.all([back.leave(), two.leave()])
      rooms.clear()
      await eventually(async () => (await (await fetch(base + "/api/world")).json()).online === 0)
      home = undefined
      const alone = await enter(first, watchHome)
      assert.deepEqual(profiles.get(alone.sessionId), restored)
      alone.send("sightings")
      await eventually(() => !!home)
      assert.deepEqual(home, { ...damaged, key: home!.key })
    } finally {
      await Promise.allSettled([...rooms].map((room) => room.leave()))
      await worker.stop()
    }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}
