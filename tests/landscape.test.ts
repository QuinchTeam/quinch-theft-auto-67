import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import { Scene } from "@babylonjs/core/scene.js"
import { blossom, foliage } from "../client/src/rendering/frame.js"
import { Geometry } from "../client/src/rendering/geometry.js"
import { pixelGrain } from "../client/src/rendering/pixels.js"
import { gardenFeatures } from "../client/src/world/districts/baguio/gardens.js"
import { streetFeatures } from "../client/src/world/districts/baguio/street.js"
import { streetModels } from "../client/src/world/infrastructure/bgc-streets.js"
import { sceneryGeometry, scenerySites, streamScenery } from "../client/src/world/landmarks.js"
import {
  createTerrainGrid,
  groundSampler,
  terrainGeometry,
  terrainResolution,
  terrainTiles,
} from "../client/src/world/terrain/grid.js"
import { sceneryMaterial } from "../client/src/world/terrain/material.js"
import { surveyTile, type Survey, type Tile } from "../client/src/world/terrain/survey.js"
import { finish } from "../client/src/world/terrain/scenery.js"
import { waterGardens } from "../client/src/world/vegetation/flowers/water-lilies.js"
import { meadowPatch } from "../client/src/world/vegetation/grass/clumps.js"
import { cityTurf } from "../client/src/world/vegetation/grass/lawns.js"
import { createMeadow } from "../client/src/world/vegetation/grass/meadow.js"
import { auditGarden, auditLandscape, auditScenerySite } from "../scripts/assets/landscape.js"
import { checkPaint } from "../scripts/assets/mesh.js"
import { citySolids } from "../shared/baguio/city.js"
import { lake, lakeBed } from "../shared/baguio/lake.js"
import { along, lanes } from "../shared/baguio/roads.js"
import { metroSolids } from "../shared/bgc/city.js"
import { metroLanes, promenade } from "../shared/bgc/roads.js"
import { eastEnd, riverLinks, sideWidth, westEnd } from "../shared/metro/crossings.js"
import { canalCentre, canalWidth } from "../shared/metro/estero.js"
import { manilaBounds, manilaLanes } from "../shared/metro/roads.js"
import { places } from "../shared/places.js"
import { villageClearance } from "../shared/village.js"
import { basins, springBed, springRocks, steppingStones } from "../shared/basins.js"
import { boulders, elevation, siteClearance } from "../shared/terrain.js"

const sites = scenerySites()
const rock = sites.find((site) => site.kind === "boulder")!
const shell = sites.find((site) => site.kind === "shell")!

test("the landscape audit measures all three tiers and every collision silhouette", () => {
  const counts = auditLandscape()
  assert.equal(counts.designs, 25)
  const terrainLevels = 6
  assert.equal(counts.variants, sites.length + 7 + 8 + terrainLevels)
  assert.equal(counts.meshes, sites.length * 3 + boulders.length + 7 * 3 + 22 + terrainLevels * 2)
})

test("garden audits reject solid placeholders and malformed tree blade coordinates", () => {
  function placeholder(finish: number) {
    auditGarden({
      name: "test hedge",
      levels: [[160, 1, 0]],
      build: (f) => f.oval([0, 0, 0], [1, 1, 1], 0x49743e, 5, finish),
    })
  }
  assert.throws(() => placeholder(foliage), /too few leaves/)
  assert.throws(() => placeholder(foliage + 1 / 32), /both margins/)
  assert.throws(() => placeholder(foliage + 0.38), /invalid blade coordinates/)
})

test("planted street batches retain folded blades when switching to middle detail", () => {
  for (const [sites, x, z, radius, near, middle] of [
    [gardenFeatures(), 747.7, -81.2, 1.35, 180, 30], // Orchidarium gate vine
    [streetFeatures(), 835.58, 93.48, 2.2, 90, 50], // Lakeside flower box
    [streetModels(), 609, 1368.57, 3.5, 300, 20], // Greenway hedge
  ] as const) {
    const site = [...sites].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]
    for (const detail of [2, 1] as const) {
      const g = new Geometry()
      if ("draw" in site) site.draw(g, detail)
      else site.build(g, detail)
      let leaves = 0,
        petals = 0
      // At a folded tip, side = 0 and the distance along the blade = 1.
      for (let i = 0; i < g.positions.length / 3; i++) {
        const kind = g.colors[i * 4 + 3] - 1 / 32
        if (kind !== foliage && kind !== blossom) continue
        if (Math.hypot(site.x + g.positions[i * 3] - x, site.z + g.positions[i * 3 + 2] - z) > radius)
          continue
        if (kind === foliage) leaves++
        else petals++
      }
      assert.ok(leaves >= (detail === 2 ? near : middle), site.name + " is missing leaves")
      if (detail === 2) assert.ok(petals >= 30, site.name + " is missing flowers")
    }
  }
})

test("Baguio and BGC grow lawns and clipped fields inside the forest exclusion at all grass levels", () => {
  for (const [x, z, habitat] of [
    [840, 101, "lawn"], // Lake promenade
    [1233, -350, "lawn"], // Roundabout island
    [800, -246, "pitch"], // Athletics track
    [1047, -49, "pitch"], // Football field
    [615, 1364, "lawn"], // Greenway
    [784, 1024, "lawn"], // Discovery Park
    [1065, 1335, "lawn"], // High Street garden
    [521, 1278, "pitch"], // Burgos Field
  ] as const) {
    assert.ok(siteClearance(x, z) < 0)
    assert.equal(cityTurf(x, z), habitat)
    const near = meadowPatch(x, z, "near")
    for (const g of [near, meadowPatch(x, z, "light"), meadowPatch(x, z, "middle")]) {
      assert.ok(g.indices.length > 0, "Missing grass at " + [x, z])
      assert.ok(
        g.uvs.some((v, i) => i % 2 === 1 && v === -2),
        "Missing mown blade tips",
      )
      assert.deepEqual(g.positions.slice(0, 9), near.positions.slice(0, 9))
    }
  }
})

test("a distant respawn has stitched walking detail on its first frame, even during another rebuild", () => {
  const engine = new NullEngine()
  try {
    for (const software of [true, false]) {
      const scene = new Scene(engine)
      const land = new Material("ground", scene),
        sea = new Material("ocean", scene)
      const n = terrainResolution(software)
      const update = createTerrainGrid(land, sea, n)
      update(-708, 1666)
      const initial = new Set(scene.meshes)
      // The old distant mesh used to raise a wall across Tinago Road
      // just past the camera's fine patch during this first frame.
      // Switch from Manila to the Baguio cliff, then back to the four
      // tiles meeting at camp before the full terrain swap can complete.
      for (const [x, z] of [
        [-926.5, 311.9],
        [557, -366],
        [0, 0],
      ]) {
        update(x, z)
        const edges = new Map<string, number>()
        const surface = groundSampler(x, z, 12, n)
        for (const mesh of scene.meshes) {
          if (!mesh.isEnabled() || mesh.material !== land || initial.has(mesh)) continue
          const p = mesh.getVerticesData("position")!
          const indices = mesh.getIndices()!
          const distance = (i: number) => Math.max(Math.abs(p[i] - x), Math.abs(p[i + 2] - z))
          const point = (i: number) => [p[i], p[i + 1], p[i + 2]].join(",")
          for (let i = 0; i < indices.length; i++) {
            const a = indices[i] * 3,
              b = indices[i % 3 === 2 ? i - 2 : i + 1] * 3
            const d = Math.max(distance(a), distance(b))
            if (d > 105) continue
            if (d <= 12) assert.ok(Math.abs(surface(p[a], p[a + 2]) - p[a + 1]) < 0.001)
            const size = d <= 18 ? 20 : d <= 52 ? 80 : 160
            assert.ok(Math.hypot(p[a] - p[b], p[a + 2] - p[b + 2]) <= (size * Math.SQRT2) / n + 0.001)
            const k = [point(a), point(b)].sort().join("/")
            edges.set(k, (edges.get(k) ?? 0) + 1)
          }
        }
        assert.ok(edges.size > 500)
        for (const [edge, count] of edges) assert.equal(count, 2, "Mismatched landing edge " + edge)
        update(x, z)
      }
      update(-708, 1666)
      assert.equal(scene.meshes.length, initial.size)
      for (const mesh of initial) assert.ok(mesh.isEnabled() && !mesh.isDisposed())
      scene.dispose()
    }
  } finally {
    engine.dispose()
  }
})

test("diagonal terrace banks and hillside cuts follow the survey without extra triangles", () => {
  const size = 40
  for (const [x, z] of [[-360, 360], [520, -400]]) {
    for (const software of [false, true]) {
      const n = terrainResolution(software)
      const { ground } = terrainGeometry({ x, z, size, stitch: 0 }, n)
      assert.equal(ground.indices.length, n * n * 6)
      const sample = groundSampler(x + size / 2, z + size / 2, size / 2, n, size)
      const height = (k: number) => ground.positions[k * 3 + 1]
      let error = 0, fixed = 0
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          // Each cell centre lies halfway along the shared diagonal.
          const u = x + (i + 0.5) * size / n, v = z + (j + 0.5) * size / n
          const k = 6 * (j * n + i), sw = j * (n + 1) + i
          const drawn = (height(ground.indices[k]) + height(ground.indices[k + 2])) / 2
          assert.ok(Math.abs(drawn - sample(u, v)) < 1e-5)
          const surveyed = elevation(u, v)
          error += (drawn - surveyed) ** 2
          fixed += ((height(sw) + height(sw + n + 2)) / 2 - surveyed) ** 2
        }
      assert.ok(error < fixed * 0.6)
    }
  }
})

test("every grass blade follows the actual triangles on a steep Baguio cut", () => {
  for (const software of [false, true]) {
    const n = terrainResolution(software)
    for (const size of [20, 40]) {
      const { ground } = terrainGeometry({ x: 520, z: -400, size, stitch: 0 }, n)
      const sample = groundSampler(520 + size / 2, -400 + size / 2, size / 2, n, size)
      // Verify interpolation against the centroid of each drawn triangle.
      for (let i = 0; i < ground.indices.length; i += 3) {
        const [a, b, c] = ground.indices.slice(i, i + 3).map((k) => k * 3)
        const p = ground.positions
        const mean = (j: number) => (p[a + j] + p[b + j] + p[c + j]) / 3
        assert.ok(Math.abs(sample(mean(0), mean(2)) - mean(1)) < 0.00001)
      }
    }
    // The wooded verge crosses a tile seam above Kennon's rock face.
    // The gentler dairy slope should retain its full lawn.
    for (const [x, z, min, max] of [
      [558, -366, 300, 900],
      [834, -354, 1600, 1760],
    ]) {
      const surface = groundSampler(x, z, 7, n)
      let blades = 0
      for (const level of [software ? "light" : "near", "middle"] as const) {
        const { positions: p } = meadowPatch(x, z, level, software)
        const stride = 3 * (level === "near" ? 6 : level === "light" ? 5 : 3)
        if (level === "middle") assert.equal(p.length / stride, blades)
        blades = p.length / stride
        assert.ok(blades >= min && blades <= max)
        for (let i = 0; i < p.length; i += stride) {
          const soil = surface((p[i] + p[i + 3]) / 2, (p[i + 2] + p[i + 5]) / 2)
          assert.ok(soil - p[i + 1] > 0.09 && soil - p[i + 1] < 0.11)
        }
      }
    }
  }
})

test("turf leaves city roads, solid footprints, water, portals and park paths clear", () => {
  for (const p of [...citySolids, ...metroSolids])
    if (p.bottom === -Infinity) assert.equal(cityTurf(p.x, p.z), false, "Grass inside " + [p.x, p.z])
  for (const lane of [...lanes, ...metroLanes]) {
    // High Street has two planted strips either side of its paved centre.
    const w = lane.route.width / 2
    for (const side of lane.route === promenade ? [0] : [-w, 0, w])
      for (let j = 0; j <= lane.length; j += 4) {
        const { x, z } = along(lane, j / lane.length, side)
        const surface = cityTurf(x, z)
        assert.ok(surface === false || (surface === undefined && siteClearance(x, z) <= 0), lane.route.name)
      }
  }
  for (const [x, z] of [
    [744, -45],
    [884, -43],
    [884, 137],
    [1112, -162],
    [1172, 1320],
    [1000, 1335],
    [636, 1375],
    [956, 1320],
    [1065, 1320],
  ]) {
    assert.equal(cityTurf(x, z), false)
    assert.equal(meadowPatch(x, z, "near").indices.length, 0)
  }
  for (const [x, z] of [
    [1047, -45],
    [1047, -37],
    [1034, -92],
  ])
    assert.equal(cityTurf(x, z), false, "Missing chalk line")
  assert.equal(cityTurf(1097.25, -159.75), false, "Pavilion Walk crossing beyond the kerb")
  for (const z of [-379, -369, -359])
    for (const x of [792, 902, 942])
      for (let i = 0; i < 6; i++)
        assert.equal(cityTurf(x + i * 5 + 1, z + 3), false, "Tilled soil must stay clear")
  assert.equal(cityTurf(30, -42), undefined)
})

test("Pantalan's three public gardens can grow grass outside the paths, raised beds and spring", () => {
  for (const [site, dx, dz] of [
    [places.garden, -11.5, -3.5],
    [places.spring, -17, -15],
    [places.plaza, -16.5, -15],
  ] as const) {
    const x = site.x + dx,
      z = site.z + dz
    assert.ok(villageClearance(x, z) < 0)
    assert.equal(cityTurf(x, z), "lawn")
    assert.ok(meadowPatch(x, z, "middle").uvs.some((v) => v === -2))
    assert.equal(cityTurf(site.x, site.z), false)
  }
  assert.equal(cityTurf(places.garden.x - 11, places.garden.z + 6), false)
  assert.equal(cityTurf(basins.spring.x, basins.spring.z), false)
})

test("Metro Manila concrete, canal and all three bridge decks override BGC turf", () => {
  for (const link of riverLinks) {
    for (let x = westEnd; x <= eastEnd; x += 2)
      for (const s of [-1, 0, 1]) assert.equal(cityTurf(x, link.z + s * sideWidth(link)), false, link.name)
    // First Avenue used to regrow a band of grass through each approach.
    assert.equal(meadowPatch(430, link.z, "near").indices.length, 0)
  }
  for (const lane of manilaLanes) {
    const { x, z } = along(lane, 0.5)
    assert.equal(cityTurf(x, z), false, lane.route.name)
  }
  for (let x = manilaBounds.west - 35; x <= manilaBounds.east + 35; x += 7)
    for (const s of [-1, 0, 1]) assert.equal(cityTurf(x, canalCentre(x) + s * canalWidth(x)), false)
})

test("the shared tree audit rejects malformed landscape assets, changed paint and nondeterminism", () => {
  assert.throws(() => checkPaint((scene) => [new Material("unpainted", scene)]), /shared tree pixels/)
  assert.throws(() => auditScenerySite({ ...rock, radius: 0 }), /radius/)
  assert.throws(() => auditScenerySite(rock, () => sceneryGeometry([rock], "near")), /light .*triangles/)
  assert.throws(
    () => auditScenerySite(shell, (level) => sceneryGeometry([shell], level === "far" ? "middle" : level)),
    /cull/,
  )
  assert.throws(
    () =>
      auditScenerySite(rock, (level) => {
        const g = sceneryGeometry([rock], level)
        g.uvs.pop()
        return g
      }),
    /UV pair/,
  )
  let variation = 0
  assert.throws(
    () =>
      auditScenerySite(shell, (level) => {
        const g = sceneryGeometry([shell], level)
        g.positions[1] += variation++
        return g
      }),
    /changed positions/,
  )
})

test("mixed scenery cells retain tree switching distances, cull small finds and release unused buffers", () => {
  const engine = new NullEngine()
  try {
    for (const software of [false, true]) {
      const scene = new Scene(engine)
      const material = sceneryMaterial(scene)
      const level = software ? "light" : "near"
      const near = software ? 14 : 36,
        middle = software ? 53 : 135
      const x = 16,
        z = 16,
        y = elevation(x, z)
      const placements = [
        { ...rock, x, y, z },
        { ...shell, x: x + 6, y, z },
      ]
      const update = streamScenery(material, software, placements)
      const at = (gap: number, detail: string) => {
        update(32 + gap, z)
        assert.equal(scene.meshes.length, 1)
        const mesh = scene.meshes[0]
        assert.equal(mesh.name, "shore and stone " + detail)
        assert.equal(mesh.getVerticesData("uv")?.length, 2 * mesh.getTotalVertices())
        assert.equal(mesh.material?.getActiveTextures()[0], pixelGrain(scene))
        return mesh
      }
      const initial = at(near - 2, level)
      const positions = initial.getVerticesData("position")!.slice()
      assert.equal(at(near + 4, level), initial)
      const coarse = at(near + 6, "middle")
      assert.ok(initial.isDisposed())
      assert.equal(at(middle + 12, "middle"), coarse)
      const distant = at(middle + 14, "far")
      assert.equal(distant.getTotalIndices(), sceneryGeometry([placements[0]], "far").indices.length)
      update(-2000, 2000)
      assert.ok(distant.isDisposed())
      assert.equal(scene.meshes.length, 0)
      assert.deepEqual(at(0, level).getVerticesData("position"), positions)
      scene.dispose()
    }
  } finally {
    engine.dispose()
  }
})

test("grass keeps the same roots when detail changes and unloads fully at sea", () => {
  const near = meadowPatch(30, -42, "near")
  const light = meadowPatch(30, -42, "light")
  const middle = meadowPatch(30, -42, "middle")
  for (const mesh of [near, light, middle]) {
    assert.deepEqual(mesh.positions.slice(0, 9), near.positions.slice(0, 9))
    assert.deepEqual(mesh.colors.slice(0, 12), near.colors.slice(0, 12))
    assert.ok(
      mesh.uvs.some((v) => v >= 2),
      "Wildflowers need a petal coordinate",
    )
  }
  const engine = new NullEngine()
  try {
    for (const software of [false, true]) {
      const scene = new Scene(engine)
      const meadow = createMeadow(scene, software)
      meadow.update(30, -42)
      assert.ok(scene.meshes.some((m) => m.name === (software ? "wild grass light" : "wild grass near")))
      assert.ok(scene.meshes.some((m) => m.name === "wild grass middle"))
      for (const m of scene.meshes) {
        assert.equal(m.material, meadow.material)
        assert.equal(m.getVerticesData("uv")?.length, 2 * m.getTotalVertices())
      }
      meadow.update(-2000, 2000)
      assert.equal(scene.meshes.length, 0)
      scene.dispose()
    }
  } finally {
    engine.dispose()
  }
})

test("spring crowns and shore rocks follow the same ellipses as foot and water contacts", () => {
  const stones = [...steppingStones, ...springRocks]
  const slabs = sites.filter((s) => s.kind === "slab")
  assert.equal(slabs.length, stones.length)
  for (const [index, site] of slabs.entries()) {
    const { x, y, z, rx, ry, rz } = stones[index]
    const { positions } = sceneryGeometry([site], "near")
    assert.deepEqual(positions.slice(0, 3), [x, y + ry, z])
    for (let i = 0; i < positions.length; i += 3) {
      if (positions[i + 1] < y) continue
      const dx = (positions[i] - x) / rx
      const dy = (positions[i + 1] - y) / ry
      const dz = (positions[i + 2] - z) / rz
      assert.ok(Math.abs(dx * dx + dy * dy + dz * dz - 1) < 1e-8)
    }
  }
})

test("lake, spring and pond lilies carry the local water depth on leaves, petals and pollen", () => {
  const lilies = sites.filter((s) => s.kind === "pad" || s.kind === "flower")
  const gardens = lilies.filter((s) => s.y > lake.level)
  assert.equal(
    gardens.length,
    waterGardens.reduce((total, [, n]) => total + Math.ceil(n / 2), 0),
  )
  assert.equal(lilies.filter((s) => s.y > 1 && s.y < lake.level).length, 9)
  assert.ok(
    lilies.some((s) => s.y < 1),
    "The pond needs floating leaves",
  )
  for (const site of lilies) {
    const depth =
      site.y > lake.level
        ? lake.level - lakeBed(site.x, site.z)
        : site.y > 1
          ? basins.spring.level - springBed(site.x, site.z)
          : -elevation(site.x, site.z)
    assert.ok(depth > 0, "A floating plant was placed on land")
    const { colors } = sceneryGeometry([site], "near")
    const tags = new Set<number>()
    for (let i = 3; i < colors.length; i += 4) {
      const tag = Math.floor(colors[i])
      tags.add(tag)
      assert.ok(Math.abs((colors[i] - tag) * 10 - depth) < 1e-5, "Water depth changed across one lily")
    }
    const expected = site.kind === "flower" ? [finish.pad, finish.flower, finish.pollen] : [finish.pad]
    assert.deepEqual([...tags], expected)
  }
})

test("transferred terrain samples match local land and water at both resolutions", () => {
  for (const software of [false, true]) {
    const n = terrainResolution(software)
    const tile = { x: -640, z: -960, size: 320, stitch: 1 }
    const samples = surveyTile(tile, n)
    const survey = structuredClone(samples, { transfer: Object.values(samples).map((a) => a.buffer) })
    const local = terrainGeometry(tile, n)
    assert.ok(local.ground.indices.length && local.water.indices.length)
    assert.deepEqual(terrainGeometry(tile, n, { survey }), local)
  }
})

test("crossing a tile keeps land and roots aligned while a survey is in flight or interrupted", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const samples = new Map<string, Survey>()
    const n = 12, x = -760, z = -280
    const id = (tile: Tile) => [tile.x, tile.z, tile.size].join("/")
    let requested: Tile[] = []
    const grid = createTerrainGrid(new Material("land", scene), new Material("sea", scene), n, {
      samples,
      request(tiles) { requested = tiles },
      busy: () => requested.length > 0,
    })
    grid(x - 1, z - 1)
    const initial = new Set(scene.meshes)
    const first = new Set(samples.keys())
    const ground = groundSampler(x, z, 14, n)
    function checkRoots() {
      const sample = grid.sample(x, z, 14)
      for (let i = -13; i <= 13; i++)
        for (let j = -13; j <= 13; j++)
          assert.equal(sample(x + i, z + j), ground(x + i, z + j))
      // Distant grass stands on the coarser tile drawn there, with no new survey.
      const u = x + 60, v = z + 20, surveyed = samples.size
      const { size } = terrainTiles(x - 1, z - 1).find((t) => u >= t.x && u < t.x + t.size && v >= t.z && v < t.z + t.size)!
      const distant = grid.distant(u, v, 8), drawn = groundSampler(u, v, 8, n, size)
      assert.ok(size > 20)
      for (let i = -7; i <= 7; i++) assert.equal(distant!(u + i, v - i), drawn(u + i, v - i))
      assert.equal(samples.size, surveyed)
    }
    checkRoots()
    grid(x + 1, z - 1)
    assert.ok(requested.length > 0)
    assert.ok(requested.every((tile) => !first.has(id(tile))), "Stitch-only changes need no new samples")
    for (const mesh of initial) assert.ok(mesh.isEnabled() && !mesh.isDisposed())
    // Change direction before any new heights arrive. A single matched set
    // must replace the original meshes once the revised survey completes.
    grid(x - 1, z + 1)
    assert.ok(requested.length > 0)
    for (const tile of requested) samples.set(id(tile), surveyTile(tile, n))
    requested = []
    for (let i = 0; i < 100; i++) grid(x - 1, z + 1)
    assert.ok(scene.meshes.every((mesh) => mesh.isEnabled()))
    assert.ok([...initial].some((mesh) => mesh.isDisposed()))
    assert.ok([...initial].some((mesh) => !mesh.isDisposed()))
    const current = terrainTiles(x - 1, z + 1)
    assert.ok(samples.size <= first.size + current.length)
    assert.ok(current.every((tile) => samples.has(id(tile))))
    checkRoots()
    // After a respawn the old, coarser survey of the new place is metres off.
    grid(x + 900, z + 500)
    assert.equal(grid.distant(x + 960, z + 520, 8), undefined, "distant plants wait for the new survey")
  } finally {
    engine.dispose()
  }
})

test("coarse and fine ground share height, normal and coastal paint input across a stitched edge", () => {
  for (const software of [false, true]) {
    const n = terrainResolution(software)
    const left = terrainGeometry({ x: -40, z: 0, size: 40, stitch: 2 }, n).ground
    const right = terrainGeometry({ x: 0, z: 0, size: 80, stitch: 0 }, n).ground
    for (let i = 0; i <= n; i += 2) {
      const a = i * (n + 1) + n,
        b = (i / 2) * (n + 1)
      for (const [attribute, stride] of [
        ["positions", 3],
        ["normals", 3],
        ["colors", 4],
      ] as const) {
        const vertex = (index: number, values: number[]) => values.slice(index * stride, (index + 1) * stride)
        assert.deepEqual(vertex(a, left[attribute]), vertex(b, right[attribute]))
      }
    }
  }
})
