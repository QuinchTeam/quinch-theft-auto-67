import assert from "node:assert/strict"
import { test } from "node:test"
import { balcony } from "../shared/baguio/balconies.js"
import { properties } from "../shared/baguio/grade.js"
import { hillsideHomes } from "../shared/baguio/homes.js"
import { worldPoint } from "../shared/plots.js"
import { elevation } from "../shared/terrain.js"
import { footing, liftAt } from "../shared/surfaces.js"
import { canResume, canStep } from "../shared/world.js"
import { move } from "../server/movement.js"
import { Geometry } from "../client/src/rendering/geometry.js"
import { Frame, light, plaster } from "../client/src/rendering/frame.js"
import { displayGlass, patterns } from "../client/src/rendering/materials/fenestration.js"
import { propertyGeometry } from "../client/src/world/buildings/baguio/facades.js"
import { WindowWall } from "../client/src/world/buildings/baguio/windows.js"
import { cottageFeatures } from "../client/src/world/districts/baguio/cottages.js"

const homes = [...properties.filter((b) => b.trade === "home"), ...hillsideHomes]

test("Baguio display glazing looks into an open cafe, a furnished shop or a lit living room", () => {
  const b = properties.find((p) => p.trade === "coffee")!
  for (const [view, depth] of [
    ["home", 1.09],
    ["shop", 2.47],
    ["open", 0.52],
  ] as const) {
    const g = new Geometry()
    const wall = new WindowWall(new Frame(g), 2, 5, b)
    wall.pane(0, 1, 5, 3, b.trim, view)
    const start = g.positions.length
    wall.finish(10, 0, 5, b.paint, plaster)
    const glass = g.colors.indexOf(displayGlass)
    assert.ok(glass > 0)
    const front = g.positions[((glass - 3) / 4) * 3 + 2]
    assert.ok(front > 0 && front < 0.12)
    assert.equal(Math.max(...g.positions.filter((_, i) => i % 3 === 2)), depth)
    assert.equal(g.colors.includes(light), view !== "open")
    // None of the surrounding plaster may extend across the window opening.
    for (let i = start; i < g.positions.length; i += 12) {
      const [x0, y0, , , , , x1, y1] = g.positions.slice(i, i + 12)
      assert.ok(x1 <= -2.5 || x0 >= 2.5 || y0 >= 4 || y1 <= 1)
    }
  }
})

test("Baguio properties and cottages retain projected rooms and switch to see-through glass up close", () => {
  const cottages = cottageFeatures()
  for (const b of [...properties, ...hillsideHomes]) {
    for (const detail of [1, 2] as const) {
      const g = new Geometry()
      if ("seed" in b) cottages[hillsideHomes.indexOf(b)].draw(g, detail)
      else propertyGeometry(g, b, detail)
      assert.equal(g.colors.includes(displayGlass), detail === 2, b.name)
      if (detail === 1)
        assert.ok(g.colors.includes(patterns.home.kind) || g.colors.includes(patterns.crystal.kind), b.name)
    }
  }
})

test("every Baguio home has a continuous stair, landing, balcony and railed sitting terrace", () => {
  const failures: string[] = []
  for (const b of homes) {
    const a = balcony(b)
    const point = (x: number, z: number) => worldPoint(b, a.side * x, z - b.depth / 2)
    const x = a.end + a.landing / 2,
      z = a.stair.z
    const terrace = -a.half + a.terrace / 2
    const path = [
      point(a.start - 0.48, z),
      point(x, z),
      point(x, -a.depth / 2),
      point(terrace, -a.depth / 2),
      point(terrace, z),
    ]
    const p = { ...path[0] }
    let y = elevation(p.x, p.z)
    try {
      for (const next of [...path.slice(1), ...path.slice(0, -1).reverse()]) {
        const dx = next.x - p.x,
          dz = next.z - p.z
        const d = Math.hypot(dx, dz)
        const n = Math.ceil(d / 0.17)
        for (let i = 0; i < n; i++) {
          const before = y
          move(p, { x: dx / d, z: dz / d }, (d * 200) / n, "stand", false, y)
          y = footing(p.x, p.z, undefined, y)
          assert.ok(Math.abs(y - before) < 0.39, "lost floor")
        }
        assert.ok(Math.hypot(p.x - next.x, p.z - next.z) < 0.01, "blocked " + path.indexOf(next))
        if (next === path[0]) continue
        assert.ok(Math.abs(y - b.y - a.level) < 0.01, "below balcony " + path.indexOf(next))
        assert.ok(
          canResume({ ...p, floorY: y }) && Math.abs(liftAt(p.x, p.z, y) + elevation(p.x, p.z) - y) < 0.01,
        )
        if (next === path[4]) {
          const rail = point(terrace, -a.depth - a.lane + 0.06)
          assert.ok(!canStep(rail.x, rail.z, y))
        }
      }
    } catch (error) {
      failures.push(b.name + " " + (error as Error).message)
    }
  }
  assert.deepEqual(failures, [])
})
