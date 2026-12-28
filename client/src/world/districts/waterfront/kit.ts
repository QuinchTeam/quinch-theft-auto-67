import type { Frame } from "../../../rendering/frame.js"
import { TAU, type XYZ } from "../../../rendering/geometry.js"

export const ivory = 0xf6ead3,
  teal = 0x147875,
  blue = 0x175b72,
  navy = 0x253947,
  gold = 0xf3ae46,
  red = 0xd45034,
  oak = 0xa97648,
  iron = 0x494a46,
  rust = 0x984d35,
  rubber = 0x252e34,
  shade = 0x1c303c
export function rod(f: Frame, a: XYZ, b: XYZ, r: number, colour: number, sides = 6, finish = 0) {
  f.g.tube(f.at(...a), f.at(...b), r, r, colour, sides, finish)
}
export function wheel(
  f: Frame,
  x: number,
  y: number,
  z: number,
  r: number,
  thickness: number,
  colour: number,
  safety = false,
) {
  const end = (i: number): XYZ => [x + r * Math.cos((i * TAU) / 16), y + r * Math.sin((i * TAU) / 16), z]
  for (let i = 0; i < 16; i++)
    rod(f, end(i), end(i + 1), thickness, safety && i % 4 === 0 ? ivory : colour, 5)
}

export { text } from "../../props/pixel-letters.js"
