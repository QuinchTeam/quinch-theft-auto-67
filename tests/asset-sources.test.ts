import assert from "node:assert/strict"
import { test } from "node:test"
import { Constants } from "@babylonjs/core/Engines/constants.js"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { atlasTexture, surfaceTile, tilePixels } from "../client/src/rendering/pixels.js"
import { assetDependencies, auditSources, checkPublicFiles, checkSources } from "../scripts/assets/sources.js"

test("renderers own their imported helpers and every public asset is registered", () => {
  const { modules, publicFiles } = auditSources()
  assert.ok(modules > 0 && publicFiles > 0)
  const root = "world/vegetation/trees/forest"
  const helper = "world/vegetation/trees/branches"
  const graph = new Map([
    [root, [helper]],
    [helper, []],
  ])
  assert.equal(checkSources(graph, [root]), 2)
  graph.set("world/rocks/boulder", [])
  assert.throws(() => checkSources(graph, [root]), /Unregistered asset modules.*boulder/)
  assert.throws(() => checkSources(graph, ["world/missing"]), /Missing asset module world\/missing/)
  assert.throws(() => checkPublicFiles(["assets/unknown.glb"]), /Unregistered public assets.*unknown.glb/)
  assert.throws(() => checkPublicFiles([]), /Missing public asset/)
})

test("shared rendering and model builders stay independent of district assembly", () => {
  const feature = "world/buildings/house"
  const district = "world/districts/baguio/district"
  const graph = new Map([
    ["rendering/geometry", [feature]],
    [feature, [district]],
    [district, []],
  ])
  assert.throws(() => checkSources(graph, ["rendering/geometry"]), /Rendering cannot import/)
  assert.throws(() => checkSources(graph, [feature]), /Move reusable code out of the district/)
})

test("only runtime imports can connect builders to a renderer", () => {
  const root = "world/rocks/scatter"
  const deps = assetDependencies(
    root + ".ts",
    `
    import type { Boulder } from "./boulder.js"
    import { type Chip } from "./chip.js"
    export { type Ore } from "./ore.js"
    export * from "./quarry.js"
    import { type Shape, draw } from "./scree.js"
    const load = () => import("./loose.js")
  `,
  )
  assert.deepEqual(deps, ["world/rocks/quarry", "world/rocks/scree", "world/rocks/loose"])
  const graph = new Map<string, string[]>([
    [root, deps],
    ["world/rocks/boulder", []],
  ])
  for (const dep of deps) graph.set(dep, [])
  assert.throws(() => checkSources(graph, [root]), /Unregistered asset modules.*boulder/)
})

test("rendering dependencies can reach shared rules but cannot reach UI or server code", () => {
  const root = "rendering/lighting"
  const check = (source: string) =>
    checkSources(new Map([[root, assetDependencies(root + ".ts", source)]]), [root])
  assert.equal(check('import { elevation } from "../../../shared/terrain.js"'), 1)
  assert.throws(() => check('import "../ui/Game.js"'), /Rendering cannot import ui\/Game/)
  assert.throws(() => check('import("../../../server/auth.js")'), /Rendering cannot import .*server\/auth/)
})

test("a new renderer needs an explicit registration even inside an existing feature", () => {
  const file = "world/rocks/boulder.ts"
  for (const source of [
    'export function draw(g, material) { return g.mesh("boulder", material) }',
    'import { shader } from "../../rendering/shaders.js"',
    'import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"',
    'import { Mesh } from "@babylonjs/core/Meshes/mesh.js"',
  ])
    assert.throws(() => assetDependencies(file, source), /Register renderer world\/rocks\/boulder/)
  assert.deepEqual(assetDependencies(file, 'import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"'), [])
  assert.deepEqual(assetDependencies(file, "export function draw(g) { g.point(0, 0, 0, 0) }"), [])
})

test("district atlases keep their exact dimensions and use mipmaps where supported", (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  for (const needPOTTextures of [true, false]) {
    Object.defineProperty(engine, "needPOTTextures", { value: needPOTTextures, configurable: true })
    for (const [width, height] of [[8, 4], [8, 6], [7, 4]]) {
      const atlas = atlasTexture(scene, new Uint8Array(width * height * 4), width, height)
      const mips = !needPOTTextures || (width === 8 && height === 4)
      assert.equal(atlas.getSize().width, width)
      assert.equal(atlas.getSize().height, height)
      assert.equal(atlas.getInternalTexture()?.generateMipMaps, mips)
      assert.equal(atlas.wrapU, Constants.TEXTURE_CLAMP_ADDRESSMODE)
      assert.equal(atlas.wrapV, Constants.TEXTURE_CLAMP_ADDRESSMODE)
      assert.equal(
        atlas.samplingMode,
        mips ? Constants.TEXTURE_TRILINEAR_SAMPLINGMODE : Constants.TEXTURE_BILINEAR_SAMPLINGMODE,
      )
    }
  }
})

test("shared surface tiles reject incomplete or oversized RGBA data before upload", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    for (const size of [64, 256]) {
      assert.throws(
        () => surfaceTile(scene, "sample", new Uint8Array(size * size * 4)),
        /sample needs a 128 × 128 RGBA tile/,
      )
    }
    const tile = surfaceTile(scene, "sample", new Uint8Array(tilePixels * tilePixels * 4))
    assert.equal(tile.getSize().width, tilePixels)
    assert.ok(tile.getInternalTexture()?.generateMipMaps)
  } finally {
    engine.dispose()
  }
})
