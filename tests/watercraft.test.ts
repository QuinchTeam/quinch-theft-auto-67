import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Scene } from "@babylonjs/core/scene.js"
import { createTraveler } from "../client/src/characters/traveler.js"
import { kayak, paddle, speedboat } from "../client/src/vehicles/boats.js"
import { createCars } from "../client/src/vehicles/cars.js"
import { WaterContacts } from "../client/src/world/water/splashes.js"
import { checkMesh } from "../scripts/assets/mesh.js"
import { Fleet } from "../server/driving.js"
import { feet } from "../server/movement.js"
import { Simulation } from "../server/simulation.js"
import { Car, Player, WorldState } from "../server/state.js"
import { boatExit, mainlandMoorings, populateBoats, waterClear } from "../server/watercraft.js"
import { afloat } from "../shared/baguio/water.js"
import { characters, skins } from "../shared/characters.js"
import {
  boardingCar, carBody, freeRoll, insideCar, isBoat, seatCount,
  vacantSeat, vehicleSeats, vessels, type BoatKind,
} from "../shared/driving.js"
import { palawanMoorings, ports } from "../shared/palawan/ports.js"
import { islandRegion } from "../shared/palawan/survey.js"
import { headroom } from "../shared/passages.js"
import { worldPoint } from "../shared/plots.js"
import { footing } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { hullMotion, sailStep } from "../shared/watercraft.js"
import { canResume, type Point } from "../shared/world.js"

function swimmer(name: string, p: Point) {
  return new Player({
    x: p.x, z: p.z, name, yaw: 0, pitch: 0, weapon: 0, jump: 0, sprint: false,
    lift: footing(p.x, p.z) - elevation(p.x, p.z), stance: "stand", climbing: false, aiming: false,
  })
}

function resortBoat(kind: BoatKind) {
  const port = ports[2]
  const point = palawanMoorings.find((m) => m.kind === kind && m.z === port.z)!
  return new Car({ ...point, speed: 0, steer: 0, paint: 1, driver: "", braking: false, exiting: false })
}

test("every boat starts offshore with an unobstructed launch and a reachable exit", () => {
  const world = new WorldState()
  populateBoats(world)
  assert.equal(world.cars.size, mainlandMoorings.length + palawanMoorings.length)
  for (const [id, c] of world.cars) {
    assert.ok(isBoat(c))
    assert.equal(c.driver, "")
    assert.equal(c.speed, 0)
    if (c.kind === "kayak") assert.ok(islandRegion(c.x, c.z), id + " outside Palawan")
    assert.ok(elevation(c.x, c.z) < -vessels[c.kind].draft)
    assert.ok(Array.from({ length: 24 }, (_, j) => j * Math.PI / 12).some((angle) =>
      elevation(c.x + Math.sin(angle) * 19, c.z + Math.cos(angle) * 19) > 0,
    ), id + " beyond swimming distance of the beach")
    const exit = boatExit(c, world)
    assert.ok(exit && !insideCar(exit, c))
    const p = swimmer("Visitor", exit)
    assert.ok(canResume({ ...exit, floorY: feet(p) }))
    assert.ok(boardingCar(world.cars.values(), p) === c, id + " cannot reboard")
    for (let d = 0; d <= 12; d++) {
      const next = worldPoint(carBody(c), 0, d)
      assert.ok(waterClear({ ...next, yaw: c.yaw, kind: c.kind }, world, c), id + " at " + d + " m")
    }
  }
})

test("all three jetties have a direct speedboat pickup and a dry return", () => {
  const world = new WorldState()
  populateBoats(world)
  for (const port of ports) {
    const guest = swimmer("Guest", { x: port.x + 10.5, z: port.z })
    const boat = boardingCar(world.cars.values(), guest)
    assert.ok(boat?.kind === "speedboat", port.name)
    const exit = boatExit(boat, world)!
    assert.ok(Math.abs(footing(exit.x, exit.z) - port.y) < 0.01, port.name)
  }
})

for (const kind of ["speedboat", "kayak"] as const) {
  test(kind + " enforces its capacity, responds only to its driver and hands off at rest", () => {
    const world = new WorldState(), boat = resortBoat(kind)
    world.cars.set("launch", boat)
    const simulation = new Simulation(world.players, () => {}, undefined, world)
    const spot = boatExit(boat, world)!
    const seats = vehicleSeats(boat)
    assert.equal(seats.length, kind === "kayak" ? 2 : 4)
    const crew = seats.map((seat, i) => {
      const person = swimmer("rider" + i, spot)
      world.players.set(person.name, person)
      simulation.input(person.name, { action: "ride" })
      assert.equal(person.car, "launch")
      assert.equal(boat[seat.key], person.name)
      return person
    })
    assert.equal(vacantSeat(boat), undefined)
    assert.equal(seatCount(boat), seats.length)
    const extra = swimmer("extra", spot)
    world.players.set(extra.name, extra)
    simulation.input(extra.name, { action: "ride" })
    assert.equal(extra.car, "")
    assert.equal(boardingCar([boat], extra, true), boat)
    const throttle = { action: "move", wall: { x: 0, z: 1 } }
    simulation.input(crew[1].name, throttle)
    simulation.step(50)
    assert.equal(boat.speed, 0)
    const start = boat.z
    for (let j = 0; j < 140; j++) {
      simulation.input(crew[0].name, throttle)
      simulation.step(50)
      assert.ok(!boat.airborne && !boat.submerged && boat.speed <= vessels[kind].speed)
      assert.ok(Math.abs(boat.y - hullMotion(boat, kind, world.seaTime).y) < 1e-6)
      for (const [i, seat] of seats.entries()) {
        const pos = worldPoint(carBody(boat), seat.x, seat.z)
        assert.ok(Math.hypot(crew[i].x - pos.x, crew[i].z - pos.z) < 0.001)
        assert.ok(Math.abs(feet(crew[i]) - boat.y) < 0.69)
      }
    }
    assert.ok(kind === "speedboat" ? boat.z - start > 83 : boat.z - start > 13 && boat.z - start < 25)
    assert.ok(world.seaTime > 7 && world.parkTime === 0, "swell clock must run outside the park")
    simulation.input(crew[0].name, { action: "ride" })
    simulation.step(50)
    assert.equal(crew[0].car, "launch", "cannot disembark at speed")
    for (let j = 0; j < 80 && crew[0].car; j++) simulation.step(50)
    assert.equal(boat.driver, crew[1].name)
    assert.equal(boat.speed, 0)
    assert.equal(crew[0].car, "")
    assert.ok(!insideCar(crew[0], boat))
    assert.ok(canResume({ x: crew[0].x, z: crew[0].z, floorY: feet(crew[0]) }))
    assert.equal(seatCount(boat), seats.length - 1)
    for (const rider of crew.slice(1)) simulation.remove(rider.name)
    assert.equal(seatCount(boat), 0)
  })
}

test("draft stops a reversing hull before grounding and the driver can pull away again", () => {
  const world = new WorldState()
  populateBoats(world)
  const c = [...world.cars.values()].find((c) => c.z > 1850 && c.x > 790 && c.x < 860)!
  const fleet = new Fleet(world)
  const p = swimmer("me", boatExit(c, world)!)
  world.players.set("me", p)
  assert.ok(fleet.enter("me", p))
  const drive = (z: number, ticks: number) => {
    for (let i = 0; i < ticks; i++) {
      fleet.input("me", p, { action: "move", wall: { z, x: 0 } })
      fleet.step(0.05)
    }
  }
  const start = c.z
  drive(-1, 80)
  assert.ok(c.z < start - 0.4 && c.speed === 0 && !c.submerged)
  assert.ok(isBoat(c) && waterClear(c, world, c))
  drive(1, 50)
  assert.ok(c.z > start + 5)
})

test("surface swimmers, piers and other hulls stop traffic while divers can pass below", () => {
  const world = new WorldState(), boat = resortBoat("speedboat")
  const { x, z } = ports[1]
  const at = { x: x + 13.8, z, yaw: Math.PI, kind: "speedboat" } as const
  assert.ok(waterClear(at, world))
  assert.ok(!waterClear({ ...at, x }, world))
  const diver = swimmer("Diver", at)
  world.players.set("swimmer", diver)
  assert.ok(!waterClear(at, world))
  diver.dive = 2.4
  assert.ok(waterClear(at, world))
  Object.assign(boat, at)
  world.cars.set("moored", boat)
  assert.ok(!waterClear(at, world))
  assert.equal(boardingCar([boat], diver), undefined)
  diver.dive = 0
  assert.equal(boardingCar([boat], diver), boat)
})

test("a diver can swim under a hull and rise as soon as the keel clears", () => {
  const world = new WorldState(), boat = resortBoat("speedboat")
  Object.assign(boat, { x: 1520, z: -1290 })
  world.cars.set("moored", boat)
  const diver = swimmer("Diver", boat)
  diver.dive = 2.4
  world.players.set("me", diver)
  const simulation = new Simulation(world.players, () => {}, undefined, world)
  function surface(x: number) {
    for (let i = 0; i < 26; i++) {
      simulation.input("me", { action: "move", x, z: 0, stance: "stand" })
      simulation.step(50)
    }
  }
  surface(0)
  assert.ok(afloat(diver.x, diver.z, feet(diver), diver.dive) + headroom <= -vessels.speedboat.draft)
  surface(1)
  assert.ok(!insideCar(diver, boat))
  assert.equal(diver.dive, 0)
})

test("deep swells lift and bank the hull, and climbing chop costs speed", () => {
  const c = resortBoat("speedboat")
  const amplitude = (point: Point) => {
    const height = [], pitch = [], roll = []
    for (let i = 0; i < 200; i++) {
      const motion = hullMotion({ ...point, yaw: 0, speed: 0, steer: 0 }, "speedboat", i / 10)
      height.push(motion.y)
      pitch.push(motion.pitch)
      roll.push(motion.roll)
    }
    return [height, pitch, roll].map((a) => Math.max(...a) - Math.min(...a))
  }
  const shallow = amplitude(c), deep = amplitude({ x: 1520, z: -1290 })
  for (const i of [0, 1, 2]) assert.ok(deep[i] > 1.6 * shallow[i])
  c.speed = 10
  sailStep(c, "speedboat", freeRoll, 0.1, 0.17)
  const uphill = c.speed
  c.speed = 10
  sailStep(c, "speedboat", freeRoll, 0.1, -0.17)
  assert.ok(c.speed > uphill)
  c.speed = 0
  const input = { throttle: 0, steer: 1, brake: false }
  assert.equal(sailStep(c, "speedboat", input, 0.1, 0).yaw, c.yaw)
  assert.ok(sailStep(c, "kayak", input, 0.1, 0).yaw > c.yaw)
})

test("watercraft builders are stable and fit their geometry budgets", () => {
  checkMesh("hull", () => speedboat(0x22abab).body, 4500, "projection")
  checkMesh("outboard", () => speedboat(0x22abab).motor, 240, "projection")
  checkMesh("windscreen", () => speedboat(0x22abab).glass, 8, "projection")
  checkMesh("kayak", () => kayak(0xf78e33), 1500, "projection")
  checkMesh("paddle", paddle, 360, "projection")
})

test("speedboat spray breaks on both sides and the wake trails the direction of travel", (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const show = createCars(new Material("boat", scene)), contacts = new WaterContacts()
  const boat = resortBoat("speedboat")
  boat.driver = "pilot"
  boat.steer = -0.6
  const boats = new Map([["motor", boat]])
  function sample(time: number, speed: number) {
    boat.speed = speed
    const view = show(boat.x, boat.z, boats, time, 1).get("motor")!
    assert.ok(view.kind === "speedboat" && view.motor && view.motor.rotation.y < 0)
    contacts.begin(time)
    contacts.vehicle("motor", view, boat)
    return contacts.finish()
  }
  assert.equal(sample(0, 0), 0)
  assert.equal(contacts.propWash[3], 0)
  assert.equal(sample(0.2, 19), 2)
  assert.ok(contacts.impacts[0] < boat.x && contacts.impacts[4] > boat.x)
  assert.ok(contacts.wakes[2] < boat.z && contacts.propWash[1] > 0)
  assert.ok(contacts.propWash[2] > 12 && contacts.propWash[3] > 1)
  assert.equal(sample(1.3, -3), 2)
  assert.ok(contacts.wakes[2] > boat.z && contacts.propWash[1] < 0)
  assert.ok(contacts.propWash[2] < 6 && contacts.propWash[3] < 0.5)
})

test("each outfit grips both paddle handles throughout a full stroke as the boat follows the waves", (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const material = new Material("test", scene)
  const show = createCars(material), contacts = new WaterContacts()
  const c = resortBoat("kayak")
  c.driver = "paddler"
  c.frontRight = "guest"
  c.speed = 3
  const cars = new Map([["test", c]])
  const actor = createTraveler(material, true)
  let wet = false
  for (const character of characters) {
    for (const skin of skins[character]) {
      for (let j = 0; j < 70; j++) {
        const time = j / 30
        const view = show(c.x, c.z, cars, time, 1).get("test")!
        assert.ok(view.kind === "kayak" && view.occupied)
        const oar = view.paddles[0]
        assert.ok(view.paddles.every((p) => p.mesh.isEnabled()))
        actor.root.position.copyFrom(view.root.position)
        actor.root.rotation.copyFrom(view.root.rotation)
        actor.sit(time, 1 / 30, { character, skin }, 0, oar.seat.z, oar.stroke, vessels.kayak.seatLift)
        for (const [i, hand] of actor.hands.entries()) {
          const grip = Vector3.TransformCoordinates(new Vector3(i ? 0.31 : -0.31, 0, 0), oar.mesh.computeWorldMatrix(true))
          assert.ok(Vector3.Distance(grip, hand.computeWorldMatrix(true).getTranslation()) < 0.032, character)
        }
        contacts.begin(time)
        contacts.vehicle("test", view, c)
        if (contacts.finish()) wet = true
        assert.ok(contacts.propWash[3] > 0 && contacts.propWash[3] < 0.5)
      }
    }
  }
  assert.ok(wet, "a submerged paddle must leave a splash")
  c.driver = c.frontRight = ""
  c.speed = 0
  const view = show(c.x, c.z, cars, 4, 1).get("test")!
  assert.ok(view.kind === "kayak" && view.paddles.every((p) => !p.mesh.isEnabled()))
  contacts.begin(4)
  contacts.vehicle("test", view, c)
  assert.ok(contacts.propWash.every((component) => !component))
  assert.ok(show(c.x + 300, c.z, cars, 5, 1).size === 0)
  assert.ok(view.root.isDisposed())
})
