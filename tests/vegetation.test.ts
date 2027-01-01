import assert from "node:assert/strict"
import { test } from "node:test"
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { Scene } from "@babylonjs/core/scene.js"
import { groundSampler, terrainResolution } from "../client/src/world/terrain/grid.js"
import { createGroundCover } from "../client/src/world/vegetation/grass/cover.js"
import { grassSite } from "../client/src/world/vegetation/grass/lawns.js"
import { coverForms, coverPatch, cropPatch, scrubPatch, tuftPatch, tuftSize } from "../client/src/world/vegetation/grass/litter.js"
import { farRows } from "../client/src/world/vegetation/grass/rows.js"
import { stampRoots } from "../client/src/world/vegetation/grass/shade.js"
import { thicketPatch, thicketSite, thicketSites, thicketSize } from "../client/src/world/vegetation/grass/thickets.js"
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

test("pine middle crowns keep layered, darker lower boughs for the distant atlas", () => {
  const type = species.findIndex((tree) => tree.name === "pine")
  assert.ok(type >= 0, "pine species exists")
  const pine = treeGeometry(type, "middle")
  const height = species[type].height
  const band = (low: number, high: number) => {
    let green = 0, count = 0
    for (let i = 0; i < pine.positions.length / 3; i++) {
      const y = pine.positions[i * 3 + 1], tag = pine.colors[i * 4 + 3]
      if (y < low * height || y > high * height || tag <= 0 || tag > 1) continue
      green += pine.colors[i * 4 + 1]
      count++
    }
    return { green: green / count, count }
  }
  const lower = band(0.46, 0.67), upper = band(0.72, 0.94)
  assert.ok(lower.count > 100 && upper.count > 100)
  assert.ok(lower.green < upper.green, "upper shoots carry more sage light than lower scallops")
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

test("one-sided ink covers a minority of blades and never crosses the loose litter", () => {
  for (const [name, builder] of Object.entries(coverForms)) {
    const g = builder()
    const marker = name === "crop" ? 2 : name === "grass" || name === "sward" ? 1 : 0
    assert.equal(g.uvs.length * 3, g.positions.length * 2)
    let blades = 0, inked = 0
    for (let i = 0; i < g.uvs.length; i += 2) {
      const side = g.uvs[i], style = g.uvs[i + 1]
      assert.equal(Math.abs(style), marker)
      if (!marker) continue
      const bend = g.colors[i * 2 + 3]
      assert.ok(Math.abs(Math.abs(side) + bend - 1) < 1e-6, "the margin follows the taper")
      if (bend !== 1) continue
      blades++
      if (style > 0) inked++
    }
    if (marker) assert.ok(inked > 0 && inked * 3 < blades)
  }
})

test("short grass reads as three compact rooted paint clumps", () => {
  const fan = coverForms.grass()
  const points: number[][] = []
  for (let i = 0; i < fan.positions.length; i += 3)
    if (Math.abs(fan.positions[i + 1] + 0.023) < 1e-6) points.push(fan.positions.slice(i, i + 3))
  const roots = Array.from({ length: 18 }, (_, i) => {
    const x = (points[i * 2][0] + points[i * 2 + 1][0]) / 2
    const z = (points[i * 2][2] + points[i * 2 + 1][2]) / 2
    return { radius: Math.hypot(x, z), angle: (Math.atan2(z, x) + Math.PI * 2) % (Math.PI * 2) }
  })
  assert.ok(Math.max(...roots.map(({ radius }) => radius)) < 0.09, "blades stay gathered around their roots")
  for (let clump = 0; clump < 3; clump++) {
    const center = 0.24 + clump * (Math.PI * 2 / 3)
    assert.ok(roots.filter(({ angle }) => Math.abs(Math.atan2(Math.sin(angle - center), Math.cos(angle - center))) < 0.5).length >= 5)
  }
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

test("distant tufts keep the number of near ones, twice as wide each ring, and stop at edges", () => {
  const flat = () => 26
  const curved = (x: number) => 22 + 0.004 * (x - 105) ** 2
  const steep = (x: number) => 22 + 0.6 * (x - 105)
  const spread = (m: number[]) => m.reduce((sum, _, i) => (i % 16 ? sum : sum + Math.hypot(m[i], m[i + 2])), 0) / (m.length / 16)
  const near = tuftPatch(105, 115, flat, false).grass.matrices
  assert.ok(tuftPatch(105, 115, steep, false).grass.matrices.length > 0)
  for (const level of [1, 2, 3]) {
    const scale = 2 ** level
    const { matrices: m, colors } = tuftPatch(105, 115, curved, false, level).grass
    assert.equal(m.length, near.length)
    assert.ok(Math.abs(spread(m) / spread(near) / scale - 1) < 0.1, "tuft width on ring " + level)
    for (let i = 0; i < m.length; i += 16) {
      // Slope plus curve puts the whole width of a tuft on the ground.
      const reach = 0.27 * m[i], away = 0.27 * m[i + 2]
      const foot = m[i + 13] + 0.27 * m[i + 1] + m[i + 3] * reach ** 2 + m[i + 11] * away ** 2
      assert.ok(Math.abs(foot - curved(m[i + 12] + reach)) < 1e-6)
    }
    for (let i = 3; i < colors.length; i += 4) assert.ok(-colors[i] > 0.5 * scale && -colors[i] <= scale)
    assert.equal(tuftPatch(105, 115, steep, false, level).grass.matrices.length, 0, "no wide blades on a rock face")
    const verge = tuftPatch(34, -42, flat, false, level).grass.matrices
    assert.ok(verge.length > 0)
    for (let i = 0; i < verge.length; i += 16) {
      const { distance } = roadCut(verge[i + 12], verge[i + 14], campDrive)
      const gap = distance - campDrive.width / 2 - campDrive.walk
      assert.ok(gap > 0 && gap + 0.1 * scale > 0.27 * Math.hypot(verge[i], verge[i + 2]), "trim blades beside the road")
    }
  }
})

test("distant brush and crops cover as much ground as the near plants they replace, on the same sites", () => {
  const flat = () => 26
  // Sum the footprints over the same 480 m square at every scale.
  const square = (size: number, visit: (x: number, z: number) => void) => {
    for (let x = -560 + size / 2; x < -80; x += size) for (let z = -400 + size / 2; z < 80; z += size) visit(x, z)
  }
  let near = 0, rows = 0
  square(thicketSize, (x, z) => { for (const { size } of thicketSites(x, z, false, () => flat)) near += size ** 2 })
  square(20, (x, z) => farRows(x, z, 10, 1, (_x, _z, _field, width) => { rows += width ** 2 }))
  for (const scale of [2, 4, 8]) {
    let brush = 0, crops = 0
    square(thicketSize * scale, (x, z) => {
      const { matrices: m, colors } = scrubPatch(x, z, flat, scale, 15).scrub
      assert.equal(m.length, 4 * colors.length)
      for (let i = 0; i < m.length; i += 16) {
        const u = m[i + 12], v = m[i + 14], width = Math.hypot(m[i], m[i + 2])
        assert.ok(thicketSite(u, v, 0), "brush only where a near plant can root")
        // A stand wider than one plant needs clear ground on every side.
        const fits = (spread: number) => [-spread, spread].every((a) => thicketSite(u + a, v, 0) && thicketSite(u, v + a, 0))
        assert.ok(width < 1.5 || [2, 4, 8].some((spread) => width >= 0.56 * spread && width < 1.5 * spread && fits(spread)))
        brush += width ** 2
      }
    })
    square(20 * scale, (x, z) => {
      const { matrices: m } = cropPatch(x, z, flat, scale, 15).crop
      for (let i = 0; i < m.length; i += 16) {
        const hit = fieldAt(m[i + 12], m[i + 14])
        assert.ok(hit && hit.gap >= 1.04 && !hit.field.fallow)
        assert.ok(Math.abs(m[i] * hit.field.cos + m[i + 2] * hit.field.sin) < 1e-9, "rows keep their direction")
        crops += Math.hypot(m[i], m[i + 2]) ** 2
      }
    })
    assert.ok(brush > 0.55 * near && brush < 1.2 * near, `brush at ${scale}: ${brush / near}`)
    assert.ok(crops > 0.65 * rows && crops < 1.1 * rows, `crops at ${scale}: ${crops / rows}`)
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

test("ground cover reuses one batch per form and ring, and streams a shorter radius on software", () => {
  assert.equal(auditGroundCover(), 7)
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
      // A busy machine can miss the slice of time in a single frame.
      const settle = (at: typeof camp) => {
        for (let quiet = 0; quiet < 20; ) {
          const last = surveys
          cover.update(at, sample)
          quiet = surveys > last ? 0 : quiet + 1
        }
      }
      settle(camp)
      assert.ok(surveys < previous)
      previous = surveys
      cover.update(camp, sample)
      assert.equal(surveys, previous)
      assert.equal(scene.meshes.length, software ? 4 : 14)
      // No field reaches the first ring of crops around the camp.
      const bare = scene.meshes.filter((mesh) => !mesh.hasThinInstances || !mesh.isEnabled())
      assert.deepEqual(bare.map((mesh) => mesh.name), software ? [] : ["ground cover crop"])
      const grass = scene.getMeshByName("ground cover grass") as Mesh
      const meadow = { x: 105, y: 26, z: 110 }
      settle(meadow)
      assert.ok(grass.thinInstanceCount >= (software ? 400 : 2000))
      assert.ok(grass.thinInstanceCount <= (software ? 600 : 2500))
      assert.equal(cover.shade.texture.getSize().width, 64)
      assert.equal(cover.shade.area.z, software ? 7 : 12)
      for (const matrix of grass.thinInstanceGetWorldMatrices()) {
        const { x, z } = matrix.getTranslation()
        assert.ok(Math.hypot(x - 105, z - 110) <= (software ? 7 : 12) + 0.5)
      }
      // Every ring out covers twice the distance with a similar batch.
      scene.meshes.filter((mesh) => mesh.name === "ground cover sward").forEach((mesh, i) => {
        const ring = mesh as Mesh, range = 24 * 2 ** i
        assert.ok(ring.thinInstanceCount > 1500 && ring.thinInstanceCount < 3200, "tufts to " + range + " m: " + ring.thinInstanceCount)
        const away = ring.thinInstanceGetWorldMatrices().map((m) => Math.hypot(m.getTranslation().x - 105, m.getTranslation().z - 110))
        assert.ok(Math.max(...away) > 0.9 * range && Math.max(...away) <= 1.05 * range)
      })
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

test("turning or scoping keeps all visible roots with one draw per ring and no resurvey", (t) => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const cover = createGroundCover(scene, false)
    const ring = scene.meshes.filter((mesh) => mesh.name === "ground cover sward").at(-1) as Mesh
    const buffers = t.mock.method(ring, "thinInstanceSetBuffer")
    t.mock.method(performance, "now", () => 0)
    const at = { x: 105, y: 26, z: 110 }
    const sample = () => () => 26
    cover.update(at, sample)
    const data = buffers.mock.calls.find((call) => call.arguments[0] === "matrix")!.arguments[1]!
    const roots = () => Array.from({ length: ring.thinInstanceCount }, (_, i) => Vector3.FromArray(data, i * 16 + 12))
    const all = roots()
    assert.ok(all.length > 1500)
    const camera = new FreeCamera("meadow", new Vector3(105, 28, 110), scene)
    const uploads = t.mock.method(ring, "thinInstanceBufferUpdated")
    function look(angle: number, fov = 0.81) {
      camera.fov = fov
      camera.setTarget(new Vector3(105 + Math.sin(angle) * 100, 26, 110 + Math.cos(angle) * 100))
      scene.updateTransformMatrix(true)
      scene.onBeforeCameraRenderObservable.notifyObservers(camera)
      const submitted = new Set(roots().map((root) => root.toString()))
      const inside = all.filter((p) => scene.frustumPlanes.every((plane) => plane.dotCoordinate(p) >= 0))
      assert.ok(inside.length > 0)
      for (const p of inside) assert.ok(submitted.has(p.toString()), "missing root " + p.toString())
      assert.ok(submitted.size < all.length * 0.65, "skip roots well behind the camera")
      return submitted.size
    }
    look(0)
    look(0.01)
    assert.equal(uploads.mock.callCount(), 1, "small turn reuses padded batch")
    const wide = look(Math.PI)
    assert.equal(uploads.mock.callCount(), 2, "turn around in place")
    assert.ok(look(Math.PI, 0.13) < wide, "narrow the field for a scope")
    look(Math.PI, 1.15)
    assert.equal(uploads.mock.callCount(), 4)
    scene.dispose()
  } finally {
    engine.dispose()
  }
})
