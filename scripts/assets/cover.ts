import assert from "node:assert/strict"
import { createGroundCover } from "../../client/src/world/vegetation/grass/cover.js"
import { coverForms, type CoverKind } from "../../client/src/world/vegetation/grass/litter.js"
import { checkMesh, checkPaint } from "./mesh.js"

const limits: Record<CoverKind, number> = { grass: 24, pebble: 20, weed: 26, leaf: 10 }

export function auditGroundCover() {
  const forms = Object.keys(coverForms) as CoverKind[]
  for (const kind of forms) checkMesh("ground cover " + kind, coverForms[kind], limits[kind], "projection")
  checkPaint((scene) => {
    const cover = createGroundCover(scene, false)
    cover.update({ x: 5, y: 26, z: -5 }, () => () => 26)
    assert.equal(scene.meshes.length, forms.length)
    const { width, height } = cover.shade.texture.getSize()
    assert.equal(width * height, 64 * 64, "Grass root shadow texture budget")
    assert.equal(cover.shade.area.z, 12, "Grass shadow range")
    for (const mesh of scene.meshes) {
      assert.ok(mesh.hasThinInstances && mesh.material === cover.material)
      for (const attr of ["world0", "world1", "world2", "world3", "instanceColor"])
        assert.ok(mesh.getVertexBuffer(attr)?.getIsInstanced(), mesh.name + " needs per-instance " + attr)
    }
    return [cover.material]
  })
  return forms.length
}
