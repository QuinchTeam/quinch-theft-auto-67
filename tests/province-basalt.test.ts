import assert from "node:assert/strict"
import { test } from "node:test"
import { PaintedGeometry } from "../client/src/rendering/geometry.js"
import { basalt } from "../client/src/world/districts/province/basalt.js"
import { afloat } from "../shared/baguio/water.js"
import { trailDistance } from "../shared/geography.js"
import { nearbyStructures } from "../shared/passages.js"
import { lotDistance, worldPoint } from "../shared/plots.js"
import { basaltSolids } from "../shared/province/basalt.js"
import { channel, crater, falls, islandRim, watercourse } from "../shared/province/water.js"
import { roofLevel } from "../shared/surfaces.js"
import { elevation, nearby } from "../shared/terrain.js"
import { canStand, canStep } from "../shared/world.js"

test("the slopes around both falls and Taal support climbable basalt with dry margins", () => {
  for (const bank of ["Tinago", "Pansol", "Taal"]) {
    const columns = basaltSolids.filter((b) => b.bank === bank)
    assert.ok(columns.length > 14, bank)
    for (const b of columns) {
      assert.ok(nearbyStructures(b.x, b.z).includes(b))
      assert.ok(b.climb && roofLevel(b.x, b.z) >= b.y && b.y > elevation(b.x, b.z))
      assert.ok(trailDistance(b.x, b.z) > Math.hypot(b.width, b.depth) / 2 + 1.5)
      for (const rock of nearby(b.x, b.z).boulders) assert.ok(lotDistance(b, rock.x, rock.z) > 0)
      for (const u of [-0.5, 0, 0.5])
        for (const v of [-0.5, 0, 0.5]) {
          const p = worldPoint(b, b.width * u, b.depth * v)
          assert.ok(b.foot < elevation(p.x, p.z), bank + " unsupported base")
          assert.ok((watercourse(p.x, p.z)?.edge ?? Infinity) > 1, bank + " blocked shoreline")
        }
    }
  }
})

test("the broad falls, plunge pools and island perimeter remain swimmable", () => {
  function swim(x: number, z: number) {
    const w = watercourse(x, z),
      bed = elevation(x, z)
    assert.ok(
      w && w.level > bed + 0.5 && canStand({ x, z }) && canStep(x, z, afloat(x, z, bed)),
      x + ", " + z,
    )
  }
  for (const { stream, lip, foot, drop } of falls) {
    if (drop < 10) continue
    for (let station = lip - 14; station <= foot + 22; station += 0.5) {
      const p = channel(stream, station)
      for (const d of [-0.46, 0, 0.46])
        swim(p.x + (stream === "Pansol" ? d * p.width : 0), p.z + (stream === "Tinago" ? d * p.width : 0))
    }
  }
  for (let i = 0; i < 360; i++) {
    const a = (i * Math.PI) / 180,
      u = Math.cos(a) / 0.82,
      v = Math.sin(a)
    const r = 1 - islandRim(crater.x + u, crater.z + v) + 6
    swim(crater.x + u * r, crater.z + v * r)
  }
})

test("basalt uses the world stone paint and local foliage stays in the same streaming bounds", () => {
  for (const site of basalt) {
    const g = site.model(2)
    assert.equal(g instanceof PaintedGeometry, !!site.stone)
    if (g instanceof PaintedGeometry) assert.equal(g.uvs.length * 3, g.positions.length * 2)
    for (let i = 0; i < g.positions.length; i += 3) {
      const x = g.positions[i] - (site.stone ? site.x : 0)
      const y = g.positions[i + 1] - (site.stone ? site.y : 0)
      const z = g.positions[i + 2] - (site.stone ? site.z : 0)
      assert.ok(x * x + y * y + z * z <= site.radius * site.radius, site.name)
    }
  }
})
