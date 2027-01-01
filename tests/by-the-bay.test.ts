import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Scene } from "@babylonjs/core/scene.js"
import { prompt } from "../client/src/input/interaction.js"
import { createByTheBay, parkShows } from "../client/src/world/districts/by-the-bay/district.js"
import { feet } from "../server/movement.js"
import { ParkRides } from "../server/park-rides.js"
import { Simulation } from "../server/simulation.js"
import { Player, WorldState } from "../server/state.js"
import {
  boardingTime,
  coasterPeriod,
  coasterPose,
  coasterPosition,
  rideOffset,
  trackLength,
  trackPose,
  trainCars,
  trainCount,
} from "../shared/by-the-bay/coaster.js"
import {
  baySwing,
  boardingGroup,
  cabinCount,
  cabinPose,
  eyeHub,
  eyePeriod,
  eyeRadius,
  parkDeck,
  rideGate,
  ridePose,
  rideStations,
} from "../shared/by-the-bay/rides.js"
import { byTheBaySolids } from "../shared/by-the-bay/sites.js"
import { rideRail } from "../shared/by-the-bay/layout.js"
import {
  carouselPeriod,
  chainLength,
  flyerCount,
  flyerDeck,
  flyerDwell,
  flyerHubRadius,
  flyerPeriod,
  horseCount,
  horseRadius,
  ponyBase,
  seatsAcross,
  shipDwell,
  shipPeriod,
  shipPitch,
  shipRows,
  shipSeat,
} from "../shared/by-the-bay/midway.js"
import { lotDistance } from "../shared/plots.js"
import { elevation } from "../shared/terrain.js"

function guest(w: WorldState, name: string, gate: (typeof rideStations)[number] = rideStations[0]) {
  const { x, z } = gate
  const p = new Player({
    name,
    x,
    z,
    weapon: 3,
    stance: "stand",
    jump: 0,
    lift: parkDeck - elevation(x, z),
    climbing: false,
    sprint: false,
    yaw: 0,
    pitch: 0,
    aiming: false,
  })
  w.players.set(name, p)
  return p
}

function close(a: number, b: number, epsilon = 0.0001) {
  assert.ok(Math.abs(a - b) < epsilon, a + " ≠ " + b)
}

test("both promenades, the Music Hall crossing, boarding gates and exit aprons are clear", () => {
  const clear = (x: number, z: number) => {
    assert.ok(
      byTheBaySolids.every((lot) => lotDistance(lot, x, z) > 0.38),
      [x, z].join(", "),
    )
  }
  for (const x of [2316, 2319, 2322, 2390, 2393, 2396]) for (let z = 1072; z <= 1568; z++) clear(x, z)
  for (let z = 1316; z <= 1324; z++) for (let x = 2316; x <= 2396; x++) clear(x, z)
  for (const { x, z, key } of rideStations) {
    clear(x, z)
    assert.equal(rideGate(x, z, parkDeck)?.key, key)
    assert.equal(rideGate(x, z, parkDeck + 1), undefined)
    assert.equal(rideGate(x - 4, z, parkDeck), undefined)
    for (let dz = -3; dz <= 3; dz++) for (let i = 1; i <= 6; i++) clear(x - i, z + dz)
  }
})

test("the MOA Eye has 36 upright, independently occupied cabins through a full rotation", () => {
  assert.equal(cabinCount, 36)
  close(eyeHub + eyeRadius - parkDeck, 58.35)
  for (let i = 0; i < cabinCount; i++) {
    const time = (eyePeriod * i) / cabinCount
    const cabin = cabinPose(time, i)
    close(cabin.y - parkDeck, 0.81)
    close(cabinPose(time + eyePeriod / 2, i).y - cabin.y, 2 * eyeRadius)
    close(cabinPose(time + eyePeriod, i).z, cabin.z)
    const a = ridePose("eye", 2 * i, time),
      b = ridePose("eye", 2 * i + 1, time)
    close(a.z - b.z, 1.02)
    assert.equal(a.pitch, 0)
    assert.equal(b.roll, 0)
    assert.equal(boardingGroup("eye", time)?.first, 2 * i)
  }
})

test("carousel guests board the two horses nearest the gate, bob in place and ride two turns", () => {
  const w = new WorldState(),
    park = new ParkRides(w)
  const gate = rideStations.find((s) => s.key === "carousel")!
  const riders = Array.from({ length: horseCount + 1 }, (_, i) => guest(w, "pony" + i, gate))
  for (const p of riders) park.use(p.name, p)
  assert.deepEqual(
    riders.slice(0, 3).map((p) => p.rideSeat),
    [8, 9, -1],
  )
  assert.match(prompt(riders[2], w)!.label, /Next horse/)
  const assigned = new Set<number>()
  for (let t = 0; t < carouselPeriod; t += 0.05) {
    for (const p of riders) {
      const seat = p.rideSeat
      if (seat < 0 || assigned.has(seat)) continue
      assert.ok(seat < horseCount && Math.abs(p.z - gate.z) < 4.92 && p.x < gate.x + 11.4)
      assigned.add(seat)
    }
    park.step(0.05)
  }
  assert.equal(assigned.size, horseCount)
  assert.equal(riders.at(-1)?.rideSeat, -1)
  assert.equal(new Set(riders.slice(0, -1).map((p) => p.rideSeat)).size, horseCount)
  assert.ok(riders.every((p) => p.ride === "carousel"))
  park.step(carouselPeriod + 0.01)
  assert.equal(riders[0].ride, "")
  assert.equal(riders[1].ride, "")
  close(feet(riders[0]), parkDeck)
  assert.ok(riders.at(-1)!.rideSeat >= 0)
})

test("Viking Ship seats twenty-four during the dock hold, queues safely and releases onto the apron", () => {
  const w = new WorldState(),
    park = new ParkRides(w)
  const gate = rideStations.find((s) => s.key === "ship")!
  const capacity = shipRows * seatsAcross
  const riders = Array.from({ length: capacity + 1 }, (_, i) => guest(w, "crew" + i, gate))
  for (const p of riders) park.use(p.name, p)
  assert.equal(capacity, 24)
  assert.equal(new Set(riders.slice(0, capacity).map((p) => p.rideSeat)).size, capacity)
  assert.equal(riders[capacity].rideSeat, -1)
  assert.equal(shipPitch(shipDwell - 0.1), 0)
  park.step(10.3)
  assert.ok(Math.abs(shipPitch(w.parkTime)) > 0.96)
  assert.equal(boardingGroup("ship", w.parkTime), undefined)
  assert.match(prompt(riders[capacity], w)!.label, /Next sailing/)
  const late = guest(w, "late", gate)
  park.use(late.name, late)
  assert.equal(late.rideSeat, -1)
  park.use(late.name, late)
  park.use(riders[0].name, riders[0])
  park.step(0.05)
  assert.equal(late.ride, "")
  assert.equal(riders[0].ride, "")
  assert.equal(riders[capacity].rideSeat, -1)
  for (let t = 0; t < shipPeriod; t += 0.037) {
    if (boardingGroup("ship", t)) assert.equal(shipPitch(t), 0)
    for (const n of [0, 3, 18, 23]) assert.ok(ridePose("ship", n, t).y > parkDeck + 0.72)
  }
  park.step(shipPeriod - w.parkTime + 0.029)
  assert.equal(riders[capacity].rideSeat, 0)
  for (const p of riders.slice(0, capacity)) {
    assert.equal(p.ride, "")
    assert.ok(p.x < gate.x)
    close(feet(p), parkDeck)
    for (const q of riders) if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 0.79)
  }
})

test("saddles and opposed ship benches stay aligned to their animated meshes at all phases", (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const show = createByTheBay(new Material("midway", scene), false)
  for (const time of [0, 1.37, 6.22, 10.1, 14.9, 22.83, 153.19]) {
    show(2351, 1491, parkDeck + 2, time)
    const horses = scene.meshes.filter((m) => m.name === "Carousel • painted ponies")
    const boat = scene.meshes.find((m) => m.name === "Viking Ship • dragon boat")!
    assert.equal(horses.length, 2)
    for (let i = 0; i < horseCount; i++) {
      const p = ridePose("carousel", i, time)
      const a = (i * Math.PI * 2) / horseCount,
        r = horseRadius(i)
      const local = new Vector3(
        r * Math.cos(a) + 0.119 * Math.sin(a),
        ponyBase + 0.916,
        r * Math.sin(a) - 0.119 * Math.cos(a),
      )
      const anchor = Vector3.TransformCoordinates(local, horses[i % 2].computeWorldMatrix(true))
      close(p.x, anchor.x, 0.0003)
      close(p.y, anchor.y, 0.0003)
      close(p.z, anchor.z, 0.0003)
    }
    for (let i = 0; i < shipRows * seatsAcross; i++) {
      const seat = shipSeat(i),
        p = ridePose("ship", i, time)
      const at = (dy: number, dz: number) =>
        Vector3.TransformCoordinates(
          new Vector3(seat.x, seat.y + dy, seat.z + dz),
          boat.computeWorldMatrix(true),
        )
      const anchor = at(0, 0)
      close(p.x, anchor.x, 0.0003)
      close(p.y, anchor.y, 0.0003)
      close(p.z, anchor.z, 0.0003)
      const hands = rideOffset(p, 0, rideRail.y, rideRail.z),
        rail = at(rideRail.y, -Math.sign(seat.z) * rideRail.z)
      close(hands.y, rail.y, 0.0003)
      close(hands.z, rail.z, 0.0003)
    }
  }
})

test("Bay Flyers loads fourteen at rest, queues late guests and clears the platform and fence", () => {
  const w = new WorldState(),
    park = new ParkRides(w)
  const gate = rideStations.find((s) => s.key === "flyers")!
  const riders = Array.from({ length: flyerCount + 1 }, (_, i) => guest(w, "flyer" + i, gate))
  for (const p of riders) assert.ok(park.use(p.name, p))
  assert.equal(flyerCount, 14)
  assert.deepEqual(
    riders.map((p) => p.rideSeat),
    [...Array.from({ length: 14 }, (_, i) => i), -1],
  )
  assert.equal(boardingGroup("flyers", flyerDwell), undefined)
  let high = 0,
    widest = 0
  for (let t = 0; t < flyerPeriod; t += 0.039) {
    for (let i = 0; i < flyerCount; i++) {
      const p = ridePose("flyers", i, t)
      if (boardingGroup("flyers", t)) assert.deepEqual(p, ridePose("flyers", i, 0))
      const radius = Math.hypot(p.x - baySwing.x, p.z - baySwing.z)
      const next = ridePose("flyers", (i + 1) % flyerCount, t)
      assert.ok(Math.hypot(next.x - p.x, next.z - p.z) > 2.9)
      high = Math.max(high, p.y - parkDeck)
      widest = Math.max(widest, radius)
      for (const side of [-1, 1]) {
        const edge = rideOffset(p, 0.48 * side, 0.16, 0.36)
        const r = Math.hypot(edge.x - baySwing.x, edge.z - baySwing.z)
        assert.ok(edge.y > parkDeck + flyerDeck && r < 12.1)
        if (r >= 8.52) assert.ok(edge.y > parkDeck + flyerDeck + 1.15)
      }
    }
  }
  assert.ok(high > 5.25 && widest > 10.5)
  park.step(12)
  assert.match(prompt(riders[flyerCount], w)!.label, /Next flight/)
  park.use(riders[0].name, riders[0])
  park.step(0.05)
  assert.equal(riders[0].ride, "")
  assert.equal(riders[flyerCount].rideSeat, -1)
  const late = guest(w, "late", gate)
  park.use(late.name, late)
  assert.equal(late.rideSeat, -1)
  park.step(flyerPeriod - w.parkTime + 0.01)
  assert.equal(riders[flyerCount].rideSeat, 0)
  assert.equal(late.rideSeat, 1)
  for (const p of riders.slice(0, flyerCount)) {
    assert.equal(p.ride, "")
    close(feet(p), parkDeck)
    assert.ok(p.x < gate.x && byTheBaySolids.every((s) => lotDistance(s, p.x, p.z) > 0.38))
    for (const q of riders) if (q !== p) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 0.8)
  }
})

test("each Bay Flyers chain stays on its canopy shackle and riders follow the banked safety bars", (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const show = createByTheBay(new Material("flyers", scene), false)
  for (const time of [0, 5, 7.62, 13, 22.91, 26.53, 1025.18]) {
    show(baySwing.x, baySwing.z, parkDeck, time)
    const canopy = scene.meshes.find((m) => m.name === "Bay Flyers • canopy")!.computeWorldMatrix(true)
    const chairs = scene.meshes.filter((m) => m.name === "Bay Flyers • chair")
    assert.equal(chairs.length, flyerCount)
    for (let i = 0; i < chairs.length; i++) {
      const matrix = chairs[i].computeWorldMatrix(true)
      const a = Math.PI + (2 * Math.PI * i) / flyerCount
      const shackle = Vector3.TransformCoordinates(
        new Vector3(flyerHubRadius * Math.cos(a), 0, flyerHubRadius * Math.sin(a)),
        canopy,
      )
      const chain = Vector3.TransformCoordinates(new Vector3(0, chainLength, 0), matrix)
      assert.ok(Vector3.Distance(shackle, chain) < 0.0004)
      const p = ridePose("flyers", i, time)
      for (const x of [-rideRail.x, rideRail.x]) {
        const rail = Vector3.TransformCoordinates(new Vector3(x, rideRail.y, rideRail.z), matrix)
        const hand = rideOffset(p, x, rideRail.y, rideRail.z)
        close(rail.x, hand.x, 0.0003)
        close(rail.y, hand.y, 0.0003)
        close(rail.z, hand.z, 0.0003)
      }
    }
  }
})

test("all five G prompts board and exit their own ride without triggering other attractions", () => {
  const w = new WorldState(),
    sim = new Simulation(w.players, () => assert.fail("Unexpected attack"), undefined, w)
  assert.equal(rideStations.length, 5)
  for (const station of rideStations) {
    const p = guest(w, station.key, station)
    const use = () => sim.input(p.name, { action: "use" })
    w.parkTime = 0
    assert.deepEqual(prompt(p, w), { key: "ride", aboard: false, label: "Ride " + station.name })
    use()
    assert.equal(p.ride, station.key)
    assert.ok(p.rideSeat >= 0 && !p.ridingLift && !p.liftCall)
    assert.deepEqual(prompt(p, w), { key: "ride", aboard: true, label: "Leave " + station.name })
    for (const action of ["down", "jump", "climb", "ride"]) sim.input(p.name, { action, weapon: 3 })
    sim.step(50)
    assert.ok(!p.aiming && !p.climbing && !p.car && !p.jump)
    use()
    sim.step(50)
    assert.equal(p.ride, "")
    assert.ok(p.x < station.x)
  }
})

test("coaster banks and climbs continuously, stays coupled and always boards at rest", () => {
  assert.ok(trackLength > 380)
  assert.deepEqual(trackPose(trackLength), trackPose(0))
  let highest = 0,
    maxRoll = 0,
    maxSpeed = 0
  for (let t = 0; t < coasterPeriod; t += 0.05) {
    const boarding = boardingGroup("coaster", t)
    if (boarding) assert.equal(coasterPosition(t, boarding.first / (2 * trainCars)), 0)
    const p = coasterPose(t, 0, 0),
      q = coasterPose(t + 0.05, 0, 0)
    const tail = coasterPose(t, 0, 1)
    close(Math.hypot(p.x - tail.x, p.y - tail.y, p.z - tail.z), 2.31, 0.03)
    maxSpeed = Math.max(maxSpeed, 20 * Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z))
    highest = Math.max(highest, p.y)
    maxRoll = Math.max(maxRoll, Math.abs(p.roll))
    const local = new Vector3(0.423, 0.17, -0.125)
    const offset = Vector3.TransformCoordinates(local, Matrix.RotationYawPitchRoll(p.yaw, p.pitch, p.roll))
    const seat = rideOffset(p, local.x, local.y, local.z)
    close(seat.x - p.x, offset.x)
    close(seat.y - p.y, offset.y)
    close(seat.z - p.z, offset.z)
    for (let train = 1; train < trainCount; train++) {
      const separation = Math.abs(coasterPosition(t, train) - coasterPosition(t, 0))
      assert.ok(Math.min(separation, trackLength - separation) > trainCars * 2.31)
    }
  }
  assert.ok(maxSpeed > 17.9 && maxSpeed <= 18.001)
  assert.ok(highest > parkDeck + 23 && maxRoll > 0.5)
  assert.equal(boardingGroup("coaster", boardingTime + 1), undefined)
})

test("an eleventh rider queues for the next train, then everyone exits into a free space", () => {
  const w = new WorldState(),
    park = new ParkRides(w)
  const riders = Array.from({ length: 11 }, (_, i) => guest(w, String(i), rideStations[1]))
  for (const p of riders) assert.ok(park.use(p.name, p))
  assert.deepEqual(
    riders.map((p) => p.rideSeat),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, -1],
  )
  park.step(coasterPeriod / 3 + 0.1)
  assert.equal(riders[10].rideSeat, 10)
  for (const p of riders) {
    const pose = ridePose("coaster", p.rideSeat, w.parkTime)
    close(p.x, pose.x)
    close(p.z, pose.z)
    close(feet(p), pose.y)
  }
  park.step(coasterPeriod)
  for (const p of riders) {
    assert.equal(p.ride, "")
    assert.equal(p.rideSeat, -1)
    assert.ok(p.x < rideStations[1].x)
    close(feet(p), parkDeck)
    for (const q of riders) if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 0.8)
  }
})

test("a blocked apron never strands a passenger in midair", () => {
  const w = new WorldState(),
    park = new ParkRides(w)
  const rider = guest(w, "waiting")
  assert.ok(park.use(rider.name, rider))
  park.step(42)
  const gate = rideStations[0]
  for (let i = 1; i <= 6; i++)
    for (let j = -3; j <= 3; j++) {
      const p = guest(w, [i, j].join(","))
      p.x = gate.x - i
      p.z = gate.z + j
      p.lift = parkDeck - elevation(p.x, p.z)
    }
  park.use(rider.name, rider)
  park.step(1)
  assert.equal(rider.ride, "eye")
  close(rider.z, ridePose("eye", rider.rideSeat, w.parkTime).z)
  w.players.delete("6,0")
  park.step(0.05)
  assert.equal(rider.ride, "")
  close(rider.x, gate.x - 6)
  close(rider.z, gate.z)
  close(feet(rider), parkDeck)
})

test("G cancels queued tickets, releases at height and blocks attacks, driving and jumps", () => {
  const w = new WorldState()
  const sim = new Simulation(w.players, () => assert.fail("Riders cannot fire"), undefined, w)
  const rider = guest(w, "A")
  const input = (action: string) => sim.input("A", { action, x: 0, z: 1, weapon: 3 })
  input("use")
  assert.equal(rider.ride, "eye")
  for (const action of ["jump", "down", "climb", "ride", "move"]) input(action)
  for (let i = 0; i < 450; i++) sim.step(100)
  assert.ok(feet(rider) > parkDeck + 55)
  assert.ok(!rider.jump && !rider.climbing && !rider.car && !rider.aiming)
  input("use")
  sim.step(50)
  assert.equal(rider.ride, "")
  assert.ok(rider.x < rideStations[0].x)
  w.parkTime = boardingTime + 1
  const waiting = guest(w, "B", rideStations[1])
  sim.input("B", { action: "use" })
  assert.equal(waiting.ride, "coaster")
  assert.equal(waiting.rideSeat, -1)
  sim.input("B", { action: "use" })
  sim.step(50)
  assert.equal(waiting.ride, "")
  const leaving = guest(w, "C")
  sim.input("C", { action: "use" })
  assert.ok(sim.remove("C"))
  assert.equal(leaving.ride, "")
  close(feet(leaving), parkDeck)
})

test("park scenery has bounded detail, independent train and cabin transforms and unloads", (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const park = createByTheBay(new Material("pier", scene), false)
  const counts = [0, 0, 0]
  for (const site of parkShows) {
    for (const d of [0, 1, 2] as const)
      for (const { g } of site.draw(d)) {
        assert.ok(g.positions.every(Number.isFinite) && g.normals.every(Number.isFinite))
        assert.ok(g.indices.every((n) => n >= 0 && n < g.positions.length / 3))
        counts[d] += g.indices.length / 3
      }
  }
  assert.ok(counts[0] < 16000 && counts[1] < 90000 && counts[2] < 205000, String(counts))
  park(2349, 1380, parkDeck, 0)
  const cabins = scene.meshes.filter((m) => m.name.includes("• cabin"))
  assert.equal(cabins.length, cabinCount)
  park(2349, 1380, parkDeck, 14)
  close(cabins[0].position.y, cabinPose(14, 0).y)
  park(2326, 1178, parkDeck, 14)
  const cars = scene.meshes.filter((m) => m.name.includes("• train"))
  assert.equal(cars.length, trainCars * trainCount)
  close(cars[0].position.z, coasterPose(14, 0, 0).z)
  park(1230, 1380, parkDeck, 0)
  assert.deepEqual(scene.meshes.map((m) => m.name), ["MOA Eye • skyline"])
  assert.ok(scene.meshes[0].getTotalIndices() <= 200 * 3)
  assert.ok(scene.meshes[0].isWorldMatrixFrozen)
  park(0, 0, 0, 0)
  assert.equal(scene.meshes.length, 0)
})
