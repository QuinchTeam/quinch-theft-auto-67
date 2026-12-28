import assert from "node:assert/strict"
import { test } from "node:test"
import { Geometry } from "../client/src/rendering/geometry.js"
import { anchorsExhibits } from "../client/src/world/moa/anchors.js"
import { plates } from "../client/src/world/moa/kit.js"
import { anchorsSolids, departments } from "../shared/moa/anchors.js"
import { bounds } from "../shared/moa/plan.js"
import { levelY, mallX, mallZ } from "../shared/moa/site.js"
import { lotDistance, overlaps, plot } from "../shared/plots.js"

test("all six anchor floors leave clearance for the five front doors, parking, escalators and side exits", () => {
  for (const s of anchorsSolids) {
    const side = Math.sign(s.z - mallZ)
    const { x, z } = bounds(s)
    assert.ok(Math.abs(s.x - mallX) + x < 132)
    assert.ok(Math.abs(s.z - mallZ) - z > 154 && Math.abs(s.z - mallZ) + z < 222)
    assert.ok([1, 2, 3].some((floor) => levelY(floor) === s.bottom))
    assert.ok(s.y - s.bottom > 0.39 && s.y - s.bottom < 7.62 && !s.climb)
    const clear = (u: number, v: number, w: number, d: number) =>
      assert.ok(!overlaps(s, plot(mallX + u, mallZ + side * v, w, d)), [u, v, s.x, s.z].join(" "))
    clear(0, 176, 264, 12)
    for (const u of [-111, -53, 0, 53, 111]) clear(u, 165, 22, 22)
    for (const u of [-98, 0, 98]) clear(u, 199, 22, 46)
    for (const u of [-70, 70]) {
      clear(u, 196, 34, 16)
      clear(u, 182, 12, 12)
    }
    for (const u of [-129.5, 129.5]) clear(u, 176, 5, 22)
  }
})

test("every counter and demonstration island can be approached from the entrance without crossing a stairwell", () => {
  for (const floor of [1, 2, 3]) {
    for (const side of [-1, 1]) {
      const solids = anchorsSolids.filter(
        (s) => s.bottom === levelY(floor) && Math.sign(s.z - mallZ) === side,
      )
      const lots = departments.filter((b) => b.floor === floor && b.side === side)
      assert.equal(lots.length, 4)
      // One metre samples, expanded by the player's 24 cm collision margin.
      const width = 265
      const key = (x: number, z: number) => (z - 154) * width + x + 132
      const grid = new Uint8Array(width * 69)
      for (const s of solids) {
        const { x, z } = bounds(s)
        const u = (s.x - mallX) * side,
          v = (s.z - mallZ) * side
        for (let i = Math.ceil(u - x - 0.24); i <= u + x + 0.24; i++)
          for (let j = Math.ceil(v - z - 0.24); j <= v + z + 0.24; j++) grid[key(i, j)] = 1
      }
      for (const u of [-70, 70]) {
        for (let i = u - 12; i <= u + 12; i++) for (let j = 193; j <= 199; j++) grid[key(i, j)] = 1
      }
      const queue = [key(0, 155)]
      grid[queue[0]] = 2
      for (let i = 0; i < queue.length; i++) {
        for (const step of [-1, 1, -width, width]) {
          const next = queue[i] + step
          if (
            grid[next] ||
            next < width ||
            next >= grid.length - width ||
            next % width === 0 ||
            next % width === width - 1
          )
            continue
          grid[next] = 2
          queue.push(next)
        }
      }
      for (const u of [-98, 0, 98]) assert.equal(grid[key(u, 221)], 2)
      for (const u of [-111, -53, 0, 53, 111]) assert.equal(grid[key(u, 155)], 2)
      for (const bay of lots) {
        for (const s of bay.displays) {
          if (s.stock === "back" || s.stock === "divider") continue
          const body = plot(s.u, s.v, s.width, s.depth, (s.turn * Math.PI) / 2)
          const { x, z } = bounds(body)
          let approach = false
          for (let u = Math.ceil(s.u - x - 1.5); u <= s.u + x + 1.5; u++)
            for (let v = Math.ceil(s.v - z - 1.5); v <= s.v + z + 1.5; v++) {
              const d = lotDistance(body, u, v)
              if (d > 0.24 && d <= 1.5 && grid[key(u, v)] === 2) approach = true
            }
          assert.ok(approach, [bay.hall, s.stock, s.u, s.v].join(" "))
        }
      }
    }
  }
})

test("anchor exhibits stay in the correct wing, level, culling sphere and triangle budget", () => {
  assert.equal(anchorsExhibits.length, 24)
  assert.equal(new Set(anchorsExhibits.map((e) => e.name)).size, 24)
  const before = plates.length
  for (const e of anchorsExhibits) {
    assert.equal(e.zone, "inside")
    let previous = 0
    for (const detail of [0, 1, 2] as const) {
      const g = new Geometry()
      e.draw(g, detail)
      const triangles = g.indices.length / 3
      assert.ok(triangles <= [0, 6_000, 20_000][detail], e.name + " " + triangles)
      if (detail) assert.ok(triangles > previous)
      previous = triangles
      assert.equal(g.positions.length, g.normals.length)
      assert.equal(g.colors.length / 4, g.positions.length / 3)
      assert.ok(g.colors.every(Number.isFinite) && g.normals.every(Number.isFinite))
      assert.ok(g.indices.every((i) => i >= 0 && i < g.positions.length / 3))
      let radius = 0
      for (let i = 0; i < g.positions.length; i += 3) {
        const u = g.positions[i],
          v = g.positions[i + 2],
          y = g.positions[i + 1] - e.y
        assert.ok(y >= -0.001 && y <= 7.62, e.name)
        assert.ok(Math.abs(u) <= 132.001 && Math.abs(v - e.v) <= 34.001, e.name)
        radius = Math.max(radius, Math.hypot(u - e.u, v - e.v))
      }
      assert.ok(radius <= e.radius, e.name)
    }
  }
  assert.ok(plates.length - before <= 65)
})
