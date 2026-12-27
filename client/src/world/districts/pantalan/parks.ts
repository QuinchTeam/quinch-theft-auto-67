import { beds, gardenWalls } from "../../../../../shared/passages.js"
import { randomSequence } from "../../../../../shared/random.js"
import { Frame, concrete, light, masonry, tile } from "../../../rendering/frame.js"
import { bloom as rosette, fan, shrub, stem, vine } from "../../vegetation/foliage.js"
import { basket, bloom, flowerBox, jar } from "../../props/crafts.js"
import { cane, gold, lagoon, scarlet } from "../../palettes/pantalan.js"
import { type Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { charcoal, ivory, timber } from "../../props/household.js"
import { sign } from "../../props/signs/panel.js"
import { plazaSeats } from "../../terrain/paving/plots.js"
import { fern, floweringTrees, leaf } from "../../vegetation/trees/pantalan.js"

const rose = 0xdc507d

export function bench(f: Frame, x: number, z: number, iron: number) {
  for (const side of [-1, 1]) {
    const u = x + side * 1.31
    for (const v of [-0.26, 0.26]) f.box(u, 0, z + v, 0.11, 0.78, 0.089, iron)
    f.box(u, 0.71, z, 0.138, 0.083, 0.636, iron)
    f.beam([u, 0.49, z + 0.26], [u, 1.178, z + 0.437], 0.058, iron)
  }
  for (let i = -1; i <= 1; i++) {
    f.box(x, 0.46, z + i * 0.229, 3.07, 0.089, 0.213, 0xac703f)
    f.box(x, 0.893 + i * 0.211, z + 0.369 + i * 0.066, 3.06, 0.186, 0.078, 0xb47849)
  }
}

function fountain(f: Frame, x: number, z: number) {
  const g = f.g
  g.loft(
    [
      [0, 3.27, 3.27, x, z],
      [0.23, 3.27, 3.27, x, z],
      [0.23, 2.88, 2.88, x, z],
      [0.82, 2.88, 2.88, x, z],
      [0.88, 3, 3, x, z],
      [1, 3, 3, x, z],
      [1, 2.66, 2.66, x, z],
      [0.57, 2.66, 2.66, x, z],
    ],
    0xe1c09a,
    16,
    masonry,
  )
  g.loft(
    [
      [0.35, 2.918, 2.918, x, z],
      [0.714, 2.918, 2.918, x, z],
    ],
    0x38888b,
    16,
    tile,
  )
  g.loft(
    [
      [0.63, 2.685, 2.685, x, z],
      [0.63, 0, 0, x, z],
    ],
    0x418080,
    16,
    tile,
  )
  g.loft(
    [
      [0.78, 0.77, 0.77, x, z],
      [1.224, 0.412, 0.412, x, z],
      [2.067, 0.211, 0.211, x, z],
      [2.354, 1.325, 1.325, x, z],
      [2.659, 1.39, 1.39, x, z],
      [2.659, 1.32, 1.32, x, z],
      [2.53, 1.26, 1.26, x, z],
      [2.53, 0, 0, x, z],
    ],
    ivory,
    12,
    concrete,
  )
}

function bandstand(g: Geometry) {
  const f = new Frame(g)
  const point = (i: number, r: number, y: number): XYZ => [
    r * Math.sin(((i + 0.5) * TAU) / 8),
    y,
    r * Math.cos(((i + 0.5) * TAU) / 8),
  ]
  const green = 0x186059
  g.loft(
    [
      [-0.075, 5.65, 5.65],
      [0.176, 5.65, 5.65],
      [0.176, 0, 0],
    ],
    0xe2bc87,
    16,
    masonry,
  )
  g.loft(
    [
      [0.184, 4.61, 4.61],
      [0.184, 0, 0],
    ],
    0xb2674b,
    16,
    tile,
  )
  for (let i = 0; i < 8; i++) {
    const [x, , z] = point(i, 4.798, 0)
    g.loft(
      [
        [0.161, 0.267, 0.267, x, z],
        [0.92, 0.246, 0.246, x, z],
        [1.06, 0.168, 0.168, x, z],
        [4.22, 0.14, 0.14, x, z],
        [4.46, 0.319, 0.319, x, z],
      ],
      ivory,
      8,
      concrete,
    )
    for (const y of [0.912, 1.141, 4.033])
      g.loft(
        [
          [y, 0.235, 0.235, x, z],
          [y + 0.11, 0.236, 0.236, x, z],
        ],
        green,
        8,
      )
    const next = point(i + 1, 4.798, 4.416)
    f.beam([x, 4.416, z], next, 0.122, green)
    for (const d of [-0.19, 0.19]) f.beam([x, 3.56, z], point(i + d, 4.611, 4.36), 0.065, green)
    if (i % 2 === 0) {
      f.beam([x, 1.04, z], point(i + 1, 4.798, 1.04), 0.092, green)
      for (let j = 1; j <= 10; j++) {
        const u = x + ((next[0] - x) * j) / 11,
          v = z + ((next[2] - z) * j) / 11
        f.beam([u, 0.16, v], [u, 1.04, v], 0.042, ivory)
      }
    }
    const a = point(i, 5.896, 4.723),
      b = point(i + 1, 5.896, 4.723)
    f.face(
      [a, b, point(i + 1, 2.64, 6.67), point(i, 2.64, 6.67)],
      [x * 0.18, 0.85, z * 0.18],
      i % 2 ? 0x168579 : 0x1b716c,
      tile,
    )
    f.face(
      [point(i, 2.64, 6.67), point(i + 1, 2.64, 6.67), [0, 7.467, 0]],
      [x * 0.12, 0.97, z * 0.12],
      green,
      tile,
    )
    f.beam(a, point(i, 2.64, 6.67), 0.068, 0xe6bf73)
    f.beam([0, 7.477, 0], point(i, 2.64, 6.67), 0.064, 0xe6bf73)
    f.beam(a, b, 0.144, ivory)
    f.beam([x, 4.275, z], [0, 4.561, 0], 0.077, green)
    for (let j = 0; j <= 7; j++) {
      const d = j / 8
      f.oval([a[0] + (b[0] - a[0]) * d, 4.559, a[2] + (b[2] - a[2]) * d], [0.287, 0.178, 0.276], ivory, 6)
    }
  }
  f.oval([0, 7.62, 0], [0.288, 0.364, 0.288], gold, 8)
  f.beam([0, 7.853, 0], [0, 8.795, 0], 0.066, green)
  f.beam([0, 4.528, 0], [0, 3.983, 0], 0.046, charcoal)
  f.oval([0, 3.785, 0], [0.34, 0.383, 0.344], 0xffdb69, 9, light)
}

export function liwasan(g: Geometry, detail: Detail = 2) {
  const f = new Frame(g)
  f.box(0, -0.2, 0, 4.26, 0.269, 46, 0xd2ae85, masonry)
  f.box(0, -0.2, 0, 51, 0.257, 4.26, 0xcfb384, masonry)
  for (const s of [-1, 1]) {
    f.box(0, -0.17, s * 1.83, 51, 0.236, 0.18, 0xa5583c)
    f.box(s * 1.83, -0.17, 0, 0.18, 0.239, 46, 0xa5583c)
  }
  g.loft(
    [
      [0.074, 8.6, 8.6],
      [0.074, 0, 0],
    ],
    0xca9a6a,
    24,
    masonry,
  )
  bandstand(g)
  fountain(f, -14, 11)
  for (const [i, [side, x, z, planted]] of plazaSeats.entries()) {
    const frame = new Frame(g, side)
    bench(frame, x, z, 0x224945)
    if (!planted) continue
    flowerBox(frame, x, 0, z + 1.24, 4.83, i % 2 ? scarlet : rose, detail)
  }
  for (const tree of floweringTrees.plaza) {
    const { x, z } = tree
    g.loft(
      [
        [0, 1.78, 1.78, x, z],
        [0.453, 1.78, 1.78, x, z],
        [0.458, 1.4, 1.4, x, z],
        [0.449, 0, 0, x, z],
      ],
      0xb88152,
      10,
      masonry,
    )
  }
  for (const x of [-8, 8])
    for (const z of [-8, 8]) {
      f.beam([x, 0, z], [x, 3.83, z], 0.086, 0x21444a)
      f.box(x, 0, z, 0.294, 0.67, 0.294, 0x263f41)
      for (const s of [-1, 1]) {
        f.beam([x, 2.94, z], [x + s * 0.598, 3.61, z], 0.071, 0x21444a)
        f.oval([x + s * 0.598, 3.78, z], [0.271, 0.318, 0.274], 0xffeab6, 8, light)
      }
    }
}

export function punlaan(g: Geometry, detail: Detail = 2) {
  const f = new Frame(g)
  const colors = [rose, 0xf26b2f, ivory, 0xbf4daa]
  for (const [i, [x, z]] of beds.entries()) {
    f.box(x, -0.1, z, 7, 0.79, 3.8, 0x914c31, masonry)
    f.box(x, 0.633, z, 7.09, 0.136, 3.914, 0xde965f, concrete)
    f.box(x, 0.762, z, 6.661, 0.058, 3.515, 0x795133, concrete)
    for (let j = 0; j < 12; j++) {
      const u = x - 3 + j * 0.55,
        v = 1.09 + 0.169 * Math.sin(j * 7.2)
      for (const k of [-1, 0, 1]) {
        const green = j % 3 === 1 ? leaf : fern
        const root: XYZ = [u, 0.81, z + k * 1.16]
        const head: XYZ = [u, v + 0.399, z + k * 1.16]
        fan(f, root, [0.52, 0.69, 0.73], green, detail, j + k * 2.4)
        if (!detail) continue
        stem(f, root, head, 0.036, green)
        rosette(f, head, 0.376, j * 2.4, j % 4 ? colors[i] : gold, k === 0 && detail === 2)
        if (k === -1 && detail === 2) {
          stem(f, root, [u, v + 0.311, z - 1.659], 0.031, green)
          bloom(f, u, v + 0.311, z - 1.659, 0.196, j % 3 ? colors[i] : ivory)
        }
      }
    }
    const front = new Frame(g, z > 0 ? 0 : 2)
    const u = z > 0 ? x : -x,
      near = Math.abs(z) - 2.28
    if (!detail) continue
    for (const j of [-1, 0, 1]) {
      const h = 0.745 + (j + 1) * 0.12
      const pos = u + j * 1.236
      jar(front, pos, 0, near, h, 0xc97345)
      fan(front, [pos, h - 0.047, near], [0.46, 0.51, 0.47], leaf, detail, j)
      stem(front, [pos, h - 0.047, near], [pos, h + 0.41, near - 0.273], 0.021, leaf)
      bloom(front, pos, h + 0.41, near - 0.273, 0.214, colors[(i + 1) % 4])
    }
  }
  const tunnel = g.positions.length
  for (let j = -4; j <= 4; j++) {
    const x = j * 3.9
    for (const s of [-1, 1]) {
      const z = 2.47 * s
      f.beam([x, -0.1, z], [x, 3.641, z], 0.095, lagoon)
      f.beam([x, 2.956, z], [x, 3.912, z - s * 0.76], 0.066, cane)
      f.beam([x, 3.533, z], [x, 4.412, 0], 0.095, lagoon)
      if (j !== 0 && detail) {
        const u = x - Math.sign(j) * 0.67
        for (const d of [-0.24, 0.24]) f.beam([u, 3.6, z], [u + d, 2.59, z], 0.017, timber)
        basket(f, u, 2.361, z, 0.346)
        fan(f, [u, 2.59, z], [0.49, 0.32, 0.52], fern, detail, j)
        if (detail === 2)
          vine(f, [u, 2.68, z - s * 0.29], [u + 0.13, 2.04, z - s * 0.42], 0.26, fern, 2, colors[(j + 6) % 4])
      }
    }
    for (let i = 0; i < 8; i++) {
      if (j === 0 && i > 1 && i < 6) continue
      const z = i * 0.74 - 2.59
      const y = 4.395 - 0.337 * Math.abs(z)
      const green = i % 2 === 0 ? leaf : fern
      fan(f, [x, y, z], [1.67, 0.56, 0.96], green, detail, i + j)
      if (detail !== 2) continue
      vine(f, [x, y, z], [x + 1.23, y - 0.38, z], 0.54, green, 1, j < 0 ? 0xd54072 : ivory)
      if (i % 2 === 0)
        vine(f, [x, y, z], [x - 1.02, y - 0.41, z - 0.26], 0.51, fern, 1, i % 3 ? rose : 0xee7e99)
    }
  }
  for (const z of [-2.49, -1.37, 1.37, 2.49]) {
    const y = 4.389 - 0.337 * Math.abs(z)
    for (const s of [-1, 1]) f.beam([0, y, z], [16.14 * s, y, z], 0.077, cane)
  }
  const front = new Frame(g, 1)
  front.box(0, 3.13, -17.43, 4.57, 1.292, 0.146, leaf)
  sign(front, 57, 0, 3.174, -17.511, 4.445, 1.183)
  for (const s of [-1, 1]) f.beam([15.6, 3.59, s * 2.47], [17.42, 3.71, s * 2.18], 0.087, lagoon)
  // The lane bends under the middle arch, where the footpaths meet.
  for (let i = tunnel; i < g.positions.length; i += 3) {
    const x = g.positions[i]
    g.positions[i + 2] += (Math.abs(x) * 4) / (x > 0 ? 38 : 27)
  }
}

export function balete(g: Geometry, detail: Detail = 2) {
  const f = new Frame(g)
  const random = randomSequence(907)
  for (const [x, z, w, d] of gardenWalls) {
    f.box(x, -0.16, z, w, 3.46, d, 0x8b856a, masonry)
    f.box(x, 3.19, z, w + 0.12, 0.141, d + 0.112, 0x677250, concrete)
    const length = Math.max(w, d)
    for (let j = 1; j < length; j += 1.414) {
      const u = x + (w > d ? j - length / 2 : 0),
        v = z + (w > d ? 0 : j - length / 2)
      const h = 0.293 + random() * 0.557
      const tint = random() > 0.35 ? leaf : fern
      const drop = 0.73 + random() * 1.68
      shrub(f, [u, 3.31 + h * 0.62, v], [1.14, h, 0.97], tint, detail === 2 ? 1 : 0)
      if (!detail) continue
      const a = w > d ? 0 : -Math.sign(x) * (w / 2 + 0.21),
        b = w > d ? -Math.sign(z) * (d / 2 + 0.21) : 0
      const hook: XYZ = [u + a, 3.43, v + b]
      if (detail === 2) stem(f, [u, 3.39, v], hook, 0.038, tint)
      const foliage = detail === 1 ? 0 : Math.floor(j) % 3 === 0 ? 2 : 1
      vine(f, hook, [u + a * 1.21, 3.32 - drop, v + b * 1.21], 0.49, tint, foliage)
    }
  }
  // The spring stones and water lilies stream with the rest of the painted shoreline.
  for (let j = 0; j < 10; j++) {
    const x = 2.05 + j * 0.445,
      z = 1.045 + 0.154 * Math.sin(j)
    f.oval([x, 0.21, z], [0.403, 0.373, 0.591], 0x676855, 6, concrete)
    f.box(x, 0.49, z, 0.148, 0.29 + (j % 3) * 0.085, 0.162, j % 2 ? scarlet : ivory)
    f.oval([x, 0.883 + (j % 3) * 0.085, z], [0.065, 0.134, 0.062], 0xffce4a, 5, light)
  }
  bench(new Frame(g, 3), -6, 13, leaf)
}
