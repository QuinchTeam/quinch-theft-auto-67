import assert from "node:assert/strict"
import { test } from "node:test"
import { cameraReach } from "../client/src/camera/collision.js"
import { orbitFrame } from "../client/src/camera/orbit.js"
import { Geometry } from "../client/src/rendering/geometry.js"
import { plates } from "../client/src/world/moa/kit.js"
import { seasideExhibits } from "../client/src/world/moa/seaside.js"
import { checkMesh } from "../scripts/assets/mesh.js"
import { holdDistance } from "../shared/climbing.js"
import { fabric } from "../shared/moa/fabric.js"
import { galleries } from "../shared/moa/galleries.js"
import { seasideDirectory, seasidePortals, seasideSolids, seasideWall } from "../shared/moa/seaside.js"
import { atMall, levelY, mallX, mallZ, plaza } from "../shared/moa/site.js"
import { lotDistance } from "../shared/plots.js"
import { canStep } from "../shared/world.js"

// Reconstruct every doorway from the same partitions used for collision.
// Keep cantilevered eaves strictly inside the open spans on the ground level.
const shell = fabric()
galleries(shell)
const panes = shell.pieces
  .filter(
    (p) => p.finish === "window" && p.solid.bottom === plaza && Math.abs(p.solid.x - mallX - 276) < 0.01,
  )
  .map((p) => p.solid)
  .sort((a, b) => a.z - b.z)
const doors = panes
  .slice(1)
  .map((b, i) => ({ min: panes[i].z + panes[i].depth / 2 - mallZ, max: b.z - b.depth / 2 - mallZ }))
const grip = 276 + panes[0].width / 2 + holdDistance

test("Seaside signs and eaves retract the camera from both sides without narrowing the doorways", () => {
  assert.equal(seasidePortals.length, doors.length)
  for (const [i, p] of seasidePortals.entries()) {
    const { min, max } = doors[i]
    assert.deepEqual([p.v - p.w / 2, p.v + p.w / 2], [min, max])
    for (const v of [min, max]) {
      const { x, z } = atMall(grip, v)
      for (const s of seasideSolids) assert.ok(lotDistance(s, x, z) > 0.24, p.name)
    }
    for (const u of [273, 275.9, 276.4, 278, 279.9]) {
      const { x, z } = atMall(u, p.v)
      assert.ok(canStep(x, z, plaza), p.name)
    }
    const { x, z } = atMall(273, p.v)
    assert.equal(cameraReach(x, plaza + 1.45, z, 6, 0, 0), 1, p.name)
    const sign = seasideDirectory(p)
    for (const k of [-1, 1]) {
      const start = { ...atMall(seasideWall + sign.out + k * 3.43, p.v), y: plaza }
      const frame = orbitFrame(start, { radius: 6, alpha: k < 0 ? 0 : Math.PI, beta: 0.8 }, 0, 1, 0)
      assert.ok(frame.reach < 1 && frame.reach > 0.5, p.name)
      assert.ok(k * (frame.eye.x - mallX - seasideWall - sign.out) > sign.depth / 2, p.name)
    }
    const under = atMall(seasideWall + 1.6, p.v)
    const reach = cameraReach(under.x, plaza + 1.45, under.z, 0, 8, 0)
    assert.ok(reach > 0.4 && reach < 0.75, p.name + " eave")
  }
})

test("the seven Seaside portals leave the park exits, glass climbs and roof edge open", () => {
  assert.equal(doors.length, 7)
  for (const detail of [0, 1, 2] as const) {
    const covered = new Set<number>()
    for (const e of seasideExhibits) {
      const g = new Geometry()
      e.draw(g, detail)
      const { indices, positions } = g
      for (let i = 0; i < indices.length; i += 3) {
        let low = Infinity,
          high = -Infinity,
          left = Infinity,
          right = -Infinity,
          outer = 0
        for (let j = 0; j < 3; j++) {
          const k = indices[i + j] * 3,
            x = positions[k],
            y = positions[k + 1],
            z = positions[k + 2]
          assert.ok(
            x >= 276 - 1e-5 && x <= 279.9 && y >= plaza && y < levelY(4) && Math.abs(z) <= 248 + 1e-5,
            e.name,
          )
          assert.ok(Math.hypot(x - e.u, z - e.v) <= e.radius, e.name)
          low = Math.min(low, y)
          high = Math.max(high, y)
          outer = Math.max(outer, x)
          left = Math.min(left, z)
          right = Math.max(right, z)
        }
        if (high <= plaza + 0.09) continue
        if (low < plaza + 4.49)
          assert.ok(
            !doors.some(({ min, max }) => right > min + 0.08 && left < max - 0.08),
            e.name + " blocks an exit",
          )
        if (outer > grip - 0.24) {
          const opening = doors.findIndex(({ min, max }) => left >= min + 0.36 && right <= max - 0.36)
          assert.ok(
            opening >= 0 && high < levelY(2),
            "obstruction above a climbable window at " + [left, right, high],
          )
          covered.add(opening)
        }
      }
    }
    assert.equal(covered.size, 7)
  }
})

test("all Seaside detail tiers fit the mall budget and preserve one finish per triangle", () => {
  const keys = new Set<number>()
  const cost = [0, 0, 0]
  for (const e of seasideExhibits) {
    let previous = 0
    for (const d of [0, 1, 2] as const) {
      const triangles = checkMesh(
        e.name,
        () => {
          const g = new Geometry()
          e.draw(g, d)
          for (let i = 0; i < g.indices.length; i += 3) {
            const base = g.indices[i] * 4 + 3,
              finish = g.colors[base]
            assert.equal(finish, g.colors[g.indices[i + 1] * 4 + 3], e.name)
            assert.equal(finish, g.colors[g.indices[i + 2] * 4 + 3], e.name)
            if (finish >= 30 && finish < 33) {
              const slot = (finish - 30) * 256 + Math.round(g.colors[base - 1] * 255)
              assert.ok(plates[slot]?.text)
              keys.add(slot)
            }
          }
          return g
        },
        [6500, 14000, 35000][d],
        "projection",
      )
      assert.ok(triangles >= previous)
      previous = triangles
      cost[d] += triangles
    }
  }
  assert.ok(keys.size > 0 && keys.size <= 12)
  assert.ok(cost.every((t, i) => t <= [6500, 14000, 35000][i]))
})
