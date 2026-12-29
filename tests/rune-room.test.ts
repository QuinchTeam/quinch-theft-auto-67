import assert from "node:assert/strict"
import { createServer } from "node:http"
import { test } from "node:test"
import { setTimeout as wait } from "node:timers/promises"
import { Server } from "@colyseus/core"
import { Client } from "@colyseus/sdk"
import { WebSocketTransport } from "@colyseus/ws-transport"
import { worldRoom } from "../server/room.js"
import type { WorldState } from "../server/state.js"
import type { Effect } from "../shared/actions.js"
import type { BattleEvent } from "../shared/battle.js"
import { emptyRunes, readRunes, type RuneLoadout } from "../shared/runes.js"

async function until(check: () => boolean) {
  for (let i = 0; i < 250; i++) {
    if (check()) return
    await wait(20)
  }
  assert.fail("Timed out waiting for rune state")
}

test("two clients share validated builds, shield breaks, health hits and a single sky strike", async () => {
  const http = createServer()
  const server = new Server({
    greet: false,
    gracefullyShutdown: false,
    transport: new WebSocketTransport({ server: http }),
  })
  server.define("world", worldRoom(
    {
      async loadFire() { return false },
      async saveFire() {},
      async loadTraveler(id) {
        return { position: { x: -2, z: id === "Mage" ? -3 : 1, floorY: null } }
      },
      async saveTravelers() {},
    },
    async (_, headers) => {
      const name = headers.get("x-test-name")!
      return { id: name, name }
    },
    true,
  ))
  await server.listen(0, "127.0.0.1")
  try {
    const address = http.address()
    assert.ok(address && typeof address === "object")
    const join = async (name: string, runes: RuneLoadout) => {
      const client = new Client("http://127.0.0.1:" + address.port, { headers: { "x-test-name": name } })
      const room = await client.joinOrCreate<WorldState>("world", { runes })
      const events: BattleEvent[] = []
      const effects: Effect[] = []
      const saved: RuneLoadout[] = []
      room.reconnection.enabled = false
      room.onMessage("battle", (e) => events.push(e))
      room.onMessage("effect", (e) => effects.push(e))
      room.onMessage("runes", (selection) => saved.push(selection))
      await until(() => Boolean(room.state?.players?.has(room.sessionId)))
      room.send("ready")
      return { room, effects, events, saved }
    }
    const mage = await join("Mage", { ...emptyRunes, superRune: "jester" })
    const tank = await join("Tank", { mini: "behemoth", superRune: "behemoth", extra: "arcane" })
    const viewers = [mage, tank]
    const caster = ({ room }: typeof mage) => room.state.players.get(mage.room.sessionId)!
    const target = ({ room }: typeof mage) => room.state.players.get(tank.room.sessionId)!
    await until(() => viewers.every((v) => target(v)?.shield === 725))
    assert.deepEqual(readRunes(caster(mage)), emptyRunes)
    const build = { mini: "arcane", superRune: "arcane", extra: "" }
    mage.room.send("runes", { ...build, maxHealth: 10000, buff: "jackpot" })
    await until(() => mage.saved.length === 1 && caster(tank).superRune === "arcane")
    assert.deepEqual(mage.saved, [build])
    assert.equal(caster(tank).maxHealth, 750)
    const fire = (trigger: number) => {
      for (const action of ["equip", "down", "up"])
        mage.room.send("input", { action, trigger, weapon: 4, yaw: 0, pitch: 0, life: 0 })
    }
    fire(1)
    await until(() => viewers.every((v) => target(v).hitsTaken === 1))
    for (const view of viewers) {
      assert.equal(target(view).shield, 145)
      assert.equal(target(view).health, 2750)
      assert.equal(target(view).shieldHit, true)
      assert.ok(caster(view).skyMs > 0)
    }
    tank.room.send("runes", emptyRunes)
    await until(() => tank.events.some((e) => e.kind === "message" && e.text.includes("Change runes")))
    assert.equal(tank.saved.length, 0)
    await wait(250)
    fire(2)
    await until(() => viewers.every((v) => target(v).hitsTaken === 2))
    for (const view of viewers) {
      assert.equal(target(view).shield, 0)
      assert.equal(target(view).shieldHit, false)
      assert.ok(target(view).health >= 2635 && target(view).health < 2750)
      assert.equal(view.effects.filter((e) => e.kind === "beam" && e.style === "sky").length, 1)
    }
    await Promise.all(viewers.map(({ room }) => room.leave()))
  } finally {
    await server.gracefullyShutdown(false)
  }
})
