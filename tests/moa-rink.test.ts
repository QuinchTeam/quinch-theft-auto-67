import assert from "node:assert/strict"
import { test } from "node:test"
import { Geometry } from "../client/src/rendering/geometry.js"
import { plates } from "../client/src/world/moa/kit.js"
import { rinkExhibits } from "../client/src/world/moa/rink.js"
import { move } from "../server/movement.js"
import {
  bowl,
  diningPods,
  iceY,
  landingX,
  landingY,
  net,
  rinkSolids,
  stand,
  third,
} from "../shared/moa/rink.js"
import { atMall, levelY } from "../shared/moa/site.js"
import { intersectsStructure } from "../shared/passages.js"
import { footing } from "../shared/surfaces.js"
import { canResume, canStep } from "../shared/world.js"

function walk(u: number, v: number) {
  const p = atMall(u, v)
  let y = footing(p.x, p.z, undefined, third)
  assert.ok(canStep(p.x, p.z, y))
  return (u: number, v: number, arrival = third) => {
    const end = atMall(u, v)
    const dx = end.x - p.x,
      dz = end.z - p.z,
      d = Math.hypot(dx, dz)
    const n = Math.ceil(d / 0.17)
    for (let i = 0; i < n; i++) {
      move(p, { x: dx / d, z: dz / d }, (d * 200) / n, "stand", false, y)
      const next = footing(p.x, p.z, undefined, y)
      assert.ok(Math.abs(next - y) < 0.39)
      y = next
    }
    assert.ok(Math.hypot(p.x - end.x, p.z - end.z) < 0.01, [u, v, p.x, p.z].join(" / "))
    assert.ok(Math.abs(y - arrival) < 0.002, [u, v, y, arrival].join(" / "))
    assert.ok(canResume({ ...p, floorY: y }))
  }
}

test("the four skating gates align with uninterrupted lanes past the bleachers and lockers", () => {
  for (const s of [-1, 1]) {
    for (const delta of [-1.45, 0, 1.45]) {
      const z = s * 17 + delta
      const run = walk(59, z)
      run(85, z, iceY)
      run(129, z)
      run(59, z)
    }
    const side = atMall(85 + s * 15.2, 0)
    assert.ok(intersectsStructure(side.x, side.z, third + 1.2, third + 2.4, 0.24))
    const goal = atMall(85, s * (net.line + 0.5))
    assert.ok(!canStep(goal.x, goal.z, iceY))
    walk(104.5, s * 35.66)(122, s * 35.66)
  }
  walk(85, -25.5)(85, 25.5, iceY)
  walk(128, -41)(128, 41)
})

test("both sides of every seating row and each viewing terrace connect to real walkable steps", () => {
  for (const { v, span } of bowl) {
    const approach = stand.front - 1.2
    const run = walk(approach, v)
    for (let i = 0; i < stand.rows; i++) {
      const u = stand.front + i * stand.tread + 0.54
      const h = third + stand.rise * (i + 0.5)
      run(u, v, h)
      for (const s of [-1, 1]) {
        run(u, v + s * (span / 2 - 0.59), h + stand.rise / 2)
        run(u, v, h)
      }
    }
    const x = landingX + stand.landing / 2
    run(x, v, landingY)
    run(x, v + span / 2 - 0.63, landingY)
    const rail = atMall(x, v + span / 2 - 0.05)
    assert.ok(!canStep(rail.x, rail.z, landingY))
    run(x, v, landingY)
    run(approach, v)
  }
})

test("both food courts keep all kiosk entrances, main walk and service aisles open", () => {
  for (const u of [-17.18, (diningPods[0] + diningPods[1]) / 2, 0]) walk(u, -49)(u, 49)
  for (const s of [-1, 1]) {
    for (const z of [16, 30, 44]) walk(-23, s * z)(11, s * z)
  }
})

test("rink and food hall fit inside level three and stay within the sign and geometry budgets", () => {
  assert.ok(rinkSolids.every((s) => s.bottom >= third && s.y < levelY(4) - 0.38 && !s.climb))
  const before = plates.length
  for (const e of rinkExhibits) {
    let previous = 0
    for (const detail of [0, 1, 2] as const) {
      const g = new Geometry()
      e.draw(g, detail)
      const triangles = g.indices.length / 3
      assert.ok(triangles <= [0, 6_000, 16_000][detail])
      if (detail) assert.ok(triangles > previous)
      previous = triangles
      assert.ok(g.colors.every(Number.isFinite) && g.normals.every(Number.isFinite))
      assert.ok(g.indices.every((index) => index >= 0 && index < g.positions.length / 3))
      for (let i = 0; i < g.positions.length; i += 3) {
        assert.ok(g.positions[i + 1] >= third && g.positions[i + 1] <= levelY(4) - 0.38)
        assert.ok(Math.hypot(g.positions[i] - e.u, g.positions[i + 2] - e.v) <= e.radius)
      }
    }
  }
  assert.ok(plates.length - before <= 12)
})
