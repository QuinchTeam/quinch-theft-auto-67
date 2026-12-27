import type { Property } from "../../../../../shared/baguio/city.js"
import type { Fitting } from "../../../../../shared/baguio/shops.js"
import { Frame, concrete, light, masonry, metal, planks, woven } from "../../../rendering/frame.js"
import { arch, beam, bouquet, brass, column, cream, disc, iron, ring, roses } from "../../props/fixtures.js"
import { camera, crate, guitar, mug, painting, pigments, pottery } from "../../props/merchandise.js"

function piano(f: Frame, x: number, z: number) {
  f.box(x, 0.06, z + 0.32, 4.48, 2.23, 1.14, 0x402726, planks)
  f.box(x, 2.29, z + 0.32, 4.6, 0.12, 1.21, 0x533029)
  f.box(x, 0.95, z - 0.53, 4.53, 0.17, 0.64, beam)
  f.box(x, 1.42, z - 0.32, 1.89, 0.65, 0.11, cream)
  f.box(x, 1.42, z - 0.38, 0.037, 0.65, 0.035, brass)
  for (let i = 0; i < 28; i++) {
    const u = x + (i - 13.5) * 0.144
    f.box(u, 1.12, z - 0.54, 0.138, 0.089, 0.58, cream)
    if (i % 7 !== 2 && i % 7 !== 6) f.box(u + 0.071, 1.21, z - 0.41, 0.081, 0.091, 0.33, iron)
  }
  for (const s of [-1, 1]) {
    f.box(x + s * 2.09, 0, z - 0.63, 0.21, 1, 0.23, beam)
    f.box(x + s * 0.24, 0.05, z - 0.46, 0.16, 0.064, 0.43, brass)
  }
}

function loom(f: Frame, x: number, z: number, tint: number) {
  for (const s of [-1, 1]) {
    f.box(x + s * 1.65, 0.03, z, 0.16, 0.18, 2.4, beam)
    f.box(x + s * 1.65, 0.04, z + 0.92, 0.17, 2.87, 0.17, beam)
    f.box(x + s * 1.65, 0.04, z - 0.87, 0.17, 1.07, 0.17, beam)
    f.beam([x + s * 1.65, 0.68, z - 0.88], [x + s * 1.65, 2.46, z + 0.92], 0.084, beam)
  }
  for (const [y, v] of [
    [1, -0.92],
    [2.85, 0.92],
    [1.48, 0.02],
  ])
    f.box(x, y, z + v, 3.68, 0.16, 0.17, beam)
  for (let i = -12; i <= 12; i++) {
    const u = x + i * 0.11
    f.beam([u, 1.06, z - 0.97], [u, 2.91, z + 0.84], 0.021, i % 3 ? cream : tint)
  }
  f.panel(x, 0.28, z - 1.06, 2.78, 0.88, tint, woven)
  for (const y of [0.33, 0.46, 1.02]) f.panel(x, y, z - 1.08, 2.78, 0.042, brass)
  f.face(
    [
      [x - 1.39, 1.16, z - 1.07],
      [x + 1.39, 1.16, z - 1.07],
      [x + 1.39, 1.96, z - 0.211],
      [x - 1.39, 1.96, z - 0.211],
    ],
    [0, 0.73, -0.67],
    tint,
    woven,
  )
}

function mountain(f: Frame, x: number, z: number, tint: number) {
  f.box(x, 0.06, z, 6.33, 0.98, 4.68, beam, planks)
  f.box(x, 1.04, z, 6.4, 0.16, 4.7, 0x67824b)
  for (const [u, v, h, r] of [
    [-1.77, 0.82, 1.02, 1.1],
    [0, 0.51, 1.73, 1.7],
    [1.72, 0.55, 1.1, 1.25],
    [-1.39, -0.61, 0.7, 1],
  ]) {
    f.g.loft(
      [
        [1.17, r, r, x + u, z + v],
        [1.2 + h * 0.68, r * 0.49, r * 0.5, x + u - 0.23, z + v],
        [1.2 + h, 0.08, 0.07, x + u + 0.06, z + v],
      ],
      0x496052,
      8,
    )
  }
  f.oval([x + 1.43, 1.21, z - 1.26], [1.05, 0.024, 0.71], 0x3998b6, 12)
  for (let i = -4; i <= 4; i++) {
    const u = x + i * 0.41,
      v = z - 1.72 + 0.21 * Math.cos(i)
    f.box(u, 1.2, v, 0.34, 0.22, 0.24, cream)
    f.box(u, 1.42, v, 0.38, 0.09, 0.29, tint)
  }
}

function teaService(f: Frame, x: number, z: number, tint: number) {
  f.box(x, 0.04, z, 4.39, 1.18, 1.56, tint, planks)
  f.box(x, 1.22, z, 4.41, 0.11, 1.72, cream)
  f.box(x - 0.91, 1.33, z, 1.87, 0.87, 1.19, iron, metal)
  f.box(x - 0.91, 1.84, z - 0.31, 1.98, 0.39, 0.96, brass, metal)
  for (const u of [-1.41, -0.54]) {
    column(f, x + u, 1.61, z - 0.69, 0.31, 0.074, iron)
    mug(f, x + u, 1.33, z - 0.67, cream)
    f.oval([x + u, 2.06, z - 0.81], [0.13, 0.13, 0.046], cream)
  }
  for (const u of [0.44, 1.12, 1.81]) pottery(f, x + u, 1.34, z + 0.19, 0.28, tint)
}

export function exhibit(f: Frame, b: Property, o: Fitting) {
  const { x, z, type } = o,
    { paint, trim, name } = b
  switch (type) {
    case "piano":
      piano(f, x, z)
      break
    case "decks":
      f.box(x, 0.06, z, 3.48, 1.02, 1.69, beam, planks)
      f.box(x, 1.08, z, 3.41, 0.07, 1.62, 0x777872, metal)
      for (const s of [-1, 1]) {
        const u = x + s * 0.96
        disc(f, u, 1.16, z, 0.62, iron)
        disc(f, u, 1.18, z, 0.21, s === 1 ? cream : 0xd96454)
        f.beam([u + 0.58, 1.29, z + 0.59], [u + 0.37, 1.2, z - 0.19], 0.034, brass)
        for (let i = 0; i < 3; i++) f.box(x + s * 0.143, 1.16, z + (i - 1) * 0.45, 0.119, 0.12, 0.21, iron)
      }
      break
    case "loudspeaker":
      f.box(x, 0.03, z, 1.64, 2.84, 1.49, iron)
      for (const [h, r] of [
        [0.91, 0.66],
        [2.19, 0.4],
      ]) {
        f.oval([x, h, z - 0.77], [r, r, 0.065], 0x151f2b, 12)
        ring(f, x, h, z - 0.83, r, 0.032, brass, true, 14)
        f.oval([x, h, z - 0.85], [r * 0.36, r * 0.36, 0.08], 0x44505b, 9)
      }
      break
    case "strings":
      f.box(x, 0.02, z, 3.98, 0.36, 1.38, trim, planks)
      f.box(x, 0.38, z + 0.52, 3.91, 2.62, 0.16, 0xc88a59, planks)
      for (const i of [-1, 0, 1])
        guitar(f, x + 1.28 * i, 0.42, z, i === 0 ? trim : i === 1 ? 0x97352b : cream)
      break
    case "easel":
      f.beam([x, 0.02, z + 0.72], [x, 2.85, z], 0.074, beam)
      for (const s of [-1, 1]) f.beam([x + s * 0.88, 0.03, z - 0.36], [x, 2.97, z - 0.36], 0.085, beam)
      f.box(x, 0.85, z - 0.47, 2.17, 0.15, 0.57, beam)
      painting(f, x, 1.02, z - 0.52, 2, 1.7, x > 0 ? 2 : 1)
      break
    case "wheel":
      column(f, x, 0.04, z, 0.93, 0.53, beam)
      column(f, x, 0.97, z, 0.17, 1.08, 0xb58d61)
      disc(f, x, 1.145, z, 1.08, 0xd3b991)
      pottery(f, x, 1.15, z, 0.53, 0xbb5e37)
      break
    case "kiln":
      f.box(x, 0, z, 3.39, 2.25, 3.21, 0xaf623d, masonry)
      f.oval([x, 2.25, z], [1.69, 0.98, 1.6], 0xa3523a, 12, masonry)
      f.box(x, 2.8, z + 0.64, 0.8, 1.68, 0.78, 0x843d2e, masonry)
      f.panel(x, 0.57, z - 1.62, 2.41, 0.92, iron)
      f.oval([x, 1.45, z - 1.65], [1.21, 0.7, 0.078], iron, 10)
      arch(f, x, 1.45, z - 1.69, 1.26, 0.76, cream, 0.1)
      for (const i of [-1, 0, 1])
        f.oval(
          [x + i * 0.54, 0.84, z - 1.72],
          [0.41, 0.26 + (i ? 0 : 0.36), 0.094],
          i ? 0xf24b19 : 0xffb43f,
          7,
          light,
        )
      break
    case "loom":
      loom(f, x, z, trim)
      break
    case "roll":
      f.box(x, 0.08, z, 3.65, 0.54, 1.61, beam)
      for (let i = -2; i <= 2; i++) {
        const u = x + i * 0.68
        column(f, u, 0.62, z, 1.74, 0.32, pigments[i + 2], woven)
        disc(f, u, 2.36, z, 0.32, cream)
        column(f, u, 2.36, z, 0.18, 0.14, beam)
      }
      break
    case "desk":
      f.box(x, 0.94, z, 4.65, 0.19, 1.73, beam, planks)
      for (const s of [-1, 1]) {
        f.box(x + s * 2.08, 0.03, z, 0.24, 1, 1.66, beam)
        f.box(x + s * 0.93, 0.04, z - 1.07, 0.86, 0.61, 0.67, trim)
        for (const k of [-1, 1]) f.box(x + s * 0.92 + k * 0.29, 1.13, z, 0.56, 0.083, 0.79, cream)
        f.box(x + s * 0.92, 1.2, z, 0.024, 0.044, 0.81, brass)
      }
      column(f, x, 1.13, z + 0.52, 0.81, 0.04, brass)
      f.oval([x, 1.98, z + 0.53], [0.48, 0.24, 0.24], 0x277457, 8)
      break
    case "globe":
      column(f, x, 0.06, z, 0.13, 0.82, beam)
      column(f, x, 0.19, z, 1.54, 0.12, beam)
      ring(f, x, 1.75, z, 0.944, 0.064, brass, true, 20)
      f.oval([x, 1.75, z], [0.86, 0.86, 0.86], 0x496f8f, 14)
      for (const [dx, dy] of [
        [-0.41, 0.35],
        [0.23, 0.41],
        [-0.36, 0.11],
        [0.33, -0.14],
        [-0.13, -0.57],
      ]) {
        f.oval([x + dx, 1.75 + dy, z - Math.sqrt(0.7 - dx * dx - dy * dy)], [0.214, 0.27, 0.081], 0xa6ac72)
      }
      break
    case "mountain":
      mountain(f, x, z, trim)
      break
    case "camera":
      camera(f, x, 0.04, z)
      break
    case "backdrop":
      for (const s of [-1, 1]) f.box(x + 2.21 * s, 0.02, z, 0.19, 3.69, 0.31, brass)
      f.box(x, 3.48, z, 4.61, 0.22, 0.29, brass)
      f.panel(x, 0.27, z, 4.31, 3.24, 0x305070, woven)
      f.box(x, 0.02, z - 0.46, 4.32, 0.11, 0.92, 0x305070, woven)
      break
    case "lamp":
      column(f, x, 0, z, 2.76, 0.069, iron)
      for (const s of [-1, 1]) f.beam([x, 0.88, z], [x + s * 0.62, 0, z], 0.059, iron)
      f.g.tube([x, 2.68, z + 0.57], [x, 2.68, z - 0.19], 0.19, 0.74, iron, 8)
      f.oval([x, 2.68, z - 0.2], [0.69, 0.69, 0.17], 0xffe7c0, 8, light)
      break
    case "stove":
      f.box(x, 0.04, z, 3.13, 1.24, 2.16, iron, metal)
      f.box(x, 1.28, z, 3.17, 0.16, 2.21, 0xbcb8ae, metal)
      for (const s of [-1, 1]) {
        column(f, x + s * 0.72, 1.44, z, 0.67, 0.58, 0x849394, metal)
        f.oval([x + s * 0.72, 2.1, z], [0.61, 0.14, 0.61], cream)
        f.box(x + s * 0.72, 2.21, z, 0.34, 0.12, 0.17, iron)
      }
      break
    case "roaster":
      f.box(x, 0.02, z, 3.1, 0.77, 2.61, iron)
      f.g.tube([x, 1.56, z + 1.3], [x, 1.56, z - 1], 1.01, 1.01, 0xa65a34, 16, metal, metal)
      f.oval([x, 1.56, z - 1.02], [0.98, 0.98, 0.12], iron, 14)
      ring(f, x, 1.56, z - 1.17, 0.73, 0.095, brass, true, 14)
      f.oval([x, 1.56, z - 1.22], [0.53, 0.53, 0.06], 0x582c1d, 9)
      f.g.tube([x, 2.37, z], [x, 3.41, z], 0.29, 0.86, brass, 10, metal, metal)
      disc(f, x, 3.415, z, 0.84, 0x553026)
      break
    case "bread":
      f.box(x, 0, z, 3.71, 1.29, 2.14, beam, planks)
      for (let i = -2; i <= 2; i++)
        for (const d of [-0.52, 0.52]) {
          const u = x + i * 0.72
          f.oval([u, 1.51, z + d], [0.337, 0.229, 0.48], name === "Kahel" ? 0xd7862b : 0xb983c1, 7)
          for (const k of [-1, 0, 1]) f.box(u, 1.72, z + d + 0.13 * k, 0.27, 0.026, 0.045, cream)
        }
      break
    case "pots":
      f.box(x, 0.03, z, 2.57, 0.51, 2.21, beam, planks)
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          const u = x + s * 0.55,
            v = z + t * 0.54
          if (b.trade === "studio") pottery(f, u, 0.55, v, t === 1 ? 0.51 : 0.43, s === 1 ? paint : trim)
          else bouquet(f, u, 0.55, v, roses[2 + s + t])
        }
      break
    case "baskets":
      for (const i of [-1, 0, 1]) {
        const u = x + i * 0.95,
          y = i ? 0 : 1.01
        if (!i) f.box(x, 0.03, z, 1, 1, 1.25, beam)
        f.g.tube([u, y + 0.06, z], [u, y + 0.87, z], 0.27, 0.49, 0xd98843, 9, woven, woven)
        disc(f, u, y + 0.87, z, 0.49, 0x593426)
        arch(f, u, y + 0.83, z, 0.44, 0.53, beam, 0.05)
      }
      break
    case "preserves":
      f.box(x, 0.03, z, 4.06, 1.01, 2.17, cream, planks)
      for (const i of [-3, -2, -1, 0, 1, 2, 3])
        for (const j of [-1, 0, 1]) {
          const u = x + i * 0.54,
            v = z + j * 0.59,
            tint = name === "Ube House" ? 0x753884 : 0xbc2d4b
          column(f, u, 1.04, v, 0.55, 0.211, tint)
          column(f, u, 1.59, v, 0.083, 0.235, brass)
          f.panel(u, 1.18, v - 0.229, 0.32, 0.21, cream)
        }
      break
    case "produce":
      f.box(x, 0.03, z, 4.55, 0.67, 2.67, beam, planks)
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const red = name === "The Red Barn"
          crate(
            f,
            x + i * 1.13,
            0.7,
            z + j * 0.63,
            2.19,
            red ? 0xcc2d44 : i > 0 ? 0x6eae4d : 0xdf8e30,
            red ? 0 : j > 0 ? 2 : 1,
          )
        }
      break
    case "service":
      teaService(f, x, z, trim)
      break
    case "booth":
      f.box(x, 0.97, z, 4.27, 0.16, 1.66, cream, concrete)
      f.box(x, 0.02, z, 0.67, 0.97, 1.25, iron)
      for (const side of [-1, 1]) {
        f.box(x, 0.09, z + side * 1.31, 4.46, 0.58, 0.93, trim)
        f.box(x, 0.67, z + side * 1.74, 4.46, 1.24, 0.23, trim)
        for (const i of [-1, 1]) mug(f, x + i, 1.13, z + side * 0.42, paint)
      }
      break
    default:
      return false
  }
  return true
}
