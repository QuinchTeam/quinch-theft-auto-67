import { randomSequence } from "../../../../../shared/random.js"
import type { WaterfrontSite } from "../../../../../shared/waterfront/sites.js"
import {
  concrete,
  fabric,
  Frame,
  glass,
  jalousie,
  light,
  masonry,
  metal,
  planks,
  wood,
} from "../../../rendering/frame.js"
import { TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { vine } from "../../vegetation/foliage.js"
import { gold, iron, ivory, navy, oak, red, rod, rubber, rust, shade, text, wheel } from "./kit.js"

const paint = [0x829493, 0xc37b47, 0x80834d, 0xae634e, 0xa39076, 0x527575, 0x656d83]
export function shed(f: Frame, s: WaterfrontSite, d: Detail) {
  const home = s.kind === "hut"
  const w = s.width / 2,
    h = home ? 3.64 : 5.02,
    r = s.depth / 2
  const colour = paint[s.variant % paint.length],
    roof = paint[(s.variant + 3) % paint.length]
  f.box(0, -0.11, 0, s.width, h + 0.11, s.depth, colour, home ? planks : masonry)
  f.box(0, 0.039, 0, s.width + 0.062, 0.56, s.depth + 0.049, 0x766e5d, concrete)
  const ridge = h + 0.92
  for (const side of [-1, 1]) {
    f.face(
      [
        [-w - 0.65, ridge, 0],
        [w + 0.65, ridge, 0],
        [w + 0.65, h, side * (r + 0.7)],
        [-w - 0.65, h, side * (r + 0.7)],
      ],
      [0, 1, 0.21 * side],
      side > 0 ? roof : iron,
      metal,
    )
    f.face(
      [
        [side * w, h, -r],
        [side * w, h, r],
        [side * w, ridge, 0],
      ],
      [side, 0, 0],
      colour,
      planks,
    )
    f.box(0, h - 0.1, side * (r + 0.62), s.width + 1.31, 0.18, 0.18, 0x654839)
  }
  const face = -r - 0.057
  if (home) {
    f.box(0, 2.88, face - 1.16, 11.92, 0.149, 2.65, roof, metal)
    f.box(-1.48, 0, face, 1.39, 2.38, 0.118, 0x594434, planks)
    for (const x of [-3.63, 0.8, 3.47]) f.box(x, 1.17, face, 1.57, 1.1, 0.084, navy, glass)
  } else {
    f.box(-1.92, 0.06, face, 6.41, 3.72, 0.151, iron, jalousie)
    f.box(3.41, 1.43, face, 3.53, 1.87, 0.13, shade, glass)
  }
  if (!d) return
  for (let x = -w - 0.32; x < w + 0.32; x += 1.31) {
    for (const side of [-1, 1]) rod(f, [x, ridge + 0.01, 0], [x, h + 0.055, side * (r + 0.7)], 0.041, iron, 4)
  }
  for (const a of [-1, 1]) {
    f.box(a * (w - 0.1), -0.04, face, 0.207, h + 0.22, 0.18, 0x5d4233)
    f.box(w * a, 1.12, 0.42, 0.14, 1.19, 3.12, shade, glass)
    f.box(w * a, 2.16, 0.42, 0.63, 0.124, 3.65, roof, metal)
    f.box(w * a, 0.996, 0.42, 0.31, 0.157, 3.35, oak)
    for (let j = -2; j <= 2; j++) f.box(w * a, 1.16, 0.42 + j * 0.59, 0.195, 1.04, 0.081, ivory)
  }
  // Repaired roof sheets, pipes and mismatched television aerials.
  f.box(0, ridge, 0.02, 2 * w + 1.27, 0.12, 0.35, rust, metal)
  f.box(-3.2, h + 0.64, -1.65, 2.12, 0.148, 1.84, roof, metal)
  rod(f, [2.6, h, 1.4], [2.6, ridge + 2.54, 1.4], 0.049, iron)
  for (let j = 0; j < 3; j++)
    rod(f, [1.61, ridge + 1.61 + j * 0.42, 1.4], [3.59, ridge + 1.61 + j * 0.42, 1.4], 0.028, iron)
  for (const x of [-w - 0.13, w + 0.13]) {
    rod(f, [x, -0.05, r + 0.21], [x, h + 0.11, r + 0.21], 0.105, rust)
    rod(f, [x, h, r + 0.21], [x * 0.93, h, r + 0.56], 0.104, iron)
  }
  if (home) {
    for (const x of [-3.63, 0.8, 3.47]) {
      f.box(x, 1.096, face - 0.104, 1.82, 0.126, 0.404, oak)
      f.box(x, 2.27, face - 0.049, 1.82, 0.112, 0.236, 0xb4ae99)
      for (let j = -2; j <= 2; j++) f.box(x + j * 0.359, 1.14, face - 0.097, 0.049, 1.14, 0.058, iron)
      if (d === 2) for (const j of [-1, 1]) f.box(x, 1.72 + j * 0.19, face - 0.119, 1.614, 0.036, 0.049, iron)
    }
    f.box(-1.46, 2.26, face - 0.02, 1.68, 0.27, 0.36, rust)
    f.oval([-1.86, 1.19, face - 0.14], [0.086, 0.077, 0.066], gold, 5)
    const cord = face - 1.52
    for (let j = 0; j < 4; j++) {
      const u = 0.12 + j * 0.99,
        v = 0.95 + j * 0.99,
        y = 2.52 - 0.24 * Math.sin(0.83 * j)
      rod(f, [u, y, cord], [v + 0.22, y - 0.041, cord], 0.025, 0x514f4a)
      const hue = [0xe4c992, 0x7793aa, 0xb65749, 0x397174][(s.variant + j) % 4]
      f.panel((u + v) / 2, y - 1.03, cord, 0.668, 1.028, hue, fabric)
      if (j % 2) f.panel((u + v) / 2, y - 0.31, cord - 0.01, 0.91, 0.274, hue, fabric)
      f.box(u + 0.16, y - 0.054, cord, 0.061, 0.197, 0.117, oak)
    }
  } else {
    f.box(-1.94, 3.89, face - 0.4, 7.26, 0.23, 1.41, roof, metal)
    f.box(3.05, 3.61, face - 0.035, 5.06, 1.22, 0.229, navy)
    text(f, s.variant % 2 ? "BODEGA" : "TALYER", 3.05, 3.824, face - 0.17, 0.159)
    for (let x = 2.23; x < 5.16; x += 0.69) f.box(x, 1.44, face - 0.088, 0.094, 1.92, 0.113, ivory)
    for (let i = 0; i < 6; i++)
      f.box(-1.9, 0.19 + 0.58 * i, face - 0.11, 6.28, 0.071, 0.08, i % 2 ? iron : rust)
  }
  if (d !== 2) return
  const ac = w - 0.72
  f.box(ac, 2.39, face - 0.245, 1.15, 0.64, 0.71, 0xb4ad99, jalousie)
  wheel(f, ac, 2.69, face - 0.614, 0.238, 0.037, iron)
  for (const i of [-1, 0, 1])
    rod(
      f,
      [ac - 0.21, 2.69 + i * 0.107, face - 0.644],
      [ac + 0.21, 2.69 + i * 0.107, face - 0.644],
      0.016,
      rubber,
      4,
    )
  if (s.variant % 3 === 0)
    vine(f, [-w + 0.42, 3.46, face - 0.088], [-w + 0.68, 0.51, face - 0.164], 0.35, 0x5b733f, 2)
  for (const x of [-4.55, 3.82]) f.oval([x, 2.69, face - 0.92], [0.14, 0.15, 0.13], 0xffd484, 7, light)
}

export function salvage(f: Frame, s: WaterfrontSite, d: Detail) {
  if (s.kind === "fuel") {
    for (const j of [-1, 0, 1]) {
      const x = 2.12 * j
      f.g.loft(
        [
          [0, 1, 1, x, 0],
          [2.51, 1, 1, x, 0],
          [2.73, 0.8, 0.8, x, 0],
          [2.84, 0.1, 0.1, x, 0],
        ],
        j ? rust : iron,
        d ? 12 : 6,
        metal,
      )
      if (d) {
        for (const h of [0.24, 1.19, 2.14]) rod(f, [x, h, 0], [x, h + 0.099, 0], 1.035, 0x453e33, 12)
        rod(f, [x, 2.76, 0], [x, 3.38, 0], 0.133, iron)
      }
    }
    if (d) rod(f, [-2.12, 3.32, 0], [2.12, 3.32, 0], 0.143, iron)
    return
  }
  for (const i of [-1, 0, 1]) {
    const tint = paint[(s.variant + 2 + i) % paint.length]
    f.box(i * 1.54, 0.055, 0, 1.45, 1.11, 0.97, tint, planks)
    if (!d) continue
    for (const a of [-0.5, 0.5]) f.box(i * 1.54 + a, 0.042, 0, 0.086, 1.18, 1.05, iron)
    if (i === 1) {
      for (const y of [1.14, 1.49]) rod(f, [i * 1.54, y, 0], [i * 1.54, y + 0.32, 0], 0.52, rubber, 10)
    } else f.box(i * 1.54 + 0.24, 1.212, 0.024, 0.93, 0.67, 0.94, oak, wood)
  }
  if (d === 2)
    for (let k = 0; k < 4; k++) {
      const x = -1.8 + k * 0.83
      f.oval([x, 0.324, -0.813], [0.428, 0.43, 0.423], k % 2 ? 0x5f6564 : 0x93805f, 6)
      f.oval([x + 0.06, 0.71, -0.828], [0.118, 0.137, 0.119], iron, 4)
    }
}

export function utility(f: Frame, s: WaterfrontSite, d: Detail) {
  if (s.kind === "wire") {
    const lines = d === 2 ? 7 : d ? 3 : 1
    for (let i = 0; i < lines; i++) {
      const point = (j: number): XYZ => [
        (j - 0.5) * s.width,
        -(0.98 + ((i * 1.72) % 1.42)) * 4 * j * (1 - j),
        0.12 * Math.sin(i * 6.8 + j * 3.1) + 0.19 * (i - 2),
      ]
      const n = d ? 9 : 4
      for (let j = 0; j < n; j++) rod(f, point(j / n), point((j + 1) / n), i % 3 ? 0.024 : 0.054, 0x292c34, 4)
    }
    return
  }
  f.box(0, -0.15, 0, 0.48, 8.73, 0.48, 0x827763, concrete)
  for (const y of [7.04, 7.87]) f.box(0, y, 0, 2.94, 0.129, 0.23, iron)
  f.box(0.54, 5.32, 0, 0.74, 1.39, 0.82, 0x647067, metal)
  if (!d) return
  for (const u of [-1.1, -0.67, 0.67, 1.11]) rod(f, [u, 7.93, 0], [u, 8.24, 0], 0.119, 0xabc6b4)
  for (const a of [-1, 1]) {
    rod(f, [0, 6.39, 0], [1.26 * a, 7.02, 0], 0.074, rust)
    rod(f, [0.52, 5.6, 0.26 * a], [0.31, 0.26, 0.26 * a], 0.043, iron)
  }
  for (const h of [0.3, 0.77, 1.24]) f.box(0, h, 0, 0.506, 0.21, 0.506, gold)
  f.box(0, 2.5, -0.258, 0.36, 0.37, 0.046, red)
}

export function outfall(f: Frame, s: WaterfrontSite, d: Detail) {
  f.box(-6, -3, 0, 14.1, 11.44, 4.73, 0x665f54, concrete)
  const r = 1.09
  rod(f, [-1, 1.29, 0], [9, 1.29, 0], r, rust, d ? 13 : 7, metal)
  f.box(1.17, -0.72, 0, 0.42, 3.67, 3.47, 0x4f5b50, concrete)
  rod(f, [-12, 8.57, 0], [-1.49, 8.57, 0], 0.68, iron, d ? 10 : 5, metal)
  rod(f, [-1.51, 8.53, 0], [-1.51, 1.28, 0], 0.681, rust)
  if (!d) return
  for (let j = 0; j < 3; j++)
    rod(f, [2 + j * 3.3, 1.29, 0], [2.29 + j * 3.3, 1.29, 0], r + 0.17, iron, 13, metal)
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12,
      b = ((i + 1) * TAU) / 12
    const side = (t: number, x: number): XYZ => [x, 1.29 + Math.cos(t) * r, Math.sin(t) * r]
    f.face([[8.78, 1.29, 0], side(a, 8.77), side(b, 8.77)], [1, 0, 0], 0x132327)
    f.face(
      [side(a, 8.75), side(a, 9.01), side(b, 9.01), side(b, 8.75)],
      [0, -Math.cos(a), -Math.sin(a)],
      0x44362e,
    )
    f.oval(side(a, 8.95), [0.077, 0.072, 0.064], oak, 4)
  }
  for (const z of [-2.26, 2.26]) {
    f.box(-5.98, 8.63, z, 14, 0.148, 0.12, iron)
    for (let j = 0; j < 6; j++) f.box(-12.81 + j * 2.67, 8.4, z, 0.068, 0.29, 0.106, rust)
    f.box(-5.95, 3.37, z, 14, 0.75, 0.54, 0x3e5644)
  }
  for (let i = 0; i < 9; i++) f.box(-12.63 + i * 1.66, 7.64, -2.38, 0.67, 0.46, 0.07, i % 2 ? iron : gold)
  for (let i = 0; i < 3; i++) wheel(f, -10.71 + 2.53 * i, 8.68, -0.71, 0.38, 0.072, red)
  if (s.variant % 2) f.box(-11.26, 8.4, -0.18, 1.84, 1.67, 1.14, 0xa14a32, jalousie)
}
export function litter(f: Frame, s: WaterfrontSite, d: Detail) {
  const random = randomSequence(14 + s.variant * 101)
  const n = d === 2 ? 39 : d ? 21 : 6
  const refuse = [0x2f3a3d, 0x385149, 0x373237, 0xe1d2b7, 0xaaa988]
  // Lids, banded chemical drums and timber pallets catch in the smaller
  // bottles and torn plastic. The whole raft follows the local swell.
  if (s.variant % 3 === 0) {
    f.box(0, 0.06, 0, 2.57, 0.118, 1.56, 0x695444, planks)
    for (let i = -3; i <= 3; i++) f.box(i * 0.36, 0.16, 0, 0.28, 0.13, 1.81, oak)
  } else if (s.variant % 3 === 1) {
    const c = s.variant % 2 ? 0xc85939 : 0x33757b
    rod(f, [-0.76, 0.045, 0.12], [0.74, 0.045, 0.12], 0.489, c, 10)
    for (const x of [-0.71, -0.3, 0.3, 0.71])
      rod(f, [x - 0.03, 0.045, 0.12], [x + 0.03, 0.045, 0.12], 0.52, iron, 10)
    for (const x of [-0.76, 0.74]) f.oval([x, 0.04, 0.12], [0.04, 0.475, 0.475], rust, 8)
  } else {
    f.box(0, -0.016, 0, 1.51, 0.39, 1.13, 0xeae2d1)
    for (const a of [-1, 1]) {
      f.box(0, 0.32, 0.505 * a, 1.53, 0.23, 0.11, 0xe1d8c8)
      f.box(0.704 * a, 0.32, 0, 0.114, 0.23, 1.08, 0xc9c4bb)
    }
  }
  for (let i = 0; i < n; i++) {
    const x = 9.47 * (random() - 0.5),
      z = 5.2 * (random() - 0.5)
    const c = [0xda7058, 0xb4895a, 0x98b3a0, 0xe0c79d, 0x567972, 0xd3bf95][i % 6]
    if (i % 4 === 0) {
      const tint = refuse[i % refuse.length]
      f.oval([x, 0.086, z], [0.58, 0.42, 0.54], tint, d === 2 ? 7 : 5)
      if (d) f.oval([x + 0.044, 0.493, z], [0.18, 0.12, 0.148], tint, 4)
    } else if (i % 4 === 1) f.box(x, -0.04, z, 1.82, 0.179, 0.26, c, wood)
    else if (i % 4 === 2) {
      rod(f, [x, 0.084, z], [x + 0.38, 0.092, z], 0.111, 0x81baa9, 5)
      f.box(x + 0.415, 0.099, z, 0.101, 0.113, 0.11, red)
    } else f.box(x, 0.077, z, 0.48, 0.064, 0.368, c)
  }
}
