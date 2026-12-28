import assert from "node:assert/strict"
import { test } from "node:test"
import { orbitFrame } from "../client/src/camera/orbit.js"
import { exitPoint, Fleet, roadClear } from "../server/driving.js"
import { Car, Player, WorldState } from "../server/state.js"
import { bodyLength, chassisY } from "../shared/driving.js"
import { links } from "../shared/moa/galleries.js"
import { flights } from "../shared/moa/layout.js"
import { atMall, basement, mallX, plaza } from "../shared/moa/site.js"

const stairs = flights.filter((f) => f.floor === 0 && !f.drive)

test("the lowest part of a sloping ceiling clears the whole GT, including a turning corner", () => {
  const world = new WorldState()
  const car = new Car()
  car.y = basement
  // The same point fits the car side-on, but not nose-first or diagonally.
  const point = atMall(58.5, 97)
  assert.ok(roadClear({ ...point, yaw: 0 }, world, car))
  for (const yaw of [-Math.PI / 2, Math.PI / 2, Math.PI / 4]) {
    assert.equal(roadClear({ ...point, yaw }, world, car), false)
  }
  assert.equal(roadClear({ ...atMall(57, 97), yaw: -Math.PI / 2 }, world, car), false)
})

test("a GT approaching the B1 escalators stops with camera room, an exit and space to reverse", () => {
  assert.equal(stairs.length, 12)
  for (const f of stairs) {
    const world = new WorldState()
    const fleet = new Fleet(world)
    const direction = f.direction
    const yaw = (-direction * Math.PI) / 2
    const startPoint = atMall(f.u + 20 * direction, f.v)
    const c = new Car({
      ...startPoint,
      y: basement,
      yaw,
      speed: 0,
      driver: "p",
      steer: 0,
      paint: 0,
      exiting: false,
      braking: false,
    })
    const p = new Player({
      ...startPoint,
      name: "Driver",
      car: "q0",
      jump: 0,
      lift: 0,
      yaw,
      pitch: 0,
      stance: "stand",
      sprint: false,
      climbing: false,
      weapon: 0,
      aiming: false,
    })
    world.cars.set("q0", c)
    world.players.set("p", p)
    const drive = (z: number) => {
      fleet.input("p", p, { action: "move", wall: { x: 0, z } })
      fleet.step(0.05)
    }
    for (let tick = 0; tick < 100; tick++) {
      drive(1)
      if (c.speed === 0) break
    }
    const label = "escalator " + [f.u, f.v]
    assert.equal(c.speed, 0, label)
    const nose = (c.x - mallX - f.u) * direction + f.w / 2 - bodyLength / 2
    const headroom = (nose / f.w) * (plaza - basement) - 0.24
    assert.ok(headroom >= 1.62 && headroom < 1.75, label + " clearance " + headroom)
    const frame = orbitFrame(c, { radius: 9.8, alpha: -Math.PI / 2 - yaw, beta: 1.235 }, 0, 1, 16)
    assert.ok(Math.abs(frame.boom.x) > bodyLength / 2, label + " camera inside vehicle")
    assert.ok(exitPoint(c, world), label)
    const start = c.x
    for (let i = 0; i < 25; i++) drive(-1)
    assert.ok((c.x - start) * direction > 1.5, label + " wedged")
  }
})

test("the default GT camera keeps its full boom under every pedestrian bridge at the mall", () => {
  const world = new WorldState()
  for (const v of links) {
    for (const yaw of [0, Math.PI]) {
      for (let i = -10; i <= 10; i++) {
        const point = atMall(144, v + i)
        const y = chassisY(point.x, point.z, plaza)
        assert.ok(roadClear({ ...point, yaw }, world))
        const frame = orbitFrame(
          { ...point, y },
          { radius: 9.8, alpha: -Math.PI / 2 - yaw, beta: 1.235 },
          0,
          1,
          16,
        )
        assert.equal(frame.reach, 1, "bridge " + v + " at " + i)
      }
    }
  }
})
