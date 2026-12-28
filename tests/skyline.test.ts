import assert from "node:assert/strict"
import { test } from "node:test"
import { estateGeometry } from "../client/src/world/districts/bgc/estates.js"
import { checkMesh } from "../scripts/assets/mesh.js"
import { roadClear, exitPoint, populate } from "../server/driving.js"
import { move } from "../server/movement.js"
import { WorldState } from "../server/state.js"
import { afloat, waterLevel } from "../shared/baguio/water.js"
import { stations } from "../shared/bgc/contours.js"
import { estates, estateParking, estateDriveway, estatePaving } from "../shared/bgc/estates.js"
import { skyline } from "../shared/bgc/roads.js"
import { localPoint, overlaps, worldPoint } from "../shared/plots.js"
import { randomSequence } from "../shared/random.js"
import { footing } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { canStep } from "../shared/world.js"

test("Approaching from bare grass stops at each estate gatepost before stepping onto a slab", () => {
  for (const { p, marker } of estates) {
    const q = worldPoint(p, marker.x, marker.z - 1.38)
    for (let i = 0; i < 7; i++) move(q, { x: -p.sin, z: p.cos }, 80)
    const depth = localPoint(p, q.x, q.z).z
    assert.ok(depth < marker.z - marker.d * 0.5 && depth > marker.z - 1.34, p.name + " marker")
  }
})

test("Skyline Hills parcels fit the switchback without encroaching on BGC or the next property", () => {
  assert.ok(estates.length >= 28)
  assert.equal(new Set(estates.map((b) => b.p.design)).size, 8)
  for (const { p } of estates) {
    for (const other of skyline.sites.slice(p.id + 1))
      assert.ok(!overlaps(p, other, 1), p.name + " / " + other.name)
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        const { x, z } = worldPoint(p, (u * p.width) / 2, (v * p.depth) / 2)
        assert.ok(x > 900 && x < 1690 && z > 510 && z < 850, p.name)
        assert.ok(Math.abs(elevation(x, z) - p.y) < 0.035, p.name + " terrace")
      }
    assert.ok(estatePaving(p.x, p.z))
    assert.equal(skyline.address(p.x, p.z)?.detail, p.name)
  }
})

test("Both directions and the centre of every residential street clear a full chassis", () => {
  const world = new WorldState()
  for (const road of skyline.roads) {
    const path = stations(road.points)
    for (const side of [-2, 0, 2]) {
      let last = NaN
      for (let m = 0.05; m < path.length; m += 1) {
        const a = path.at(m),
          b = path.at(m + 0.25)
        const yaw = Math.atan2(b.x - a.x, b.z - a.z)
        const x = a.x + side * Math.cos(yaw),
          z = a.z - side * Math.sin(yaw)
        const y = elevation(x, z)
        assert.ok(!Number.isFinite(last) || Math.abs(y - last) < 0.36, road.name + " grade at " + m)
        assert.ok(roadClear({ x, z, yaw }, world), road.name + " at " + m)
        last = y
      }
    }
  }
})

test("Courts connect to the road through the gate, and four guest bays have accessible GTs", () => {
  const world = new WorldState()
  for (const { p, car } of estates) {
    for (let z = -p.drive; z < car.z - 5; z += 0.45) {
      const q = worldPoint(p, p.garage, z)
      assert.ok(roadClear({ ...q, yaw: Math.PI - p.angle }, world), p.name + " drive " + z)
    }
  }
  assert.equal(estateParking.length, 4)
  // Seeds 128 and 893 would otherwise put a Parkway pickup within the
  // minimum separation of the west and east guest bays respectively.
  for (const seed of [19, 128, 893]) {
    const parked = new WorldState()
    populate(parked, randomSequence(seed))
    for (const bay of estateParking) {
      assert.ok(estateDriveway(bay.x, bay.z))
      const car = [...parked.cars.values()].find((c) => Math.hypot(c.x - bay.x, c.z - bay.z) < 0.005)
      assert.ok(car, "missing guest GT with seed " + seed)
      assert.ok(exitPoint(car, parked))
    }
  }
})

test("Each front gate leads through the open lounge, and each stair leads to a continuous upper gallery", () => {
  for (const b of estates) {
    const { p, stair } = b
    let feet = p.y
    function walk(u: number, v: number, x: number, z: number) {
      const count = Math.ceil(Math.hypot(x - u, z - v) / 0.19)
      for (let j = 0; j <= count; j++) {
        const q = worldPoint(p, u + ((x - u) * j) / count, v + ((z - v) * j) / count)
        assert.ok(canStep(q.x, q.z, feet), p.name + " blocked near " + [q.x, q.z])
        const next = footing(q.x, q.z, undefined, feet)
        assert.ok(Math.abs(next - feet) < 0.39, p.name + " lost support")
        feet = next
      }
    }
    walk(0, -p.depth / 2 + 0.1, 0, b.rear + 1)
    const side = -b.side * (b.w - 0.8),
      back = b.rear - 1.15
    walk(stair.x, -p.depth / 2 + 0.1, stair.x, back)
    walk(stair.x, back, side, back)
    walk(side, back, side, b.front + 0.91)
    walk(side, b.front + 0.91, 0, b.front + 0.91)
    assert.ok(Math.abs(feet - p.y - b.level) < 0.01, p.name + " terrace")
  }
})

test("The pool bed, swimmable waterline, coping and dry garden agree", () => {
  assert.ok(skyline.pools.length >= 6)
  for (const { x, z, rx, level, bed } of skyline.pools) {
    assert.equal(elevation(x, z), bed)
    assert.equal(waterLevel(x, z), level)
    assert.ok(afloat(x, z, bed) > bed)
    assert.equal(waterLevel(x + rx + 0.17, z), 0)
    assert.ok(footing(x + rx + 0.17, z) > level)
  }
})

test("Each Skyline architectural family builds repeatable, progressively cheaper pixel-painted meshes", () => {
  const seen = new Set<string>()
  for (const b of estates) {
    if (seen.has(b.p.design)) continue
    seen.add(b.p.design)
    let previous = 20000
    for (const d of [2, 1, 0] as const) {
      previous = checkMesh(
        b.p.name + " tier " + d,
        () => estateGeometry(b, d),
        Math.min(previous - 1, [1900, 7400, 20000][d]),
        "projection",
      )
    }
  }
})
