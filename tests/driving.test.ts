import assert from "node:assert/strict"
import { test } from "node:test"
import { Fleet, populate, roadClear, exitPoint } from "../server/driving.js"
import { estateDriveway } from "../shared/bgc/estates.js"
import { mallBays } from "../shared/moa/boulevard.js"
import { Simulation } from "../server/simulation.js"
import { Car, Player, WorldState } from "../server/state.js"
import {
  centre,
  atDistance,
  metroLanes,
  descentLanes,
  campLanes,
  pathLength,
  promenade,
} from "../shared/bgc/roads.js"
import { climb, lanes, session, rotunda } from "../shared/baguio/roads.js"
import { roads } from "../shared/streets.js"
import { waysideClearance } from "../shared/province/laybys.js"
import { farmLanes, ruralRoad, spans } from "../shared/province/roads.js"
import { farmClearance } from "../shared/province/villages.js"
import { randomSequence } from "../shared/random.js"
import { projection, segments } from "../shared/paths.js"
import { routeFor } from "../client/src/ui/map/route-guide.js"
import { summit, summitDistance, summitGate } from "../shared/smokey/route.js"

import { tipAccess, trailDistance } from "../shared/geography.js"
import { manilaLanes, manilaClearance } from "../shared/metro/roads.js"
import { streetHeight } from "../shared/metro/estero.js"
import { central, rizal } from "../shared/metro/skyways.js"
import { lotDistance, worldPoint, overlaps } from "../shared/plots.js"
import { canResume, canStand } from "../shared/world.js"
import { elevation } from "../shared/terrain.js"
import { FLOAT_DEPTH, waterLevel } from "../shared/baguio/water.js"
import {
  boardingCar,
  carBody,
  carSeats,
  seatCount,
  carPaint,
  chassisY,
  driveStep,
  freeRoll,
  footBrake,
  insideCar,
  topSpeed,
  bodyLength,
  bodyWidth,
} from "../shared/driving.js"

function vehicle(x = 959, z = 915, yaw = 0) {
  return new Car({
    x,
    y: chassisY(x, z),
    z,
    yaw,
    speed: 0,
    steer: 0,
    braking: false,
    paint: 0,
    driver: "",
    exiting: false,
  })
}
function setup() {
  const w = new WorldState(),
    c = vehicle()
  w.cars.set("blue", c)
  const sim = new Simulation(w.players, () => {}, undefined, w)
  function player(id: string, x = c.x - 1.95, z = c.z) {
    const p = new Player({
      name: id,
      x,
      z,
      weapon: 0,
      stance: "stand",
      sprint: false,
      climbing: false,
      jump: 0,
      lift: 0,
      yaw: 0,
      pitch: 0,
      aiming: false,
    })
    w.players.set(id, p)
    return p
  }
  const p = player("driver")
  const send = (action: string, fields = {}) => sim.input("driver", { action, ...fields })
  const roll = (count: number, z = 0, x = 0, brake = false) => {
    for (let i = 0; i < count; i++) {
      send("move", { wall: { x, z }, brake })
      sim.step(50)
    }
  }
  return { w, c, sim, p, player, send, roll }
}

test("Every parked GT fits a motor road or driveway, outside structures, sidewalks, pedestrian paths and other pickups", () => {
  const streets = [
    ...[...lanes, ...metroLanes, ...manilaLanes]
      .filter((l) => l.route.walk > 0 && l.route !== promenade)
      .map((l) => ({ ...l, width: l.route.width })),
    ...roads.filter((r) => !r.pedestrian),
  ]
  const positions = new Set<number>()
  for (let j = 0; j < 6; j++) {
    const w = new WorldState()
    populate(w, randomSequence(91 + j))
    const all = [...w.cars.values()]
    assert.ok(all.length >= 69)
    assert.equal(all.filter((car) => manilaClearance(car.x, car.z) < 0).length, 24)
    assert.ok(all.some((p) => p.z < -575))
    assert.ok(all.some((p) => p.z > 950))
    assert.ok(all.some((p) => Math.abs(p.x - 1220) < 9 && p.z < 250 && p.z > -320))
    assert.ok(all.some((p) => Math.hypot(p.x, p.z) < 74))
    assert.ok(new Set(all.map((c) => c.paint)).size >= 4)
    positions.add(all[0].x)
    for (const [i, c] of all.entries()) {
      assert.ok(roadClear(c, w, c))
      const door = exitPoint(c, w)
      assert.ok(door)
      if (manilaClearance(c.x, c.z) < 0) {
        assert.ok(canResume(door))
        const lift = chassisY(door.x, door.z, c.y) - elevation(door.x, door.z)
        const rider = { ...door, lift, jump: 0, car: "", climbing: false, ridingLift: false }
        assert.equal(boardingCar(all, rider), c)
      }
      assert.ok(carPaint[c.paint] && c.speed === 0 && !c.driver)
      for (let k = 0; k < i; k++) assert.ok(Math.hypot(c.x - all[k].x, c.z - all[k].z) >= 34)
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const q = worldPoint(carBody(c), (a * bodyWidth) / 2, (b * bodyLength) / 2)
          assert.ok(
            estateDriveway(q.x, q.z) ||
              mallBays.some(bay=>Math.abs(q.x-bay.x)<=1.55 && Math.abs(q.z-bay.z)<=2.8) ||
              ruralRoad(q.x, q.z).gap <= 0.05 ||
              streets.some((l) => {
                const t = projection(l, q.x, q.z)
                return Math.hypot(q.x - l.x - l.dx * t, q.z - l.z - l.dz * t) <= l.width * 0.5 + 0.05
              }),
            "off asphalt at " + q.x + "," + q.z,
          )
        }
    }
  }
  assert.equal(positions.size, 6)
})

test("Twelve provincial GTs leave room for passing traffic and can pull out together", () => {
  for (const seed of [19, 122, 581]) {
    const world = new WorldState()
    populate(world, randomSequence(seed))
    const fleet = new Fleet(world)
    const roadNames = new Set<string>()
    const province = [...world.cars.entries()].filter(([,c])=>!mallBays.some(bay=>c.x===bay.x && c.z===bay.z)).slice(-12)
    const riders = province.map(([id, c]) => {
      const { x, z } = c
      const { lane, gap } = ruralRoad(x, z)
      assert.ok(lane && gap < -1 && gap > -1.6, id + " must be on a shoulder")
      roadNames.add(lane.route.name)
      const body = carBody(c)
      assert.ok(spans.every((s) => lotDistance(s, x, z) > 28))
      assert.ok(Math.min(waysideClearance(x, z), farmClearance(x, z), trailDistance(x, z)) > 4)
      for (const cut of farmLanes) {
        const t = projection(cut, x, z)
        const a = cut.x + cut.dx * t,
          b = cut.z + cut.dz * t
        if (cut.route === lane.route) assert.ok(lotDistance(body, a, b) > bodyWidth / 2)
        else assert.ok(Math.hypot(x - a, z - b) > cut.route.width / 2 + 15, id + " blocks a junction")
      }
      const heights = []
      for (const u of [-bodyWidth / 2, bodyWidth / 2])
        for (const v of [-bodyLength / 2, bodyLength / 2]) {
          const p = worldPoint(body, u, v)
          assert.ok(ruralRoad(p.x, p.z).gap < -0.2)
          heights.push(elevation(p.x, p.z))
        }
      assert.ok(Math.max(...heights) - Math.min(...heights) < 0.07 * bodyLength)
      const door = exitPoint(c, world)
      assert.ok(door && canStand(door))
      const driver = new Player({
        ...door,
        name: id,
        yaw: c.yaw,
        pitch: 0,
        stance: "stand",
        sprint: false,
        lift: 0,
        jump: 0,
        climbing: false,
        aiming: false,
        weapon: 0,
      })
      world.players.set(id, driver)
      assert.ok(fleet.enter(id, driver))
      assert.equal(driver.car, id)
      return { id, driver, x, z, c }
    })
    assert.equal(riders.length, 12)
    assert.ok(roadNames.size >= 9)
    for (const road of ["Mayon Scenic Drive", "Orchard Road", "Taal Lake Road", "Dagat Highway"])
      assert.ok(roadNames.has(road), road)
    for (let i = 0; i < 13; i++) {
      for (const { id, driver } of riders) fleet.input(id, driver, { action: "move", wall: { x: 0, z: 1 } })
      fleet.step(0.1)
    }
    for (const { id, driver } of riders) fleet.input(id, driver, { action: "ride" })
    for (let i = 0; i < 9; i++) fleet.step(0.1)
    for (const { driver, x, z, c } of riders) {
      assert.ok(Math.hypot(c.x - x, c.z - z) > bodyLength)
      assert.ok(!c.submerged && !c.airborne && !driver.car && canStand(driver))
    }
  }
})

test("A full chassis clears Camp Drive, Kennon, Victory Circle, the north route through Baguio and Skyline Parkway", () => {
  const w = new WorldState()
  for (const route of [campLanes, climb, descentLanes]) {
    for (const side of [-1, 0, 1]) {
      for (let n = 4; n <= pathLength(route) - 4; n += 2.7) {
        const q = atDistance(route, n, side * (route[0].route.width / 2 - 2.25))
        assert.ok(
          roadClear({ ...q, yaw: Math.PI / 2 - q.angle }, w),
          route[0].route.name + " at " + n + " side " + side,
        )
      }
    }
  }
  for (const l of lanes) {
    if (!(
      l.route === session ||
      l.route === rotunda ||
      (l.route.name === "Magsaysay Avenue" && l.x === 1220 && l.dx === 0) ||
      (l.route.name === "Ridge Road" && l.x > 1210)
    ))
      continue
    for (let s = 0; s <= l.length; s += 1.6) {
      const q = atDistance([l], s + l.start)
      assert.ok(roadClear({ ...q, yaw: Math.PI / 2 - q.angle }, w), l.route.name + " at " + q.x + "," + q.z)
    }
  }
})

test("The highlighted Camp routes fit the GT through the north ford and breach, or south to the Parkway", () => {
  const camp = { x: 0, z: 0 }
  const w = new WorldState()
  populate(w, randomSequence(122))
  for (const [key, c] of w.cars.entries()) if (Math.hypot(c.x, c.z) < 80) w.cars.delete(key)
  for (const name of ["Summit tower", "BGC"]) {
    const route = routeFor(name, camp)!
    if (name === "Summit tower") assert.ok(route.some((q) => q.x === summitGate.x && q.z === summitGate.z))
    for (const s of segments([route])) {
      const n = Math.ceil(Math.sqrt(s.length2) / 2)
      for (let i = 0; i < n; i++) {
        const x = s.x + (s.dx * i) / n,
          z = s.z + (s.dz * i) / n
        if (summitDistance(x, z) < 13) continue
        assert.ok(roadClear({ x, z, yaw: Math.atan2(s.dx, s.dz) }, w), name + " blocked at " + x + ", " + z)
      }
    }
  }
})
test("BGC connects to the one Smokey Mountain gate via Magsaysay and the western service road", () => {
  const route = routeFor("Summit tower", centre)!
  assert.deepEqual(routeFor("BGC", summit), route.toReversed())
  assert.deepEqual(routeFor("Smokey Mountain", centre)?.at(-1), summitGate)
  assert.deepEqual(routeFor("Baguio", summit), routeFor("Summit tower", { x: 1220, z: -52 })?.toReversed())
  assert.ok(route.some((p) => p.x === tipAccess.at(-1)!.x && p.z === tipAccess.at(-1)!.z))
  assert.ok(
    route.every((p) => p.z > 300),
    "the drive must not detour through Camp",
  )
  const world = new WorldState()
  for (const s of segments([route])) {
    const n = Math.ceil(Math.sqrt(s.length2) / 2)
    for (let i = 0; i < n; i++) {
      const x = s.x + (s.dx * i) / n,
        z = s.z + (s.dz * i) / n
      if (summitDistance(x, z) < 13) continue
      assert.ok(
        roadClear({ x, z, yaw: Math.atan2(s.dx, s.dz) }, world),
        "service route blocked at " + x + ", " + z,
      )
    }
  }
})
test("F picks the car on the player's own road at the three-level Manila interchange", () => {
  const x = rizal.points[0].x,
    z = central.points[0].z
  const levels = [streetHeight, ...[central, rizal].map((road) => Math.max(...road.points.map((q) => q.y)))]
  const cars = levels.map((y) => Object.assign(vehicle(x, z), { y }))
  const { p } = setup()
  p.x = x - 1.98
  p.z = z
  for (const car of cars) {
    p.lift = car.y - elevation(p.x, p.z)
    const otherDecks = cars.filter((c) => c !== car)
    assert.equal(boardingCar(otherDecks, p), undefined)
    assert.equal(boardingCar([...otherDecks, car], p), car)
  }
})

test("F respects boarding height, rejects a fast GT and releases a safe seat on disconnect", () => {
  const { w, c, p, player, sim, send, roll } = setup()
  const second = player("visitor", c.x + 2)
  p.lift = 3
  assert.equal(boardingCar(w.cars.values(), p), undefined)
  p.lift = 0
  p.jump = 0.7
  send("ride")
  assert.ok(!p.car)
  p.jump = 0
  send("ride")
  assert.equal(c.driver, "driver")
  assert.equal(p.car, "blue")
  c.speed = 10
  sim.input("visitor", { action: "ride" })
  assert.ok(!second.car)
  c.speed = 0
  send("jump")
  send("equip", { weapon: 1 })
  assert.equal(p.jump, 0)
  assert.equal(p.weapon, 0)
  roll(18, 1)
  assert.ok(c.speed > 3)
  const front = worldPoint(carBody(c), carSeats[0].x, carSeats[0].z)
  assert.equal(p.x, front.x)
  assert.equal(p.z, front.z)
  sim.remove("driver")
  assert.equal(p.car, "")
  assert.equal(c.speed, 0)
  assert.equal(c.driver, "")
  assert.ok(!insideCar(p, c) && canStand(p))
})

test("five players share four seats, only the driver steers and a passenger can wait for a safe exit", () => {
  const { w, c, p, player, sim, send, roll } = setup()
  const riders = [p, player("front"), player("left"), player("right")]
  const fifth = player("fifth", c.x + 2)
  for (const rider of [...riders, fifth]) sim.input(rider.name, { action: "ride" })
  assert.equal(seatCount(c), 4)
  assert.deepEqual(carSeats.map((seat) => c[seat.key]), riders.map((rider) => rider.name))
  assert.equal(fifth.car, "")
  assert.equal(boardingCar(w.cars.values(), fifth), undefined)
  assert.equal(boardingCar(w.cars.values(), fifth, true), c)
  for (const action of ["move", "stop", "equip", "down", "jump", "climb"]) {
    sim.input("front", { action, weapon: 3, wall: { x: 1, z: 1 }, brake: true })
    sim.step(50)
  }
  assert.equal(c.speed, 0)
  assert.equal(c.steer, 0)
  assert.equal(c.braking, false)
  assert.equal(riders[1].weapon, 0)
  assert.equal(riders[1].aiming, false)
  assert.equal(riders[1].jump, 0)
  roll(8, 1, 0.7)
  assert.ok(c.yaw > 0 && c.speed > 2)
  sim.input("left", { action: "ride" })
  sim.input("front", { action: "stop" })
  roll(4, 1)
  assert.ok(!c.braking && !c.exiting && riders[2].leavingCar)
  for (const [i, rider] of riders.entries()) {
    const seat = carSeats[i]
    const at = worldPoint(carBody(c), seat.x, seat.z)
    assert.equal(rider.car, "blue")
    assert.equal(rider.yaw, c.yaw)
    assert.deepEqual({ x: rider.x, z: rider.z }, at)
    assert.ok(Math.abs(elevation(rider.x, rider.z) + rider.lift - c.y) < 1e-6)
  }
  roll(12, 0, 0, true)
  assert.equal(riders[2].car, "")
  assert.ok(!insideCar(riders[2], c) && canStand(riders[2]))
  assert.equal(c.driver, "driver")
  assert.equal(c.rearRight, "right")
  sim.input("fifth", { action: "ride" })
  assert.equal(c.rearLeft, "fifth")
  send("ride")
  sim.step(50)
  assert.ok(!p.car && !insideCar(p, c) && canStand(p))
  assert.equal(c.driver, "front")
  assert.equal(c.frontRight, "")
  assert.equal(seatCount(c), 3)
  sim.step(50)
  assert.equal(c.speed, 0)
  sim.input("front", { action: "move", wall: { x: 0, z: 1 } })
  sim.step(50)
  assert.ok(c.speed > 0)
})

test("passenger respawn and disconnect release only their seats, a driver handoff clears stale inputs", () => {
  const { c, p, player, sim, roll } = setup()
  const front = player("front")
  const left = player("left")
  const right = player("right")
  for (const rider of [p, front, left, right]) sim.input(rider.name, { action: "ride" })
  roll(10, 1)
  sim.input("front", { action: "ride" })
  assert.ok(front.leavingCar)
  sim.respawn("front")
  assert.ok(!front.car && !front.leavingCar && !c.frontRight && !insideCar(front, c))
  assert.ok(sim.remove("right"))
  assert.ok(!right.car && !c.rearRight && !insideCar(right, c))
  assert.ok(c.speed > 2 && c.driver === "driver")
  assert.ok(sim.remove("driver"))
  assert.equal(c.driver, "left")
  assert.equal(left.car, "blue")
  assert.equal(c.rearLeft, "")
  assert.ok(!insideCar(p, c))
  sim.step(50)
  assert.equal(c.speed, 0)
  sim.input("left", { action: "ride" })
  sim.step(50)
  assert.ok(!left.car && !insideCar(left, c) && !c.driver)
  assert.equal(seatCount(c), 0)
  for (const a of [p, front, left, right])
    for (const b of [p, front, left, right]) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 0.75)
})

test("W accelerates, released pedals coast, S brakes through zero and reverses, B stops under throttle", () => {
  const { c, send, roll, p } = setup()
  send("ride")
  roll(20, 1)
  const a = c.speed
  assert.ok(a > 5 && a < 9)
  roll(20, 1)
  const fast = c.speed
  assert.ok(fast > a)
  roll(15)
  assert.ok(c.speed < fast && c.speed > fast * 0.87)
  roll(12, -1)
  assert.ok(c.braking && c.speed > 0 && c.speed < fast * 0.73)
  roll(42, -1)
  assert.ok(c.speed < 0 && c.speed >= -10)
  roll(30, -1, 0, true)
  assert.equal(c.speed, 0)
  const stopped = c.z
  roll(45, 1, 0, true)
  assert.equal(c.z, stopped)
  roll(20, 1)
  send("ride")
  assert.ok(c.exiting && p.car)
  roll(35)
  assert.ok(!p.car && !c.driver && c.speed === 0)
  assert.ok(canStand(p) && !insideCar(p, c))
})

test("Steering follows signed speed. Drag and slope change coasting distance", () => {
  const c = vehicle()
  c.speed = 15
  assert.ok(driveStep(c, { ...freeRoll, steer: 1 }, 0.05, 0, true).x > c.x)
  c.speed = -5
  assert.ok(driveStep(c, { ...freeRoll, steer: 1 }, 0.05, 0, true).yaw < 0)
  const coast = (rise: number, paved = true) => {
    const v = vehicle()
    v.speed = 20
    for (let i = 0; i < 60; i++) driveStep(v, freeRoll, 0.05, rise, paved)
    return v.speed
  }
  assert.ok(coast(0.1) < coast(0) && coast(0) < coast(-0.1))
  assert.ok(coast(0, false) < coast(0))
  const fast = vehicle()
  for (let i = 0; i < 500; i++) driveStep(fast, { ...freeRoll, throttle: 1 }, 0.05, 0, true)
  assert.ok(fast.speed > 35 && fast.speed <= topSpeed)
  const before = fast.speed
  driveStep(fast, footBrake, 0.05, -0.11, true)
  assert.ok(fast.speed < before)
})

test("Swept collision stops a high-speed car at an occupied lane, a person or a wall, without damage", () => {
  for (const obstruction of ["gt", "walker", "building"]) {
    const { w, c, sim, player, send, roll } = setup()
    send("ride")
    const stopped = vehicle(c.x, c.z + 8)
    if (obstruction === "gt") w.cars.set("parked", stopped)
    if (obstruction === "walker") player("crossing", c.x, c.z + 8)
    if (obstruction === "building") {
      c.yaw = Math.PI / 2
      c.x = 979
      c.z = 939
    }
    const before = c.x
    c.speed = topSpeed
    for (let j = 0; j < 15 && c.speed; j++) sim.step(100)
    assert.equal(c.speed, 0, obstruction)
    assert.ok(c.braking)
    if (obstruction === "gt") assert.ok(!overlaps(carBody(stopped), carBody(c)))
    if (obstruction === "walker") assert.ok(c.z <= stopped.z - 2.31)
    if (obstruction === "building") assert.ok(c.x > before && c.x < 994)
    roll(14, -1)
    assert.ok(c.speed < 0, obstruction + " must allow backing away")
    assert.equal(c.driver, "driver")
  }
})

test("Parked vehicles block footsteps and malformed inputs cannot poison steering or velocity", () => {
  const { p, c, send, sim } = setup()
  for (let i = 0; i < 36; i++) {
    send("move", { x: 1, z: 0 })
    sim.step(50)
  }
  assert.ok(p.x < c.x && !insideCar(p, c))
  send("ride")
  send("move", { wall: { x: NaN, z: Infinity } })
  sim.step(50)
  assert.equal(c.speed, 0)
  assert.equal(c.steer, 0)
  send("move", { wall: { x: 57, z: 96 } })
  sim.step(50)
  assert.ok(c.speed > 0 && c.speed < 0.5 && c.steer < 0.57)
})

test("a fast GT carries momentum off a real crest, falls under gravity and lands on the downslope", () => {
  const { c, p, send, roll } = setup()
  send("ride")
  Object.assign(c, { x: 446, z: 314, speed: 32 })
  roll(4, 1)
  assert.ok(c.airborne)
  const { z, y, vy, speed, yaw } = c
  // Steering, braking and reverse cannot change the airborne trajectory.
  roll(10, -1, 1, true)
  assert.ok(c.airborne && c.y - chassisY(c.x, c.z) > 1.5)
  assert.equal(c.yaw, yaw)
  assert.equal(c.speed, speed)
  assert.ok(Math.abs(c.z - (z + speed * 0.5)) < 1e-6)
  assert.ok(Math.abs(c.y - (y + vy * 0.5 - (9.81 * 0.5 ** 2) / 2)) < 1e-6)
  assert.ok(Math.abs(c.vy - (vy - 9.81 * 0.5)) < 1e-6)
  assert.ok(Math.abs(elevation(p.x, p.z) + p.lift - c.y) < 1e-6)
  roll(17)
  assert.ok(!c.airborne && c.speed > 20)
  assert.equal(c.vy, 0)
  assert.equal(c.y, chassisY(c.x, c.z))
})

test("a slow car follows the hill and can pull away on steep ground in either gear", () => {
  for (const gear of [1, -1]) {
    const { c, send, roll } = setup()
    send("ride")
    Object.assign(c, { x: 318, z: 422, yaw: gear === 1 ? 0 : Math.PI })
    assert.ok(elevation(c.x, c.z + 2) - elevation(c.x, c.z) > 1.27)
    roll(48, gear)
    assert.ok(c.z > 424 && c.speed * gear > 1)
    assert.ok(!c.airborne && !c.submerged)
    assert.equal(c.y, chassisY(c.x, c.z))
  }
})

test("requesting an exit waits for landing, and a disconnect cannot strand a car in midair", () => {
  for (const disconnect of [true, false]) {
    const { c, p, sim, send, roll } = setup()
    send("ride")
    Object.assign(c, { x: 446, z: 314, speed: 32 })
    roll(8, 1)
    assert.ok(c.airborne)
    if (disconnect) {
      sim.remove("driver")
      assert.equal(c.driver, "")
    } else {
      send("ride")
      roll(5)
      assert.ok(c.airborne && c.exiting && p.car)
    }
    roll(120)
    assert.ok(!c.airborne && !c.driver && !p.car)
    assert.equal(c.speed, 0)
    assert.equal(c.y, chassisY(c.x, c.z))
  }
})

test("a glancing hit during flight leaves enough room to land and reverse away", () => {
  // Seeded routes that clip a boulder, low roof, tree or ledge during a jump.
  for (const [x, z, yaw, speed] of [
    [468.001, 355.657, 1.66968, 30.08],
    [1037.123, 319.626, 3.34124, 25.19],
    [542.11, 213.457, 5.3819, 37.875],
    [564, 675, 1.371, 38],
  ]) {
    const { w, c, send, roll } = setup()
    send("ride")
    Object.assign(c, { x, z, yaw, speed })
    let jumped = false
    for (let i = 0; i < 200; i++) {
      roll(1, i < 45 ? 1 : 0)
      jumped ||= c.airborne
      if (!c.airborne && !c.speed) break
    }
    assert.ok(jumped && !c.airborne && !c.submerged, "Expected a dry landing from " + x)
    assert.ok(roadClear(c, w, c), "Landed inside an obstacle from " + x)
    const start = { x: c.x, z: c.z }
    roll(12, -1)
    assert.ok(Math.hypot(c.x - start.x, c.z - start.z) > 0.1, "Could not back away from " + x)
  }
})

test("a jump into the wider river stalls only after reaching float depth", () => {
  const { c, p, send, roll } = setup()
  send("ride")
  Object.assign(c, { x: 332, z: 382, yaw: 5.4419, speed: 37.875 })
  let jumped = false
  for (let i = 0; i < 200 && !c.submerged; i++) {
    roll(1, i < 45 ? 1 : 0)
    jumped ||= c.airborne
    if (!c.submerged) assert.ok(waterLevel(c.x, c.z) - c.y < FLOAT_DEPTH)
  }
  assert.ok(jumped && c.submerged && !c.airborne)
  assert.equal(c.speed, 0)
  // This landing crosses a submerged shelf on the Smokey Mountain bank.
  // The light floating mats must never trap a car or prevent dismounting.
  send("ride")
  roll(2)
  assert.equal(p.car, "")
  assert.equal(c.driver, "")
})

test("a shallow crossing stays drivable until float depth, then stalls and lets the driver swim out", () => {
  for (const [x, z] of [
    [-333, -14],
    [884, -184],
  ]) {
    const { c, p, w, send, roll } = setup()
    send("ride")
    Object.assign(c, { x, z, speed: 10 })
    let shallows = false
    for (let i = 0; i < 80 && !c.submerged; i++) {
      roll(1, 1)
      const depth = waterLevel(c.x, c.z) - c.y
      if (depth > 0.28 && depth < FLOAT_DEPTH) {
        assert.ok(!c.submerged && c.speed > 0)
        shallows = true
      }
    }
    assert.ok(shallows && c.submerged)
    const stalledAt = c.z
    roll(20, -1)
    assert.equal(c.z, stalledAt)
    assert.equal(c.speed, 0)
    send("ride")
    roll(1)
    assert.ok(!p.car && !c.driver && !insideCar(p, c) && canStand(p))
    assert.equal(boardingCar(w.cars.values(), p), undefined)
  }
})
