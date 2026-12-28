import assert from "node:assert/strict"
import { test } from "node:test"
import { createBreakers } from "../client/src/world/districts/baguio/breakers.js"
import { roadClear } from "../server/driving.js"
import { WorldState } from "../server/state.js"
import { headlands, mountainEdge, rockyCoast } from "../shared/baguio/coast.js"
import { hillsideHomes, homeClearance } from "../shared/baguio/homes.js"
import { plantings } from "../shared/baguio/pines.js"
import { along, scenicLanes, scenicRoutes } from "../shared/baguio/roads.js"
import { crags } from "../shared/baguio/strata.js"
import { guardrails } from "../shared/baguio/wayside.js"
import { riverHalfWidth, riverX } from "../shared/geography.js"
import { overlaps, worldPoint } from "../shared/plots.js"
import { footing } from "../shared/surfaces.js"
import { elevation, inland } from "../shared/terrain.js"
import { canStand } from "../shared/world.js"

test("switchbacks, adjoining yards and the stair banks join without a height jump", () => {
  // A 4 cm survey catches the vertical faces missed by centre-line
  // driving tests, especially halfway between two arms of a hairpin.
  const sections = [
    ["Kennon hairpin", 616, -416, 1, 0, 44],
    ["Kennon lower turn", 612, -481, 0, 1, 24],
    ["Pantalan shoulder", 800, -508, 1, 0, 20],
    ["Pine Flight", 1021, 415.5, 1, 0, 20],
    ["Sunrise Flight", 1021, 456, 1, 0, 20],
    ["Tuding Road yards", 1700, -161, 0, 1, 16],
    ["North ford bank", riverX(111) + riverHalfWidth(111) - 2, 111, 1, 0, 4],
    ["North ford turn", 367, 140, 1, 0, 18],
    ["Smokey approach", 709, 430, 0, 1, 8],
  ] as const
  for (const [name, x, z, dx, dz, length] of sections) {
    let previous = elevation(x, z)
    for (let i = 1; i <= length * 25; i++) {
      const u = x + (dx * i) / 25,
        v = z + (dz * i) / 25
      const h = elevation(u, v)
      assert.ok(Math.abs(h - previous) < 0.2, name + " at " + u + ", " + v)
      previous = h
    }
  }
})

test("Baguio contour roads carry traffic and walkers on both sides through every fork", () => {
  assert.ok(scenicRoutes.length >= 10)
  const world = new WorldState()
  for (const l of scenicLanes) {
    const n = Math.ceil(l.length / 3)
    for (let i = 0; i <= n; i++) {
      const p = along(l, i / n),
        q = along(l, i / n + 0.5 / l.length)
      assert.ok(Math.abs(elevation(p.x, p.z) - elevation(q.x, q.z)) < 0.16, l.route.name)
      for (const s of [-1, 1]) {
        const lane = along(l, i / n, s * (l.route.width / 2 - 1.38))
        assert.ok(roadClear({ ...lane, yaw: (s * Math.PI) / 2 - lane.angle }, world), l.route.name)
        assert.ok(canStand(lane), l.route.name)
      }
    }
  }
  assert.ok(guardrails.length > 10)
  for (const rail of guardrails.flat()) {
    for (const u of [-rail.width / 2, rail.width / 2]) {
      const p = worldPoint(rail, u, 0)
      assert.ok(Math.abs(rail.y + rail.slope * u - elevation(p.x, p.z) - 0.94) < 1e-6)
    }
  }
})

test("mountain hamlets have clear front paths amid planted pine forests", () => {
  assert.ok(hillsideHomes.length >= 75)
  for (const h of hillsideHomes) {
    assert.ok(!hillsideHomes.some((other) => other !== h && overlaps(h, other, 0.3)), h.name)
    for (const d of [1, 2.5, 4]) {
      const door = worldPoint(h, 0, -h.depth / 2 - d)
      assert.ok(canStand(door), h.name)
      assert.ok(Math.abs(elevation(door.x, door.z) - h.y) < 0.04, h.name)
    }
  }
  const pines = plantings.filter((p) => mountainEdge(p.x, p.z) < -8 && p.species === "pine")
  assert.ok(pines.filter((p) => p.x < 475).length > 300)
  assert.ok(pines.filter((p) => p.z < -416 && p.x > 690).length > 500)
  assert.ok(pines.filter((p) => p.x > 1540).length > 500)
  assert.ok(pines.every((p) => homeClearance(p.x, p.z) > 4.5))
})

test("the south and east shoulders descend to rock at sea level and preserve the north beach", () => {
  for (const [x, z] of [
    [1816, 0],
    [1838, -319],
    [1439, -635],
    [1037, -601],
    [1779, 362],
  ]) {
    const d = (p: { x: number; z: number }) => (p.x - x) ** 2 + (p.z - z) ** 2
    const p = headlands.reduce((a, b) => (d(a) < d(b) ? a : b))
    const h = (r: number) => elevation(p.x - p.nx * r, p.z - p.nz * r)
    assert.equal(rockyCoast(p.x, p.z), 1)
    assert.ok(Math.abs(h(0)) < 1e-6)
    assert.ok(h(9) > 5 && h(9) < h(28) && h(28) < h(68) && h(68) < h(120))
  }
  assert.equal(rockyCoast(1770, 840), 0)
  for (const [x, z] of [
    [1615, 155.5],
    [1011, -443],
    [1614.5, 156],
  ]) {
    assert.ok(Math.abs(elevation(x - 0.001, z - 0.001) - elevation(x + 0.001, z + 0.001)) < 0.02)
  }
  for (const b of crags) {
    assert.ok(footing(b.x, b.z) >= b.y)
    assert.ok(b.kind === "reef" ? inland(b.x, b.z) < 0 : inland(b.x, b.z) > 0)
  }
})

test("ocean crests throw bounded pixel spray at the reef only within view", () => {
  const reef = crags.find((b) => b.kind === "reef")!
  const hits: number[] = []
  let now = 0
  const update = createBreakers({
    splash(x, y, z, power) {
      assert.ok(inland(x, z) < 0 && y > 0 && power > 1)
      hits.push(now)
    },
  })
  for (; now < 5; now += 1 / 30) update(440, 12, -130, now)
  assert.equal(hits.length, 0)
  for (; now < 15; now += 1 / 30) update(reef.x, reef.y, reef.z, now)
  assert.ok(hits.length > 1)
  for (let i = 1; i < hits.length; i++) assert.ok(hits[i] - hits[i - 1] >= 0.31)
})
