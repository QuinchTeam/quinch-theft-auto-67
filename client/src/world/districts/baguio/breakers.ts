import { crags } from "../../../../../shared/baguio/strata.js"
import { worldPoint } from "../../../../../shared/plots.js"
import { elevation } from "../../../../../shared/terrain.js"
import type { WaterContacts } from "../../water/splashes.js"
import { maxSwell, surfaceHeight } from "../../water/waves.js"

// Sample the same wave field as the shader just off each seaward face.
// Crossing the lip on the way up produces one contact, even if the player
// stays here through a long crest. Leave room for player and car splashes.
export function createBreakers(contacts: Pick<WaterContacts, "splash">) {
  const reefs = crags
    .filter((b) => b.kind === "reef")
    .map((b) => {
      const { x, z } = worldPoint(b, ((b.seed % 7) - 3) * 0.055 * b.width, b.depth / 2 + 0.53)
      return { x, z, bed: elevation(x, z), above: true, last: -Infinity }
    })
  let next = 0
  return (x: number, y: number, z: number, now: number) => {
    if (y > 80 || x < 785 || z > 790 || (x < 1500 && z > -410)) return
    let nearest: (typeof reefs)[number] | undefined
    let height = 0,
      limit = 66 ** 2 - y ** 2
    for (const face of reefs) {
      const d = (face.x - x) ** 2 + (face.z - z) ** 2
      if (d > 66 ** 2) continue
      const surface = surfaceHeight(face.x, face.z, face.bed, now)
      const above = surface > 0.043 - 0.023 * face.bed
      if (above && !face.above && now >= next && now - face.last > 1.2 && d < limit) {
        nearest = face
        height = surface
        limit = d
      }
      face.above = above
    }
    if (nearest) {
      contacts.splash(nearest.x, height, nearest.z, 1.35 + Math.min(0.75, (2.8 * height) / maxSwell))
      nearest.last = now
      next = now + 0.31
    }
  }
}
