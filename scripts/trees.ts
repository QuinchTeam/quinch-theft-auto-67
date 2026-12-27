import { treeCatalog } from "../client/src/world/vegetation/trees/catalog.js"
import { atlasLayout } from "../client/src/world/vegetation/trees/impostors.js"
import { pixelsPerMetre, tilePixels } from "../client/src/rendering/pixels.js"
import { regionalModels } from "../client/src/world/vegetation/trees/sites.js"
import { species } from "../client/src/world/vegetation/trees/species.js"
import type { Geometry } from "../client/src/rendering/geometry.js"

function triangles(build?: (variant: number) => Geometry, variants = 1) {
  if (!build || !variants) return "—"
  const counts = Array.from({ length: variants }, (_, i) => build(i).indices.length / 3)
  const min = Math.min(...counts)
  const max = Math.max(...counts)
  return min === max ? min : `${min}–${max}`
}

const catalog = treeCatalog()
const total = catalog.reduce((sum, tree) => sum + tree.placements, 0)
const models = species.length + regionalModels.length
const atlases = {
  GPU: atlasLayout(models, false),
  "GPU (power-of-two)": atlasLayout(models, false, true),
  Software: atlasLayout(models, true),
  "Software (power-of-two)": atlasLayout(models, true, true),
}
const distant = `${atlases.GPU.trianglesPerTree} / ${atlases.Software.trianglesPerTree}`
console.log(`${catalog.length} designs across ${total} placements. Triangles per tree by detail level.`)
console.log(`Shared tree texture ${tilePixels} × ${tilePixels} at ${pixelsPerMetre} texels per metre.`)
console.log("Light is the software renderer's close mesh. Distant slice counts show GPU / software.")
console.table(
  catalog.map(({ group, name, placements, variants, near, light, middle, far, impostor }) => ({
    group,
    name,
    placements,
    near: triangles(near, variants),
    light: triangles(light, variants),
    middle: triangles(middle, variants),
    far: impostor ? distant : triangles(far, variants),
  })),
)
for (const [renderer, atlas] of Object.entries(atlases)) {
  const { width, height, slices, capacity } = atlas
  console.log(`${renderer} atlas ${width} × ${height} has ${slices} slices and ${capacity} full slots.`)
}
