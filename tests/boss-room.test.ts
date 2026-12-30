import assert from "node:assert/strict"
import { createServer } from "node:http"
import { test } from "node:test"
import { setTimeout as wait } from "node:timers/promises"
import { matchMaker, Server } from "@colyseus/core"
import { Client } from "@colyseus/sdk"
import { WebSocketTransport } from "@colyseus/ws-transport"
import { worldRoom, type BossTimers } from "../server/room.js"
import type { WorldState } from "../server/state.js"
import type { BattleEvent } from "../shared/battle.js"
import { bossCooldownMs, bossSpecs, type BossEffect } from "../shared/bosses.js"
import { bossRewards, type EconomyUpdate } from "../shared/economy.js"
import type { TravelerSave } from "../server/store.js"

async function until(check: () => boolean) {
  for (let i = 0; i < 250; i++) {
    if (check()) return
    await wait(20)
  }
  assert.fail("Timed out waiting for the shared encounter")
}

test("real sockets share aggro, damage, victory and the respawn deadline across room disposal", async () => {
  const http = createServer()
  const server = new Server({
    greet: false,
    gracefullyShutdown: false,
    transport: new WebSocketTransport({ server: http }),
  })
  const { x, z, maxHealth } = bossSpecs.ogre
  const writes: BossTimers[] = []
  const accounts = new Map<string, TravelerSave>()
  const World = worldRoom(
    {
      async loadFire() {
        return false
      },
      async saveFire() {},
      async loadTraveler(id) {
        return accounts.get(id) ?? { position: { x: x + (id === "Tala" ? 8 : 0), z: z - 8, floorY: null } }
      },
      async saveTravelers(rows) {
        for (const { userId, ...save } of rows) accounts.set(userId, save)
      },
    },
    async (_, headers) => {
      const name = headers.get("x-test-name")!
      return { id: name, name }
    },
    true,
    {},
    (updated) => writes.push(updated),
  )
  server.define("world", World)
  await server.listen(0, "127.0.0.1")
  try {
    const address = http.address()
    assert.ok(address && typeof address === "object")
    const join = async (name: string) => {
      const client = new Client("http://127.0.0.1:" + address.port, { headers: { "x-test-name": name } })
      const room = await client.join<WorldState>("world")
      const events: BattleEvent[] = []
      const effects: BossEffect[] = []
      const economy: EconomyUpdate[] = []
      room.reconnection.enabled = false
      room.onMessage("battle", (event) => events.push(event))
      room.onMessage("boss", (event) => effects.push(event))
      room.onMessage("economy", (event) => economy.push(event))
      room.onMessage("effect", () => {})
      await until(() => Boolean(room.state?.players?.has(room.sessionId) && room.state?.bosses?.size === 4))
      return { room, events, effects, economy, boss: () => room.state.bosses.get("ogre")! }
    }
    const seat = await matchMaker.createRoom("world", {})
    const world = matchMaker.getLocalRoomById(seat.roomId)
    assert.ok(world instanceof World)
    const a = await join("Alon")
    await wait(150)
    assert.equal(a.boss().move, "idle")
    a.room.send("ready")
    await until(() => a.boss().target === a.room.sessionId)
    const fire = (trigger: number) => {
      for (const action of ["equip", "down", "up"])
        a.room.send("input", { action, trigger, weapon: 3, yaw: 0, pitch: 0.16, life: 0 })
    }
    fire(1)
    await until(() => a.boss().health < maxHealth)
    const b = await join("Tala")
    assert.equal(b.boss().health, a.boss().health)
    assert.equal(b.boss().target, a.room.sessionId)
    b.room.send("input", { action: "summon", phase: "start", life: 0 })
    await until(() => b.events.some((e) => e.kind === "message" && e.text.includes("Windmill Ogre zone")))
    // Shorten the fight, without bypassing the normal input, collision, kill or storage paths.
    world.state.bosses.get("ogre")!.health = 1
    await until(() => b.boss().health === 1)
    await wait(110)
    const start = Date.now()
    fire(2)
    await until(() => a.boss().move === "dead" && b.boss().move === "dead")
    assert.equal(writes.length, 1)
    assert.deepEqual(a.economy.map((event) => event.inventory?.coins), [bossRewards.ogre])
    assert.deepEqual(b.economy, [])
    const untilMs = writes[0].ogre!
    assert.ok(untilMs > start + bossCooldownMs - 500 && untilMs <= Date.now() + bossCooldownMs)
    for (const { room, effects, boss } of [a, b]) {
      assert.equal(boss().respawnAt, untilMs)
      assert.equal(room.state.players.get(a.room.sessionId)!.kills, 0)
      assert.ok(effects.some((e) => e.kind === "death" && e.boss === "ogre"))
      assert.ok(
        [...room.state.chat.values()].some(
          (e) => e.kind === "boss" && e.name === "Alon" && e.text === bossSpecs.ogre.name,
        ),
      )
    }
    await a.room.leave()
    await b.room.leave()
    await until(() => !matchMaker.getLocalRoomById(seat.roomId))
    assert.equal(accounts.get("Alon")?.preferences?.inventory?.coins, bossRewards.ogre)
    assert.equal(accounts.get("Tala")?.preferences?.inventory?.coins ?? 0, 0)
    await matchMaker.createRoom("world", {})
    const c = await join("Bagong")
    assert.equal(c.boss().move, "dead")
    assert.equal(c.boss().respawnAt, untilMs)
    assert.equal(c.room.state.bosses.get("maiden")!.health, bossSpecs.maiden.maxHealth)
    await c.room.leave()
  } finally {
    await server.gracefullyShutdown(false)
  }
})
