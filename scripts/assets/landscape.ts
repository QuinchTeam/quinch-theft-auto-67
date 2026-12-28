import assert from "node:assert/strict"
import { Frame, blossom, foliage } from "../../client/src/rendering/frame.js"
import { Geometry } from "../../client/src/rendering/geometry.js"
import { districtDetail, lodRanges, type Detail } from "../../client/src/rendering/lod.js"
import { architecture } from "../../client/src/rendering/materials/architecture.js"
import { painted } from "../../client/src/rendering/materials/painted.js"
import { balete, liwasan, punlaan } from "../../client/src/world/districts/pantalan/parks.js"
import { sceneryBuilders, sceneryGeometry, scenerySites } from "../../client/src/world/landmarks.js"
import { planter } from "../../client/src/world/props/fixtures.js"
import { terrainGeometry, terrainResolution, terrainTiles } from "../../client/src/world/terrain/grid.js"
import { terrainMaterial } from "../../client/src/world/terrain/ground.js"
import { sceneryMaterial } from "../../client/src/world/terrain/material.js"
import type { Scenery } from "../../client/src/world/terrain/scenery.js"
import { border } from "../../client/src/world/vegetation/flowers/bed.js"
import { fan, shrub, vine } from "../../client/src/world/vegetation/foliage.js"
import { grassPalettes, meadowPatch } from "../../client/src/world/vegetation/grass/clumps.js"
import { createMeadow } from "../../client/src/world/vegetation/grass/meadow.js"
import { treeMaterial } from "../../client/src/world/vegetation/trees/material.js"
import type { TreeDetail } from "../../client/src/world/vegetation/trees/detail.js"
import { boulders } from "../../shared/terrain.js"
import { checkMesh, checkPaint } from "./mesh.js"

// Rounded per-object limits. Zero requires a true cull, even beside a
// boulder in a mixed patch. Wild plants keep their own local UV stream.
type Limits = [near: number, light: number, middle: number, far: number]
const budgets: Record<Scenery["kind"], Limits> = {
  boulder: [550, 250, 90, 32],
  pebble: [65, 40, 28, 0],
  slab: [150, 76, 42, 0],
  shell: [170, 65, 10, 0],
  star: [80, 40, 12, 0],
  driftwood: [120, 68, 20, 0],
  kelp: [90, 45, 14, 0],
  pad: [125, 50, 10, 0],
  flower: [260, 145, 70, 0],
}
const levels = ["near", "light", "middle", "far"] as const

export function auditScenerySite(
  site: Scenery,
  build: (level: TreeDetail) => Geometry = (level) => sceneryGeometry([site], level),
) {
  const label = `${site.kind} #${site.seed}`
  const budget = budgets[site.kind]
  assert.ok(budget, label + " needs a landscape budget")
  assert.ok(
    [site.x, site.y, site.z, site.radius, site.angle, site.seed].every(Number.isFinite),
    label + " has invalid bounds",
  )
  assert.ok(site.radius > 0, label + " needs a radius")
  let previous = Infinity,
    meshes = 0
  for (const [i, level] of levels.entries()) {
    if (!budget[i]) {
      assert.equal(build(level).indices.length, 0, label + " must cull at " + level)
      continue
    }
    previous = checkMesh(label + " " + level, () => build(level), Math.min(budget[i], previous))
    meshes++
  }
  return meshes
}

function checkScenery() {
  const sites = scenerySites()
  assert.deepEqual(sites, scenerySites(), "Landscape placement changed between builds")
  const kinds = new Set(sites.map((s) => s.kind))
  assert.deepEqual(kinds, new Set(Object.keys(sceneryBuilders)), "Landscape design has no placements")
  assert.deepEqual(kinds, new Set(Object.keys(budgets)), "Landscape budget coverage changed")
  assert.deepEqual(
    sites.filter((s) => s.kind === "boulder").map(({ x, z, radius }) => ({ x, z, radius })),
    boulders,
    "Rendered outcrops must match the collision survey",
  )
  let meshes = 0
  for (const site of sites) meshes += auditScenerySite(site)
  return { designs: kinds.size, variants: sites.length, meshes }
}

const patches: Record<keyof typeof grassPalettes, [number, number]> = {
  meadow: [30, -42],
  upland: [-666, 342],
  wheat: [-534, -282],
  dunes: [-1241, -904],
  reeds: [-426, 66],
  lawn: [1062, 1338],
  pitch: [1050, -42],
}
const habitats = Object.keys(patches) as (keyof typeof grassPalettes)[]
const groundSizes = [20, 40, 80, 160, 320, 640]

// Each district garden stays in the building batch. Its paint projects from
// XYZ, while the leaf and petal coordinates travel in the fractional finish.
// Count actual folded blades to catch a return to solid balls painted green.
type Garden = {
  name: string
  levels: [triangles: number, leaves: number, petals: number][]
  build: (f: Frame, detail: Detail) => void
}
const gardens: Garden[] = [
  {
    name: "flower bed",
    levels: [
      [4250, 360, 330],
      [1100, 100, 63],
    ],
    build: (f, d) => border(f, 0, 0, 15, 6, 0xee869b, d === 2),
  },
  {
    name: "street planter",
    levels: [
      [1300, 91, 112],
      [550, 49, 35],
    ],
    build: (f, d) => planter(f, 0, 0, 0, 3.5, 0xffd754, d === 2),
  },
  {
    name: "hedge",
    levels: [
      [425, 42, 20],
      [80, 12, 0],
      [20, 4, 0],
    ],
    build: (f, d) => shrub(f, [1, 2, 3], [1.25, 0.9, 0.86], 0x426939, d, d === 2 ? 0xf48eae : undefined),
  },
  {
    name: "climbing vine",
    levels: [
      [1200, 120, 35],
      [320, 21, 15],
      [48, 8, 0],
    ],
    build: (f, d) => vine(f, [1, 0, 1], [1, 4, 1], 0.63, 0x426939, d, 0xffd754),
  },
  {
    name: "hanging plant",
    levels: [
      [72, 14, 0],
      [36, 8, 0],
      [20, 4, 0],
    ],
    build: (f, d) => fan(f, [0, 1, 0], [0.59, -0.43, 0.69], 0x426939, d),
  },
  {
    name: "Punlaan",
    levels: [
      [51000, 4700, 2100],
      [20000, 1800, 700],
      [4500, 800, 0],
    ],
    build: (f, d) => punlaan(f.g, d),
  },
  {
    name: "Balete orchard",
    levels: [
      [31000, 4500, 0],
      [7500, 1300, 0],
      [3600, 500, 0],
    ],
    build: (f, d) => balete(f.g, d),
  },
  {
    name: "Liwasan",
    levels: [
      [14000, 450, 0],
      [10500, 140, 0],
      [9000, 140, 0],
    ],
    build: (f, d) => liwasan(f.g, d),
  },
]

export function auditGarden(garden: Garden) {
  let previous = Infinity
  for (const [i, [limit, leaves, petals]] of garden.levels.entries()) {
    const name = garden.name + " " + ["near", "middle", "far"][i]
    const build = () => {
      const g = new Geometry()
      garden.build(new Frame(g, 1, 3), ([2, 1, 0] as const)[i])
      for (const kind of [foliage, blossom]) {
        let tips = 0,
          left = 0,
          right = 0
        for (let j = 3; j < g.colors.length; j += 4) {
          if (Math.round(g.colors[j]) !== kind) continue
          const packed = (g.colors[j] - kind) * 8
          const side = Math.round(packed)
          const t = (packed - side) * 4
          assert.ok(Math.abs(side) <= 1 && t >= 0 && t <= 1, name + " has invalid blade coordinates")
          if (side < 0) left++
          else if (side > 0) right++
          else if (t === 1) tips++
        }
        const expected = kind === foliage ? leaves : petals
        assert.ok(tips >= expected, name + " has too few " + (kind === foliage ? "leaves" : "petals"))
        assert.ok(left === right && left >= tips, name + " needs both margins on each blade")
      }
      return g
    }
    previous = checkMesh(name, build, Math.min(previous, limit), "projection")
  }
  return garden.levels.length
}

function checkVegetation() {
  for (const software of [false, true]) {
    const ranges = lodRanges("meadow", software)
    for (const active of [false, true]) {
      const near = (software ? 9 : 17) + (active ? 4 : 0)
      const middle = (software ? 19 : 38) + (active ? 6 : 0)
      const previous = active ? 2 : 0
      assert.equal(districtDetail(ranges, near - 0.01, previous), 2, "Meadow close detail")
      assert.equal(districtDetail(ranges, near, previous), 1, "Meadow middle detail")
      assert.equal(districtDetail(ranges, middle - 0.01, previous), 1, "Meadow visibility")
      assert.equal(districtDetail(ranges, middle, previous), 0, "Meadow cull distance")
    }
  }
  let meshes = 0
  for (const label of habitats) {
    const [x, z] = patches[label]
    const palette = grassPalettes[label]
    let previous = Infinity
    const limit = { near: 15_000, light: 8_500, middle: 3_500 }
    for (const level of ["near", "light", "middle"] as const) {
      previous = checkMesh(
        label + " " + level,
        () => {
          const g = meadowPatch(x, z, level, level === "light")
          const present = g.colors.some((red, i, colors) => {
            if (i % 4) return false
            const tint = ((red * 255) << 16) + ((colors[i + 1] * 255) << 8) + colors[i + 2] * 255
            return palette.includes(tint)
          })
          assert.ok(present, label + " patch no longer features its grass palette")
          return g
        },
        Math.min(limit[level], previous),
      )
      meshes++
    }
  }
  for (const garden of gardens) meshes += auditGarden(garden)
  return meshes
}

function checkTerrain() {
  const tiles = terrainTiles(0, 0)
  const sizes = [...new Set(tiles.map((t) => t.size))].sort((a, b) => a - b)
  assert.deepEqual(sizes, groundSizes, "Terrain needs every quadtree level")
  let meshes = 0
  for (const software of [false, true]) {
    const n = terrainResolution(software)
    assert.equal(n, software ? 28 : 48, "Terrain mesh resolution")
    for (const size of sizes) {
      const t = tiles.find(
        (tile) =>
          tile.size === size && tile.x >= 0 && tile.z >= 0 && (tile.stitch !== 0 || size === sizes.at(-1)),
      )
      assert.ok(t, "Missing terrain tile at " + size + " m")
      checkMesh(
        `ground ${size} m / ${n} cells`,
        () => {
          const { ground } = terrainGeometry(t, n)
          assert.equal(ground.positions.length, (n + 1) ** 2 * 3, "Incomplete terrain grid")
          return ground
        },
        2 * n * n,
        "projection",
      )
      meshes++
    }
  }
  return meshes
}

export function auditLandscape() {
  checkPaint((scene) => [
    treeMaterial(scene),
    terrainMaterial(scene),
    sceneryMaterial(scene),
    painted(scene, "stone"),
    createMeadow(scene, true).material,
    createMeadow(scene, false).material,
    architecture(scene, 1, 1),
  ])
  const scenery = checkScenery()
  return {
    designs: scenery.designs + habitats.length + gardens.length + 1,
    variants: scenery.variants + habitats.length + gardens.length + groundSizes.length,
    meshes: scenery.meshes + checkVegetation() + checkTerrain(),
  }
}
