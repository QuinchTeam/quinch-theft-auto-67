import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { Scene } from "@babylonjs/core/scene.js"
import { groundSampler, terrainResolution } from "../client/src/world/terrain/grid.js"
import { createGroundCover } from "../client/src/world/vegetation/grass/cover.js"
import { grassSite } from "../client/src/world/vegetation/grass/lawns.js"
import { coverForms, coverPatch, tuftPatch, tuftSize } from "../client/src/world/vegetation/grass/litter.js"
import { stampRoots } from "../client/src/world/vegetation/grass/shade.js"
import { thicketPatch, thicketSites, thicketSize } from "../client/src/world/vegetation/grass/thickets.js"
import { treeGeometry } from "../client/src/world/vegetation/trees/foliage.js"
import { stampTreeShadows } from "../client/src/world/vegetation/trees/shade.js"
import { regionalDesigns } from "../client/src/world/vegetation/trees/sites.js"
import { species, woodland } from "../client/src/world/vegetation/trees/species.js"
import { auditGroundCover } from "../scripts/assets/cover.js"
import { auditThickets } from "../scripts/assets/thickets.js"
import { campDrive, roadCut } from "../shared/bgc/roads.js"
import { ARCH, OGRE_CLEARING, archPiers, trailDistance } from "../shared/geography.js"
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
    const { matrices } = tuftPatch(sample.x, sample.z, () => 15, false).grass
    for (let i = 0; i < matrices.length; i += 16) assert.ok(!fieldAt(matrices[i + 12], matrices[i + 14]))
    for (const {
      root: [x, , z],
    } of thicketSites(sample.x, sample.z, false))
      assert.ok(!fieldAt(x, z) || ruralRoad(x, z).gap <= fieldRoadMargin)
  }
})

test("layered thickets fit their triangle budgets and keep leaf, petal and wind data", () => {
  assert.deepEqual(auditThickets(), { designs: 4, meshes: 12 })
})

test("short grass fills open ground with repeatable fans rooted on the slope", () => {
  const fan = coverForms.grass()
  const tips = fan.colors.filter((value, index) => index % 4 === 3 && value === 1).length
  assert.ok(tips >= 16 && fan.indices.length / 3 <= 24)
  for (let i = 0; i < fan.colors.length; i += 4) {
    const green = fan.colors[i + 1]
    if (fan.colors[i + 3] === 0) assert.ok(green < 0.25, "dark grass roots")
    if (fan.colors[i + 3] === 1) assert.ok(green > 0.6, "sunlit grass tips")
  }
  const height = (x: number, z: number) => 22 + (x - 105) * 0.23 + (z - 110) * 0.11
  for (const software of [false, true]) {
    const patch = tuftPatch(102.5, 112.5, height, software).grass
    assert.deepEqual(patch, tuftPatch(102.5, 112.5, height, software).grass)
    const { matrices: m, colors } = patch
    const density = (m.length / 16) * tips / (tuftSize * tuftSize)
    assert.ok(density >= (software ? 100 : 180), "blades per square metre: " + density)
    assert.equal(m.length, 4 * colors.length)
    const occupied = new Set<number>()
    for (let i = 0; i < m.length; i += 16) {
      const x = m[i + 12], z = m[i + 14]
      occupied.add(Math.floor(x * 2) * 1000 + Math.floor(z * 2))
      assert.equal(m[i + 13], height(x, z))
      for (const axis of [i, i + 8])
        assert.ok(Math.abs(m[axis + 1] - 0.23 * m[axis] - 0.11 * m[axis + 2]) < 1e-8)
    }
    assert.ok(occupied.size >= 0.95 * (2 * tuftSize) ** 2, "fill the gaps between tufts")
    assert.equal(tuftPatch(102.5, 112.5, (x) => 22 + 2 * (x - 105), software).grass.matrices.length, 0)
  }
})

test("overlapping tufts shade their roots on a fixed world grid, with lighter shade on clipped grass", () => {
  const pixels = new Uint8ClampedArray(64 * 64)
  const root = (height: number) => [1, 0, 0, 0, 0, height, 0, 0, 0, 0, 1, 0, 105, 26, 110, 1]
  const sample = 31 * 64 + 31
  stampRoots(pixels, root(1), 105, 110)
  const wild = pixels[sample]
  assert.ok(wild > 0)
  assert.equal(pixels.filter(Boolean).length, 4)
  const shifted = new Uint8ClampedArray(pixels.length)
  stampRoots(shifted, root(1), 106, 110)
  assert.equal(shifted[sample - 2], wild, "the same root after moving one metre")
  stampRoots(shifted, root(0.35), 105, 110)
  assert.ok(shifted[sample] > 0 && shifted[sample] < wild)
  for (let i = 0; i < 10; i++) stampRoots(pixels, root(1), 105, 110)
  assert.equal(pixels[sample], 255, "overlap clamps without wrapping")
  stampRoots(pixels, root(1), 125, 110)
  assert.equal(pixels.filter(Boolean).length, 4, "off-grid roots cannot shade the next row")
})

test("the short grass fills the Camp Drive verge up to the painted shoulder", () => {
  for (const software of [false, true]) {
    const { matrices } = tuftPatch(34, -42, () => 23, software).grass
    let closest = Infinity
    for (let i = 0; i < matrices.length; i += 16) {
      const { distance } = roadCut(matrices[i + 12], matrices[i + 14], campDrive)
      closest = Math.min(closest, distance - campDrive.width / 2 - campDrive.walk)
    }
    assert.ok(closest > 0 && closest < 0.6, "metres from the shoulder: " + closest)
  }
})

test("low grass reaches pastures, lawns and islands but respects roads, chalk, piers and water", () => {
  const roots = (x: number, z: number) => {
    const ground = groundSampler(x, z, tuftSize / 2 + 1, terrainResolution(false))
    return tuftPatch(x, z, ground, false).grass.matrices
  }
  for (const [x, z] of [
    [OGRE_CLEARING.x, OGRE_CLEARING.z], [1062, 1338], [1510, -1701], [-666, 342],
    [ARCH.x - 7, ARCH.z + 11], [-295, -34], [1055, -45],
  ]) {
    const m = roots(x, z)
    assert.ok(m.length > 0, "missing grass at " + [x, z])
    for (let i = 0; i < m.length; i += 16) {
      const u = m[i + 12], v = m[i + 14]
      assert.notEqual(grassSite(u, v), false)
      assert.ok(trailDistance(u, v) > 0.2 && !fieldAt(u, v))
      for (const pier of archPiers) assert.ok(Math.hypot(u - pier.x, v - pier.z) > pier.radius)
      if (x === 1055) {
        assert.equal(grassSite(u, v), "pitch")
        assert.ok(m[i + 5] < 0.5, "keep sports grass clipped")
      }
    }
  }
  for (const [x, z] of [
    [0, 0], [-535, -285], [-462, -238], [-295, -35], [956, 1320], [884, -43], [1136, -1178],
    [-753, 357], [-644, 299], [-1090, -546],
    [archPiers[0].x, archPiers[0].z],
  ]) assert.equal(roots(x, z).length, 0, "unexpected grass at " + [x, z])
})

test("weeds and litter follow the bank and stay off roads, pitches, water and fields", () => {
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
      const camp = { x: 5, y: 26, z: -5 }
      for (let i = 0; i < 45; i++) cover.update(camp, sample)
      assert.ok(surveys < previous)
      previous = surveys
      cover.update(camp, sample)
      assert.equal(surveys, previous)
      assert.equal(scene.meshes.length, 4)
      assert.ok(scene.meshes.every((mesh) => mesh.hasThinInstances && mesh.isEnabled()))
      const grass = scene.getMeshByName("ground cover grass") as Mesh
      const meadow = { x: 105, y: 26, z: 110 }
      for (let i = 0; i < 45; i++) cover.update(meadow, sample)
      assert.ok(grass.thinInstanceCount >= (software ? 400 : 2000))
      assert.ok(grass.thinInstanceCount <= (software ? 600 : 2500))
      assert.equal(cover.shade.texture.getSize().width, 64)
      assert.equal(cover.shade.area.z, software ? 7 : 12)
      for (const matrix of grass.thinInstanceGetWorldMatrices()) {
        const { x, z } = matrix.getTranslation()
        assert.ok(Math.hypot(x - 105, z - 110) <= (software ? 7 : 12) + 0.5)
      }
      const settled = surveys, count = grass.thinInstanceCount
      cover.update({ ...meadow, y: 50 }, sample)
      assert.ok(!grass.isEnabled() && !grass.hasThinInstances)
      cover.update(meadow, sample)
      assert.equal(grass.thinInstanceCount, count)
      assert.equal(surveys, settled, "height changes reuse the surveyed roots")
      cover.update({ x: -2000, y: 0, z: 2000 }, sample)
      assert.ok(scene.meshes.every((mesh) => !mesh.hasThinInstances && !mesh.isEnabled()))
      assert.equal(cover.shade.area.z, 0, "clear the last grass shadow at sea")
      scene.dispose()
    }
  } finally {
    engine.dispose()
  }
})
