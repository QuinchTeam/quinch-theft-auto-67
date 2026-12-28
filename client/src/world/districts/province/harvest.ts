import { riceStacks, type FarmObject } from "../../../../../shared/province/adornments.js"
import { randomSequence } from "../../../../../shared/random.js"
import { Frame, wood, sawali, thatch, woven, planks } from "../../../rendering/frame.js"
import { TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"

const husk = 0xc58a40,
  jute = 0xa67944,
  rope = 0x6e462b
const shirts = [0xa44333, 0x37746c, 0x57709b, 0xc67337, 0x70434f, 0x845939]
const straw = [0xdfaf52, 0xe4bb66, 0xbe8a36, 0x936530]

function hat(f: Frame, p: FarmObject, d: Detail) {
  const { g } = f
  const radius = [0.46, 0.548, 0.513][p.seed % 3]
  const peak = p.seed % 2 ? 0.213 : 0.297
  const n = [6, 10, 16][d]
  const top = 2.208 + peak
  g.loft(
    [
      [2.087, 0.169, 0.163],
      [2.081, radius, radius],
      [2.112, radius + 0.007, radius + 0.007],
      [2.159, radius * 0.81, radius * 0.81],
      [top - 0.062, 0.146, 0.146],
      [top, 0.018, 0.018],
    ],
    p.seed % 3 === 0 ? 0xa97236 : 0xe3b85e,
    n,
    sawali,
  )
  if (!d) return
  g.loft(
    [
      [2.079, radius + 0.008, radius + 0.008],
      [2.111, radius + 0.013, radius + 0.013],
    ],
    rope,
    n,
    wood,
  )
  f.oval([0, top, 0.003], [0.042, 0.061, 0.042], 0x733b2b, 6, wood)
  if (d === 2)
    for (let k = 0; k < n; k++) {
      const a = (k * TAU) / n
      const point = (h: number, r: number): XYZ => [r * Math.cos(a), h, r * Math.sin(a)]
      g.tube(point(2.119, radius), point(top - 0.053, 0.137), 0.009, 0.006, 0xb88138, 3, thatch, thatch)
    }
}

export function scarecrow(f: Frame, p: FarmObject, d: Detail) {
  const g = f.g
  const shirt = shirts[(p.seed >> 2) % shirts.length]
  const cloth = p.seed % 2 ? 0xe3cc9c : 0x7a3128
  const lean = ((p.seed % 17) - 8) * 0.006
  const rnd = randomSequence(p.seed)
  f.box(0, -0.26, 0, 0.088, 2.31, 0.093, rope, wood)
  const n = [5, 8, 11][d]
  g.loft(
    [
      [0.813, 0.311, 0.206],
      [1.025, 0.207, 0.149],
      [1.482, 0.308, 0.231],
      [1.591, 0.221, 0.156],
      [1.638, 0.115, 0.103],
    ],
    shirt,
    n,
    woven,
  )
  f.oval([0, 1.862, 0], [0.256, 0.287, 0.229], 0xe6c88a, n, sawali)
  hat(f, p, d)
  for (const side of [-1, 1]) {
    const shoulder: XYZ = [0.146 * side, 1.469, 0]
    const hand: XYZ = [side * 0.831, 1.414 + lean * side, 0]
    g.tube(shoulder, hand, 0.139, 0.118, shirt, [4, 6, 8][d], woven, woven)
    if (!d) continue
    f.box(side * 0.113, 1.895, -0.211, 0.057, 0.062, 0.029, 0x342722, wood)
    f.box(side * 0.112, 1.956, -0.194, 0.091, 0.022, 0.028, 0x775034, wood)
    const elbow: XYZ = [0.663 * side, 1.433 + lean * side, 0]
    g.tube(elbow, hand, 0.131, 0.126, cloth, 7, woven, woven)
    for (let i = 0; i < (d === 2 ? 9 : 4); i++) {
      const end: XYZ = [side * (0.941 + 0.172 * rnd()), hand[1] + rnd() * 0.195 - 0.17, (rnd() - 0.5) * 0.21]
      g.tube(hand, end, 0.023, 0.007, straw[i % 4], 3, thatch, thatch)
    }
    if (d === 2) {
      const y0 = side === 1 ? 1.308 : 1.384
      g.tube(
        [side * 0.181, y0, 0],
        [side * 0.615, 1.34 + lean * side, 0],
        0.048,
        0.041,
        0x683b22,
        4,
        wood,
        wood,
      )
      for (let j = 0; j < 4; j++) {
        const u = side * (0.31 + j * 0.089)
        g.tube(
          [u, 1.455 + side * lean, 0],
          [u + 0.024 * side, 1.455 + side * lean, 0],
          0.139,
          0.139,
          cloth,
          6,
          woven,
          woven,
        )
      }
    }
  }
  if (!d) return
  g.loft(
    [
      [0.955, 0.239, 0.171],
      [1.017, 0.233, 0.167],
    ],
    rope,
    10,
    wood,
  )
  f.oval([0.014, 1.843, -0.237], [0.047, 0.046, 0.071], 0xbd5c36, 5, wood)
  f.oval([0, 1.628, -0.003], [0.244, 0.071, 0.198], cloth, 7, woven)
  f.face(
    [
      [0.15, 1.632, -0.172],
      [0.098, 1.536, -0.237],
      [0.31, 1.21, -0.11],
    ],
    [0.51, 0.17, -1],
    cloth,
    woven,
  )
  for (let i = -2; i <= 2; i++)
    f.box(i * 0.043, 1.754 + i * i * 0.009, -0.193, 0.047, 0.025, 0.029, 0x55332c, wood)
  if (d === 2) {
    for (let j = 0; j < 4; j++)
      f.box(0.014, 1.087 + j * 0.109, -0.176 - j * 0.018, 0.034, 0.042, 0.049, 0xead49d, wood)
    for (let j = 0; j < 20; j++) {
      const a = (TAU * j) / 20
      g.tube(
        [0.25 * Math.cos(a), 0.887, 0.153 * Math.sin(a)],
        [0.328 * Math.cos(a), 0.653 + 0.109 * rnd(), 0.198 * Math.sin(a)],
        0.024,
        0.004,
        straw[j % 4],
        3,
        thatch,
        thatch,
      )
    }
  }
}

export function stacks(f: Frame, p: FarmObject, d: Detail) {
  const rnd = randomSequence(p.seed)
  for (const pile of riceStacks(p)) {
    const { x, z, h, r } = pile
    const n = [5, 8, 12][d]
    const strawColor = p.seed % 2 ? 0xcfa558 : 0xd9a149
    f.box(x, -0.4, z, 0.083, h + 0.55, 0.083, rope, planks)
    f.g.loft(
      [
        [-0.37, r * 0.738, r * 0.68, x, z],
        [0.141, r * 0.914, r * 0.86, x, z],
        [h * 0.48, r * 0.91, r * 0.89, x, z],
        [h * 0.66, r * 0.77, r * 0.78, x, z],
        [h * 0.93, r * 0.145, r * 0.161, x, z],
        [h, 0.048, 0.047, x, z],
      ],
      strawColor,
      n,
      thatch,
    )
    if (!d) continue
    for (let i = 0; i < 3; i++) {
      const a = r * (1.03 - i * 0.114)
      const y = h * (0.241 + i * 0.207)
      f.g.loft(
        [
          [y - 0.14, a, a, x, z],
          [y + 0.11, a * 0.941, a * 0.931, x, z],
          [y + 0.29, a * 0.811, a * 0.801, x, z],
        ],
        i === 0 ? husk : strawColor,
        n,
        thatch,
      )
      if (i !== 2)
        f.g.loft(
          [
            [y + 0.045, a * 0.987, a * 0.977, x, z],
            [y + 0.108, a * 0.951, a * 0.961, x, z],
          ],
          rope,
          n,
          wood,
        )
    }
    if (d < 2) continue
    for (let i = 0; i < 48; i++) {
      const a = i * 2.398,
        t = rnd() * 0.794
      const point = (reach: number, y: number): XYZ => [
        x + Math.cos(a) * reach * r,
        y,
        z + Math.sin(a) * reach * r,
      ]
      const radius = t > 0.51 ? 1.32 - t : 0.936
      f.g.tube(
        point(radius - 0.14, h * t + 0.24),
        point(radius + 0.082, h * t - 0.111),
        0.028,
        0.009,
        straw[i % 4],
        3,
        thatch,
        thatch,
      )
    }
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5
      f.g.tube(
        [x, h * 0.91, z],
        [x + Math.cos(a) * 0.141, h + 0.177, z + Math.sin(a) * 0.141],
        0.041,
        0.012,
        jute,
        4,
        thatch,
        thatch,
      )
    }
  }
}
