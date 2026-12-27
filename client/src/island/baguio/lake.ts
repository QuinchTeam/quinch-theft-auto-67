import { pontoons, swans } from "../../../../shared/baguio/city.js"
import { landmarks } from "../../../../shared/baguio/grade.js"
import { lake, lakeShore } from "../../../../shared/baguio/water.js"
import { Frame, concrete, glass, light, planks, tile, woven } from "../architecture.js"
import { Geometry, TAU, type XYZ } from "../geometry.js"
import {
  at,
  beam,
  bench,
  brass,
  canopy,
  column,
  cream,
  iron,
  parasol,
  planter,
  railing,
  ring,
  roof,
  signboard,
  type Detail,
} from "./details.js"
import type { Feature } from "./district.js"

function swan(g: Geometry, hue: number, detail: Detail) {
  const f = new Frame(g)
  g.loft(
    [
      [-0.47, 0.98, 2.15],
      [0.03, 1.76, 2.91],
      [0.61, 1.96, 3.32],
      [0.79, 1.83, 3.19],
      [0.74, 1.56, 2.86],
      [0.19, 1.42, 2.55],
    ],
    hue,
    16,
  )
  g.loft(
    [
      [0.14, 1.82, 3.04],
      [0.32, 1.89, 3.2],
    ],
    0xb23b39,
    16,
  )
  f.box(0, 0.23, 0, 2.87, 0.12, 4.7, 0x315459, planks)
  // Forward-swept breast, S-shaped neck, brow and a dark surround to the beak.
  g.loft(
    [
      [0.46, 0.93, 0.84, 0, -2.13],
      [1.16, 0.81, 0.66, 0, -2.27],
      [1.82, 0.49, 0.48, 0, -2.36],
      [2.46, 0.285, 0.33, 0, -2.19],
      [3.05, 0.27, 0.26, 0, -1.91],
      [3.62, 0.31, 0.31, 0, -1.98],
      [3.91, 0.38, 0.38, 0, -2.26],
    ],
    hue,
    12,
  )
  g.oval([0, 3.9, -2.42], [0.54, 0.54, 0.76], hue, 12)
  g.oval([0, 3.84, -2.97], [0.43, 0.31, 0.31], 0x3c3134, 10)
  g.tube([0, 3.79, -3.02], [0, 3.59, -3.84], 0.31, 0.117, 0xee7632, 10)
  for (const side of [-1, 1]) {
    g.oval([side * 0.419, 4.045, -2.77], [0.095, 0.136, 0.123], iron, 8)
    g.oval([side * 0.476, 4.095, -2.8], [0.046, 0.05, 0.05], cream, 6)
    g.oval([side * 1.55, 0.94, 0.43], [0.418, 0.62, 1.84], hue, 9)
    if (detail) {
      for (let i = 0; i < 5; i++) {
        const y = 0.93 + i * 0.176,
          z = 0.68 + i * 0.29
        g.tube(
          [side * 1.76, y - 0.15, z - 0.73],
          [side * 1.47, y + 0.29, z + 1.08],
          0.275,
          0.031,
          i % 2 ? hue : cream,
          8,
        )
      }
      f.box(side * 0.68, 0.48, 0.75, 1.13, 0.39, 1.08, 0x9d413f)
      f.box(side * 0.68, 0.69, 1.24, 1.14, 0.99, 0.28, 0xe4ac69)
      f.beam([side * 0.45, 0.55, -0.84], [side * 0.45, 1.12, -0.72], 0.055, iron)
      f.box(side * 0.46, 0.48, -0.85, 0.5, 0.15, 0.35, iron)
      f.beam([side * 1.26, 0.77, -1.3], [side * 1.26, 0.77, 1.82], 0.054, brass)
    }
  }
  if (detail) ring(f, 0, 1.1, -0.75, 0.44, 0.063, iron, true)
  g.tube([0, 0.7, 2.15], [0, 2.12, 3.18], 0.67, 0.045, hue, 9)
}

function dock(g: Geometry, w: number, d: number, detail: Detail) {
  const f = new Frame(g)
  f.box(0, -0.32, 0, w, 0.31, d, 0x956040, planks)
  if (!detail) return
  const count = Math.ceil(d / 0.44)
  for (let i = 0; i < count; i++)
    f.box(
      0,
      -0.055,
      ((i + 0.5 - count / 2) * d) / count,
      w,
      0.074,
      d / count - 0.018,
      i % 3 ? 0xb78454 : 0xc28d60,
    )
  for (const side of [-1, 1])
    for (const t of [-1, 1]) {
      const x = side * (w / 2 - 0.23),
        z = t * (d / 2 - 0.26)
      column(f, x, -4, z, 4.74, 0.19, beam)
      column(f, x, 0.52, z, 0.12, 0.213, cream)
      f.oval([x, 0.76, z], [0.218, 0.105, 0.218], brass)
      if (detail === 2) ring(f, x, 0.37, z, 0.21, 0.045, cream)
    }
}

function pavilion(g: Geometry, detail: Detail) {
  const f = new Frame(g)
  const paints = [0xad3930, 0x7e292b, 0xeb7748]
  for (let i = 0; i < 2; i++) {
    const y = 6.3 + i * 3.64,
      r = i === 0 ? 9.3 : 5.2
    g.loft(
      [
        [y, r, r],
        [y + 0.35, r * 0.84, r * 0.84],
        [y + 1.36, r * 0.564, r * 0.564],
        [y + 3.03, r * 0.24, r * 0.24],
      ],
      paints[i],
      8,
      tile,
    )
    g.loft(
      [
        [y - 0.31, r, r],
        [y, r, r],
      ],
      brass,
      8,
    )
    if (!detail) continue
    for (let k = 0; k < 8; k++) {
      const a = (k * TAU) / 8
      f.beam(
        [r * Math.cos(a), y + 0.036, r * Math.sin(a)],
        [r * 0.24 * Math.cos(a), y + 3.04, r * 0.24 * Math.sin(a)],
        0.119,
        paints[2],
      )
    }
  }
  f.box(0, 8.48, 0, 5, 1.63, 5, 0x973730)
  column(f, 0, 12.8, 0, 1.88, 0.164, brass)
  f.oval([0, 14.65, 0], [0.38, 0.53, 0.38], brass, 10)
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const x = side * 5.3,
        z = end * 5.3
      column(f, x, 0, z, 6.51, 0.32, 0x9c3426)
      column(f, x, 0, z, 0.82, 0.48, 0x8f8372)
      column(f, x, 5.7, z, 0.57, 0.49, brass)
      f.beam([x, 4.05, z], [side * 2.96, 6.27, z], 0.16, 0x963629)
      f.beam([x, 4.05, z], [x, 6.27, end * 2.96], 0.16, 0x963629)
      if (detail) {
        f.beam([x, 6.24, z], [x, 5.4, z], 0.033, brass)
        f.oval([x, 5.21, z - 0.51], [0.44, 0.65, 0.44], 0xff9860, 8, light)
      }
    }
  f.box(0, 6.19, 0, 11.54, 0.17, 11.54, 0x603625, planks)
  if (!detail) return
  for (let side = 0; side < 4; side++) {
    const edge = new Frame(g, side, 5.43)
    edge.box(0, 5.81, 0, 10.6, 0.49, 0.36, 0x246059)
    for (const s of [-1, 1]) railing(edge, s * 3.9, 0, 0, 2.2, 1.11, 0x973930)
    if (side % 2) bench(edge, 0, 0.01, 0.58, 0xa44a32, 3.88)
  }
  signboard(f, "Island Pavilion", 0, 4.1, -5.46, 6.82, 1.62)
}

function boathouse(g: Geometry, detail: Detail) {
  const f = new Frame(g)
  f.box(0, -1, 2, 33, 7.5, 10, 0x218080, planks)
  roof(f, 0, 6.46, 2, 35, 12, 2.72, 0xad392b)
  for (const u of [-11, 0, 11]) {
    f.panel(u, 0.13, -3.03, 8.72, 4.56, 0x673925)
    f.panel(u, 0.48, -3.09, 8.26, 3.92, 0x263f44, glass)
    f.box(u, 0.19, -3.11, 9.2, 1.13, 0.73, 0xc27b3e)
    for (const side of [-1, 1]) f.box(u + side * 4.48, 0, -3.18, 0.34, 6.3, 0.61, cream)
    if (detail) {
      canopy(f, u, 3.85, -3.33, 9.8, 2.34, 0xbf332c, cream, 11)
      for (const s of [-1, 1]) {
        const x = u + s * 3.19
        ring(f, x, 2.72, -3.57, 0.68, 0.17, 0xff6a36, true, 16)
        for (const t of [-1, 1]) f.box(x + t * 0.66, 2.57, -3.57, 0.37, 0.29, 0.37, cream)
      }
    }
  }
  signboard(f, "Burnham Lake", 0, 5.05, -4.1, 14.4, 2.75)
  if (!detail) return
  const back = new Frame(g, 2, 7)
  signboard(back, "Boats", 0, 3.47, -0.14, 8.5, 2.33)
  for (let k = 0; k < 10; k++) {
    const x = (k < 5 ? -14.1 : 6.6) + (k % 5) * 1.83
    back.box(x, 1.45, -0.23, 1.41, 1.7, 0.38, k % 2 ? 0xfb783c : 0xffad39, woven)
    back.box(x, 1.45, -0.44, 0.2, 1.7, 0.08, iron)
    for (let t = 0; t < 2; t++) back.box(x, 1.73 + t * 0.64, -0.45, 1.42, 0.15, 0.077, cream)
    back.oval([x, 3.17, -0.34], [0.31, 0.42, 0.27], 0x294746)
  }
  for (const s of [-1, 1]) {
    planter(f, s * 13, 0.02, -4.43, 5.05, 0xfaa347, detail === 2)
    for (let i = 0; i < 4; i++) {
      const u = s * (5.63 + i * 1.51)
      f.beam([u, 0.45, -4.28], [u + s * 0.67, 3.81, -3.39], 0.082, brass)
      f.oval([u, 0.56, -4.28], [0.21, 0.48, 0.17], 0xf7c858)
    }
  }
  signboard(new Frame(g, 1, 16.55), "Boats", -2, 2, -0.06, 6.7, 2.55)
}

export function lakeFeatures(): Feature[] {
  const result: Feature[] = []
  for (const [name, draw, p] of [
    ["Island Pavilion", pavilion, landmarks.pavilion],
    ["Swan Landing", boathouse, landmarks.boats],
  ] as const)
    result.push({ ...p, name, draw, angle: 0, radius: 19 })
  for (const [i, p] of pontoons.entries())
    result.push({
      ...p,
      name: "Pier " + i,
      angle: 0,
      radius: 16,
      draw: (g, detail) => dock(g, p.width, p.depth, detail),
    })
  for (const [i, s] of swans.entries())
    result.push({
      ...s,
      name: "Swan " + (i + 1),
      angle: Math.atan2(s.sin, s.cos),
      radius: 5,
      draw: (g, detail) => swan(g, s.color, detail),
    })
  for (const [i, [angle, n]] of [
    [0.16, 16],
    [0.45, 11],
    [0.826, 21],
    [1.338, 16],
    [1.85, 21],
    [2.45, 17],
    [2.79, 9],
    [3.37, 14],
    [3.76, 13],
    [4.1, 18],
    [5.24, 16],
    [5.67, 14],
    [6.16, 11],
  ].entries()) {
    const p = lakeShore(angle)
    result.push({
      ...p,
      name: "Water garden " + i,
      y: lake.level,
      angle: 0,
      radius: 10,
      draw: (g, detail) => {
        if (!detail) return
        const f = new Frame(g)
        for (let j = 0; j < n; j++) {
          const q = lakeShore(angle + j * 0.006, -1.64 - 1.35 * Math.sin(j * 2.27))
          const x = q.x - p.x,
            z = q.z - p.z
          for (let k = 0; k < 6; k++) {
            const h = 0.48 + (1 + Math.cos(j * 1.6 + k)) * 0.51
            const a: XYZ = [x + 0.27 * Math.sin(k), -0.46, z + 0.28 * Math.cos(k)]
            const t: XYZ = [a[0] + Math.cos(j + k) * 0.38, h, a[2] + Math.sin(j + k) * 0.38]
            f.g.tube(a, t, 0.046, 0.009, k % 2 ? 0x95a73c : 0x458048, 4)
            if (k === 2) f.oval(t, [0.06, 0.26, 0.064], 0x9e5827, 5)
          }
          if (detail === 2 && j % 2 === 0) {
            f.oval(
              [x * 0.83 - 2 * Math.cos(angle), 0.047, z * 0.84 - 2 * Math.sin(angle)],
              [0.48, 0.025, 0.38],
              0x438555,
              7,
            )
            f.oval(
              [x * 0.83 - 2 * Math.cos(angle), 0.13, z * 0.84 - 2 * Math.sin(angle)],
              [0.16, 0.18, 0.16],
              0xff9fa5,
              6,
            )
          }
        }
      },
    })
  }
  return result
}

export function picnic(f: Frame, tint: number) {
  parasol(f, 0, 0, 0, 2.44, tint)
  f.box(0, 0.93, 0, 3.14, 0.17, 1.32, 0xa96f39, planks)
  for (const side of [-1, 1]) {
    f.box(0, 0.54, side * 1.12, 3.14, 0.13, 0.47, 0xb87b42, planks)
    for (const t of [-1, 1]) f.beam([t * 1.15, 0, side * 1.17], [t * 1.15, 1, -side * 0.59], 0.067, beam)
  }
  f.box(0.92, 1.09, 0, 0.53, 0.32, 0.45, 0xae6038, woven)
  for (let i = 0; i < 3; i++) f.oval([1.07 - 0.17 * i, 1.42, 0], [0.133, 0.125, 0.14], 0xea5342)
}

export function rentalStand(f: Frame, name: string, tint: number) {
  f.box(0, -0.51, 0, 6.7, 1.68, 2.31, tint, planks)
  f.box(0, 1.13, 0, 7, 0.16, 2.65, cream, concrete)
  for (const s of [-1, 1]) for (const end of [-1, 1]) f.box(s * 3, 1.23, end * 0.89, 0.22, 2.55, 0.22, beam)
  roof(f, 0, 3.64, 0, 7.82, 3.65, 1.14, tint)
  signboard(f, name, 0, 3.21, -1.89, 5.84, 1.24, tint)
  at(f.g, 0, 0, 0, Math.PI, (b) => signboard(b, name, 0, 2.83, -1.33, 5, 1.38, tint))
}
