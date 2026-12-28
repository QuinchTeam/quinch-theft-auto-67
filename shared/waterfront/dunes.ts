import { smooth } from "../geography.js"

// The ends of the dunes follow the bays even where the promenade turns
// inland. Keep through streets off the dry sand and taper at the port.
export function citySand(x: number, z: number, coast: number) {
  if (coast > 205 || z < 850) return 0
  const folds = 10 * Math.sin(x * 0.019 + z * 0.037) + 7 * Math.cos(x * 0.053 - z * 0.013)
  if (x > 2230)
    return (
      smooth(2230, 2390, x) *
      (1 - smooth(247, 384, Math.abs(z - 1320))) *
      (1 - smooth(66, 101, coast + 0.42 * folds))
    )
  if (z < 1540) return 0
  if (x < 180) {
    const beach = smooth(1540, 1790, z) * (1 - smooth(28, 92, x))
    return beach * (1 - smooth(48, 116, coast + folds))
  }
  const end = smooth(1735, 1810, z) * smooth(290, 395, x)
  const band =
    smooth(1790, 1828, z - folds * 0.45 - 23 * (1 - smooth(420, 680, x))) * (1 - smooth(1660, 1780, x))
  return end * Math.max(1 - smooth(33, 92, coast + folds), band)
}
