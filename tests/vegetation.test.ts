import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { groundSampler, terrainResolution } from "../client/src/world/terrain/grid.js"
import { createGroundCover } from "../client/src/world/vegetation/grass/cover.js"
import { coverPatch } from "../client/src/world/vegetation/grass/litter.js"
import { thicketPatch, thicketSites, thicketSize } from "../client/src/world/vegetation/grass/thickets.js"
import { treeGeometry } from "../client/src/world/vegetation/trees/foliage.js"
import { stampTreeShadows } from "../client/src/world/vegetation/trees/shade.js"
import { regionalDesigns } from "../client/src/world/vegetation/trees/sites.js"
import { species, woodland } from "../client/src/world/vegetation/trees/species.js"
import { auditGroundCover } from "../scripts/assets/cover.js"
import { auditThickets } from "../scripts/assets/thickets.js"
import { fieldAt, fieldRoadMargin, paddies } from "../shared/province/crops.js"
import { ruralRoad } from "../shared/province/roads.js"
import { nearby, trees } from "../shared/terrain.js"

test("wide crowns overlap neighbouring trees and shade their lower interiors across detail levels", () => {
  const sites = new Map(trees.map((tree, i) => [tree, woodland[i]]))
  const overlap = woodland.filter((a) =>
    nearby(a.x, a.z).trees.some((tree) => {
      const b = sites.get(tree)!
      return a !== b && Math.hypot(b.x - a.x, b.z - a.z) < a.radius + b.radius
    }),
  )
  assert.ok(overlap.length > woodland.length / 2)

  for (const level of ["near", "light", "middle"] as const) {
    const { colors, positions } = treeGeometry(0, level)
    const { height, radius } = species[0]
    let core = 0,
      rim = 0,
      inside = 0,
      outside = 0
    for (let i = 0; i < positions.length / 3; i++) {
      const tag = colors[i * 4 + 3]
      if (tag <= 0 || tag > 1 || positions[3 * i + 1] > height * 0.72) continue
      const reach = Math.hypot(positions[3 * i], positions[3 * i + 2])
      if (reach < radius * 0.4) {
        inside++
        core += colors[i * 4 + 1]
      } else if (reach > radius * 0.85) {
        outside++
        rim += colors[i * 4 + 1]
      }
    }
    assert.ok(inside > 300 && outside > 300, level + " needs leaves in both tiers")
    assert.ok(core / inside < (rim / outside) * 0.7, level + " needs a dark interior")
  }
})

test("each outdoor tree casts a continuous trunk and at most one crown shadow", () => {
  let stems = woodland.length,
    crowns = woodland.length
  for (const { group, name, sites } of regionalDesigns) {
    if (group === "Indoor") continue
    stems += sites.length
    if (name !== "fallen") crowns += sites.filter((site) => !site.bare).length
  }
  let narrow = 0,
    broad = 0
  stampTreeShadows((x, z, radius, strength, dx, dz) => {
    assert.ok([x, z, radius, strength, dx, dz].every(Number.isFinite))
    if (radius < 2) {
      assert.ok(Math.hypot(dx, dz) > 0)
      narrow++
    } else broad++
  })
  assert.deepEqual([narrow, broad], [stems, crowns])
})

test("roadside plants root in the bank while their leaves can spill over the asphalt", () => {
  for (const software of [false, true]) {
    const x = -310,
      z = -30
    const plants = thicketSites(x, z, software)
    const ground = groundSampler(x, z, thicketSize / 2 + 1, terrainResolution(software))
    assert.ok(plants.length > 65)
    for (const {
      root: [u, y, v],
    } of plants) {
      assert.ok(ruralRoad(u, v).gap >= 0.12)
      assert.ok(Math.abs(ground(u, v) - y - 0.078) < 1e-6)
    }
    const { positions } = thicketPatch(x, z, software ? "light" : "near", software)
    let gap = Infinity
    for (let i = 0; i < positions.length; i += 3)
      gap = Math.min(gap, ruralRoad(positions[i], positions[i + 2]).gap)
    assert.ok(gap < 0 && gap > -1)
  }
})

test("scrub stays off sports fields, clipped city turf and cultivated or fallow paddies", () => {
  for (const [x, z] of [
    [1050, -50],
    [610, 1370],
  ])
    assert.deepEqual(thicketSites(x, z, false), [])
  for (const fallow of [false, true]) {
    const sample = paddies.find((p) => p.fallow === fallow && ruralRoad(p.x, p.z).gap > 12)
    assert.ok(sample)
    for (const {
      root: [x, , z],
    } of thicketSites(sample.x, sample.z, false))
      assert.ok(!fieldAt(x, z) || ruralRoad(x, z).gap <= fieldRoadMargin)
  }
})

test("layered thickets fit their triangle budgets and keep leaf, petal and wind data", () => {
  assert.deepEqual(auditThickets(), { designs: 4, meshes: 12 })
})

test("ground cover follows the bank without planting the road, pitch, water or field", () => {
  const height = (x: number, z: number) => 12 + (x + 295) * 0.23 + (z + 35) * 0.11
  const patch = coverPatch(-295, -35, height)
  assert.deepEqual(patch, coverPatch(-295, -35, height))
  for (const { matrices: m, colors } of Object.values(patch)) {
    assert.ok(m.length && m.length === 4 * colors.length)
    for (let i = 0; i < m.length; i += 16) {
      const x = m[i + 12],
        z = m[i + 14]
      assert.ok(ruralRoad(x, z).gap > 0.4 && !fieldAt(x, z))
      assert.equal(m[i + 13], height(x, z))
      for (const axis of [i, i + 8])
        assert.ok(Math.abs(m[axis + 1] - 0.23 * m[axis] - 0.11 * m[axis + 2]) < 1e-8)
    }
  }
  for (const [x, z] of [
    [1055, -45],
    [-535, -285],
    [-2000, 2000],
  ])
    for (const group of Object.values(coverPatch(x, z, () => 15))) assert.equal(group.matrices.length, 0)
})

test("ground cover reuses four hardware batches and streams a shorter radius on software", () => {
  assert.equal(auditGroundCover(), 4)
  const engine = new NullEngine()
  let previous = Infinity
  try {
    for (const software of [false, true]) {
      const scene = new Scene(engine)
      const cover = createGroundCover(scene, software)
      let surveys = 0
      const sample = () => {
        surveys++
        return () => 26
      }
      for (let i = 0; i < 45; i++) cover.update(5, -5, sample)
      assert.ok(surveys < previous)
      previous = surveys
      cover.update(5, -5, sample)
      assert.equal(surveys, previous)
      assert.equal(scene.meshes.length, 4)
      assert.ok(scene.meshes.every((mesh) => mesh.hasThinInstances && mesh.isEnabled()))
      cover.update(-2000, 2000, sample)
      assert.ok(scene.meshes.every((mesh) => !mesh.hasThinInstances && !mesh.isEnabled()))
      scene.dispose()
    }
  } finally {
    engine.dispose()
  }
})
