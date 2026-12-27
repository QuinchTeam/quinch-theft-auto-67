import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { Geometry } from "../client/src/rendering/geometry.js"
import { createHorizon } from "../client/src/world/atmosphere/horizon.js"
import { tower } from "../client/src/world/districts/metro/towers.js"
import { trainAt } from "../client/src/world/districts/metro/transport.js"
import { Fleet, roadClear } from "../server/driving.js"
import { Car, Player, WorldState } from "../server/state.js"
import { cityBounds } from "../shared/bgc/roads.js"
import { chassisY, topSpeed, wheelbase } from "../shared/driving.js"
import { landmarks, manilaLots } from "../shared/metro/blocks.js"
import {
  canalZ,
  culvert,
  floodway,
  manilaWaterEdge,
  quayHeight,
  streetHeight,
} from "../shared/metro/estero.js"
import { furnish } from "../shared/metro/interiors.js"
import {
  diagonals,
  inDiagonal,
  manilaAvenues,
  manilaBounds,
  manilaRoads,
  manilaStreets,
  plazas,
} from "../shared/metro/roads.js"
import { skyways, type Skyway } from "../shared/metro/skyways.js"
import { cables, streetProps } from "../shared/metro/street.js"
import { crossings, lineZ, quayStair, spans, stations, trackY, upperSquare } from "../shared/metro/transit.js"
import { worldPoint } from "../shared/plots.js"
import { footing, liftAt } from "../shared/surfaces.js"
import { elevation, inland } from "../shared/terrain.js"
import { canStep } from "../shared/world.js"

test("Metro Manila has a wider, deeper mixed district west of BGC", () => {
  assert.ok(manilaBounds.east < cityBounds.west)
  assert.ok(manilaBounds.north - manilaBounds.south > cityBounds.north - cityBounds.south)
  assert.ok(manilaBounds.east - manilaBounds.west > cityBounds.east - cityBounds.west)
  assert.ok(manilaLots.length > 2200)
  assert.ok(manilaRoads.length >= 210)
  assert.ok(plazas.length >= 8)
  assert.ok(cables.length > 500)
  assert.ok(streetProps.length > 4000)
  assert.equal(manilaLots.filter((b) => b.landmark).length, Object.keys(landmarks).length)
  assert.equal(new Set(manilaLots.map((b) => b.use)).size, 7)
  assert.ok(manilaLots.every((b) => !inDiagonal(b)))
  assert.ok(manilaLots.some((b) => b.height > 335 && b.form === "eclipse"))
  const canteens = streetProps.filter((p) => p.kind === "canteen")
  assert.equal(canteens.length, 16)
  assert.ok(canteens.every((p) => p.y === upperSquare.y))
})

test("the software skyline keeps every tower height and landmark crown within its triangle budget", () => {
  let skyline = 0
  let regular = 0
  for (const b of manilaLots) {
    const far = new Geometry()
    const normal = new Geometry()
    tower(far, b, "skyline")
    tower(normal, b, 0)
    let top = -Infinity
    for (let i = 1; i < far.positions.length; i += 3) top = Math.max(top, far.positions[i])
    assert.ok(top >= b.height - 0.001, "Missing upper floors at " + b.id)
    if (b.landmark) assert.deepEqual(far, normal, b.name)
    skyline += far.indices.length
    regular += normal.indices.length
  }
  assert.ok(skyline < regular * 0.65, "Keep the skyline cheap enough to draw from camp")
})

test("all open shops have furnished interiors, clear thresholds and a usable aisle", () => {
  const open = manilaLots.filter((b) => b.open)
  assert.ok(open.length > 1000)
  assert.equal(new Set(open.map((b) => b.shop)).size, 7)
  for (const b of open) {
    assert.ok(furnish(b).length > 1, b.name)
    for (const d of [
      -b.depth / 2 - 0.9,
      -b.depth / 2,
      -b.depth / 2 + 0.74,
      0,
      ...(b.through ? [b.depth / 2] : []),
    ]) {
      const { x, z } = worldPoint(b, 0, d)
      assert.equal(footing(x, z, undefined, b.y), b.y, b.name)
      assert.ok(canStep(x, z, b.y), b.name)
    }
  }
})

type Waypoint = [x: number, z: number, y: number]
// Drive the same support selection as movement and feed the previous step's
// height back in. This catches unintentional jumps to the street overhead.
function walk(path: Waypoint[]) {
  let y = path[0][2]
  for (let i = 1; i < path.length; i++) {
    const [ax, az, ay] = path[i - 1],
      [bx, bz, by] = path[i]
    const n = Math.ceil(Math.hypot(ax - bx, az - bz) / 0.35)
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        x = ax + (bx - ax) * t,
        z = az + (bz - az) * t
      const next = footing(x, z, undefined, y)
      if (!canStep(x, z, next) || Math.abs(next - y) > 0.39 || Math.abs(next - ay - (by - ay) * t) > 0.1)
        assert.fail(`Broken walk at ${x}, ${z} from height ${y} to ${next}`)
      y = next
    }
  }
}

test("both dry return walks enter the sewer, turn under Central, and resurface", () => {
  const q = quayHeight,
    h = streetHeight
  const { west, east } = culvert
  for (const sign of [-1, 1]) {
    const ramp = canalZ + sign * quayStair,
      quay = canalZ + sign * 15.09
    walk([
      [west + 3, ramp, h],
      [west, ramp, h],
      [west - 23, ramp, q],
      [west - 26, ramp, q],
      [west - 26, quay, q],
      [east + 43, quay, q],
      [east + 43, ramp, q],
      [east + 39, ramp, q],
      [east, ramp, h],
      [east - 3, ramp, h],
    ])
    const x = (west + east) / 2
    assert.equal(footing(x, quay), h)
    assert.equal(footing(x, quay, undefined, q), q)
    assert.equal(elevation(x, quay) + liftAt(x, quay, q), q)
  }
  const { west: a, east: b, z } = floodway
  for (const k of [-8, 8])
    walk([
      [a + k, 1168.3, q],
      [a + k, z - k, q],
      [b - k, z - k, q],
      [b - k, 1168.3, q],
    ])
  assert.ok(manilaWaterEdge(a, z - 17) < 0)
  assert.ok(elevation(a, z - 17) < 0)
  assert.equal(footing(a, z - 17), h)
  for (const bridge of crossings) {
    assert.ok(elevation(bridge.x, bridge.z) < 0, bridge.name)
    assert.equal(footing(bridge.x, bridge.z), h, bridge.name)
    assert.ok(footing(bridge.x, bridge.z, undefined, q) < 0, bridge.name)
  }
})

test("climb Hagdan Plaza, cross from roof to roof and leave by the opposite stairs", () => {
  const { y } = upperSquare
  const h = streetHeight
  walk([
    [-850.5, 1414, h],
    [-848.5, 1414, h],
    [-769.5, 1414, y],
    [-765.25, 1414, y],
    [-765.25, 1381, y],
    [-843.75, 1381, y],
    [-843.75, 1348, y],
    [-839.5, 1348, y],
    [-760.5, 1348, h],
    [-758.5, 1348, h],
  ])
  walk([
    [-1004, 1381, y],
    [-630, 1381, y],
  ])
  assert.equal(footing(upperSquare.x, upperSquare.z), h)
  for (const s of spans) {
    if (s.kind !== "stairs" && s.kind !== "platform" && s.kind !== "walk") continue
    for (const k of [-0.5, 0, 0.5]) {
      const u = k * s.width,
        { x, z } = worldPoint(s, u, 0)
      const y = s.y + u * (s.slope ?? 0)
      assert.ok(canStep(x, z, y), s.name)
      assert.ok(Math.abs(footing(x, z, undefined, y) - y) < 0.19, s.name)
    }
  }
})

test("the two-way rail shuttle visits every train platform and pauses at both termini", () => {
  const reached = new Set<number>()
  for (let i = 0; i <= 180; i++) {
    const p = trainAt(i)
    assert.equal(p.z, lineZ)
    assert.equal(p.y, trackY)
    if (stations.some((s) => s.x === p.x) && trainAt(i + 0.5).x === p.x) reached.add(p.x)
  }
  assert.equal(reached.size, stations.length)
  for (const s of stations)
    for (const k of [-1, 1]) {
      const edge = lineZ + 15.6 * k
      walk([
        [s.x - 32, edge, streetHeight],
        [s.x - 3, edge, s.y],
        [s.x, edge, s.y],
        [s.x, lineZ + k * 8.7, s.y],
        [s.x + 29, lineZ + k * 8.7, s.y],
      ])
    }
})

test("both curb lanes, diagonals, the rotonda and elevated mergers clear a GT", () => {
  const world = new WorldState()
  for (const r of [...manilaAvenues, ...manilaStreets, ...diagonals, ...skyways]) {
    for (let i = 1; i < r.points.length; i++) {
      const a = r.points[i - 1],
        b = r.points[i]
      const start = "y" in a ? Number(a.y) : streetHeight,
        end = "y" in b ? Number(b.y) : streetHeight
      const yaw = Math.atan2(b.x - a.x, b.z - a.z)
      const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 2.9)
      const lanes = "fork" in r ? [0] : [-1, 1]
      for (const side of lanes)
        for (let j = 0; j <= n; j++) {
          const t = j / n
          const x = a.x + (b.x - a.x) * t + Math.cos(yaw) * side * (r.width / 2 - 1.8)
          const z = a.z + (b.z - a.z) * t - Math.sin(yaw) * side * (r.width / 2 - 1.8)
          const y = start + (end - start) * t
          if (Math.abs(chassisY(x, z, y) - y) > 0.05 || !roadClear({ x, z, yaw }, world, undefined, y))
            assert.fail(`${r.name} obstructed at ${x}, ${z} height ${y}`)
        }
    }
  }
})

function lane(path: Skyway["points"], offset: number) {
  return path.map(({ x, y, z }, i) => {
    const prev = path[Math.max(0, i - 1)]
    const next = path[Math.min(path.length - 1, i + 1)]
    const angle = Math.atan2(next.x - prev.x, next.z - prev.z)
    return { x: x + Math.cos(angle) * offset, y, z: z - Math.sin(angle) * offset }
  })
}

// Keep steering through the merge, starting and finishing 60 m out on
// the straight decks. Both connectors link an east-west road to a north-south one.
function merges(path: Skyway["points"]) {
  const a = path[0],
    b = path.at(-1)!
  const run = Array.from({ length: 12 }, (_, i) => 5 + 5 * i)
  return [
    ...run.toReversed().map((d) => ({ ...a, x: a.x + d * Math.sign(a.x - b.x) })),
    ...path,
    ...run.map((d) => ({ ...b, z: b.z + d * Math.sign(b.z - a.z) })),
  ]
}

function* drivingLines(r: Skyway) {
  for (const path of [r.points, r.points.toReversed()]) {
    yield { route: path, irregular: false, offset: 0, speed: r.fork ? 24 : 32 }
    if (!r.fork) continue
    // A car following a bend crosses the seams at a different angle in
    // each lane. Follow the tangent on either side of each survey point.
    for (const side of [-1, 1]) {
      const offset = side * (r.width / 2 - 1.85)
      const route = lane(path, offset)
      // The short vertical curves can unload a fast car even when the
      // centre line is safe. Test both edges at speed in both directions.
      for (const speed of [22, 40]) yield { route, irregular: true, offset, speed }
      for (const speed of [24, topSpeed]) yield { route, irregular: false, offset, speed }
    }
  }
  if (r.fork) {
    const full = merges(r.points)
    for (const path of [full, full.toReversed()])
      for (const offset of [-2.25, 2.25])
        yield { route: lane(path, offset), irregular: false, offset, speed: topSpeed }
  }
}

test("a server car can take every skyway and both lanes of each interchange in either direction", () => {
  const deltas = [0.039, 0.043, 0.062, 0.077, 0.018, 0.061]
  for (const r of skyways)
    for (const { route, irregular, offset, speed } of drivingLines(r)) {
      const a = route[0],
        b = route.at(-1)!
      const yaw = Math.atan2(route[1].x - a.x, route[1].z - a.z)
      const world = new WorldState()
      const car = new Car({
        ...a,
        yaw,
        speed,
        steer: 0,
        driver: "driver",
        braking: false,
        paint: 0,
        exiting: false,
      })
      const p = new Player({
        name: "driver",
        x: a.x,
        z: a.z,
        car: "gt",
        stance: "stand",
        sprint: false,
        jump: 0,
        lift: 0,
        climbing: false,
        weapon: 0,
        aiming: false,
        yaw,
        pitch: 0,
      })
      world.cars.set("gt", car)
      world.players.set("driver", p)
      const fleet = new Fleet(world)
      let top = 0,
        target = 1
      for (let i = 0; i < 1150; i++) {
        // Full throttle on the expressways. At an interchange a simple
        // pursuit controller steers toward a point around the bend using
        // normal server inputs, without overriding the car pose or velocity.
        const wall = { x: 0, z: 1 }
        if (r.fork) {
          const ahead = Math.max(12, car.speed * 0.7)
          while (
            target < route.length - 1 &&
            Math.hypot(car.x - route[target].x, car.z - route[target].z) < ahead
          )
            target++
          const dx = route[target].x - car.x,
            dz = route[target].z - car.z
          const turn = Math.atan2(dx, dz) - car.yaw
          const angle = Math.atan2(2 * wheelbase * Math.sin(turn), Math.hypot(dx, dz))
          wall.x = angle / (0.565 / (1 + car.speed ** 2 * 0.011))
          wall.z = car.speed < speed ? 0.75 : 0
        }
        fleet.input("driver", p, { action: "move", wall })
        fleet.step(irregular ? deltas[i % deltas.length] : 0.05)
        if (car.airborne || car.speed === 0)
          assert.fail(
            `${r.name} at ${speed} m/s and ${offset.toFixed(2)} m offset lost contact or stalled at ${car.x}, ${car.z}`,
          )
        top = Math.max(top, car.y)
        if (Math.hypot(car.x - b.x, car.z - b.z) < 1.4) break
      }
      assert.ok(Math.hypot(car.x - b.x, car.z - b.z) < 1.4, r.name)
      assert.ok(Math.abs(car.y - b.y) < 0.1, r.name)
      assert.ok(top >= Math.max(...r.points.map((p) => p.y)) - 0.1, r.name)
      assert.ok(car.speed > (r.fork ? 10 : 30), r.name)
    }
})

test("painted horizon islands stay offshore beyond the expanded western coast", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    createHorizon(scene)
    const islands = scene.meshes.filter((m) => m.name === "outer island")
    assert.ok(islands.length > 0)
    for (const island of islands) {
      const p = island.getVerticesData("position")!
      for (let i = 0; i < p.length; i += 3)
        assert.ok(inland(p[i], p[i + 2]) < -100, "Scenery intrudes on the playable shore")
    }
  } finally {
    engine.dispose()
  }
})
