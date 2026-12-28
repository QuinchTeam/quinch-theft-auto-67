import assert from "node:assert/strict"
import { test } from "node:test"
import { Geometry } from "../client/src/rendering/geometry.js"
import { wood } from "../client/src/rendering/frame.js"
import { drawFixture, entertainmentExhibits } from "../client/src/world/moa/entertainment.js"
import { checkMesh } from "../scripts/assets/mesh.js"
import { soffitOf, surfaceOf } from "../shared/baguio/city.js"
import { entertainmentSolids, gardenY, performanceY, venues } from "../shared/moa/entertainment.js"
import { fabric } from "../shared/moa/fabric.js"
import { ends, galleries, links, musicHall } from "../shared/moa/galleries.js"
import { bounds } from "../shared/moa/plan.js"
import { retail } from "../shared/moa/retail.js"
import { levelY, mallX, mallZ, plaza } from "../shared/moa/site.js"
import { lotDistance, overlaps, plot } from "../shared/plots.js"

// Keep the building shells, stairs, balconies, aisles and shop walls in
// the walk test. Everything comes from the same surveyed solids as the map.
const shell = fabric()
galleries(shell)
retail(shell)
const bodies = [
  ...shell.solids.filter((b) => b.x + Math.hypot(b.width, b.depth) / 2 > mallX + 150),
  ...entertainmentSolids,
]

function path(feet: number, ...points: [number, number][]) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1],
      [u, v] = points[i]
    const n = Math.ceil(Math.hypot(u - a, v - b) / 0.19)
    for (let j = 0; j <= n; j++) {
      const x = mallX + a + ((u - a) * j) / n,
        z = mallZ + b + ((v - b) * j) / n
      let y = -Infinity
      for (const body of bodies) {
        const distance = lotDistance(body, x, z)
        if (distance > 0.24) continue
        const h = surfaceOf(body, x, z)
        const clear = soffitOf(body, x, z) >= feet + 1.82
        assert.ok(clear || h <= feet + 0.39, "obstructed at " + [x - mallX, z - mallZ, feet])
        if (distance <= 1e-6 && h <= feet + 0.39) y = Math.max(y, h)
      }
      assert.ok(Math.abs(y - feet) <= 0.39, "lost support at " + [x - mallX, z - mallZ, feet])
      feet = y
    }
  }
  return feet
}

test("Music Hall keeps the centre stair and both exits passable alongside the stage", () => {
  assert.equal(path(plaza, [166, 0], [243, 0], [254, 0]), performanceY)
  assert.equal(path(performanceY, [254, 0], [222, 0]), plaza)
  for (const k of ends) {
    assert.equal(path(plaza, [224, 0], [224, 23 * k], [270, 23 * k], [270, 0], [276, 0]), plaza)
    assert.equal(path(plaza, [237.8, 0], [237.8, 22 * k]), plaza)
  }
})

test("the rooftop bridges, escalators, glass roof and IMAX dome keep open approaches", () => {
  const holes = shell.flights.filter((f) => f.u > 155 && !f.drive && f.floor === 3)
  const openings = [musicHall, ...holes].map((h) => plot(mallX + h.u, mallZ + h.v, h.w, h.d))
  assert.equal(holes.length, 4)
  for (const body of entertainmentSolids) {
    if (body.bottom < gardenY) {
      assert.ok(body.bottom >= plaza && body.y < levelY(3))
      continue
    }
    const { x, z } = bounds(body),
      u = body.x - mallX,
      v = body.z - mallZ
    assert.ok(u - x > 156 && u + x < 276 && Math.abs(v) + z < 248)
    for (const opening of openings) assert.ok(!overlaps(body, opening, 5), "near opening " + [u, v])
    assert.ok(Math.hypot(Math.max(0, Math.abs(189 - u) - x), Math.max(0, Math.abs(216 - v) - z)) > 28.8 + 6)
    for (const k of links) assert.ok(Math.abs(v - k) - z >= 8)
  }
  for (const v of links) assert.equal(path(gardenY, [140, v], [273, v]), gardenY)
  for (const hole of holes) {
    const landing = hole.u + hole.direction * (hole.w / 2 + 2)
    const bridge = (Math.abs(hole.v) < 120 ? 70 : 138) * Math.sign(hole.v)
    assert.equal(path(gardenY, [landing, hole.v], [landing, bridge]), gardenY)
  }
  assert.equal(path(gardenY, [205, 70], [205, 20], [182, 20]), gardenY)
  assert.equal(path(gardenY, [224, 138], [224, 207], [248, 207]), gardenY)
  assert.equal(path(gardenY, [224, -138], [224, -200], [248, -200], [248, -227]), gardenY + 2.85)
  assert.equal(path(gardenY + 2.85, [248, -227], [248, -200]), gardenY)
})

test("the surveyed position, heading and extent of each solid align with its high detail model", () => {
  const parts = venues.flatMap((e) => e.fixtures)
  assert.equal(entertainmentSolids.length, parts.length)
  for (const [i, p] of parts.entries()) {
    const s = entertainmentSolids[i]
    assert.deepEqual(
      [s.x, s.z, s.bottom, s.width, s.depth, s.y, s.sin, s.cos],
      [mallX + p.u, mallZ + p.v, p.y, p.w, p.d, p.y + p.h, Math.sin(p.angle), Math.cos(p.angle)],
    )
    const g = new Geometry()
    drawFixture(g, p, 2)
    const lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity]
    for (let j = 0; j < g.positions.length; j += 3) {
      const dx = g.positions[j] - p.u,
        z = g.positions[j + 2] - p.v,
        y = g.positions[j + 1] - p.y
      const x = dx * s.cos + z * s.sin,
        depth = z * s.cos - dx * s.sin
      // The palm canopy is wider than its solid trunk. Flowers, fruit,
      // counter decorations and pendant lamps are outside the hard body.
      if (p.kind === "palm" && g.colors[(j / 3) * 4 + 3] !== wood) continue
      for (const [k, value] of [x, y, depth].entries()) {
        lo[k] = Math.min(lo[k], value)
        hi[k] = Math.max(hi[k], value)
      }
    }
    const label = p.kind + " at " + [p.u, p.v]
    assert.ok(lo[1] <= 0.21 && hi[1] >= p.h - 0.48, label)
    if (p.kind === "sculpture") continue
    for (const [a, b, span] of [
      [lo[0], hi[0], p.w],
      [lo[2], hi[2], p.d],
    ]) {
      assert.ok(
        Math.abs(a + span / 2) < 0.26 && Math.abs(b - span / 2) < 0.26,
        label + " got " + [a, b, span],
      )
    }
  }
})

test("all entertainment meshes have repeatable projections, descending tiers and honest streaming radii", () => {
  assert.equal(venues.length, entertainmentExhibits.length)
  for (const e of entertainmentExhibits) {
    let limit = Infinity
    for (const d of [2, 1, 0] as const) {
      limit = checkMesh(
        e.name,
        () => {
          const g = new Geometry()
          e.draw(g, d)
          for (let i = 0; i < g.positions.length; i += 3)
            assert.ok(Math.hypot(g.positions[i] - e.u, g.positions[i + 2] - e.v) <= e.radius, e.name)
          return g
        },
        Math.min(limit, [1000, 4300, 12500][d]),
        "projection",
      )
    }
  }
})
