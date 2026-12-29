import { seaStacks, type Stack } from "../../../../../shared/palawan/karst.js"
import { PaintedGeometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import type { RegionalSite } from "../../sites.js"
import { finish } from "../../terrain/scenery.js"
import { mixColor } from "../../vegetation/trees/branches.js"
import { fan, shrub, vine } from "../../vegetation/foliage.js"
import { local } from "./kit.js"

// A face has one fractured normal. Its corners can carry separate
// lighting values while keeping the rock's world-space mineral grain.
export function rockFace(g: PaintedGeometry, p: XYZ[], out: XYZ, tint: number, seed: number,
  kind: number = finish.boulder, light?: (at: XYZ) => number) {
  const [a, b, c] = p
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
  const ex = c[0] - a[0], ey = c[1] - a[1], ez = c[2] - a[2]
  const x = dy * ez - dz * ey, y = dz * ex - dx * ez, z = dx * ey - dy * ex
  const r = Math.hypot(x, y, z)
  if (r < 1e-7) return
  const s = (x * out[0] + y * out[1] + z * out[2] < 0 ? -1 : 1) / r
  const first = g.positions.length / 3
  for (const v of p) {
    const weight = light ? light(v) : Math.max(0, Math.min(1, v[1] * 0.045))
    g.point(...v, tint, x * s, y * s, z * s, kind, seed, weight)
  }
  g.indices.push(first, first + 1, first + 2)
  if (p.length === 4) g.indices.push(first, first + 2, first + 3)
}

const limestone = [0x79908d, 0x958f81, 0x818985, 0x828488, 0x646f70, 0x757f7a]

// Joint lines run through several strata. The tide eats into the same
// flutes that continue up the cliff, leaving an overhang just above spray.
function stack(g: PaintedGeometry, rock: Stack, d: Detail) {
  const { x, z, height: h, radius: r, seed } = rock
  const n = [9, 16, 32][d]
  const salt = (seed % 1049) / 1049
  const angle = (i: number) => i * TAU / n + seed
  const band = (a: number) => 0.48 * Math.sin(3 * a + seed) + 0.36 * Math.cos(5 * a) + 0.16 * Math.sin(9 * a)
  const cut = (a: number) => Math.sin(a * 7 + salt) * 0.51 + Math.cos(a * 13 + 5 * seed) * 0.49
  const strata = limestone[seed % limestone.length]
  function ring(y: number, width: number, warp: number) {
    const t = Math.max(0, y / h)
    return Array.from({ length: n }, (_, i): XYZ => {
      const a = angle(i), seam = band(a)
      const fluting = 0.12 * seam + 0.084 * cut(a) + warp * (0.085 * Math.sin(a * 3 + t * 7) + 0.061 * cut(a + t))
      const u = r * width * (1 + fluting)
      const shift = r * t * (0.063 + salt * 0.22)
      return [x + u * Math.cos(a) + shift * Math.cos(seed),
        y + Math.min(0.11 * h, r * 0.46) * warp * (0.72 * seam + 0.28 * Math.sin(4 * a + y)),
        z + u * Math.sin(a) + shift * Math.sin(seed)]
    })
  }
  let base = ring(-44, 1.34, 0)
  const layer = (y: number, width: number, warp: number, colour: number) => {
    const rim = ring(y, width, warp)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = angle(i + 0.5)
      const light = band(a) * 0.5 + 0.5 * cut(a)
      const tint = mixColor(colour, light < 0 ? 0x232f32 : 0xe7e2ca, Math.abs(light) * 0.58)
      const normal: XYZ = [Math.cos(a), 0, Math.sin(a)]
      const v = [base[i], base[j], rim[j], rim[i]]
      if (d && warp > 0.48) {
        rockFace(g, [v[0], v[1], v[2]], normal, tint, salt)
        rockFace(g, [v[2], v[3], v[0]], normal, mixColor(tint, strata, 0.17), salt)
      } else rockFace(g, v, normal, tint, salt)
    }
    base = rim
  }
  const lip = Math.min(h * 0.21, 0.58 + 1.76 * salt)
  const erosion = Math.min(1, lip / Math.min(0.11 * h, r * 0.46))
  const ledge = 0.94 + 0.11 * Math.sin(seed)
  if (d) layer(-2.24, 1.04, 0.08, 0x566d64)
  layer(0.08, 0.91, erosion * 0.13, 0x4d6260)
  if (d) layer(lip * 0.51, 0.846, erosion * 0.23, 0x3e4946)
  layer(lip, ledge, erosion * 0.48, 0x9c9d91)
  if (d === 2) layer(h * 0.29, 0.912, 0.39, strata)
  layer(h * (0.39 + 0.11 * salt), 0.924, 0.8, strata)
  if (d) layer(h * (0.49 + 0.11 * salt), 0.726, 0.71, 0x6c7667)
  if (d === 2) layer(h * 0.674, 0.77, 0.61, 0x91938a)
  layer(h * 0.797, 0.632, 1, strata)
  if (d) layer(h * 0.853, 0.45, 0.79, 0x6b765e)
  layer(h * 0.95, 0.341, 0.52, 0x797f6e)
  const tip: XYZ = [x + r * 0.18 * Math.cos(seed), h, z + r * 0.18 * Math.sin(seed)]
  for (let i = 0; i < n; i++)
    rockFace(g, [base[i], tip, base[(i + 1) % n]], [0, 1, 0], 0x606e4f, salt)
}

function greenery(rocks: Stack[], x: number, z: number, d: Detail) {
  return local((f) => {
    for (const r of rocks) {
      if (r.radius < 2.8) continue
      const u = r.x - x, v = r.z - z
      const size = Math.min(4.9, 0.38 * r.radius)
      const a = Math.cos(r.seed), b = Math.sin(r.seed)
      const top: XYZ = [u + 0.18 * r.radius * a, r.height * 0.984, v + 0.18 * r.radius * b]
      shrub(f, top, [size, size * 0.62, size * 0.89], r.seed % 3 ? 0x40692b : 0x4e7839, d)
      if (d) {
        const middle: XYZ = [u + r.radius * 0.79 * a, r.height * 0.48, v + r.radius * 0.79 * b]
        fan(f, middle, [size, size * 0.82, size], 0x678b39, d, r.seed)
        vine(f, middle, [u + r.radius * a, middle[1] - size * 1.5, v + r.radius * b],
          size * 0.21, 0x436e34, d)
      }
    }
  })
}

// Group neighbouring needles for streaming, keeping both draw count and
// the distance from the closest rock to the patch boundary small.
function crags() {
  const groups: Stack[][] = []
  for (const r of seaStacks) {
    const near = groups.find((g) => g.length < 6 && Math.hypot(g[0].x - r.x, g[0].z - r.z) < 48)
    if (near) near.push(r)
    else groups.push([r])
  }
  const sites: RegionalSite[] = []
  for (const [i, group] of groups.entries()) {
    const x = group.reduce((sum, r) => sum + r.x, 0) / group.length
    const z = group.reduce((sum, r) => sum + r.z, 0) / group.length
    const radius = Math.max(...group.map((r) => Math.hypot(r.x - x, r.z - z, r.height) + r.radius))
    sites.push({
      name: "Limestone fins #" + i, x, y: 0, z, radius, stone: true,
      model(d) {
        const g = new PaintedGeometry()
        for (const r of group) stack(g, r, d)
        return g
      },
    })
    if (group.some((r) => r.radius >= 2.8)) sites.push({
      name: "Clifftop shrubs #" + i, x, y: 0, z, radius,
      model: (d) => greenery(group, x, z, d),
    })
  }
  return sites
}

export const karstSites = crags()
