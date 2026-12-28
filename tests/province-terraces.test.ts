import assert from "node:assert/strict"
import { test } from "node:test"
import { PaintedGeometry } from "../client/src/rendering/geometry.js"
import { transmission } from "../client/src/world/districts/province/transmission.js"
import { terrainGeometry, terrainResolution } from "../client/src/world/terrain/grid.js"
import { plantRows } from "../client/src/world/vegetation/grass/rows.js"
import { swimming, waterLevel } from "../shared/baguio/water.js"
import { trailDistance } from "../shared/geography.js"
import { nearbyStructures } from "../shared/passages.js"
import { worldPoint } from "../shared/plots.js"
import { fieldCorners } from "../shared/province/adornments.js"
import { fieldAt, fieldRoadMargin, isRice, paddies } from "../shared/province/crops.js"
import { ruralRoad } from "../shared/province/roads.js"
import { terraceAt } from "../shared/province/terraces.js"
import { powerLines, serviceLines, sluices, utilityClearance } from "../shared/province/utilities.js"
import { elevation, paddyLevel } from "../shared/terrain.js"

test("each shallow, level rice bed has a raised bank and clears trails and farm roads", () => {
  let flat = 0, stepped = 0
  for (const field of paddies) {
    assert.equal(fieldAt(field.x, field.z)?.field, field)
    if (!isRice(field.crop)) {
      assert.equal(paddyLevel(field.x, field.z), undefined)
      continue
    }
    const levels = new Set<number>()
    let bankHeight = 0
    for (let i = -12; i <= 12; i++)
      for (let j = -12; j <= 12; j++) {
        const x = field.x + i * 3.5, z = field.z + j * 3.5
        const cut = terraceAt(x, z)
        if (cut?.field !== field) continue
        if (cut.gap >= 1.53 && cut.gap < 2.08) {
          // A furrow can meet the sloping bank but must never breach it.
          const height = elevation(x, z) - cut.level
          assert.ok(height > 0, "Submerged bank at " + [x, z])
          bankHeight = Math.max(bankHeight, height)
        }
        if (cut.gap < 2.8 || cut.mud >= cut.level) continue
        assert.ok(cut.level - cut.mud < 0.26)
        const level = Math.round(cut.level * 100)
        if (levels.has(level)) continue
        levels.add(level)
        const y = elevation(x, z)
        assert.ok(Math.abs(y - cut.mud) < 0.0001)
        assert.equal(waterLevel(x, z), cut.level)
        assert.equal(swimming(x, z, y), false)
        assert.ok(ruralRoad(x, z).gap > fieldRoadMargin)
        assert.ok(trailDistance(x, z) > 1.8)
      }
    assert.ok(bankHeight > 0.11, "No raised bank at " + [field.x, field.z])
    assert.ok(levels.size, "No wet bed at " + [field.x, field.z])
    if (levels.size === 1) flat++
    else stepped++
  }
  assert.ok(flat > 10 && stepped > 10)
})

test("standing water has no rice on fallow plots and planted rows share its flat mud bed", () => {
  for (const fallow of [true, false]) {
    const field = paddies.find((p) => {
      const cut = terraceAt(p.x, p.z)
      return p.fallow === fallow && cut && cut.gap > 8 && Math.abs(cut.across) > 4 && utilityClearance(p.x, p.z) > 3
    })
    assert.ok(field)
    const { x, z } = field
    const water = waterLevel(x, z)
    for (const dx of [-0.5, 0, 0.5]) {
      assert.equal(waterLevel(x + dx, z), water)
      assert.ok(Math.abs(water - elevation(x + dx, z) - 0.12) < 0.001)
    }
    let shoots = 0
    plantRows(new PaintedGeometry(), elevation, x, z, 1.2, "near", () => shoots++, () => {})
    assert.equal(shoots > 0, !fallow)
  }
  for (const p of fieldCorners) {
    if (p.kind === "rice stack") assert.ok(waterLevel(p.x, p.z) < p.y)
  }
})

test("visible terrace water uses the gameplay waterline on both terrain grids", () => {
  const gate = sluices[0]
  const tile = { x: Math.floor(gate.x / 20) * 20, z: Math.floor(gate.z / 20) * 20, size: 20, stitch: 0 }
  for (const software of [false, true]) {
    const { ground, water } = terrainGeometry(tile, terrainResolution(software))
    let wet = 0
    for (let i = 0; i < water.positions.length; i += 3) {
      const k = (i / 3) * 4
      if (water.colors[k + 1] >= 0) continue
      const x = water.positions[i], y = water.positions[i + 1], z = water.positions[i + 2]
      assert.equal(waterLevel(x, z), y)
      assert.ok(Math.abs(ground.positions[i + 1] - y - water.colors[k + 3]) < 0.0001)
      if (water.colors[k + 3] < 0) wet++
    }
    assert.ok(wet > 40)
  }
})

test("sluices sit in deeper irrigation furrows and power poles stay on their banks", () => {
  assert.ok(sluices.length > 10 && serviceLines.length > 5)
  for (const gate of sluices) {
    for (const offset of [-2.6, 0, 2.6]) {
      const p = worldPoint(gate, offset, 0)
      assert.equal(waterLevel(p.x, p.z), gate.y)
      assert.ok(elevation(p.x, p.z) < gate.y - 0.18)
    }
    assert.ok(nearbyStructures(gate.x, gate.z).some((s) => s.x === gate.x && s.z === gate.z))
  }
  for (const { pole, source } of serviceLines) {
    assert.ok(Math.hypot(source.x - pole.x, source.z - pole.z) < 79)
    assert.ok(Math.cos(pole.angle - source.angle) >= 0, "Service wires cross on the way to the gate")
    assert.equal(pole.y, elevation(pole.x, pole.z))
    assert.ok(waterLevel(pole.x, pole.z) < pole.y)
    assert.ok(ruralRoad(pole.x, pole.z).gap > fieldRoadMargin)
  }
})

test("lattice tower footings are solid and all seven conductors clear the valley floor", () => {
  assert.ok(powerLines.length >= 2)
  for (const tower of powerLines.flat()) {
    assert.ok(terraceAt(tower.x, tower.z), "Tower outside the paddies at " + [tower.x, tower.z])
    assert.equal(tower.feet.length, 4)
    for (const foot of tower.feet) {
      const p = worldPoint(tower, foot.u, foot.v)
      assert.equal(foot.ground, elevation(p.x, p.z))
      assert.ok(tower.y - foot.ground >= 0.51 && tower.y - foot.ground < 1.25)
      assert.ok(nearbyStructures(p.x, p.z).some((s) => s.x === p.x && s.z === p.z && s.y > foot.ground + 3))
      assert.ok(ruralRoad(p.x, p.z).gap > 5 && trailDistance(p.x, p.z) > 4)
    }
  }
  const spans = transmission.filter((s) => s.name === "Ambuklaw conductors")
  assert.equal(spans.length, powerLines.flat().length - powerLines.length)
  for (const span of spans) {
    const g = span.model(2)
    const perWire = g.positions.length / 7
    assert.ok(Number.isInteger(perWire) && perWire > 0)
    // One vertex per tube section covers the sag and both changes of slope.
    for (let i = 0; i < g.positions.length; i += 18) {
      const y = span.y + g.positions[i + 1]
      const bed = elevation(span.x + g.positions[i], span.z + g.positions[i + 2])
      assert.ok(y > bed + 7, "Wire at " + [span.x, span.z])
    }
  }
})
