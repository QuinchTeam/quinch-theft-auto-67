import {
  shadeDeck,
  shadePosts,
  shadeEave,
  shadeRidge,
  type FarmObject,
} from "../../../../../shared/province/adornments.js"
import { randomSequence } from "../../../../../shared/random.js"
import { Frame, planks, sawali, thatch, wood, woven } from "../../../rendering/frame.js"
import type { XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"

const culm = 0xc29852,
  cord = 0x60442e

export function fieldShelter(f: Frame, p: FarmObject, d: Detail) {
  const g = f.g
  const straw = [0xbb873d, 0x937044, 0xbe9a64][p.seed % 3]
  const height = shadeEave,
    deck = shadeDeck
  const peak = height + shadeRidge
  const n = [4, 6, 8][d]
  const choose = randomSequence(p.seed)
  function bamboo(a: XYZ, b: XYZ, r: number, color = culm) {
    g.tube(a, b, r, r, color, n, wood, wood)
  }
  f.box(0, deck - 0.18, 0, 4.31, 0.18, 3.47, 0x98703d, planks)
  for (const [i, y] of p.steps.entries()) {
    f.box(0, y - 0.169, -1.92 - i * 0.37, 1.89, 0.169, 0.367, culm, planks)
    if (d) f.box(0, y - 0.053, -2.105 - i * 0.37, 1.894, 0.065, 0.048, cord, wood)
  }
  for (const { x, z } of shadePosts) {
    bamboo([x, -1.11, z], [x, height + 0.281, z], 0.104)
    if (!d) continue
    const side = Math.sign(x)
    bamboo([x, height - 0.538, z], [x - 0.66 * side, height - 0.024, z], 0.066, 0x875833)
    for (let i = 0; i < 5; i++) {
      const y = deck + 0.343 + i * 0.471
      bamboo([x, y, z], [x, y + 0.044, z], 0.111, i === 4 ? cord : 0xa57d3e)
    }
    if (d === 2)
      for (const v of [-1, 1]) {
        bamboo([x, height - 0.134 + v * 0.053, z], [x, height - 0.097 + v * 0.053, z], 0.127, cord)
      }
  }
  const bench = deck + 0.47
  f.box(0, bench - 0.092, 1.067, 3.47, 0.092, 0.602, culm, planks)
  for (const side of [-1, 1]) {
    f.box(side * 1.48, deck, 1.066, 0.11, 0.413, 0.512, cord, wood)
    bamboo([side * 1.936, height, -1.668], [side * 1.936, height, 1.668], 0.117, 0x99703e)
    bamboo([-2.29, height, side * 1.51], [2.29, height, side * 1.51], 0.112)
    const edge = side * 2.18
    f.face(
      [
        [-2.585, peak, 0],
        [2.585, peak, 0],
        [2.585, height, edge],
        [-2.585, height, edge],
      ],
      [0, 1, (side * shadeRidge) / 2.18],
      straw,
      thatch,
    )
    bamboo([-2.585, height - 0.06, edge], [2.585, height - 0.06, edge], 0.087, 0x805934)
    if (!d) continue
    const x = 2.3 * side
    f.face(
      [
        [x, height, -2.18],
        [x, peak, 0],
        [x, height, 2.18],
      ],
      [side, 0, 0],
      culm,
      sawali,
    )
    for (const sign of [-1, 1]) {
      bamboo([x, height, sign * 2.18], [x, peak, 0], 0.081, 0x956533)
      bamboo([x, height + 0.03, sign * 0.79], [x, peak - 0.051, 0], 0.051, 0x8c6137)
    }
    if (d === 2) {
      for (let j = 0; j < 5; j++) {
        const t = (j + 1) / 5
        const v = edge * t,
          y = peak - shadeRidge * t
        bamboo([-2.56, y + 0.027, v], [2.56, y + 0.027, v], 0.026, 0x9c773c)
      }
      for (let j = 0; j < 42; j++) {
        const x = (j - 20.5) * 0.123
        const length = 0.077 + 0.183 * choose()
        f.face(
          [
            [x - 0.068, height + 0.061, edge - side * 0.08],
            [x + 0.084, height + 0.061, edge - side * 0.08],
            [x + 0.042, height - length, edge + side * 0.094],
            [x - 0.034, height - length * 0.81, edge + side * 0.102],
          ],
          [0, 0.313, side],
          j % 3 === 0 ? 0xbf984d : straw,
          thatch,
        )
      }
    }
  }
  bamboo([-2.696, peak, 0.012], [2.696, peak, 0.012], 0.139, 0xb28c4b)
  if (!d) return
  // A hand-woven bench back, harvest baskets, and a clay water jar.
  for (let j = 0; j < 3; j++)
    bamboo([-1.91, bench + 0.121 + j * 0.173, 1.51], [1.91, bench + 0.121 + j * 0.173, 1.51], 0.043)
  for (let j = 0; j < 2; j++) {
    const x = (p.seed % 2 === 0 ? 1 : -1) * (1.38 - 0.406 * j)
    g.loft(
      [
        [bench, 0.163, 0.167, x, 1.13],
        [bench + 0.234, 0.189, 0.194, x, 1.13],
        [bench + 0.301, 0.186, 0.196, x, 1.13],
      ],
      j === 0 ? 0x986832 : 0xd4b27b,
      n,
      sawali,
    )
    f.oval([x, bench + 0.28, 1.13], [0.18, 0.064, 0.18], 0xecd195, 6, woven)
  }
  const x = p.seed % 2 === 0 ? -1.38 : 1.38
  g.loft(
    [
      [bench, 0.103, 0.117, x, 1.13],
      [bench + 0.13, 0.16, 0.176, x, 1.13],
      [bench + 0.302, 0.099, 0.107, x, 1.13],
      [bench + 0.378, 0.073, 0.079, x, 1.13],
      [bench + 0.392, 0.081, 0.089, x, 1.13],
    ],
    0x904d35,
    n,
  )
  if (d === 2) {
    for (let i = 0; i < 5; i++)
      bamboo([-1.715, bench + 0.008, 0.819 + i * 0.116], [1.715, bench + 0.008, 0.819 + i * 0.116], 0.024)
    for (let j = 0; j < 7; j++) {
      const x = (j - 3) * 0.68
      for (const k of [-1, 1]) bamboo([x, height - 0.088, 2.134 * k], [x, peak - 0.091, 0], 0.049)
    }
  }
}
