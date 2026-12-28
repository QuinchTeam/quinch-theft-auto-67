import { worldPoint } from "../../../../../shared/plots.js"
import type { WaterfrontSite } from "../../../../../shared/waterfront/sites.js"
import { beachGrade } from "../../../../../shared/waterfront/survey.js"
import {
  concrete,
  fabric,
  Frame,
  glass,
  jalousie,
  light,
  planks,
  tile,
  wood,
  woven,
} from "../../../rendering/frame.js"
import { TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { blue, gold, ivory, navy, oak, red, rod, shade, teal, text, wheel } from "./kit.js"

const colours = [0xd84738, 0x008484, 0x3978aa, 0xf3a034, 0xe9674e, 0x43a897]

export function parasol(f: Frame, s: WaterfrontSite, d: Detail) {
  const tint = colours[s.variant % colours.length]
  const count = d === 2 ? 12 : 8
  const rim = (i: number, r: number, y: number): XYZ => [
    r * Math.cos((TAU * i) / count),
    y,
    r * Math.sin((TAU * i) / count),
  ]
  rod(f, [0, -0.33, 0], [0, 2.92, 0], 0.056, oak)
  for (let i = 0; i < count; i++) {
    const c = i % 2 ? tint : ivory
    const a = rim(i, 2.31, 2.19),
      b = rim(i + 1, 2.31, 2.19)
    const n = rim(i + 0.5, 0.29, 1)
    f.face([[0, 2.88, 0], a, b], n, c, woven)
    if (d !== 2) continue
    const v = rim(i + 0.5, 2.25, 1.91)
    f.face([a, b, v], rim(i + 0.5, 1, 0.12), c, woven)
    rod(f, [0, 2.78, 0], a, 0.022, ivory, 4)
    rod(f, [0, 2.24, 0], rim(i, 0.93, 2.53), 0.02, oak, 4)
  }
  if (!d) return
  f.oval([0, 2.92, 0], [0.088, 0.117, 0.088], tint)
  function level(u: number, v: number, h = 0): XYZ {
    const p = worldPoint(s, u, v)
    return [u, beachGrade(p.x, p.z) - s.y + h, v]
  }
  for (const side of [-1, 1]) {
    const x = side * 1.17
    const a = level(x, 0, 0.4)[1]
    f.box(x, a - 0.091, 0.25, 0.81, 0.102, 1.36, ivory, wood)
    f.face(
      [
        [x - 0.41, a, -0.41],
        [x + 0.41, a, -0.41],
        [x + 0.41, a + 0.75, -0.97],
        [x - 0.41, a + 0.75, -0.97],
      ],
      [0, 0.7, 0.75],
      ivory,
      woven,
    )
    f.box(x, a + 0.016, 0.27, 0.71, 0.025, 1.27, tint, woven)
    for (const k of [-1, 1]) {
      const u = x + k * 0.36
      for (const z of [-0.51, 0.75]) rod(f, level(u, z, -0.05), [u, a, z * 0.54], 0.043, oak, 5)
      rod(f, [u, a, -0.41], [u, a + 0.75, -0.97], 0.037, oak, 5)
      if (d === 2)
        for (let i = 0; i < 2; i++) {
          const v = x + k * (i * 0.18 + 0.08)
          f.face(
            [
              [v - 0.047, a + 0.01, -0.4],
              [v + 0.047, a + 0.01, -0.4],
              [v + 0.047, a + 0.76, -0.96],
              [v - 0.047, a + 0.76, -0.96],
            ],
            [0, 0.7, 0.75],
            tint,
            woven,
          )
        }
    }
    if (d === 2) {
      const u = x + side * 0.792
      const patch = (v: number, z: number, h: number) =>
        f.face(
          [level(u - 0.38, v, h), level(u + 0.38, v, h), level(u + 0.38, z, h), level(u - 0.38, z, h)],
          [0, 1, 0],
          v === -0.68 ? ivory : tint,
          woven,
        )
      patch(-0.68, 1.1, 0.045)
      for (const a of [-0.58, -0.46, 0.82, 0.96]) patch(a, a + 0.065, 0.054)
    }
  }
  if (d === 2) {
    f.box(0, 0.45, 0, 0.86, 0.07, 0.74, oak, wood)
    for (const side of [-1, 1]) {
      const x = side * 0.24
      f.g.tube([x, 0.52, 0], [x, 0.76, 0], 0.08, 0.099, side > 0 ? gold : red, 7)
      f.oval([x, 0.758, 0], [0.101, 0.018, 0.101], ivory)
      rod(f, [x, 0.75, 0], [x + 0.062, 0.95, 0], 0.013, tint, 4)
    }
  }
}

export function rescue(f: Frame, s: WaterfrontSite, d: Detail) {
  const tint = s.variant % 2 ? teal : red
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      f.box(a * 2.2, -0.32, b * 1.67, 0.26, 3.12, 0.26, ivory, wood)
      if (d) rod(f, [a * 2.2, 1.91, b * 1.67], [a * 1.12, 2.71, b * 1.67], 0.076, oak)
    }
  f.box(0, 2.74, 0, 5.4, 0.26, 4.45, oak, planks)
  f.box(0, 3, 0.67, 4, 1.1, 2.9, tint, planks)
  f.box(0, 4.1, 0.67, 3.92, 1.21, 2.82, blue, glass)
  f.box(0, 5.31, 0.67, 4.12, 0.44, 2.94, ivory, planks)
  f.box(0, 5.75, 0.35, 4.96, 0.21, 4.47, tint, tile)
  f.box(1.68, 5.94, 0.32, 0.077, 2.48, 0.077, ivory)
  f.face(
    [
      [1.69, 8.29, 0.32],
      [1.69, 7.32, 0.32],
      [3.16, 7.52, 0.23],
      [3.19, 8.39, 0.25],
    ],
    [0, 0, -1],
    gold,
    fabric,
  )
  if (!d) return
  for (const end of [-1, 1]) {
    for (const x of [-1.9, -0.65, 0.65, 1.9]) f.box(x, 4.09, 0.67 + 1.41 * end, 0.086, 1.25, 0.123, ivory)
    f.box(1.94 * end, 4.09, 0.67, 0.123, 1.25, 0.098, ivory)
    for (const z of [-1.99, -0.31, 1.92]) f.box(2.51 * end, 2.99, z, 0.09, 1.03, 0.09, ivory)
    f.box(2.51 * end, 4, -0.02, 0.102, 0.102, 4.05, ivory)
    f.box(2.51 * end, 3.53, -0.02, 0.065, 0.065, 4.02, ivory)
    rod(f, [end * 0.8, -0.23, 2.97], [end * 0.8, 3.8, 2.24], 0.055, ivory)
  }
  for (let j = 0; j < 11; j++) f.box(0, 0.18 + 0.266 * j, 2.9 - 0.053 * j, 1.63, 0.07, 0.219, oak)
  f.box(0, 2.79, -2.276, 4.85, 0.86, 0.139, navy)
  text(f, "RESCUE " + (s.variant + 1), 0, 2.9, -2.355, 0.128)
  f.box(0, 3.86, -0.865, 4.24, 0.17, 0.32, ivory)
  if (d === 2) {
    wheel(f, -1.3, 3.55, -1.041, 0.39, 0.102, red, true)
    for (let i = 0; i < 8; i++) f.box(-1.93 + 0.55 * i, 5.7, -1.71, 0.104, 0.16, 0.67, ivory)
    for (const side of [-1, 1]) {
      f.box(side * 2.47, 2.68, -2.14, 0.12, 1.81, 0.12, ivory)
      f.box(side * 1.79, 4, -2.14, 1.44, 0.089, 0.104, ivory)
    }
    rod(f, [0.81, 3.01, -1.21], [0.81, 3.85, -1.21], 0.047, red)
    f.box(0.81, 3.24, -1.21, 0.77, 0.39, 0.56, red)
    f.box(0.81, 3.4, -1.51, 0.33, 0.079, 0.045, ivory)
    f.box(0.81, 3.275, -1.516, 0.079, 0.33, 0.045, ivory)
  }
}

export function kiosk(f: Frame, s: WaterfrontSite, d: Detail) {
  const accent = colours[(s.variant + 1) % colours.length]
  f.box(4.8, -0.109, -2.73, 36.4, 0.138, 14.3, 0xcbb498, concrete)
  if (d) for (const z of [-9.36, -8.94, 3.86]) f.box(4.8, 0.03, z, 36, 0.013, 0.16, ivory)
  f.box(0, -0.12, 0, 11, 0.4, 6.24, 0xb7b19d, concrete)
  f.box(0, 0.28, 0, 10.6, 1.03, 5.8, accent, planks)
  f.box(0, 1.31, 2.57, 10.6, 2.19, 0.62, 0x674334, wood)
  for (const side of [-1, 1]) f.box(4.69 * side, 1.31, 0, 1.22, 2.13, 5.8, ivory, jalousie)
  f.box(0, 3.44, 0, 11, 0.78, 6.22, navy)
  f.box(0, 4.22, 0, 11.7, 0.26, 6.77, accent, tile)
  f.box(0, 1.25, -3.12, 9.8, 0.165, 0.93, ivory, wood)
  const awning = (u: number, v: number, c: number) =>
    f.face(
      [
        [u, 4.04, -3.13],
        [v, 4.04, -3.13],
        [v, 3.14, -4.83],
        [u, 3.14, -4.83],
      ],
      [0, 1, -0.53],
      c,
      woven,
    )
  if (!d) {
    awning(-5.95, 5.95, accent)
    return
  }
  for (let j = 0; j < 18; j++) {
    const x = -5.94 + j * 0.66
    awning(x, x + 0.66, j % 2 ? accent : ivory)
    f.panel(x + 0.33, 2.95, -4.83, 0.66, 0.19, j % 2 ? accent : ivory, woven)
  }
  f.box(0, 4.42, -1.68, 6.33, 1.28, 0.26, navy, wood)
  text(f, ["BUKO", "KAPE", "ISDA", "HALO", "YOGURT", "MANGO"][s.variant], 0, 4.58, -1.82, 0.194)
  for (const x of [-4, 0, 4]) f.box(x, 1.39, -2.8, 0.128, 2.05, 0.13, ivory)
  for (const x of [-3.68, 3.68]) {
    f.box(x, 1.41, -1.82, 0.08, 1.64, 0.08, oak)
    f.box(x, 1.68, -1.82, 0.91, 1.01, 0.11, shade)
    for (let j = 0; j < 5; j++)
      f.panel(x, 1.83 + 0.14 * j, -1.89, 0.65 - 0.058 * (j % 3), 0.045, j % 2 ? ivory : gold)
  }
  if (d !== 2) return
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 2.09
    f.box(x, 1.41, -2.94, 1.86, 0.28, 0.77, oak, planks)
    for (let k = 0; k < 8; k++)
      f.oval(
        [x - 0.68 + 0.45 * (k % 4), 1.73 + 0.041 * (k % 3), -3.12 + 0.34 * Math.floor(k / 4)],
        [0.237, 0.21, 0.197],
        j === 1 ? 0xb3b04b : j === 0 ? gold : red,
      )
    f.box(x, 2.68, 2.02, 1.95, 0.12, 0.45, oak)
    for (let k = 0; k < 5; k++) f.box(x - 0.72 + 0.37 * k, 2.8, 2.02, 0.24, 0.44, 0.24, colours[(j + k) % 6])
  }
  for (const x of [-2, 2]) {
    rod(f, [x, 3.61, -1.8], [x, 2.96, -1.8], 0.026, navy)
    f.oval([x, 2.93, -1.8], [0.18, 0.19, 0.18], 0xffde97, 7, light)
  }
}

export function beachArt(f: Frame, s: WaterfrontSite, d: Detail) {
  f.box(0, -0.15, 0, 18, 0.48, 2.16, 0xd2c6b1, concrete)
  f.box(0, 0.33, 0, 17.7, 0.11, 1.97, teal)
  const label = ["BGC BEACH", "BGC WHITE", "BGC COAST"][s.variant]
  text(f, label, 0, 0.44, 0, 0.48, ivory, 0.75)
  if (!d) return
  for (let j = 0; j < 5; j++) f.box(-7.6 + j * 3.8, 0.35, -0.93, 3.3, 0.115, 0.091, colours[j], light)
}

export function volleyball(f: Frame, s: WaterfrontSite, d: Detail) {
  f.box(0, -0.08, 0, 17.8, 0.138, 9.8, 0xf2dfb7, concrete)
  for (const a of [-1, 1]) {
    f.box(0, 0.06, 4 * a, 16, 0.022, 0.081, ivory)
    f.box(8 * a, 0.06, 0, 0.081, 0.022, 8.1, ivory)
    rod(f, [0, 0, 4.65 * a], [0, 2.7, 4.65 * a], 0.096, teal, 7)
  }
  for (const y of [1.49, 2.42]) f.box(0, y, 0, 0.063, 0.068, 9.3, ivory)
  f.oval([2.11, 0.268, 0.94], [0.212, 0.212, 0.212], gold, 8)
  if (!d) return
  for (let i = 0; i < 48; i++) f.box(0, 1.54, -4.47 + i * 0.19, 0.018, 0.883, 0.019, navy)
  for (let i = 0; i < 5; i++) f.box(0, 1.64 + i * 0.173, 0, 0.018, 0.019, 9.3, navy)
  text(f, "0" + (s.variant + 1), 0, 1.64, -4.81, 0.08, navy)
}
export function surf(f: Frame, s: WaterfrontSite, d: Detail) {
  for (const x of [-2.25, 2.25]) f.box(x, 0, 0.4, 0.17, 1.27, 0.16, oak)
  for (const z of [-0.27, 0.45]) f.box(0, 1.14, z, 5.44, 0.16, 0.15, oak)
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.69,
      h = 1.21 + 0.09 * Math.sin(3 * i)
    f.oval([x, h + 0.03, 0], [0.31, h, 0.109], colours[(i + s.variant) % colours.length], d ? 10 : 5)
    if (d === 2) {
      f.panel(x, 0.76, -0.11, 0.062, 1.17, ivory)
      f.panel(x, 1.62, -0.109, 0.44, 0.089, ivory)
    }
  }
}
