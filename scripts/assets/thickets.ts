import assert from "node:assert/strict"
import { thicketPatch, thicketSites } from "../../client/src/world/vegetation/grass/thickets.js"
import { checkMesh } from "./mesh.js"

// Sample whole streamed patches, including the denser vegetation on a bend.
const patches = {
  roadside: [-310, -30],
  lakeside: [-430, 70],
  highland: [550, -370],
  meadow: [10, 10],
}
const limits = { near: 25000, light: 12000, middle: 5200 }

export function auditThickets() {
  const kinds = new Set<string>()
  let meshes = 0
  for (const [name, [x, z]] of Object.entries(patches)) {
    for (const plant of thicketSites(x, z, false)) kinds.add(plant.kind)
    let previous = Infinity
    for (const level of ["near", "light", "middle"] as const) {
      const label = `${name} scrub ${level}`
      previous = checkMesh(
        label,
        () => {
          const mesh = thicketPatch(x, z, level, level === "light")
          let blade = false,
            flower = false
          for (let i = 0; i < mesh.uvs.length / 2; i++) {
            const tag = mesh.uvs[2 * i + 1]
            const flex = mesh.colors[4 * i + 3]
            assert.ok(tag >= 4 && tag <= 7 && flex >= 0 && flex <= 1, label + " has invalid wind or paint")
            if (tag >= 6) flower = true
            else if (tag === 5 && flex > 0) blade = true
          }
          assert.ok(blade && flower, label + " needs leaves and flowers or seed heads")
          return mesh
        },
        Math.min(previous, limits[level]),
      )
      meshes++
    }
  }
  assert.deepEqual(kinds, new Set(["vine", "shrub", "fan", "talahib"]))
  return { designs: kinds.size, meshes }
}
