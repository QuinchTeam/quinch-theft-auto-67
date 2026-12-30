import assert from "node:assert/strict"
import { createServer } from "node:http"
import { test } from "node:test"
import { setTimeout as wait } from "node:timers/promises"
import { Server } from "@colyseus/core"
import { Client } from "@colyseus/sdk"
import { WebSocketTransport } from "@colyseus/ws-transport"
import { receivePreferences } from "../client/src/preferences/profile.js"
import { readPreferences } from "../server/preferences.js"
import { worldRoom, type Traveler } from "../server/room.js"
import type { WorldState } from "../server/state.js"
import type { TravelerSave } from "../server/store.js"
import { attractions, stampFor } from "../shared/bgc/interiors.js"
import { defaultMix } from "../shared/preferences.js"
import { emptyRunes } from "../shared/runes.js"

async function until(check: () => boolean) {
  for (let i = 0; i < 300; i++) {
    if (check()) return
    await wait(20)
  }
  assert.fail("Timed out waiting for account preferences")
}

// Drive the room hooks directly to overlap two lifetimes deterministically.
function traveler(sessionId: string) {
  return { sessionId, auth: { id: "same-account", name: "Traveler" } } as Traveler
}

test("a stale tab cannot use up the first full browser import", async () => {
  let row: Partial<TravelerSave> = {}
  const World = worldRoom({
    async loadFire() { return false },
    async saveFire() {},
    async loadTraveler() {
      return row.preferences ? { ...row, preferences: readPreferences(row.preferences) } : row
    },
    async saveTravelers(batch) { row = structuredClone(batch[0]) },
  }, async () => { throw new Error("Unexpected authentication") })
  const world = new World()
  const runes = { mini: "arcane", superRune: "arcane", extra: "jester" }
  await world.onJoin(traveler("old"), { character: "Camie", skin: "Pool Party", runes })
  await world.onLeave(traveler("old"))
  await world.onJoin(traveler("still-old"), { character: "Shabu" })
  await world.onLeave(traveler("still-old"))
  const profiles: unknown[] = []
  const current = Object.assign(traveler("current"), {
    send(type: string, value: unknown) { if (type === "preferences") profiles.push(value) },
  })
  const mix = { muted: true, music: 7, ambience: 44, effects: 0 }
  const skins = { Shabu: "Broken Covenant", Camie: "Pool Party" }
  const expected = readPreferences({ character: "Camie", skins, runes, stamps: 51, mix })
  await world.onJoin(current, {
    character: "Shabu", runes: emptyRunes, preferences: { stamps: 51, mix, skins: { ...skins, Camie: "Default" } },
  })
  assert.equal(world.state.players.get("current")?.stamps, 51)
  await world.onLeave(current)
  assert.deepEqual(row.preferences, expected)
  await world.onJoin(current, { preferences: { stamps: 0, mix: defaultMix } })
  assert.deepEqual(profiles, [expected, expected])
  await world.onLeave(current)
  await world.onDispose()
})

test("a replacement waits for its predecessor's last retry before reading the same account", async (t) => {
  const errors = t.mock.method(console, "error", () => {})
  let loads = 0, writes = 0
  let resume!: () => void
  const blocked = new Promise<void>((resolve) => { resume = resolve })
  let row: TravelerSave = { position: { x: 0, z: -3, floorY: null } }
  const World = worldRoom({
    async loadFire() { return false },
    async saveFire() {},
    async loadTraveler() { loads++; return row },
    async saveTravelers(batch) {
      if (++writes <= 2) throw new Error("Transient outage")
      await blocked
      row = batch[0]
    },
  }, async () => { throw new Error("Unexpected authentication") }, true)
  const old = new World()
  await old.onJoin(traveler("old"), { character: "Camie", skin: "Pool Party" })
  await old.onLeave(traveler("old"))
  const closing = old.onDispose()
  const next = new World()
  const joining = next.onJoin(traveler("next"), { character: "Shabu" })
  try {
    await until(() => writes === 3)
    assert.equal(loads, 1)
    assert.equal(next.state.players.size, 0)
  } finally {
    resume()
  }
  await Promise.all([closing, joining])
  assert.equal(loads, 2)
  assert.equal(next.state.players.get("next")?.skin, "Pool Party")
  assert.equal(errors.mock.callCount(), 2)
  await next.onLeave(traveler("next"))
  await next.onDispose()
})

test("a sustained outage exhausts bounded shutdown retries without leaking a save into the next room", async (t) => {
  const errors = t.mock.method(console, "error", () => {})
  let writes = 0
  const World = worldRoom({
    async loadFire() { return false },
    async saveFire() {},
    async loadTraveler() { return {} },
    async saveTravelers() {
      writes++
      throw new Error("Offline")
    },
  }, async () => { throw new Error("Unexpected authentication") }, true)
  const old = new World()
  await old.onJoin(traveler("old"), { character: "Camie", skin: "Pool Party" })
  await old.onLeave(traveler("old"))
  await old.onDispose()
  assert.ok(writes >= 2 && writes <= 4)
  assert.deepEqual(errors.mock.calls.at(-1)?.arguments, ["Room closed with unsaved travelers", 1])
  const next = new World()
  await next.onJoin(traveler("next"), { character: "Deniel" })
  assert.equal(next.state.players.get("next")?.character, "Deniel")
})

test("private saves coalesce, retry after an outage and outlive stale browser choices", async (t) => {
  const http = createServer()
  const server = new Server({
    greet: false,
    gracefullyShutdown: false,
    transport: new WebSocketTransport({ server: http }),
  })
  const gallery = attractions.find((a) => a.key === "gallery")!
  const rows = new Map<string, TravelerSave>([
    ["A", { position: { x: gallery.x - 4, z: gallery.z, floorY: gallery.y } }],
    ["B", { position: { x: 0, z: -3, floorY: null }, preferences: readPreferences({ character: "Quinch" }) }],
  ])
  const writes: (TravelerSave & { userId: string })[][] = []
  const failure = new Error("Test database unavailable")
  const errors = t.mock.method(console, "error", () => {})
  server.define("world", worldRoom({
    async loadFire() { return false },
    async saveFire() {},
    async loadTraveler(id) { return rows.get(id) ?? {} },
    async saveTravelers(batch) {
      writes.push(batch)
      if (writes.length <= 2) throw failure
      for (const { userId, ...save } of batch) rows.set(userId, save)
    },
  }, async (_, headers) => {
    const id = headers.get("x-test-name")!
    return { id, name: id }
  }))
  await server.listen(0, "127.0.0.1")
  try {
    const address = http.address()
    assert.ok(address && typeof address === "object")
    const old = {
      character: "Shabu", skin: "Broken Covenant", runes: emptyRunes,
      preferences: { stamps: 64, mix: defaultMix, skins: { Shabu: "Broken Covenant" } },
    }
    const join = async (id: string) => {
      const client = new Client("http://127.0.0.1:" + address.port, { headers: { "x-test-name": id } })
      const room = await client.joinOrCreate<WorldState>("world", old)
      room.reconnection.enabled = false
      const delays: boolean[] = []
      room.onMessage<boolean>("save-delayed", (delayed) => delays.push(delayed))
      room.onMessage("runes", () => {})
      room.onMessage("battle", () => {})
      const profile = await receivePreferences(room)
      return { room, profile, delays, me: () => room.state.players.get(room.sessionId)! }
    }
    const other = await join("B")
    const leaked: unknown[] = []
    other.room.onMessage("preferences", (profile) => leaked.push(profile))
    const first = await join("A")
    assert.equal(first.me().skin, "Broken Covenant")
    assert.equal(first.me().stamps, 64)
    assert.equal(other.me().character, "Quinch")
    other.room.send("input", { life: 0, action: "move", x: 0, z: -1 })
    const build = { mini: "brute", superRune: "brute", extra: "arcane" }
    const settings = { cameraRadius: 4.25, magnification: 8, destination: "Pantalan Pier" }
    first.room.send("mic", true)
    first.room.send("input", { life: 0, action: "use" })
    first.room.send("input", { life: 0, action: "equip", weapon: 6 })
    first.room.send("input", { life: 1, action: "equip", weapon: 4 })
    first.room.send("character", { character: "Camie", skin: "Pool Party" })
    first.room.send("character", { character: "Quinch", skin: "Pool Party" })
    first.room.send("runes", build)
    first.room.send("runes", { ...emptyRunes, superRune: "jester" })
    first.room.send("preferences", { ...settings, userId: "B", weapon: 4, stamps: 0, mix: { music: 34 } })
    const stamps = 64 | stampFor(gallery.key)
    await until(() => first.me().stamps === stamps && first.me().micOn && other.me().z < -3)
    other.room.send("input", { life: 0, action: "stop" })
    await until(() => first.delays.length === 1)
    assert.equal(errors.mock.calls[0].arguments[1], failure)
    assert.deepEqual(writes.map((batch) => batch.map((row) => row.userId)), [["A"]])
    assert.equal(rows.get("A")!.preferences, undefined)
    assert.equal(writes[0][0].preferences?.mix.music, 34)
    first.room.send("preferences", { cameraRadius: 4.5 })
    await until(() => errors.mock.callCount() === 2)
    first.room.send("preferences", { cameraRadius: settings.cameraRadius })
    await until(() => first.delays.includes(false))
    assert.deepEqual(first.delays, [true, false])
    assert.deepEqual(other.delays, [])
    assert.equal(rows.get("A")!.preferences?.cameraRadius, settings.cameraRadius)
    first.room.send("preferences", { mix: { music: 11, muted: true } })
    await first.room.leave()
    await until(() => rows.get("A")?.preferences?.mix.music === 11 && other.room.state.players.size === 1)
    assert.equal(writes[0][0].preferences?.mix.music, 34)
    assert.deepEqual(rows.get("B")!.preferences, other.profile)

    const back = await join("A")
    assert.deepEqual(back.profile, {
      ...first.profile, ...settings, weapon: 6, runes: build, stamps, character: "Camie",
      skins: { ...first.profile.skins, Camie: "Pool Party" },
      mix: { ...defaultMix, muted: true, music: 11 },
    })
    assert.equal(back.me().weapon, 6)
    assert.equal(back.me().skin, "Pool Party")
    assert.equal(back.me().stamps, stamps)
    assert.equal(back.me().shield, 350)
    assert.equal(back.me().micOn, false)
    assert.deepEqual(leaked, [])
    back.room.send("runes", emptyRunes)
    back.room.send("character", "Shabu")
    back.room.send("input", { life: 0, action: "equip", weapon: 0 })
    back.room.send("preferences", { destination: "", mix: defaultMix })
    await back.room.leave()
    await until(() => rows.get("A")?.preferences?.weapon === 0 && other.room.state.players.size === 1)
    const cleared = await join("A")
    assert.equal(cleared.me().skin, "Default")
    assert.equal(cleared.me().weapon, 0)
    assert.deepEqual(cleared.profile.runes, emptyRunes)
    assert.deepEqual(cleared.profile.mix, defaultMix)
    assert.equal(cleared.profile.destination, "")
    assert.equal(cleared.profile.skins.Camie, "Pool Party")
    assert.equal(errors.mock.callCount(), 2)
    await Promise.all([other.room.leave(), cleared.room.leave()])
  } finally {
    await server.gracefullyShutdown(false)
  }
})
