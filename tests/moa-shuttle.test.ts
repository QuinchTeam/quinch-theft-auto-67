import assert from "node:assert/strict"
import { test } from "node:test"
import { Geometry } from "../client/src/rendering/geometry.js"
import { plates } from "../client/src/world/moa/kit.js"
import { shuttleExhibits } from "../client/src/world/moa/shuttle.js"
import { climbTarget } from "../shared/climbing.js"
import { busBody, busVent, jeepBody, shuttles, shuttleSolids } from "../shared/moa/shuttle.js"
import { atMall } from "../shared/moa/site.js"
import {
  terminalBays,
  terminalCenters,
  terminalSolids,
  terminalU,
  terminalY,
} from "../shared/moa/terminal.js"
import { intersectsStructure, upperSupport } from "../shared/passages.js"
import { lotDistance, overlaps } from "../shared/plots.js"

test("both terminals keep unoccupied bays, curb space and a clear zebra crossing", () => {
  for (const centerV of terminalCenters) {
    const row = shuttles.filter((s) => s.centerV === centerV)
    assert.equal(row.filter((s) => s.kind === "bus").length, 2)
    assert.equal(row.filter((s) => s.kind === "jeepney").length, 3)
    assert.equal(new Set(row.map((s) => s.number)).size, 5)
    for (const bay of terminalBays.filter((b) => b.centerV === centerV)) {
      const p = atMall(bay.u, bay.v)
      const vehicle = row.find((s) => s.number === bay.number)
      assert.equal(
        shuttleSolids.some((s) => lotDistance(s, p.x, p.z) < 0),
        !!vehicle,
      )
      if (!vehicle) continue
      assert.equal(vehicle.route, bay.route)
      for (let x = -7; x <= 7; x++) {
        const curb = atMall(bay.u + x, centerV + bay.side * 6.01)
        assert.ok(shuttleSolids.every((s) => lotDistance(s, curb.x, curb.z) >= 0.6))
      }
    }
    for (let v = -21; v <= 21; v++) {
      const p = atMall(terminalU, centerV + v)
      assert.ok(shuttleSolids.every((s) => lotDistance(s, p.x, p.z) > 2.4))
    }
  }
  for (const s of shuttleSolids) assert.ok(terminalSolids.every((other) => !overlaps(s, other)))
})

test("each parked shuttle blocks movement and has a reachable walkable roof", () => {
  for (const { u, v, kind, side } of shuttles) {
    const { x, z } = atMall(u, v)
    const { height, width } = kind === "bus" ? busBody : jeepBody
    const top = terminalY + height
    assert.ok(intersectsStructure(x, z, terminalY + 0.39, terminalY + 1.82, 0.34))
    assert.equal(upperSupport(x, z, top), top)
    assert.ok(!intersectsStructure(x, z, top, top + 1.82, 0.34))
    const grip = climbTarget(x, z - side * (width / 2 + 0.55), terminalY, side < 0 ? Math.PI : 0)
    assert.equal(grip?.y, top)
    if (kind === "jeepney") assert.equal(upperSupport(x + side * 2.3, z, top), terminalY + jeepBody.hood)
    else assert.equal(upperSupport(x - side * busVent.z, z, top), top + busVent.height)
  }
})

test("shuttle geometry stays inside its bay at every detail and reuses route lettering", () => {
  const before = plates.length
  for (const e of shuttleExhibits) {
    let previous = 0
    for (const d of [0, 1, 2] as const) {
      const g = new Geometry()
      e.draw(g, d)
      const count = g.indices.length / 3
      assert.ok(count > previous && count <= [80, 1300, 2500][d], e.name)
      previous = count
      assert.ok(g.normals.every(Number.isFinite) && g.colors.every(Number.isFinite))
      assert.ok(g.indices.every((n) => n >= 0 && n * 3 < g.positions.length))
      for (let i = 0; i < g.positions.length; i += 3) {
        const [u, y, v] = g.positions.slice(i, i + 3)
        assert.ok(Math.abs(u - e.u) <= 7.5 && Math.abs(v - e.v) <= 2, e.name)
        assert.ok(y >= terminalY - 0.001 && y <= terminalY + 3.4, e.name)
      }
    }
  }
  assert.ok(plates.length - before <= 12)
  for (const s of shuttles) assert.ok(plates.some((p) => p.text === s.route))
})
