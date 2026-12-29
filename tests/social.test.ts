import assert from "node:assert/strict"
import { createServer } from "node:http"
import { test } from "node:test"
import { setTimeout as wait } from "node:timers/promises"
import { matchMaker, Server } from "@colyseus/core"
import { Client } from "@colyseus/sdk"
import { WebSocketTransport } from "@colyseus/ws-transport"
import { missiles, type Effect } from "../shared/actions.js"
import type { BattleEvent } from "../shared/battle.js"
import { worldRoom } from "../server/room.js"
import { PlayerSession, post } from "../server/social.js"
import { WorldState } from "../server/state.js"
import { chatHistory, chatLength, idleCloseCode, idleTimeoutMs, idleWarningMs } from "../shared/social.js"

test("chat is single-line text with a bounded burst, rate and history", () => {
  const who = new PlayerSession("A", 0)
  for (const value of [null, {}, { kind: "kicked" }, " \n ", "\u200b", "x".repeat(chatLength + 1)])
    assert.equal(who.message(value, 1), undefined)
  assert.equal(who.message("  Go\r\n to\u202E   Baguio! ", 1), "Go to Baguio!")
  for (let i = 0; i < 3; i++) assert.equal(who.message("Hi", 2), "Hi")
  assert.equal(who.message("Too soon", 990), undefined)
  assert.equal(who.message("Again", 1001), "Again")
  const state = new WorldState()
  for (let i = 1; i <= chatHistory + 12; i++) post(state, "A", "message", String(i))
  assert.equal(state.chat.size, chatHistory)
  assert.equal([...state.chat.values()][0].text, "13")
  assert.equal(state.chat.get(String(state.chatSequence))?.text, String(chatHistory + 12))
})

test("stuck movement expires while walking, climbing and chat extend the session", () => {
  const p = { x: 22, z: 35, lift: 0, jump: 0 }
  const session = new PlayerSession("A", 0)
  session.observe(p, 0)
  const warning = idleTimeoutMs - idleWarningMs
  for (let now = 50; now < warning; now += 50) session.observe(p, now)
  assert.equal(session.check(warning), "warn")
  assert.equal(session.check(warning + 50), undefined)
  p.z += 1
  session.observe(p, warning + 100)
  assert.equal(session.check(warning + 100), "clear")
  p.lift += 0.5
  session.observe(p, idleTimeoutMs)
  assert.equal(session.check(idleTimeoutMs + warning - 1), undefined)
  assert.equal(session.check(idleTimeoutMs + warning), "warn")
  session.message("Here", idleTimeoutMs + warning + 1)
  assert.equal(session.check(idleTimeoutMs * 2), "clear")
  assert.equal(session.check(idleTimeoutMs * 3), "kick")
  assert.equal(session.check(idleTimeoutMs * 4), undefined)
})

async function until(ready: () => boolean) {
  for (let i = 0; i < 250; i++) {
    if (ready()) return
    await wait(20)
  }
  assert.fail("The room did not synchronize in time")
}

test("real sockets share messages, warn idle players, kick once and allow rejoining", async () => {
  const http = createServer()
  const server = new Server({
    greet: false,
    gracefullyShutdown: false,
    transport: new WebSocketTransport({ server: http }),
  })
  const World = worldRoom(
    {
      async loadFire() {
        return true
      },
      async saveFire() {},
      async loadTraveler() {
        return {}
      },
      async saveTravelers() {},
    },
    async (_, headers) => {
      const name = headers.get("x-test-name")!
      return { id: name, name }
    },
  )
  server.define("world", World)
  await server.listen(0, "127.0.0.1")
  try {
    const seat = await matchMaker.createRoom("world", {})
    const world = matchMaker.getLocalRoomById(seat.roomId)
    assert.ok(world instanceof World)
    const address = http.address()
    assert.ok(address && typeof address === "object")
    const url = "http://127.0.0.1:" + address.port
    const enter = async (name: string) => {
      const client = new Client(url, { headers: { "x-test-name": name } })
      const room = await client.join<WorldState>("world")
      room.reconnection.enabled = false
      const warnings: boolean[] = []
      const messages: BattleEvent[] = []
      const effects: Effect[] = []
      room.onMessage("battle", (message: BattleEvent) => messages.push(message))
      room.onMessage("effect", (effect: Effect) => effects.push(effect))
      room.onMessage("idle", (warn: boolean) => warnings.push(warn))
      await until(() => room.state?.players?.has(room.sessionId))
      return { room, warnings, messages, effects }
    }
    const a = await enter("Pine")
    const b = await enter("Fern")
    const joined = a.room.state.dayTick
    assert.ok(Number.isInteger(joined))
    await until(() => a.room.state.dayTick !== joined && a.room.state.dayTick === b.room.state.dayTick)
    const last = () => a.room.state.chat.get(String(a.room.state.chatSequence))
    await until(() => last()?.name === "Fern" && last()?.kind === "joined")
    assert.equal(b.room.state.chat.get("1")?.name, "Pine")
    let rejected = false
    b.room.onMessage("chat-rejected", () => {
      rejected = true
    })
    b.room.send("chat", { kind: "kicked", name: "Pine" })
    b.room.send("chat", "Hello world")
    await until(() => rejected && last()?.text === "Hello world")
    assert.equal(last()?.name, "Fern")
    assert.equal(a.room.state.chat.size, 3)

    // Advance only this test room's clock, leaving the socket timers intact.
    world.clock.elapsedTime += idleTimeoutMs - idleWarningMs + 500
    await until(() => a.warnings[0] && b.warnings[0])
    a.room.send("activity")
    await until(() => a.warnings[1] === false)

    // Another player's attack must not keep an abandoned connection alive.
    const shooter = world.state.players.get(a.room.sessionId)!
    const victim = world.state.players.get(b.room.sessionId)!
    Object.assign(shooter, { x: -2, z: -3 })
    Object.assign(victim, { x: -2, z: 1, health: 100, weapon: 3 })
    const shoot = (weapon: number) => {
      for (const action of ["equip", "down", "up"])
        a.room.send("input", { action, life: 0, weapon, yaw: 0, pitch: 0 })
    }
    shoot(1)
    await until(() => victim.z > 1.5 && victim.health < 10)
    world.clock.elapsedTime += missiles.arrow.interval
    shoot(3)
    await until(() => last()?.kind === "kill" && victim.deaths === 1)
    assert.equal(last()?.text, "Fern")
    // Packets from the previous life arrive after the kill. The client
    // eventually receives the new count and can equip the sword again.
    b.room.send("input", { action: "move", life: 0, x: 0, z: 0, stance: "crawl" })
    b.room.send("input", { action: "down", life: 0, weapon: 3 })
    b.room.send("input", { action: "summon", life: 0, phase: "start" })
    b.room.send("input", { action: "stop", life: 1 })
    b.room.send("input", { action: "equip", life: 1, weapon: 2 })
    await until(() => a.room.state.players.get(b.room.sessionId)?.weapon === 2)
    assert.equal(victim.stance, "stand")
    assert.ok(!b.messages.some((e) => e.kind === "cast"))
    assert.ok(!a.effects.some((e) => e.kind === "bullet" && e.owner === b.room.sessionId))
    let code = 0
    b.room.onLeave((value) => {
      code = value
    })
    b.room.send("input", { action: "move", x: 0, z: 0, life: 1 })
    world.clock.elapsedTime += idleWarningMs
    await until(() => code === idleCloseCode && last()?.kind === "kicked")
    assert.equal(a.room.state.players.size, 1)
    assert.equal(last()?.name, "Fern")
    assert.equal(a.room.state.chat.size, 5)
    assert.deepEqual(b.warnings, [true])
    const back = await enter("Fern")
    for (let i = 0; i < chatHistory + 1; i++) post(world.state, "Pine", "message", String(i))
    await until(
      () => last()?.text === String(chatHistory) && back.room.state.chatSequence === world.state.chatSequence,
    )
    for (const room of [a.room, back.room]) {
      assert.equal(room.state.chat.size, chatHistory)
      assert.equal([...room.state.chat.values()][0].text, "1")
    }
    await back.room.leave()
    await until(() => last()?.kind === "left")
    assert.equal(a.room.state.chat.size, chatHistory)
    await a.room.leave()
    await until(() => !world.state.players.size)
    assert.equal(world.state.chat.size, 0)
  } finally {
    await server.gracefullyShutdown(false)
  }
})
