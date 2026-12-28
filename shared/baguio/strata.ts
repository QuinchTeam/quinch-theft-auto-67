import { bank, inland, riverHalfWidth, riverX, trailDistance } from "../geography.js"
import { lotDistance, plot, worldPoint } from "../plots.js"
import { randomSequence } from "../random.js"
import { elevation, nearby } from "../terrain.js"
import { headlands } from "./coast.js"
import { homeClearance } from "./homes.js"
import { closestRoute } from "./roads.js"

type Bank = "sea" | "reef" | "river"
type Outcrop = ReturnType<typeof plot> & {
  kind: Bank
  y: number
  slope: number
  bottom: number
  foot: number
  seed: number
  climb: true
}

// Short, faulted runs follow the contour. The +Z face of each block
// looks down the slope. Its pitched cap is also the walkable surface.
function survey() {
  const blocks: Outcrop[] = []
  const random = randomSequence(32923)
  function outcrop(
    kind: Bank,
    x: number,
    z: number,
    width: number,
    depth: number,
    angle: number,
    rise: number,
  ) {
    const cap = plot(x, z, width, depth, angle)
    const seed = Math.floor(random() * 65536)
    const slope = (random() - 0.5) * 0.46
    const r = Math.hypot(width, depth) / 2
    if (trailDistance(x, z) < r + 2 || closestRoute(x, z).gap < r + 2 || homeClearance(x, z) < r + 3) return
    if (nearby(x, z).trees.some(([u, v]) => lotDistance(cap, u, v) < 1.3)) return
    let foot = elevation(x, z),
      rim = foot
    for (const i of [-1, 0, 1])
      for (const j of [-1, 1]) {
        const p = worldPoint(cap, (i * width) / 2, (j * depth) / 2)
        if (kind === "river") {
          if (bank(p.x, p.z) < 3.2) return
        } else {
          const d = inland(p.x, p.z)
          // Keep a walkable strip at the waterline and a swimming channel
          // outside the broken reef, even where the coast turns inland.
          if (kind === "reef" ? d > -0.85 || d < -14 : d < 3.45) return
        }
        const h = elevation(p.x, p.z)
        foot = Math.min(foot, h)
        rim = Math.max(rim, h)
      }
    const y = kind === "reef" ? rise : Math.max(elevation(x, z) + rise, rim - 1.4)
    blocks.push({ ...cap, kind, y, slope, bottom: -Infinity, foot: foot - 1.8, seed, climb: true })
  }
  for (const [i, p] of headlands.entries()) {
    if (i % 2 || p.x < 865 || p.z > 720) continue
    const fault = Math.sin(i * 0.093) + 0.67 * Math.sin(i * 0.253 + 0.82)
    const angle = Math.atan2(-p.nx, p.nz)
    if (fault > -0.32) {
      const d = 7.5 + 3.1 * random()
      outcrop(
        "sea",
        p.x - p.nx * d,
        p.z - p.nz * d,
        6 + 6 * random(),
        5.4 + 4.3 * random(),
        angle + random() * 0.42 - 0.21,
        1.6 + (2.6 + 2.3 * fault) * random(),
      )
    }
    if (fault > 0.24) {
      const d = 15 + 5 * random()
      outcrop(
        "sea",
        p.x - p.nx * d,
        p.z - p.nz * d,
        8 + 5.2 * random(),
        7.3 + 4.6 * random(),
        angle - 0.15 + random() * 0.51,
        2.2 + (4.2 + 3 * fault) * random(),
      )
    }
    if (Math.cos(i * 0.16 + 1.7 * fault) > 0.06) {
      const d = 4.7 + random() * 2.5
      outcrop(
        "reef",
        p.x + p.nx * d,
        p.z + p.nz * d,
        3.3 + 4.8 * random(),
        2.6 + 3 * random(),
        angle + random() * 0.51 - 0.24,
        1.23 + 5.8 * random() ** 2,
      )
    }
  }
  const edge = (z: number) => riverX(z) + riverHalfWidth(z)
  for (let z = -427; z < 203; z += 5.3 + random() * 3.6) {
    const fault = Math.sin(0.087 * z) + 0.8 * Math.sin(0.134 * z + 1.7)
    if (Math.abs(z - 125) < 27 || fault < -0.74) continue
    const angle = Math.atan2(6, edge(z + 3) - edge(z - 3))
    const d = 9.1 + random() * 5.7
    outcrop(
      "river",
      edge(z) + d * Math.sin(angle),
      z - d * Math.cos(angle),
      7.9 + random() * 5.2,
      7 + random() * 4.2,
      angle + random() * 0.47 - 0.24,
      4.4 + 1.3 * fault + random() * 5.6,
    )
  }
  return blocks
}

export const crags = survey()
export type Crag = (typeof crags)[number]
