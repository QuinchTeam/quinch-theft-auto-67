import { Frame } from "../../../rendering/frame.js"
import { finish } from "../metro/material.js"
import { fan } from "../../vegetation/foliage.js"
import type { Studio } from "./estate-style.js"

export function salon(s: Studio) {
  const { f, g, trim, b, d, accent, wood, paint } = s
  const { sitting, table, side, half, wall } = b
  const inner = new Frame(g, side === 1 ? 1 : 3, -half)
  // Walnut pivot doors open off the two ends of the through lounge.
  for (const end of [-1, 1]) {
    const door = end === -1 ? inner : new Frame(g, side === 1 ? 3 : 1, -half)
    const x = -end * side * (b.rear - 1.66)
    door.box(x, 0.192, -0.055, 1.83, 2.92, 0.14, trim, finish.frame)
    door.box(x, 0.206, -0.145, 1.63, 2.72, 0.072, wood, finish.boards)
    if (d === 2) {
      door.box(x + 0.57, 1.01, -0.21, 0.052, 1.15, 0.07, 0xf2ce88, finish.frame)
      door.box(x, 2.982, -0.127, 1.68, 0.051, 0.21, 0xffdc9b, finish.neon)
      for (let i = 0; i < 4; i++) door.panel(x, 0.71 + i * 0.53, -0.183, 1.62, 0.021, trim, finish.frame)
    }
  }
  f.box(sitting.x, 0.27, sitting.z, sitting.w, 0.413, sitting.d, accent, finish.stucco)
  f.box(sitting.x - side * 0.38, 0.58, sitting.z, 0.19, 0.48, sitting.d, accent, finish.stucco)
  f.box(table.x, 0.548, table.z, table.w, 0.076, table.d, wood, finish.boards)
  f.box(table.x, 0.196, table.z, table.w * 0.57, 0.353, table.d * 0.58, trim, finish.frame)
  inner.box(side * 0.41, 1.39, -0.078, 3.81, 1.64, 0.162, wood, finish.boards)
  inner.panel(side * 0.41, 1.47, -0.17, 3.65, 1.48, 0xe0bb85, finish.plaster)
  inner.panel(side * 0.41, 1.47, -0.174, 3.65, 0.59, accent, finish.stucco)
  inner.oval([side * 0.41 - 1.18, 2.35, -0.176], [0.31, 0.31, 0.043], 0xffdf91, 9, finish.neon)
  if (d < 2) return
  // Slightly shaded thresholds continue around the motor court.
  f.box(0, wall - 0.059, b.deck.z, b.w * 2 - 0.25, 0.064, b.deck.d - 0.21, wood, finish.boards)
  f.box(-side * 1.18, 0.194, 0.49, 2.73, 0.014, 4.74, 0x787261, finish.tiles)
  for (const k of [-1, 1]) {
    f.box(sitting.x, 0.498, sitting.z + k * 1.595, 0.891, 0.38, 0.2, accent, finish.stucco)
    f.box(sitting.x - side * 0.039, 0.659, sitting.z + k * 0.729, 0.614, 0.081, 1.39, paint, finish.stucco)
    f.oval(
      [sitting.x - side * 0.166, 0.877, sitting.z + k * 1.14],
      [0.189, 0.29, 0.319],
      paint,
      7,
      finish.stucco,
    )
  }
  for (let i = 0; i < 3; i++) {
    const x = table.x + 0.16 * Math.cos(i * 2),
      z = table.z + (i - 1) * 0.57
    const y = wall - 0.92 - 0.26 * (i % 2)
    f.box(x, y, z, 0.021, wall - y, 0.021, trim, finish.pipe)
    g.loft(
      [
        [y - 0.234, 0.164, 0.164, x, z],
        [y - 0.145, 0.235, 0.235, x, z],
        [y, 0.051, 0.051, x, z],
      ],
      wood,
      10,
      finish.boards,
    )
    f.oval([x, y - 0.226, z], [0.148, 0.086, 0.148], 0xffd785, 6, finish.neon)
  }
  f.box(table.x, 0.633, table.z + 0.41, 0.31, 0.053, 0.42, accent, finish.boards)
  f.box(table.x, 0.691, table.z + 0.41, 0.28, 0.049, 0.37, paint, finish.boards)
  f.oval([table.x, 0.74, table.z - 0.41], [0.131, 0.15, 0.131], 0x9f6c47, 7, finish.lacquer)
  fan(f, [table.x, 0.842, table.z - 0.41], [0.284, 0.341, 0.284], 0x5c8e37, 1)
  for (const area of [b.car.x, 0]) {
    for (const v of [b.front + 0.96, b.front + 2.52])
      f.box(area, wall - 0.089, v, 2.82, 0.038, 0.104, 0xffdd9f, finish.neon)
  }
  f.box(b.car.x, 0.195, b.car.z, 2.57, 0.008, 5.04, 0x777060, finish.stone)
  for (const col of b.columns) {
    f.box(col.x, 1.52, col.z - 0.272, 0.159, 0.52, 0.062, trim, finish.frame)
    f.box(col.x, 1.56, col.z - 0.314, 0.107, 0.439, 0.041, 0xffdf97, finish.neon)
  }
}
