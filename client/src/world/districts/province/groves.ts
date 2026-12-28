import { grid } from "../../../../../shared/baguio/roads.js"
import { trailDistance } from "../../../../../shared/geography.js"
import { worldPoint } from "../../../../../shared/plots.js"
import { fieldAt, paddies } from "../../../../../shared/province/crops.js"
import { sandWidth } from "../../../../../shared/province/relief.js"
import { highways, roadStation, ruralRoad } from "../../../../../shared/province/roads.js"
import { homesteads } from "../../../../../shared/province/villages.js"
import { watercourse } from "../../../../../shared/province/water.js"
import { randomSequence } from "../../../../../shared/random.js"
import { bank, elevation, inland, nearby, siteClearance, trees } from "../../../../../shared/terrain.js"
import { villageClearance } from "../../../../../shared/village.js"

type Kind = "banana" | "bamboo" | "orchid" | "fern" | "heliconia"
export type Clump = { kind: Kind; x: number; y: number; z: number; seed: number }
const patchSize = 71

export function groves() {
  const patches = new Map<number, Clump[]>()
  const space = grid<Clump>(15)
  const choose = randomSequence(426317)
  function place(x: number, z: number, kind: Kind) {
    const seed = Math.floor(choose() * 0x7fffffff)
    if (x > -37 || x < -1780 || z < -913 || z > 536 || (x > -445 && z < -495)) return
    const key = Math.floor(x / patchSize) * 128 + Math.floor(z / patchSize)
    const clumps = patches.get(key) ?? []
    if (clumps.length >= 7) return
    // A mature bamboo clump costs roughly twice as much as a banana mat.
    if (kind === "bamboo" && clumps.filter((p) => p.kind === "bamboo").length >= 4) return
    if (space.near(x, z).some((t) => (x - t.x) ** 2 + (z - t.z) ** 2 < 5.75 ** 2)) return
    const large = kind === "banana" || kind === "bamboo"
    const margin = large ? 3.43 : 1.65
    if (inland(x, z) < sandWidth(x, z) + 6 || bank(x, z) < 6 || trailDistance(x, z) < margin) return
    if (siteClearance(x, z) < margin || villageClearance(x, z) < margin || ruralRoad(x, z).gap < 7.3) return
    if ((watercourse(x, z)?.edge ?? Infinity) < 9.3) return
    if (
      fieldAt(x, z) ||
      fieldAt(x + 1.6, z) ||
      fieldAt(x - 1.6, z) ||
      fieldAt(x, z + 1.6) ||
      fieldAt(x, z - 1.6)
    )
      return
    const near = nearby(x, z)
    if (near.trees.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < (large ? 2.7 : 1.04) ** 2)) return
    if (near.boulders.some((b) => (x - b.x) ** 2 + (z - b.z) ** 2 < (b.radius + 0.87) ** 2)) return
    const y = elevation(x, z)
    if (y < 3.5 || y > (large ? 96 : 119)) return
    // Only the culms in a stand share a root datum, never a neighbouring plant.
    // Reject sharp cuts before drawing the thin, non-blocking stems.
    const h = large ? 0.57 : 0.68
    for (const step of [-0.87, 0.87])
      if (Math.abs(elevation(x + step, z) - y) > h || Math.abs(elevation(x, z + step) - y) > h) return
    const p = { kind, x, y, z, seed }
    clumps.push(p)
    if (clumps.length === 1) patches.set(key, clumps)
    space.add(x, z, 6, 6, p)
  }

  // Kitchen gardens first. Start on the far side of the property boundary,
  // keeping the access road, crops and the farmstead's existing plantings clear.
  for (const house of homesteads)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const p = worldPoint(
          house,
          (house.width / 2 + 5.68 + choose() * 3.6) * side,
          (j - 1) * house.depth * 0.45,
        )
        place(p.x, p.z, j === 0 ? "banana" : j === 1 ? "heliconia" : "bamboo")
      }
    }
  for (const field of paddies) {
    const i = Math.floor(choose() * field.loop.length)
    const corner = field.loop[i]
    const length = Math.hypot(corner.x - field.x, corner.z - field.z)
    if (!length) continue
    const offset = 2.72 + choose() * 3.9
    place(
      corner.x + ((corner.x - field.x) * offset) / length,
      corner.z + ((corner.z - field.z) * offset) / length,
      choose() < 0.64 ? "banana" : "bamboo",
    )
  }
  for (const route of highways) {
    for (let m = 14; m < route.length - 12; m += 17 + 27 * choose()) {
      const side = choose() < 0.5 ? 1 : -1
      const p = roadStation(route, m, side * (route.width / 2 + 8.8 + choose() * 9.7))
      const type = choose()
      place(p.x, p.z, type < 0.41 ? "banana" : type < 0.74 ? "bamboo" : type < 0.91 ? "heliconia" : "fern")
    }
  }
  // Ground orchids and ferns grow in the actual shade of the island canopy.
  // Follow the existing tree survey rather than scattering them on open fields.
  for (const [x, z] of trees) {
    if (x > 0 || z < -915 || z > 540 || choose() > 0.261) continue
    const angle = choose() * Math.PI * 2
    const r = 1.69 + 4.25 * choose()
    const type = choose()
    place(
      x + Math.cos(angle) * r,
      z + Math.sin(angle) * r,
      type < 0.4 ? "orchid" : type < 0.74 ? "fern" : type < 0.93 ? "heliconia" : "bamboo",
    )
  }
  return [...patches.values()]
}
