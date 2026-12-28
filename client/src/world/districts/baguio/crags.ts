import { crags, type Crag } from "../../../../../shared/baguio/strata.js"
import { randomSequence } from "../../../../../shared/random.js"
import { type Geometry, PaintedGeometry, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import type { Feature } from "../../sites.js"
import { finish } from "../../terrain/scenery.js"

// The cliff face and the loose scree use the same metre-based stone
// shader. It reads world-space positions, including height above water.
export type BaguioFeature = Feature & { stone?: boolean }
const shale = [0x948879, 0x817b72, 0x796f63, 0x7f7977, 0x696b69, 0x7a736b]
const basalt = [0x656466, 0x576066, 0x777472, 0x676966, 0x716c66, 0x746e63]
const cut = [
  [-1, -0.67],
  [-0.72, -1],
  [0.64, -1],
  [1, -0.63],
  [1, 0.67],
  [0.76, 1],
  [0.18, 1],
  [-0.48, 1],
  [-0.81, 0.88],
  [-1, 0.52],
]
function stack(g: Geometry, b: Crag, detail: Detail) {
  const colors = b.kind === "river" ? shale : basalt
  const random = randomSequence(b.seed)
  const rim = cut.map(([x, z]) => [
    x * (0.96 + random() * 0.085) * b.width * 0.5,
    z * (0.96 + random() * 0.09) * b.depth * 0.5,
    0.32 * random() - 0.16,
  ])
  const salt = random()
  const uvs = g instanceof PaintedGeometry ? g.uvs : undefined
  function point([x, y, z]: XYZ, tint: number, normal: XYZ) {
    const v = (y - b.foot) / (b.y - b.foot)
    uvs?.push(salt, b.kind === "reef" ? v * 0.52 : v)
    return g.point(x, y, z, tint, ...normal, finish.boulder)
  }
  // Longitudinal fractures lean in the same direction through all the
  // strata. Narrow beds erode more quickly and leave deep shadow lines.
  const lean = (random() - 0.5) * 1.36
  const cap = 0.87 + 0.108 * random()
  const ledge = 0.96 + 0.17 * random()
  function ring(t: number, scale: number, offset = 0) {
    return rim.map(([u, v, shear]): XYZ => {
      const warp = Math.sin(t * 3.14159)
      const spread = scale + shear * warp
      const x = u * spread + offset + lean * warp
      const z = v * spread
      const y = b.foot + (b.y + x * b.slope - b.foot) * t + shear * warp * 1.55
      return [b.x + x * b.cos - z * b.sin, y, b.z + x * b.sin + z * b.cos]
    })
  }
  let lower = ring(0, 1.04)
  function bed(t: number, scale: number, shift: number, colorIndex: number, tint = 0) {
    const upper = ring(t, scale, shift)
    for (let i = 0; i < lower.length; i++) {
      const j = (i + 1) % lower.length
      const a = lower[i],
        c = upper[i],
        d = upper[j]
      const nx = d[2] - c[2],
        nz = c[0] - d[0]
      const ny = (nx * (a[0] - c[0]) + nz * (a[2] - c[2])) / Math.max(0.04, c[1] - a[1])
      const n = Math.hypot(nx, ny, nz)
      const normal: XYZ = [nx / n, ny / n, nz / n]
      const col = tint || colors[(b.seed + colorIndex + Math.floor(i * 0.71)) % colors.length]
      g.quad(
        point(a, col, normal),
        point(lower[j], col, normal),
        point(d, col, normal),
        point(c, col, normal),
      )
    }
    lower = upper
  }
  if (detail) {
    const notch = 0.38 + random() * 0.24
    const r = 0.978 + 0.11 * random()
    bed(notch, r, 0.09, 1)
    if (b.seed % 5 !== 0) {
      bed(notch + 0.054, r - 0.085, 0, 0, 0x464645)
      bed(notch + 0.098, r + 0.015, -0.15, 0, 0x8f806c)
    }
    if (detail === 2 && b.seed % 3 === 1) {
      const vein = (cap + notch + 0.05) / 2
      bed(vein, ledge - 0.032, 0.13, 2)
      bed(vein + 0.031, ledge - 0.081, 0.03, 5, 0x544c46)
      bed(vein + 0.055, ledge + 0.01, 0, 4, b.kind === "reef" ? 0x929790 : 0xab9e88)
    }
  }
  bed(cap, ledge, 0, 3)
  bed(1, 1, 0, 2)
  const top: XYZ = [-b.slope * b.cos, 1, -b.slope * b.sin]
  const tint = b.kind === "reef" ? 0x999889 : 0x998d76
  const center = point([b.x, b.y, b.z], tint, top)
  const rimIndices = lower.map((p) => point(p, tint, top))
  for (let j = 0; j < lower.length; j++)
    g.indices.push(center, rimIndices[(j + 1) % lower.length], rimIndices[j])
}

export function cliffFeatures(): BaguioFeature[] {
  const groups = new Map<number, Crag[]>()
  for (const b of crags) {
    const k = Math.floor(b.x / 58) + Math.floor(b.z / 58) * 128
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k)!.push(b)
  }
  return Array.from(groups, ([k, blocks]) => {
    const x = blocks.reduce((sum, b) => sum + b.x, 0) / blocks.length
    const z = blocks.reduce((sum, b) => sum + b.z, 0) / blocks.length
    return {
      name: (blocks[0].kind === "river" ? "Asin Gorge " : "Kias Headlands ") + k,
      x,
      y: 0,
      z,
      angle: 0,
      stone: true,
      radius: Math.max(...blocks.map((b) => Math.hypot(x - b.x, z - b.z) + 9)),
      draw(g, detail) {
        for (const b of blocks) stack(g, b, detail)
      },
    }
  })
}
