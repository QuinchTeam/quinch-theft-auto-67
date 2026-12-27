import type { Frame } from "../../../rendering/frame.js"
import { bloom, leaf } from "../foliage.js"

export const green = 0x256656,
  bright = 0x659845

// Tilt each head toward the outside of the bed. Two whorls curl around the
// pollen while a skirt of pointed leaves shows below the outer petals.
export function rosette(f: Frame, x: number, y: number, z: number, r: number, turn: number, tint: number) {
  for (let i = 0; i < 5; i++)
    leaf(f, [x, y, z], turn + i * 2.4, 1.37 * r, 0.33 * r, -0.41 * r, i % 2 ? bright : green, 0)
  bloom(f, [x, y, z], r, turn, tint, true)
}
