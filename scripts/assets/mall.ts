import assert from "node:assert/strict"
import { Geometry } from "../../client/src/rendering/geometry.js"
import { mallExhibits } from "../../client/src/world/moa/district.js"
import { mallSkyline } from "../../client/src/world/moa/far.js"
import { columns, plates, rows } from "../../client/src/world/moa/kit.js"
import { bayMaterial } from "../../client/src/world/moa/material.js"
import { checkMesh, checkPaint } from "./mesh.js"

// Test exactly the LODs drawn by the mall streamer. Furnishings are culled
// entirely at skyline distance. Every mesh must fit its streaming
// footprint, including rotated spans, returns, handrails and suspended art.
export function auditMall() {
  checkPaint((scene) => [bayMaterial(scene).material])
  checkMesh("MOA distant skyline", mallSkyline, 1200, "projection")
  const exhibits = mallExhibits()
  const limits = [6500, 14_000, 35_000]
  let meshes = 0
  for (const exhibit of exhibits) {
    let last = 0
    for (const detail of [0, 1, 2] as const) {
      if (exhibit.zone === "inside" && !detail) continue
      const label = exhibit.name + " at LOD " + detail
      const build = () => {
        const g = new Geometry()
        exhibit.draw(g, detail)
        return g
      }
      let source: Geometry | undefined
      const triangles = checkMesh(label, () => (source = build()), limits[detail], "projection")
      assert.ok(last <= triangles, label + " loses detail")
      last = triangles
      meshes++
      const { positions, indices, colors } = source!
      for (let i = 0; i < positions.length; i += 3) {
        const dx = positions[i] - exhibit.u,
          dz = positions[i + 2] - exhibit.v
        if (dx * dx + dz * dz > (exhibit.radius + 0.05) ** 2)
          assert.fail(label + " exceeds its culling radius")
      }
      for (let i = 0; i < indices.length; i += 3) {
        const index = indices[i] * 4 + 3,
          paint = colors[index]
        if (paint !== colors[indices[i + 1] * 4 + 3] || paint !== colors[indices[i + 2] * 4 + 3])
          assert.fail(label + " mixes finishes across a triangle")
        if (paint >= 30 && paint < 33) {
          const plate = (paint - 30) * 256 + Math.round(colors[index - 1] * 255)
          if (!plates[plate]?.text) assert.fail(label + " references missing lettering")
        }
      }
    }
  }
  assert.ok(plates.length <= columns * rows, "Mall lettering exceeds the atlas capacity")
  return { sites: exhibits.length, meshes, signs: plates.length }
}
