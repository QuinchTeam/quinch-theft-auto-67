import type { Frame } from "../../../rendering/frame.js"

// Encode the corners and board number in vertex color to batch signs with their walls.
export function sign(
  f: Frame,
  index: number,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
) {
  const i = f.g.positions.length / 3
  const n = f.at(0, 0, -1),
    o = f.at(0, 0, 0)
  for (const [u, v] of [
    [0, 1],
    [1, 1],
    [1, 0],
    [0, 0],
  ]) {
    const p = f.at(x + (u - 0.5) * width, y + (1 - v) * height, z)
    f.g.point(
      ...p,
      ((u * 255) << 16) + ((v * 255) << 8) + (index % 256),
      n[0] - o[0],
      0,
      n[2] - o[2],
      index >= 256 ? 17 : 11,
    )
  }
  f.g.quad(i, i + 1, i + 2, i + 3)
}
