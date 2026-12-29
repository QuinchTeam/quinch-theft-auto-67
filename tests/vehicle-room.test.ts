import assert from "node:assert/strict"
import { createServer } from "node:http"
import { test } from "node:test"
import { setTimeout as wait } from "node:timers/promises"
import { matchMaker, Server } from "@colyseus/core"
import { Client } from "@colyseus/sdk"
import { WebSocketTransport } from "@colyseus/ws-transport"
import { worldRoom } from "../server/room.js"
import { Car, type WorldState } from "../server/state.js"
import type { SavedPosition } from "../server/store.js"
import { chassisY, insideCar, seatCount } from "../shared/driving.js"
import { parkDeck, ridePose, rideStations } from "../shared/by-the-bay/rides.js"
import { ports } from "../shared/palawan/ports.js"
import { elevation } from "../shared/terrain.js"
import { idleCloseCode, idleTimeoutMs } from "../shared/social.js"

async function until(check: () => boolean) {
  for (let i = 0; i < 250; i++) {
    if (check()) return
    await wait(20)
  }
  assert.fail("Seat changes did not synchronize")
}

test("five sockets agree on seats, idle removal, saved exits, rejoin and driver handoff", async () => {
  const http = createServer()
  const server = new Server({
    greet: false,
    gracefullyShutdown: false,
    transport: new WebSocketTransport({ server: http }),
  })
  const positions = new Map<string, SavedPosition>()
  const x = 959,
    z = 915,
    y = chassisY(x, z)
  const World = worldRoom(
    {
      async loadFire() {
        return false
      },
      async saveFire() {},
      async loadTraveler(id) {
        return { position: positions.get(id) ?? { x: x - 2, z, floorY: y } }
      },
      async saveTravelers(rows) {
        for (const row of rows) positions.set(row.userId, row.position)
      },
    },
    async (_, headers) => {
      const id = headers.get("x-test-name")!
      return { id, name: id }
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
    const car = new Car({
      x,
      y,
      z,
      yaw: 0,
      speed: 0,
      steer: 0,
      braking: false,
      paint: 0,
      driver: "",
      exiting: false,
    })
    for (const [key, c] of world.state.cars) if (c.kind === "car") world.state.cars.delete(key)
    world.state.cars.set("test", car)
    const join = async (name: string, appearance?: { character: string; skin: string }) => {
      const client = new Client("http://127.0.0.1:" + address.port, { headers: { "x-test-name": name } })
      const room = await client.join<WorldState>("world", appearance)
      room.reconnection.enabled = false
      room.onMessage("idle", () => {})
      await until(() => room.state?.players?.has(room.sessionId))
      return room
    }
    const riders: Awaited<ReturnType<typeof join>>[] = []
    for (const name of ["One", "Two", "Three", "Four", "Five"]) {
      const room = await join(name, name === "One" ? { character: "Shabu", skin: "Broken Covenant" } : undefined)
      riders.push(room)
      room.send("input", { action: "ride", life: 0 })
      await until(() => seatCount(room.state.cars.get("test")!) === Math.min(4, riders.length))
    }
    const [one, two, three, four, five] = riders
    await until(() =>
      riders.every(({ state }) => state.players.size === 5 && seatCount(state.cars.get("test")!) === 4),
    )
    for (const { state } of riders) {
      const gt = state.cars.get("test")!
      assert.equal(state.players.get(one.sessionId)?.skin, "Broken Covenant")
      assert.deepEqual(
        [gt.driver, gt.frontRight, gt.rearLeft, gt.rearRight],
        riders.slice(0, 4).map((r) => r.sessionId),
      )
      assert.equal(state.players.get(five.sessionId)?.car, "")
    }
    // Change clothes in the driver's seat. Every observer keeps the same driver and seat.
    one.send("character", { character: "Shabu", skin: "Default" })
    await until(() => riders.every(({ state }) => state.players.get(one.sessionId)?.skin === "Default"))
    one.send("character", { character: "Camie", skin: "Pool Party" })
    await until(() => riders.every(({ state }) => state.players.get(one.sessionId)?.skin === "Pool Party"))
    for (const { state } of riders) {
      assert.equal(state.players.get(one.sessionId)?.character, "Camie")
      assert.equal(state.cars.get("test")?.driver, one.sessionId)
    }
    // Only rider Two is idle. Being carried must not reset their clock.
    let code = 0
    two.onLeave((value) => {
      code = value
    })
    world.clock.elapsedTime += idleTimeoutMs - 5000
    for (const room of [one, three, four, five]) room.send("activity")
    one.send("input", { action: "move", wall: { x: 0, z: 1 }, life: 0 })
    await until(() => car.speed > 1)
    world.clock.elapsedTime += 7000
    await until(
      () => code === idleCloseCode && !one.state.cars.get("test")?.frontRight && positions.has("Two"),
    )
    assert.ok(!insideCar(positions.get("Two")!, car))
    // A stale skin from another character must not replace Camie's default outfit.
    const back = await join("Two", { character: "Camie", skin: "Broken Covenant" })
    const returned = back.state.players.get(back.sessionId)!
    assert.equal(returned.character, "Camie")
    assert.equal(returned.skin, "Default")
    assert.ok(!returned.car && !insideCar(returned, car))
    assert.notEqual(back.sessionId, two.sessionId)
    assert.equal(seatCount(back.state.cars.get("test")!), 3)
    await one.leave()
    await until(() =>
      [three, four, five, back].every(({ state }) => state.cars.get("test")?.driver === three.sessionId),
    )
    assert.equal(car.speed, 0)
    assert.equal(car.rearLeft, "")
    assert.equal(car.rearRight, four.sessionId)

    // Two guests share a cabin while the other sockets watch from the GT.
    const gate = rideStations[0]
    world.state.parkTime = 0
    for (const room of [back, five]) {
      const p = world.state.players.get(room.sessionId)!
      p.x = gate.x
      p.z = gate.z
      p.lift = parkDeck - elevation(gate.x, gate.z)
      room.send("input", { action: "use", life: 0 })
    }
    await until(() =>
      [back, three, four, five].every(
        ({ state }) =>
          state.parkTime > 0.5 &&
          [five, back].every(({ sessionId }) => state.players.get(sessionId)?.ride === "eye"),
      ),
    )
    for (const { state } of [back, three, four, five]) {
      const guests = [back, five].map(({ sessionId }) => state.players.get(sessionId)!)
      assert.deepEqual(guests.map((p) => p.rideSeat).sort(), [0, 1])
      for (const p of guests) {
        const pose = ridePose("eye", p.rideSeat, state.parkTime)
        assert.ok(Math.abs(pose.z - p.z) < 0.002)
        assert.ok(Math.abs(elevation(p.x, p.z) + p.lift - pose.y) < 0.002)
      }
    }
    await back.leave()
    await until(() => (positions.get("Two")?.x ?? 0) > gate.x - 7)
    const saved = positions.get("Two")!
    assert.ok(
      saved.x < gate.x && typeof saved.floorY === "number" && Math.abs(saved.floorY - parkDeck) < 0.01,
    )
    assert.equal(world.state.players.get(five.sessionId)?.ride, "eye")
    five.send("input", { action: "use", life: 0 })
    await until(() => three.state.players.get(five.sessionId)?.ride === "")

    // Independently suspended chairs share the room clock, including
    // for onlookers. A mid-flight disconnect must save a ground exit.
    const flyers = rideStations.find((s) => s.key === "flyers")!
    const pilot = await join("One"),
      again = await join("Two")
    const guests = [pilot, again]
    world.state.parkTime = 0
    for (const room of guests) {
      const p = world.state.players.get(room.sessionId)!
      p.x = flyers.x
      p.z = flyers.z
      p.lift = parkDeck - elevation(p.x, p.z)
      room.send("input", { action: "use", life: 0 })
    }
    await until(() => guests.every(({ sessionId }) => world.state.players.get(sessionId)!.rideSeat >= 0))
    world.state.parkTime = 12
    const observers = [three, four, five, ...guests]
    await until(() =>
      observers.every(
        ({ state }) =>
          state.parkTime > 12 &&
          guests.every(({ sessionId }) => state.players.get(sessionId)?.ride === "flyers"),
      ),
    )
    for (const { state } of observers) {
      const riders = guests.map(({ sessionId }) => state.players.get(sessionId)!)
      assert.deepEqual(riders.map((p) => p.rideSeat).sort(), [0, 1])
      for (const p of riders) {
        const pose = ridePose("flyers", p.rideSeat, state.parkTime)
        assert.ok(Math.hypot(pose.x - p.x, pose.z - p.z) < 0.002)
        assert.ok(Math.abs(elevation(p.x, p.z) + p.lift - pose.y) < 0.002)
      }
    }
    await again.leave()
    await until(() => (positions.get("Two")?.x ?? Infinity) < flyers.x)
    const exit = positions.get("Two")!
    assert.ok(exit.x > flyers.x - 7 && Math.abs(exit.z - flyers.z) <= 3)
    assert.ok(typeof exit.floorY === "number" && Math.abs(exit.floorY - parkDeck) < 0.01)
    assert.equal(world.state.players.get(pilot.sessionId)?.ride, "flyers")
    pilot.send("input", { action: "use", life: 0 })
    await until(() => three.state.players.get(pilot.sessionId)?.ride === "")
    // Onlookers on the mainland see the same tandem seats and wave clock
    // as the paddlers. Disconnecting under way leaves the guest in control.
    const pier = ports[2]
    const watching = [three, four, five, pilot]
    for (const room of [five, pilot]) {
      const p = world.state.players.get(room.sessionId)!
      p.x = pier.x - 10.4
      p.z = pier.z
      p.lift = pier.y - elevation(p.x, p.z)
      room.send("input", { action: "ride", life: 0 })
      await until(() => watching.every(({ state }) => !!state.players.get(room.sessionId)?.car))
    }
    const id = five.state.players.get(five.sessionId)!.car
    for (const { state } of watching) {
      const boat = state.cars.get(id)!
      assert.equal(boat.kind, "kayak")
      assert.equal(boat.driver, five.sessionId)
      assert.equal(boat.frontRight, pilot.sessionId)
      assert.equal(seatCount(boat), 2)
    }
    const time = five.state.seaTime
    five.send("input", { action: "move", wall: { x: 0, z: 1 }, life: 0 })
    await until(() => watching.every(({ state }) =>
      state.seaTime > time && state.cars.get(id)!.speed > 0.25 && state.cars.get(id)!.z > pier.z,
    ))
    await five.leave()
    const remaining = [three, four, pilot]
    await until(() => remaining.every(({ state }) => state.cars.get(id)?.driver === pilot.sessionId))
    assert.equal(pilot.state.cars.get(id)!.speed, 0)
    await until(() => Math.abs((positions.get("Five")?.z ?? 0) - pier.z) < 4)
    assert.ok(!insideCar(positions.get("Five")!, pilot.state.cars.get(id)!))
    for (const room of remaining) await room.leave()
    await until(() => !world.state.players.size)
    assert.equal(seatCount(car), 0)
  } finally {
    await server.gracefullyShutdown(false)
  }
})
