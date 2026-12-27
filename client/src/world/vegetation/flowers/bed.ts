import { type Frame, masonry } from "../../../rendering/frame.js"
import { TAU } from "../../../rendering/geometry.js"
import { cream } from "../../props/fixtures.js"
import { green, bright } from "./rosette.js"
import { bloom, fan, stem } from "../foliage.js"

export { green, bright }

// A low bed with a curved stone edge. Use coloured flower heads in the middle distance.
export function border(f: Frame, x: number, z: number, w: number, d: number, color: number, close: boolean) {
  f.g.loft(
    [
      [-0.65, w * 0.5, d * 0.5, x, z],
      [0.31, w * 0.5, d * 0.5, x, z],
      [0.32, w * 0.46, d * 0.46, x, z],
    ],
    0xae8664,
    14,
    masonry,
  )
  f.g.loft(
    [
      [0.32, w * 0.46, d * 0.46, x, z],
      [0.36, 0, 0, x, z],
    ],
    0x51392a,
    14,
  )
  const count = Math.ceil((w + d) * 0.65)
  for (let j = 0; j < count; j++) {
    const a = (j * TAU) / count
    const u = x + Math.cos(a) * w * 0.39,
      v = z + Math.sin(a) * d * 0.37,
      y = 0.91 + Math.sin(3 * a) * 0.19
    const tint = j % 5 ? color : 0xffe391
    const reach = Math.min(1.34, d * 0.38)
    const foot: [number, number, number] = [u, 0.34, v]
    fan(f, foot, [1.23, y - 0.08, reach], j % 2 ? bright : green, close ? 2 : 1, a)
    stem(f, foot, [u, y + 0.32, v], 0.041, green)
    bloom(f, [u, y + 0.32, v], close ? 0.49 : 0.64, a, tint, close)
    if (close) {
      const i = x + (u - x) * 0.51,
        k = z + (v - z) * 0.43
      fan(f, [i, 0.35, k], [1.63, y + 0.16, reach], 0x497c3d, 2, a + 1.7)
      stem(f, [i, 0.34, k], [i, y + 0.55, k], 0.038, green)
      bloom(f, [i, y + 0.55, k], 0.45, a - 0.43, j % 3 ? color : cream, true)
    }
  }
}
