import { beds, gardenWalls, grove } from "../../../shared/passages.js"
import { randomSequence } from "../../../shared/random.js"
import { Frame, concrete, glass, light, masonry, springWater, tile, wood } from "./architecture.js"
import { basket, bloom, cane, flowerBox, gold, jar, lagoon, scarlet } from "./crafts.js"
import { type Geometry, TAU, type XYZ } from "./geometry.js"
import { charcoal, ivory, timber } from "./household.js"
import { sign } from "./signs.js"

const leaf = 0x427348,
  rose = 0xdc507d,
  fern = 0x73a344,
  bark = 0x654435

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

function floweringTree(f: Frame, x: number, z: number, h: number, c: number) {
  const g = f.g
  g.tube([x, -0.32, z], [x - 0.27, h * 0.56, z + 0.17], h * 0.055, h * 0.033, bark, 7, wood)
  for (let j = 0; j < 6; j++) {
    const dx = Math.sin(j * 2.4),
      dz = Math.cos(j * 2.4)
    const u = x + h * dx * 0.247,
      v = z + h * dz * 0.247,
      y = h * (0.6 + j * 0.058)
    g.tube([x - 0.23, h * 0.505, z + 0.15], [u, y, v], h * 0.038, h * 0.014, bark, 6, wood)
    f.oval([u, y, v], [0.256 * h, 0.176 * h, 0.286 * h], j % 2 ? leaf : fern, 7)
    f.oval(
      [u + dx * 0.41, y + h * 0.071, v + dz * 0.41],
      [0.238 * h, 0.154 * h, 0.261 * h],
      j % 3 === 2 ? 0x99b842 : c,
      7,
    )
    for (let k = 0; k < 4; k++) {
      const t = j * 2.4 + k * 0.51 - 1
      f.oval(
        [u + Math.sin(t) * h * 0.219, y + 0.25 * k, v + Math.cos(t) * h * 0.242],
        [0.437, 0.312, 0.438],
        k % 3 ? c : 0xffba79,
        5,
      )
    }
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
      [0.822, 2.685, 2.685, x, z],
      [0.822, 0, 0, x, z],
    ],
    0x51bdd2,
    16,
    springWater,
  )
  g.loft(
    [
      [0.78, 0.77, 0.77, x, z],
      [1.224, 0.412, 0.412, x, z],
      [2.067, 0.211, 0.211, x, z],
      [2.354, 1.325, 1.325, x, z],
      [2.659, 1.39, 1.39, x, z],
      [2.66, 0, 0, x, z],
    ],
    ivory,
    12,
    concrete,
  )
  f.oval([x, 2.847, z], [0.539, 0.449, 0.539], 0x62bdd0, 9, glass)
  for (let j = 0; j < 8; j++) {
    const p = (r: number, y: number): XYZ => [
      x + Math.sin((j * TAU) / 8) * r,
      y,
      z + Math.cos((j * TAU) / 8) * r,
    ]
    for (let i = 0; i < 7; i++) {
      const r = 1.328 + i * 0.112,
        d = i / 7
      g.tube(
        p(r, 2.68 - 1.82 * d * d),
        p(r + 0.112, 2.68 - 1.82 * (d + 1 / 7) ** 2),
        0.048,
        0.04,
        0xa6e3eb,
        5,
        glass,
      )
    }
    f.oval(p(2.118, 0.84), [0.214, 0.079, 0.217], 0xd3e9da, 6)
  }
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

export function liwasan(g: Geometry) {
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
  for (const [i, side, x, z] of [
    [0, 2, -14, -4.9],
    [1, 0, 15, 4.8],
    [2, 2, 14, -4.7],
    [3, 1, 4.9, -16],
    [4, 0, -13, 18],
    [5, 3, 10, -8],
  ]) {
    const frame = new Frame(g, side)
    bench(frame, x, z, 0x224945)
    if (i === 3 || i === 5) continue
    flowerBox(frame, x, 0, z + 1.24, 4.83, i % 2 ? scarlet : rose)
  }
  for (const [i, [x, z, h]] of grove.plaza.entries()) {
    floweringTree(f, x, z, h, [0xd46339, 0xd7475d, 0xed9747, 0xbd4049, 0xd65059, 0xf4b746][i])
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

export function punlaan(g: Geometry) {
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
        f.oval([u, v, z + k * 1.16], [0.411, 0.467, 0.66], j % 3 === 1 ? leaf : fern, 5)
        f.oval([u, v + 0.399, z + k * 1.16], [0.318, 0.243, 0.421], j % 4 ? colors[i] : gold, 5)
        if (k === -1) bloom(f, u, v + 0.311, z - 1.659, 0.196, j % 3 ? colors[i] : ivory)
      }
    }
    const front = new Frame(g, z > 0 ? 0 : 2)
    const u = z > 0 ? x : -x,
      near = Math.abs(z) - 2.28
    for (const j of [-1, 0, 1]) {
      jar(front, u + j * 1.236, 0, near, 0.745 + (j + 1) * 0.12, 0xc97345)
      front.oval([u + j * 1.236, 0.91 + (j + 1) * 0.118, near], [0.37, 0.355, 0.39], leaf, 7)
      bloom(front, u + j * 1.236, 1.13 + (j + 1) * 0.12, near - 0.273, 0.214, colors[(i + 1) % 4])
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
      if (j !== 0) {
        const u = x - Math.sign(j) * 0.67
        for (const d of [-0.24, 0.24]) f.beam([u, 3.6, z], [u + d, 2.59, z], 0.017, timber)
        basket(f, u, 2.361, z, 0.346)
        f.oval([u, 2.67, z], [0.38, 0.24, 0.319], fern)
        bloom(f, u, 2.699, z - s * 0.229, 0.177, colors[(j + 6) % 4])
      }
    }
    for (let i = 0; i < 8; i++) {
      if (j === 0 && i > 1 && i < 6) continue
      const z = i * 0.74 - 2.59
      f.oval([x, 4.395 - 0.29 * Math.abs(z), z], [1.431, 0.464, 0.761], i % 2 === 0 ? leaf : fern, 6)
      f.oval([x + 1.035, 4.185 - 0.29 * Math.abs(z), z], [0.624, 0.406, 0.489], j < 0 ? 0xd54072 : ivory, 5)
      f.oval(
        [x - 0.51, 4.059 - 0.29 * Math.abs(z), z - 0.29],
        [0.36, 0.359, 0.327],
        i % 3 ? rose : 0xee7e99,
        5,
      )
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
  for (const [x, z, h] of grove.garden) floweringTree(f, x, z, h, x > 0 ? 0xff8a53 : 0xe4789a)
}

function pool(f: Frame, x: number, z: number) {
  const g = f.g
  g.loft(
    [
      [0.066, 8.36, 6.15, x, z],
      [0.066, 5.62, 4.22, x, z],
    ],
    0x299b89,
    24,
    springWater,
  )
  g.loft(
    [
      [0.066, 5.62, 4.22, x, z],
      [0.066, 0, 0, x, z],
    ],
    0x176e73,
    24,
    springWater,
  )
  for (let j = 0; j < 38; j++) {
    const a = (TAU * j) / 38
    const r = 1 + 0.042 * Math.sin(j * 2.42)
    const u = x + Math.sin(a) * 8.242 * r,
      v = z + Math.cos(a) * 6.18 * r
    f.oval(
      [u, 0.037, v],
      [0.947, 0.174 + 0.16 * Math.sin(a * 3), 0.79],
      j % 2 ? 0x67785a : 0x77917a,
      7,
      concrete,
    )
    if (j % 4 === 2) {
      f.oval([x + Math.sin(a) * 6.176, 0.066, z + Math.cos(a) * 4.73], [0.52, 0.052, 0.428], fern, 8)
      bloom(f, x + Math.sin(a) * 6.176, 0.17, z + Math.cos(a) * 4.73, 0.148, j % 3 ? ivory : rose)
    }
    if (j % 3 !== 0)
      f.oval([x + Math.sin(a) * 5.7, 0.068, z + Math.cos(a) * 4.28], [0.367, 0.012, 0.023], 0x7edac9, 5)
  }
  for (let j = 0; j < 8; j++) {
    const u = x - 4 + j * 1.14,
      v = z - 0.81 + Math.sin(j * 0.91) * 0.73
    f.oval([u, 0.098, v], [0.73, 0.134, 0.532], j % 2 ? 0x9b9e84 : 0xb4b497, 7, concrete)
  }
}

export function balete(g: Geometry) {
  const f = new Frame(g)
  const random = randomSequence(907)
  for (const [x, z, w, d] of gardenWalls) {
    f.box(x, -0.16, z, w, 3.46, d, 0x8b856a, masonry)
    f.box(x, 3.19, z, w + 0.12, 0.141, d + 0.112, 0x677250, concrete)
    const length = Math.max(w, d)
    for (let j = 1; j < length; j += 1.414) {
      const u = x + (w > d ? j - length / 2 : 0),
        v = z + (w > d ? 0 : j - length / 2)
      f.oval([u, 3.309, v], [1.103, 0.293 + random() * 0.557, 0.953], random() > 0.35 ? leaf : fern, 6)
      f.oval([u + 0.18, 3.028, v - 0.252], [0.412, 0.356 + random() * 1.115, 0.44], 0x568449, 6)
    }
  }
  for (const [x, z, h] of grove.spring) floweringTree(f, x, z, h, 0x669b51)
  pool(f, 1, -3)
  // Strangler roots leave a hollow at the waterline. The paths thread under
  // the hanging roots before the water and votive lamps come into view.
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4
    const point = (r: number, y: number, twist = 0): XYZ => [
      4 + Math.cos(a + twist) * r,
      y,
      4 + Math.sin(a + twist) * r,
    ]
    const base = point(2.153, 0.8)
    const knot = point(1.06, 5.64, 0.529)
    const fork = point(2.48, 9.23, -0.087)
    const tip = point(6 + random() * 6, 10.34 + random() * 7, 0.086)
    const c = [0x594333, 0x70503d, 0x553e2e, 0x756048][i % 4]
    g.tube(point(7 + random() * 3, -0.22, 0.23), base, 0.164, 0.722, c, 8, wood)
    g.tube(base, knot, 0.817, 0.738, c, 8, wood)
    g.tube(knot, fork, 0.805, 0.61, c, 8, wood)
    g.tube(fork, tip, 0.787, 0.324, c, 8, wood)
    f.oval(tip, [4.39, 3.394, 4.35], i % 2 ? 0x29593c : leaf, 8)
    f.oval([tip[0] + 0.78, tip[1] + 2.1, tip[2]], [4.699, 2.88, 4.87], i % 3 ? 0x59873b : fern, 8)
    for (let j = 0; j < 5; j++) {
      const t = 0.24 + random() * 0.75
      const x = fork[0] + (tip[0] - fork[0]) * t,
        y = fork[1] + (tip[1] - fork[1]) * t,
        z = fork[2] + (tip[2] - fork[2]) * t
      const h = j === 0 ? 0.074 : random() * 5 + 2.613
      const b: XYZ = [x + random() * 0.843, (y + h) * 0.503, z - 0.42]
      g.tube([x, y, z], b, 0.114, 0.077, c, 6, wood)
      g.tube(b, [x + 0.432, h, z + 0.167], 0.09, j ? 0.021 : 0.164, c, 6, wood)
      if (j === 2) {
        f.oval([x + 0.432, h, z + 0.167], [0.124, 0.203, 0.13], 0xffde7e, 7, light)
        f.box(x + 0.432, h + 0.159, z + 0.167, 0.273, 0.066, 0.273, scarlet)
      }
    }
  }
  f.oval([4, 15, 4], [8.6, 5.9, 8.9], 0x447b39, 9)
  for (let j = 0; j < 10; j++) {
    const x = 2.05 + j * 0.445,
      z = 1.045 + 0.154 * Math.sin(j)
    f.oval([x, 0.21, z], [0.403, 0.373, 0.591], 0x676855, 6, concrete)
    f.box(x, 0.49, z, 0.148, 0.29 + (j % 3) * 0.085, 0.162, j % 2 ? scarlet : ivory)
    f.oval([x, 0.883 + (j % 3) * 0.085, z], [0.065, 0.134, 0.062], 0xffce4a, 5, light)
  }
  bench(new Frame(g, 3), -6, 13, leaf)
}
