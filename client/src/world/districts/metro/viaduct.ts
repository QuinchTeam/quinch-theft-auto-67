import { streetHeight } from "../../../../../shared/metro/estero.js"
import type { Barrier, ManilaDeck } from "../../../../../shared/metro/transit.js"
import type { ViaductMember } from "../../../../../shared/metro/viaducts.js"
import { Frame, light, metal } from "../../../rendering/frame.js"
import type { XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { vine } from "../../vegetation/foliage.js"
import { finish } from "./material.js"
import { label } from "./signs.js"

const dark = 0x262d37,
  steel = 0x505566,
  zinc = 0x85828a,
  warm = 0xffe7b2,
  amber = 0xedaa49
const concrete = finish.cement
const key = (p: { x: number; z: number }) => Math.abs(Math.round(p.x * 31 + p.z * 79))

export function paint(f: Frame, u: number, v: number, w: number, d: number, tint: number, h = 0.031) {
  f.face(
    [
      [u - w * 0.5, h, v - d * 0.5],
      [u + w * 0.5, h, v - d * 0.5],
      [u + w * 0.5, h, v + d * 0.5],
      [u - w * 0.5, h, v + d * 0.5],
    ],
    [0, 1, 0],
    tint,
    finish.lane,
  )
}

function wornPatch(f: Frame, p: ManilaDeck, seed: number) {
  const side = seed % 2 ? 1 : -1
  const x = p.width * ((seed % 11) - 5) * 0.038
  const z = side * p.depth * 0.219
  const h = 0.016
  f.face(
    [
      [x - 0.96, h, z - 0.39],
      [x + 1.24, h, z - 0.61],
      [x + 1.16, h, z + 0.48],
      [x - 1.29, h, z + 0.38],
    ],
    [0, 1, 0],
    0x282f3a,
    finish.asphalt,
  )
  let v = z - 1.04
  let u = x - 0.88
  for (const k of [0.41, 0.17, 0.71, -0.08, 0.33, 0.13, 0.62]) {
    const top = h + 0.004
    f.face(
      [
        [u, top, v],
        [u + 0.044, top, v],
        [u + k + 0.058, top, v + 0.31],
        [u + k, top, v + 0.31],
      ],
      [0, 1, 0],
      0x151c22,
      finish.lane,
    )
    v += 0.31
    u += k
  }
}

// Lane marking and curb paint use the exact intervals surveyed by the
// crash barriers. The shoulder terminates at the tip of the merge.
export function flyover(f: Frame, p: ManilaDeck, d: Detail) {
  const w = p.width,
    t = p.depth,
    seed = key(p)
  f.box(0, -p.slab, 0, w, p.slab + 0.008, t, 0x3c414f, finish.asphalt)
  if (!d) return
  const shoulder = t <= 8.2 ? 0.81 : t < 12 ? 1.02 : 1.33
  for (const { u, length, side } of p.edges!) {
    const edge = side * t * 0.5
    f.box(u, -0.99, edge - side * 0.096, length, 0.94, 0.34, 0x938879, concrete)
    f.box(u, -0.33, edge + side * 0.093, length, 0.119, 0.19, p.stripe, finish.neon)
    paint(f, u, edge - side * shoulder, length, 0.13, warm)
    if (d < 2 || length < 0.6) continue
    f.box(
      u,
      0.013,
      edge - side * (shoulder + 0.11) * 0.5,
      length,
      0.046,
      shoulder - 0.36,
      0x87796c,
      finish.tiles,
    )
    for (let i = 1.03; i < length - 0.08; i += 3.25) {
      const a = u - length / 2 + i
      f.box(a, 0.047, edge - side * (shoulder - 0.16), 0.155, 0.027, 0.079, 0xffd76b, light)
    }
    if (length > 5 && seed % 7 === 0) {
      const v = edge - side * (shoulder * 0.5 + 0.09)
      paint(f, u, v, 1.22, 0.29, dark, 0.066)
      for (let i = -4; i <= 4; i++) paint(f, u + i * 0.13, v, 0.043, 0.27, zinc, 0.073)
    }
  }
  // Leave an opening where the arc shares the through lane.
  const merge = p.edges!.length < 2 || p.edges!.some((r) => r.length < w - 0.1)
  if (!merge || t >= 10) {
    for (const side of [-1, 1]) {
      paint(f, 0, side * 0.143, w, 0.098, amber)
      if (t > 11.6) {
        for (let i = 0.83; i < w - 0.7; i += 6.43) {
          const length = Math.min(w - i - 0.02, 3.11)
          paint(f, -w * 0.5 + i + length / 2, side * t * 0.227, length, 0.117, 0xe5e1dc)
        }
      }
    }
  }
  if (d < 2) return
  if (!merge && (w > 12 || seed % 3 === 1)) {
    // Expansion joint, retaining strips and reflecting median studs.
    const x = -w * 0.5 + 0.28
    paint(f, x, 0, 0.169, t - 0.4, dark, 0.042)
    for (const side of [-1, 1]) {
      paint(f, x + side * 0.081, 0, 0.029, t - 0.4, zinc, 0.047)
      f.box(side * 1.31, 0.015, 0, 0.127, 0.039, 0.083, amber, light)
    }
  }
  if (seed % 4 === 2 && !merge) wornPatch(f, p, seed)
  const low = streetHeight - p.y
  if (low > -2.48 && low < 0) {
    // The solid toe of a ramp reaches the pavement, including at its
    // steeper end where a rectangular block would float.
    const lower = low - (Math.abs(p.slope ?? 0) * w) / 2 - 0.16
    f.box(0, lower, 0, w, -lower, t - 0.39, 0x82786b, concrete)
  }
  for (const side of [-1, 1]) {
    f.box(0, -1.28, side * t * 0.248, w, 0.26, 0.43, steel, metal)
    f.box(0, -1.33, side * t * 0.248, w, 0.093, 0.74, 0x7e5049, metal)
    f.box(0, -1.204, side * t * 0.388, w, 0.16, 0.148, 0x6d7979, finish.pipe)
    if (w > 12 || seed % 5 === 0) {
      f.box(0, -1.204, side * t * 0.305, 3.76, 0.139, 0.33, dark, metal)
      f.box(0, -1.23, side * t * 0.305, 3.47, 0.063, 0.22, warm, light)
    }
  }
}

// A continuous Jersey barrier on the road. Pedestrian stairs have open
// galvanized balusters so the sidewalk and the turns below stay visible.
export function barrier(f: Frame, p: Barrier, d: Detail) {
  const w = p.width
  const walk = p.kind === "walk" || p.kind === "stairs" || p.kind === "platform" || p.kind === "concourse"
  if (walk) {
    f.box(0, -0.971, 0, w, 0.192, 0.291, 0x877b71, concrete)
    f.box(0, -0.078, 0, w, 0.102, 0.129, p.stripe, metal)
    f.box(0, -0.476, 0, w, 0.071, 0.081, zinc, metal)
    if (d === 2) f.box(0, -0.855, 0, w, 0.056, 0.304, p.stripe, finish.neon)
    const n = Math.ceil(w / (d === 2 ? 1.31 : 3.5))
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w * (i + 0.5)) / n
      f.box(x, -0.82, 0, 0.084, 0.81, 0.108, steel, metal)
    }
    return
  }
  f.box(0, -0.953, 0, w, 0.862, 0.258, 0x847c77, concrete)
  f.box(0, -0.112, 0, w, 0.136, 0.322, p.stripe, finish.neon)
  if (d !== 2 || w < 0.6) return
  f.box(0, -0.939, 0, w, 0.284, 0.42, 0x6b6b70, concrete)
  f.box(0, -0.276, 0, w, 0.078, 0.322, dark, metal)
  const side = p.side
  const n = Math.ceil(w / 5.3)
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w * (i + 0.57)) / n
    f.box(x, -0.81, 0, 0.096, 0.725, 0.327, zinc, metal)
    f.box(x, -0.54, -side * 0.179, 0.195, 0.133, 0.061, amber, light)
  }
  const seed = key(p)
  if (p.kind !== "flyover" || w < 3.8 || (w < 11 && seed % 6 !== 0) || (w >= 11 && seed % 2 !== 0)) return
  const pole = w * 0.24
  const start: XYZ = [pole, 3.87, 0],
    end: XYZ = [pole, 4.69, -side * 1.18]
  f.box(pole, -0.56, 0, 0.139, 4.49, 0.151, dark, metal)
  f.g.tube(start, end, 0.085, 0.055, zinc, 5, metal, metal)
  f.box(pole, 4.628, -side * 1.56, 0.34, 0.141, 1.09, steel, metal)
  f.box(pole, 4.593, -side * 1.64, 0.282, 0.049, 0.81, 0xffdeb2, light)
}

function shaft(f: Frame, w: number, d: number, h: number, tint: number) {
  // Cast octagonal corners keep the columns legible from an oblique angle.
  const a = w / 2,
    b = d / 2,
    c = Math.min(a, b) * 0.28
  const edge = [
    [-a + c, -b],
    [a - c, -b],
    [a, -b + c],
    [a, b - c],
    [a - c, b],
    [-a + c, b],
    [-a, b - c],
    [-a, -b + c],
  ]
  for (const [i, [x, z]] of edge.entries()) {
    const [u, v] = edge[(i + 1) % edge.length]
    const inv = 1 / Math.hypot(x - u, z - v)
    f.face(
      [
        [x, 0, z],
        [u, 0, v],
        [u, h, v],
        [x, h, z],
      ],
      [(v - z) * inv, 0, (x - u) * inv],
      tint,
      concrete,
    )
  }
}

export function pier(f: Frame, p: ViaductMember, h: number, d: Detail) {
  const w = p.width,
    depth = p.depth,
    seed = key(p)
  const cap = Number.isFinite(p.bottom)
  if (!d || cap) f.box(0, 0, 0, w, h, depth, cap ? 0x675f5d : 0x908276, concrete)
  if (!d) return
  if (cap) {
    f.box(0, 0, 0, w + 0.02, 0.149, depth + 0.064, dark, metal)
    if (p.stripe) {
      f.box(0, h - 0.384, 0, w + 0.057, 0.185, depth + 0.061, p.stripe, finish.neon)
      if (d === 2) {
        for (const side of [-1, 1]) {
          f.box(side * w * 0.25, -0.084, 0, 2.64, 0.11, 0.45, dark, metal)
          f.box(side * w * 0.25, -0.119, 0, 2.4, 0.054, 0.32, warm, light)
          if (seed % 4 === 0) {
            const x = side * (w * 0.5 - 0.88),
              z = side * (depth * 0.5 + 0.04)
            vine(f, [x, h - 0.04, z], [x - 0.4, -1.3, z], 0.53, 0x529351, 1)
          }
        }
      }
    }
    return
  }
  shaft(f, w, depth, h, seed % 3 ? 0x90867a : 0x837f77)
  const flare = Math.min(h * 0.4, 1.21)
  const reach = Math.min(h * 0.24, 1.87)
  f.box(0, h - 0.46, 0, w + reach, 0.46, depth + 0.12, steel, concrete)
  for (const s of [-1, 1]) {
    const a = s * w * 0.48,
      b = s * (w + reach) * 0.5,
      z = s * depth * 0.47
    f.face(
      [
        [a, h - flare - 0.4, z],
        [b, h - 0.46, z],
        [b, h - 0.46, -z],
        [a, h - flare - 0.4, -z],
      ],
      [s * 0.72, -0.696, 0],
      0x756e69,
      concrete,
    )
    for (const v of [-1, 1])
      f.face(
        [
          [a, h - flare - 0.4, z * v],
          [b, h - 0.46, z * v],
          [a, h - 0.46, z * v],
        ],
        [0, 0, v * s],
        0x91877d,
        concrete,
      )
  }
  f.box(0, 0, 0, w + 0.18, 0.246, depth + 0.18, dark, concrete)
  if (d < 2) return
  for (let i = 0; i < 4; i++)
    f.box(0, 0.24 + i * 0.233, 0, w + 0.055, 0.234, depth + 0.055, i % 2 ? dark : amber, concrete)
  if (h > 6) {
    f.box(0, 1.26, 0, w + 0.08, 0.109, depth + 0.082, p.stripe ?? zinc, metal)
    const side = seed % 2 ? 1 : -1
    const u = side * w * 0.22,
      v = depth / 2 + 0.076
    f.box(u, 0.21, v, 0.125, h - 0.543, 0.133, 0x77736b, finish.pipe)
    for (let i = 2.11; i < h - 0.51; i += 5.8) f.box(u, i, v, 0.212, 0.09, 0.18, steel, metal)
    if (seed % 3 === 1) {
      vine(f, [-u, 0.18, -v], [-u * 0.37, Math.min(6.73, h - 0.37), -v], 0.48, 0x548d45, 1)
    }
  }
}

export function footbridge(f: Frame, p: ManilaDeck, d: Detail) {
  if (!d) return
  const w = p.width
  for (const side of [-1, 1]) {
    f.box(0, 2.73, side * 1.21, w + 1.12, 0.151, 2.55, 0x297078, finish.sheet)
    f.box(0, 2.658, side * 2.443, w, 0.204, 0.123, amber, metal)
    f.box(0, -0.66, side * 2.33, w, 0.576, 0.165, steel, metal)
    const front = new Frame(f.g, side > 0 ? 2 : 0, 2.41)
    front.box(0, 1.13, 0, 6.65, 1.54, 0.11, dark, metal)
    label(front, "TAWIRAN", 0, 1.24, -0.073, 6.41, 1.32)
    const count = d === 2 ? Math.ceil((w - 8.22) / 3.54) : 2
    for (let i = 0; i <= count; i++) {
      const x = (i / count - 0.5) * (w - 8.22)
      f.box(x, 0, side * 2.14, 0.16, 2.81, 0.194, 0x3d565c, metal)
      if (d !== 2) continue
      f.g.tube([x, 1.73, side * 2.14], [x, 2.71, side * 1.08], 0.068, 0.068, zinc, 4, metal, metal)
      if (side < 0) f.box(x, 2.648, 0, 0.139, 0.146, 4.76, steel, metal)
    }
    if (d !== 2) continue
    front.box(0, 1.03, 0, 6.97, 0.086, 0.3, amber, light)
    f.box(0, 2.615, side * 0.93, w, 0.086, 0.109, warm, light)
    paint(f, 0, side * 0.23, w - 0.18, 0.131, amber)
  }
}
