import assert from "node:assert/strict"
import { test } from "node:test"
import { Constants } from "@babylonjs/core/Engines/constants.js"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { Scene } from "@babylonjs/core/scene.js"
import { groundSampler, terrainResolution, terrainTiles } from "../client/src/world/terrain/grid.js"
import { TreeGeometry, fixedBark, lamp, solid } from "../client/src/world/vegetation/trees/branches.js"
import { treeCatalog } from "../client/src/world/vegetation/trees/catalog.js"
import { treeGeometry } from "../client/src/world/vegetation/trees/foliage.js"
import { growTrees } from "../client/src/world/vegetation/trees/forest.js"
import { atlasLayout, distantForest } from "../client/src/world/vegetation/trees/impostors.js"
import { treeMaterial } from "../client/src/world/vegetation/trees/material.js"
import { grainPixels, pixelsPerMetre, tilePixels } from "../client/src/rendering/pixels.js"
import { regionalDesigns, regionalModels } from "../client/src/world/vegetation/trees/sites.js"
import {
  fruitTree,
  species,
  treeBlocksCamera,
  woodland,
} from "../client/src/world/vegetation/trees/species.js"
import { plantings } from "../shared/baguio/pines.js"
import { LAND_RADIUS, ORIGINAL_RADIUS } from "../shared/geography.js"
import { citySand } from "../shared/waterfront/dunes.js"
import { mallTrees } from "../shared/moa/boulevard.js"
import { mallX, mallZ } from "../shared/moa/site.js"
import { manilaTrees } from "../shared/metro/blocks.js"
import { waterfrontTrees } from "../shared/waterfront/sites.js"
import { waterfrontClearance } from "../shared/waterfront/survey.js"
import { crossingAt } from "../shared/metro/crossings.js"
import { manilaBounds, manilaClearance } from "../shared/metro/roads.js"
import { treesOnTip } from "../shared/smokey/sites.js"
import { bank, inland, nearby, trees } from "../shared/terrain.js"

function checkMesh(g: TreeGeometry, name: string) {
  const count = g.positions.length / 3
  assert.ok(g instanceof TreeGeometry, name)
  assert.equal(g.uvs.length, count * 2, name)
  assert.equal(g.colors.length, count * 4, name)
  assert.equal(g.normals.length, count * 3, name)
  for (const attribute of [g.positions, g.normals, g.colors, g.uvs]) {
    assert.ok(attribute.every(Number.isFinite), name)
  }
  assert.ok(g.indices.length > 0 && g.indices.length % 3 === 0, name)
  assert.ok(
    g.indices.every((i) => Number.isInteger(i) && i >= 0 && i < count),
    name,
  )
}

test("the catalog accounts for all 18 designs, including both palms and the Balete", () => {
  const catalog = treeCatalog()
  const names = new Set(catalog.map((t) => t.group + "/" + t.name))
  assert.equal(catalog.length, 18)
  assert.equal(names.size, catalog.length)
  assert.ok(names.has("Woodland/palm") && names.has("BGC/palm"))
  assert.equal(catalog.find((t) => t.name === "Balete")?.placements, 1)
  assert.ok(catalog.every((t) => t.placements > 0))
  const totals: Record<string, number> = {}
  for (const { group, placements } of catalog) totals[group] = (totals[group] ?? 0) + placements
  assert.deepEqual(totals, {
    Woodland: trees.length,
    BGC: 1046 + manilaTrees.length + waterfrontTrees.length + mallTrees.length,
    Pantalan: 16,
    "Smokey Mountain": 206,
    Indoor: 22,
  })
})

test("Metro Manila courts reuse street species at their surveyed elevation", () => {
  assert.ok(manilaTrees.length)
  for (const tree of manilaTrees) {
    const family = regionalDesigns.find((d) => d.group === "BGC" && d.name === tree.kind)
    const site = family?.sites.find((s) => s.x === tree.x && s.z === tree.z)
    assert.ok(site?.silhouette)
    assert.equal(site.y, tree.y)
  }
})

test("the Metro Manila coast has woodland on every verge and keeps bridges and streets clear", () => {
  const { north, west, east, south } = manilaBounds
  const fringe = trees.filter(([x, z]) => x < 270 && z > 0 && Math.max(-x, z) > ORIGINAL_RADIUS)
  for (const [side, x0, x1, z0, z1] of [
    ["west", -LAND_RADIUS, west, south, north],
    ["northwest", -LAND_RADIUS, west, north, LAND_RADIUS],
    ["north", west, east, north, LAND_RADIUS],
    ["east", east, 270, ORIGINAL_RADIUS, LAND_RADIUS],
    ["southwest", -LAND_RADIUS, -ORIGINAL_RADIUS, 0, south],
  ] as const) {
    // Only count the dry verge still available to woodland. The new river
    // promenade reserves its planted and paved land just like the streets.
    let area = 0
    for (let x = x0 + 4; x < x1; x += 8)
      for (let z = z0 + 4; z < z1; z += 8)
        if (
          inland(x, z) > 11 &&
          citySand(x,z,inland(x,z)) <= 0.81 &&
          bank(x, z) > 4 &&
          manilaClearance(x, z) >= 9 &&
          waterfrontClearance(x, z) > 3.1 &&
          !crossingAt(x, z, 12)
        )
          area += 64
    const count = fringe.filter(([x, z]) => x0 < x && x < x1 && z0 < z && z < z1).length
    const perHectare = (count * 10000) / area
    assert.ok(perHectare > 6 && perHectare < 30, side + " has " + perHectare + " trees per hectare")
  }
  for (const trunk of fringe) {
    const [x, z] = trunk
    assert.ok(manilaClearance(x, z) >= 9 && !crossingAt(x, z, 12))
    assert.ok(waterfrontClearance(x, z) > 3.1)
    assert.ok(citySand(x,z,inland(x,z)) <= 0.81)
    assert.ok(inland(x, z) > 11 && bank(x, z) > 4)
    const area = nearby(x, z)
    assert.ok(area.trees.includes(trunk))
    for (const other of area.trees)
      if (other !== trunk) assert.ok(Math.hypot(other[0] - x, other[1] - z) >= 8.8)
  }
  // Inserting extra scatter after the survey changes Baguio heights and species.
  assert.deepEqual(
    woodland
      .slice(-plantings.length)
      .map(({ x, z, type, height }) => ({ x, z, species: species[type].name, height })),
    plantings,
  )
})

test("regional trees keep woodland bark UVs, folded leaves and fixed props across detail levels", () => {
  const snags = treesOnTip.filter((tree) => !tree.fallen)
  for (const tree of treeCatalog()) {
    if (tree.group === "Woodland") continue
    for (let i = 0; i < (tree.variants ?? 1); i++) {
      const label: string = tree.group + "/" + tree.name + " #" + i
      const leafy = tree.name !== "fallen" && (tree.name !== "standing" || snags[i].leaf)
      let previous = Infinity
      for (const build of [tree.near, tree.light, tree.middle, tree.far]) {
        if (!build) continue
        const g = build(i)
        checkMesh(g, label)
        const tags = g.colors.filter((_, index) => index % 4 === 3)
        assert.ok(
          tags.some((tag, j) => tag < 0 && g.uvs[j * 2 + 1] > 0),
          label,
        )
        assert.equal(
          tags.some((tag, j) => tag > 0 && tag <= 1 && g.uvs[j * 2 + 1] === 1),
          leafy,
          label,
        )
        if (!leafy)
          assert.ok(
            tags.every((tag) => tag === fixedBark || tag === solid),
            label,
          )
        if (tree.group === "Indoor") assert.ok(tags.includes(solid), label)
        if (tree.name === "Balete") assert.ok(tags.includes(lamp) && tags.includes(fixedBark), label)
        assert.ok(g.indices.length <= previous, label)
        previous = g.indices.length
      }
    }
  }
})

test("pigment spans stay connected and each octave keeps its own grid", () => {
  const rgba = grainPixels()
  assert.deepEqual(rgba, grainPixels())
  for (const [channel, step] of [1, 2, 4, 8].entries()) {
    let contrast = 0, sum = 0
    for (let y = 0; y < tilePixels; y++) {
      for (let x = 0; x < tilePixels; x++) {
        const value = rgba[(y * tilePixels + x) * 4 + channel]
        const corner = (y - y % step) * tilePixels + x - x % step
        assert.equal(value, rgba[corner * 4 + channel])
        sum += value
        contrast += Math.abs(value - rgba[(y * tilePixels + (x + step) % tilePixels) * 4 + channel])
      }
    }
    const count = tilePixels ** 2
    assert.ok(Math.abs(sum / count - 127.5) < 12, "mip levels approach a neutral wash")
    // Uncorrelated byte noise averages 85 levels between adjacent samples.
    if (channel < 2) assert.ok(contrast / count > 25 && contrast / count < 68, "short connected strokes")
  }
})

test("all 18 designs share a single nearest-sampled 128-pixel tree tile", (t) => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const upload = t.mock.method(engine, "createRawTexture")
    const material = treeMaterial(scene)
    const [texture] = material.getActiveTextures()
    assert.equal(texture.name, "tree pixels")
    assert.equal(tilePixels, 128)
    assert.equal(pixelsPerMetre, 32)
    assert.equal(texture.getSize().width, tilePixels)
    assert.equal(texture.getSize().height, tilePixels)
    assert.equal(texture.samplingMode, Constants.TEXTURE_NEAREST_NEAREST_MIPLINEAR)
    assert.equal(texture.wrapU, Constants.TEXTURE_WRAP_ADDRESSMODE)
    assert.equal(texture.wrapV, Constants.TEXTURE_WRAP_ADDRESSMODE)
    const pixels = upload.mock.calls[0].arguments[0]
    assert.ok(pixels instanceof Uint8Array)
    assert.equal(pixels.length, tilePixels * tilePixels * 4)
    assert.ok(new Set(pixels).size > 128)
    const render = growTrees(material, false)
    const locations = [
      ...species.map((_, i) => woodland.find((tree) => tree.type === i)!),
      ...regionalDesigns.map(({ sites }) => sites[0]),
    ]
    assert.equal(locations.length, 18)
    for (const { x, y, z } of locations) {
      const atSite = render(x, z, y).filter((t) => t.x === x && t.z === z && t.y === y)
      assert.equal(atSite.length, 1, `tree at ${x}, ${z}`)
      const [{ tree, near }] = atSite
      assert.ok(near && tree.isEnabled() && tree.isVisible)
      assert.equal(tree.material, material)
      assert.equal(tree.material!.getActiveTextures()[0], texture)
      assert.equal(tree.getVerticesData("uv")!.length, tree.getTotalVertices() * 2)
      assert.deepEqual(tree.position.asArray(), [x, y, z])
    }
    assert.equal(upload.mock.calls.filter(({ arguments: args }) => args[1] === tilePixels).length, 1)
  } finally {
    engine.dispose()
  }
})

test("software detail follows steep slopes and resets street tree visibility on reuse", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const render = growTrees(treeMaterial(scene), true)
    const street = regionalDesigns.find((design) => design.group === "BGC" && design.name === "rain")!
      .sites[0]
    // The bottom of this gully is over 60 metres below another tree in the same cell.
    const slope = regionalDesigns
      .find((design) => design.name === "standing")!
      .sites.find(({ x, z }) => Math.hypot(x - 531.8, z - 780.52) < 1)!
    function visit(site: typeof street, distance = 0) {
      const { x, y, z } = site
      const trees = render(x + distance, z, y).filter((tree) => tree.x === x && tree.z === z)
      assert.equal(trees.length, 1, `tree at ${x}, ${z}`)
      const [entry] = trees
      assert.ok(entry.tree.isEnabled() && entry.tree.isVisible)
      return entry
    }
    const first = visit(street)
    assert.ok(first.near)
    const geometry = first.tree.geometry
    first.tree.isVisible = false
    assert.ok(visit(slope).near)
    const restored = visit(street)
    assert.equal(restored.tree.geometry, geometry)
    const middle = visit(street, 24)
    assert.ok(!middle.near)
    assert.ok(middle.tree.getTotalIndices() < restored.tree.getTotalIndices())
    assert.equal(middle.tree.material, restored.tree.material)
    assert.ok(visit(street).near)
  } finally {
    engine.dispose()
  }
})

test("each collision trunk has one matching tree and all species grow on the island", () => {
  assert.deepEqual(
    woodland.map(({ x, z }) => [x, z]),
    trees,
  )
  assert.equal(new Set(woodland.map((site) => site.type)).size, species.length)
  assert.ok(woodland.some((site) => site.height > 25))
  assert.ok(woodland.some((site) => Math.hypot(site.x, site.z) < 35 && fruitTree(species[site.type])))
})

test("tree meshes retain bark, leaves and the same crop across detail levels", () => {
  for (const [type, tree] of species.entries()) {
    let nearHeight = 0
    for (const detail of ["near", "light", "middle"] as const) {
      const g = treeGeometry(type, detail)
      checkMesh(g, tree.name)
      const weights = g.colors.filter((_, i) => i % 4 === 3)
      assert.ok(
        weights.some((w) => w < 0),
        tree.name,
      )
      assert.ok(
        weights.some((w) => w > 0 && w <= 1),
        tree.name,
      )
      assert.equal(weights.includes(2), fruitTree(tree) || tree.name === "palm", tree.name)
      const top = g.positions.reduce((max, n, i) => (i % 3 === 1 ? Math.max(max, n) : max), 0)
      if (detail === "near") nearHeight = top
      assert.ok(Math.abs(top - nearHeight) < 0.5, tree.name)
    }
  }
})

test("the camera clears a trunk or overhead crown but can look below the boughs", () => {
  const oak = woodland.find((t) => species[t.type].name === "oak")!
  const blocks = (dx: number, dy: number, dz: number) =>
    treeBlocksCamera(oak, oak.x - 3, oak.y + 1.45, oak.z, dx, dy, dz)
  assert.equal(blocks(6, 0, 0), true)
  assert.equal(blocks(0, 10, 0), true)
  assert.equal(blocks(0, 0, 6), false)
  assert.equal(blocks(-6, 0, 0), false)
  assert.equal(blocks(1, 0, 0), false)
})

test("distant Kennon trunks meet coarse hillside triangles without stretching their crowns", (t) => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const models = species.map((_, type) => treeGeometry(type, "middle"))
    const pine = woodland.find((p) => p.x === 509 && p.z === -482)!
    const spruce = woodland.find((p) => Math.hypot(p.x - 591.482, p.z + 463.678) < 0.01)!
    const sites = [pine, spruce, { ...pine, x: 1710, z: 850 }]
    const views = [terrainTiles(177, -550), terrainTiles(1000, -548)]
    const upload = t.mock.method(engine, "createRawTexture")
    for (const software of [false, true]) {
      const mesh = distantForest(scene, models, software)(sites)
      const pixels = upload.mock.calls.at(-1)!.arguments[0]
      assert.ok(pixels instanceof Uint8Array)
      const { width, height } = mesh.material!.getActiveTextures()[0].getSize()
      const positions = mesh.getVerticesData("position")!
      const uv = mesh.getVerticesData("uv")!
      const colors = mesh.getVerticesData("color")!
      const { layers } = atlasLayout(models.length, software)
      for (const tiles of views)
        for (const [index, site] of sites.entries()) {
          const tile = tiles.find(
            (q) => site.x >= q.x && site.x < q.x + q.size && site.z >= q.z && site.z < q.z + q.size,
          )!
          const sample = groundSampler(site.x, site.z, 15, terrainResolution(software), tile.size)
          let stems = 0
          for (let j = 0; j < layers * 3; j++) {
            const i = (index * layers * 3 + j) * 4
            const floor = colors[4 * i + 3]
            if (!floor) continue
            stems++
            assert.ok(j < layers * 2)
            const bottom = positions[3 * i + 1]
            const span = positions[3 * (i + 2) + 1] - bottom
            const dv = uv[2 * (i + 2) + 1] - uv[2 * i + 1]
            const drop = colors[4 * i + 1]
            assert.ok(Math.abs(colors[4 * i] / drop - dv / span) < 1e-7)
            assert.equal(colors[4 * (i + 2) + 1], 0)
            // The repeated texel row must contain opaque bark reaching
            // the terrain even at the minimum distance for this tile.
            let grounded = false
            for (let u = 0; u < tilePixels; u++) {
              const pixel = Math.floor(floor * height) * width + Math.round(uv[2 * i] * width) + u
              if (!pixels[pixel * 4 + 3]) continue
              const fraction = (u + 0.5) / tilePixels
              const x = positions[3 * i] * (1 - fraction) + positions[3 * (i + 1)] * fraction
              const z = positions[3 * i + 2] * (1 - fraction) + positions[3 * (i + 1) + 2] * fraction
              if (bottom - drop * tile.size < sample(x, z)) grounded = true
            }
            assert.ok(grounded, `unsupported trunk at ${site.x}, ${site.z}`)
          }
          assert.equal(stems, site.z === 850 ? 0 : 2)
        }
      mesh.dispose()
    }
  } finally {
    engine.dispose()
  }
})

test("every distant tree slice fits its atlas, including the last overhead pine slice", (t) => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const models = species.map((_, type) => treeGeometry(type, "middle"))
    const grove = species.map((_, type) => woodland.find((tree) => tree.type === type)!)
    const allModels = [...models, ...regionalModels.map((build) => build("middle"))]
    const regional = regionalDesigns.flatMap(({ sites }) => sites)
    const extra = regionalModels.map((_, index) => {
      const site = regional.find((t) => t.silhouette?.type === species.length + index)
      assert.ok(site?.silhouette)
      return { ...site.silhouette, x: site.x, y: site.y, z: site.z, rotation: -site.angle }
    })
    const pine = species.findIndex((tree) => tree.name === "pine")
    assert.ok(pine >= 0)
    const upload = t.mock.method(engine, "createRawTexture")
    // Include the original 81-slice boundary as well as the full island atlas.
    const configs = [
      { shapes: models, sites: grove, software: false, powerOfTwo: false },
      ...[false, true].flatMap((software) =>
        [false, true].map((powerOfTwo) => ({
          shapes: allModels,
          sites: [...grove, ...extra],
          software,
          powerOfTwo,
        })),
      ),
    ]
    for (const { shapes, sites, software, powerOfTwo } of configs) {
      t.mock.getter(engine, "needPOTTextures", () => powerOfTwo)
      const layout = atlasLayout(shapes.length, software, powerOfTwo)
      const mesh = distantForest(scene, shapes, software)(sites)
      const [atlas] = mesh.material!.getActiveTextures()
      const { width, height } = atlas.getSize()
      assert.equal(width, layout.width)
      assert.equal(height, layout.height)
      assert.equal(atlas.samplingMode, Constants.TEXTURE_NEAREST_NEAREST_MIPLINEAR)
      if (powerOfTwo) assert.ok(Number.isInteger(Math.log2(height)))
      assert.equal(mesh.getTotalIndices() / 3, sites.length * layout.trianglesPerTree)
      const uv = mesh.getVerticesData("uv")!
      assert.equal(uv.length, layout.slices * 4 * 2)
      assert.ok(
        uv.every((v) => v >= 0 && v <= 1),
        `atlas UV outside [0, 1], maximum ${Math.max(...uv)}`,
      )
      assert.ok(layout.capacity >= layout.slices)
      assert.ok(layout.height >= layout.requiredHeight)
      assert.equal(Math.max(...uv.filter((_, i) => i % 2 === 1)) * layout.height, layout.requiredHeight)

      const pixels = upload.mock.calls.at(-1)!.arguments[0]
      assert.ok(pixels instanceof Uint8Array)
      // Clamping UVs alone would leave the missing part of the crown empty.
      // Inspect every slice and the previously clipped half of the pine's last overhead quad.
      const pineTop = (pine + 1) * (layout.slices / sites.length) - 1
      for (let slice = 0; slice < layout.slices; slice++) {
        const [u0, v0, u1, , , v1] = uv.slice(slice * 8, slice * 8 + 8)
        const left = Math.round(u0 * width)
        const right = Math.round(u1 * width)
        const start = Math.round((slice === pineTop ? (v0 + v1) / 2 : v0) * height)
        let visible = false
        for (let y = start; y < Math.round(v1 * height) && !visible; y++) {
          const row = pixels.subarray((y * width + left) * 4, (y * width + right) * 4)
          visible = row.some((value, i) => i % 4 === 3 && value > 0)
        }
        assert.ok(
          visible,
          slice === pineTop
            ? "the lower half of the overhead pine texture is blank"
            : `empty tree slice ${slice}`,
        )
      }
    }
  } finally {
    engine.dispose()
  }
})

test("distant woodland batches are built on approach and reused on return", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const grove = growTrees(new Material("test", scene), false)
    // Regional trees use the same atlas but retire their batches outside each district.
    const batches = () => new Set(scene.meshes
      .filter((mesh) => mesh.name === "woodland" && mesh instanceof Mesh && mesh.getLODLevels().length)
      .map((mesh) => mesh.uniqueId))
    assert.equal(batches().size, 0)
    grove(0, 0)
    const camp = batches()
    assert.ok(camp.size > 0)
    const coast = woodland.find((tree) => tree.x > 1670 && tree.z > 850)!
    grove(coast.x, coast.z, coast.y)
    const visited = batches()
    assert.ok(visited.size > camp.size)
    grove(0, 0)
    assert.deepEqual(batches(), visited)
  } finally {
    engine.dispose()
  }
})

test("regional street-tree batches retain one MOA draw and hide close cells without gaps", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const flagged = regionalDesigns
      .filter((design) => design.group === "BGC")
      .flatMap((design) => design.sites)
      .filter((site) => site.distantRange === "mall")
    assert.equal(flagged.length, mallTrees.length)

    const grove = growTrees(new Material("test", scene), false)
    grove(-4000, -4000)
    assert.equal(scene.meshes.filter((mesh) => mesh.name === "woodland / MOA palms").length, 0)

    const overlookX = mallX + 500
    grove(overlookX, mallZ, 10)
    const palms = scene.meshes.filter((mesh) => mesh.name === "woodland / MOA palms")
    assert.equal(palms.length, 1)
    const palmsMesh = palms[0]
    const distantCount = palmsMesh.getTotalIndices()
    assert.ok(palmsMesh.isEnabled() && distantCount > 0)

    const tree = mallTrees[0]
    grove(tree.x, tree.z, tree.y ?? 0)
    const closeCount = palmsMesh.getTotalIndices()
    assert.ok(closeCount > 0 && closeCount < distantCount, "the nearby cell leaves the shared distant batch")
    assert.ok(scene.meshes.some((mesh) => mesh.name === "BGC/palm" || mesh.name === "BGC/rain" || mesh.name === "BGC/grove"))

    grove(overlookX, mallZ, 10)
    assert.equal(palmsMesh.getTotalIndices(), distantCount, "the far silhouette returns when the close cell leaves")
    grove(-4000, -4000)
    assert.equal(palmsMesh.isEnabled(), false)
  } finally {
    engine.dispose()
  }
})

test("returning to a grove reuses meshes and resets the camera cutaway", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const grove = growTrees(new Material("test", scene), false)
    function travel() {
      const camp = grove(0, 0)
      assert.ok(camp.length > 0 && camp.some((t) => t.near))
      assert.ok(camp.every((t) => t.tree.isVisible && t.tree.isEnabled()))
      assert.equal(new Set(camp.map((t) => t.tree)).size, camp.length)
      for (const { tree } of camp) tree.isVisible = false
      const hills = grove(320, 470)
      assert.ok(hills.some((t) => t.near))
      assert.ok(hills.every((t) => t.tree.isVisible && t.tree.isEnabled()))
    }
    travel()
    travel()
    const size = scene.meshes.length
    travel()
    assert.equal(scene.meshes.length, size)
  } finally {
    engine.dispose()
  }
})
