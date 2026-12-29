import { islandClearance, islandRegion } from "../../../../../shared/palawan/survey.js"
import { elevation, inland, randomSequence, trees } from "../../../../../shared/terrain.js"
import type { RegionalSite } from "../../sites.js"
import { fan, shrub } from "../../vegetation/foliage.js"
import { local, pandan } from "./kit.js"

// Set the lower canopy in the shelter of existing coconut groves. Small
// palms grow on the sandward side. Never plant across an open beach.
function shoreline() {
  const sites: RegionalSite[] = []
  for (const [x, z] of trees) {
    if (!islandRegion(x, z)) continue
    const seed = Math.floor(x * 9517 + z * 881)
    if (seed % 3 || inland(x, z) > 24 || elevation(x, z) > 4) continue
    const random = randomSequence(seed)
    const a = 2 * Math.PI * random()
    const u = x + Math.cos(a) * 2.3, v = z + Math.sin(a) * 2.3
    if (!islandClearance(u, v) || sites.some((p) => (p.x - u) ** 2 + (p.z - v) ** 2 < 17 ** 2)) continue
    const y = elevation(u, v)
    if (Math.abs(elevation(u + 1, v) - elevation(u - 1, v)) > 0.45 ||
        Math.abs(elevation(u, v + 1) - elevation(u, v - 1)) > 0.45) continue
    const size = 1.08 + 1.22 * random()
    const roots: { dx: number; dz: number; h: number; radius: number }[] = []
    for (let i = 0; i < 6; i++) {
      const r = 0.86 + 2.3 * random(), angle = a + i * 2.4
      const dx = r * Math.cos(angle), dz = r * Math.sin(angle)
      const h = elevation(u + dx, v + dz)
      if (Math.abs(h - y) > 0.61 || !islandClearance(u + dx, v + dz)) continue
      roots.push({ dx, dz, h: h - y - 0.08, radius: 0.41 + 0.68 * random() })
    }
    sites.push({
      name: "Beach pandan #" + sites.length, x: u, y, z: v, radius: 6, minDetail: 1,
      model: (d) => local((f) => {
        pandan(f, 0, -0.06, 0, size, seed, d)
        for (const [i, { dx, dz, h, radius: r }] of roots.entries()) {
          if (!i) shrub(f, [dx, h + r * 0.51, dz], [r, r * 0.61, r], 0x568439, d, seed % 2 ? 0xf9b155 : 0xff9580)
          else if (i < 3 || d === 2) fan(f, [dx, h, dz], [r, 0.76 * r, r], i % 2 ? 0x709838 : 0x488450, d, seed + i)
        }
      }),
    })
  }
  return sites
}

export const beachGroves = shoreline()
