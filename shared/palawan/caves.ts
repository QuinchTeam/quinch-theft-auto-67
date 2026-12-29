import { plot, worldPoint } from "../plots.js"
import type { Solid } from "../baguio/city.js"

function cave(name: string, x: number, z: number, length: number, angle: number, height: number) {
  return { ...plot(x, z, length, 19, angle), name, angle, height }
}

// Each passage joins two open pools. Local X goes from one mouth to the
// other. The cross section is common to the rock mesh and collision survey.
export const caves = [
  cave("Twin Lagoon", 1874, -1095, 34, 0, 24),
  cave("Secret Lagoon", 1278, -1241, 60, 0, 31),
  cave("Cathedral Cave", 1180, -1908, 78, Math.PI / 2, 38),
]
export type Cave = (typeof caves)[number]

export function caveSection(c: Cave, u: number) {
  const t = 2 * u / c.width
  const half = 5.45 + 0.88 * Math.cos(0.23 * u) + 0.62 * Math.sin(0.43 * u + c.x)
  const vault = -3.05 + 0.51 * Math.cos(0.19 * u) + 0.37 * Math.sin(0.46 * u)
  const crest = 5.7 + (c.height - 5.7) * (1 - t * t) + 2.1 * Math.sin(0.53 * u + c.z)
  return { half, vault, crest }
}

export function caveFloor(x: number, z: number, ground: number) {
  for (const c of caves) {
    if (Math.abs(x - c.x) > c.width / 2 + 22 || Math.abs(z - c.z) > c.width / 2 + 22) continue
    const dx = x - c.x, dz = z - c.z
    const u = dx * c.cos + dz * c.sin, v = dz * c.cos - dx * c.sin
    // The approach must fit both the diver at the chart pin and the
    // camera six metres behind. Taper into the shallows past the mouth.
    const t = Math.max(0, (Math.abs(u) - c.width / 2 - 8) / 14, (Math.abs(v) - 6.6) / 3.3)
    if (t >= 1) continue
    const bed = -10.6 + 0.82 * Math.sin(0.25 * u) + 0.031 * v * v + 0.22 * Math.cos(0.7 * v - 0.31 * u)
    return bed + (ground - bed) * t * t * (3 - 2 * t)
  }
  return ground
}

export function caveSolids(c: Cave) {
  const parts: Solid[] = []
  const step = 2
  for (let u = (step - c.width) / 2; u < c.width / 2; u += step) {
    const { half, vault, crest } = caveSection(c, u)
    const mid = worldPoint(c, u, 0)
    // Keep a clear central swim lane below the roof. The haunches of
    // the arch have a lower soffit at both walls.
    parts.push({ ...plot(mid.x, mid.z, step + 0.01, half * 2, c.angle), bottom: vault - 0.28, y: crest })
    for (const s of [-1, 1]) {
      const edge = worldPoint(c, u, (half - 0.82) * s)
      parts.push({ ...plot(edge.x, edge.z, step + 0.01, 1.64, c.angle), bottom: vault - 1.69, y: crest * 0.83 })
      const side = worldPoint(c, u, (half + c.depth / 2) * 0.5 * s)
      parts.push({ ...plot(side.x, side.z, step + 0.01, c.depth / 2 - half, c.angle), bottom: -Infinity, y: crest * 0.76 })
    }
  }
  return parts
}
