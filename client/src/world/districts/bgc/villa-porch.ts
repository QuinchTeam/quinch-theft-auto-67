import { finish } from "../metro/material.js"
import type { Studio } from "./estate-style.js"
import type { XYZ } from "../../../rendering/geometry.js"
import { vine } from "../../vegetation/foliage.js"

// Deep portals, loggias, and semicircular shades vary the street silhouette.
// The through route stays open under each of the freestanding structures.
export function portico(s: Studio) {
  const { b, d, trim, stone, paint, wood, f, g } = s
  const { p, wall, front } = b
  const orchard = p.design === "Orchard"
  const stonework = p.design === "Limestone"
  const main = stonework ? stone : orchard ? wood : paint
  const material = stonework ? finish.stone : orchard ? finish.boards : finish.stucco
  for (const a of b.porch) {
    if (a.y === 0) {
      s.block(a, main, material)
      if (!d) continue
      f.box(a.x, 0, a.z, a.w + 0.091, 0.27, a.d + 0.088, trim, finish.frame)
      f.box(a.x, 1.46, a.z - a.d * 0.5 - 0.026, 0.162, 0.78, 0.068, trim, finish.frame)
      f.box(a.x, 1.51, a.z - a.d * 0.5 - 0.071, 0.092, 0.68, 0.048, 0xffcd75, finish.neon)
      continue
    }
    if (orchard) {
      for (const sign of [-1, 1]) f.box(sign * 2.19, a.y, a.z, 0.21, 0.254, a.d + 0.42, wood, finish.boards)
      for (let i = 0; i < 12; i++)
        f.box(0, a.y + 0.216, a.z + ((i - 5.5) * a.d) / 12, a.w, 0.156, 0.139, wood, finish.boards)
      if (d === 2)
        for (const sign of [-1, 1]) {
          const x = sign * 2.19
          vine(f, [x, 0.4, front - 4.97], [x, a.y + 0.29, front - 4.97], 0.27, 0x4f8233, 1, 0xff7c9c)
          vine(f, [x, a.y + 0.29, front - 4.97], [x, a.y + 0.29, front - 0.66], 0.29, 0x367329, 1, 0xf6658d)
        }
    } else {
      s.block(a, main, material)
      if (d) {
        f.box(0, a.y + a.h, a.z, a.w + 0.142, 0.082, a.d + 0.086, trim, finish.frame)
        f.box(0, a.y - 0.048, a.z - a.d * 0.334, a.w * 0.674, 0.056, 0.137, 0xffda9b, finish.neon)
      }
      if (stonework && d) {
        for (let j = 0; j < 13; j++)
          f.box((j - 6) * 0.371, a.y - 0.115, a.z, 0.13, 0.123, a.d - 0.157, wood, finish.boards)
      }
    }
  }
  if (p.design === "Butterfly" || p.design === "Pavilion") {
    for (const [i, col] of b.columns.entries()) {
      const dir = b.side * (i === 0 ? 1 : -1)
      const reach = p.design === "Butterfly" ? 1.53 : 2.04
      const n = d === 2 ? 4 : 2
      for (let j = 0; j < n; j++) {
        const z = col.z - 0.166 + j * 0.11
        g.tube(
          [col.x, wall * 0.54, z],
          [col.x + dir * (1 - j * 0.108) * reach, wall, z],
          0.102,
          0.126,
          wood,
          5,
          finish.boards,
          finish.boards,
        )
      }
    }
  }
  if (p.design === "Clerestory") {
    const canopy = (a: number, y: number): XYZ => [Math.cos(a) * 4.05, y, front - Math.sin(a) * 2.42]
    for (let j = 0; j < 18; j++) {
      const a = (Math.PI * j) / 18,
        next = (Math.PI * (j + 1)) / 18
      const h = wall - 0.147
      f.face([[0, h, front], canopy(a, h), canopy(next, h)], [0, 1, 0], trim, finish.frame)
      f.face(
        [[0, h - 0.28, front], canopy(a, h - 0.28), canopy(next, h - 0.28)],
        [0, -1, 0],
        wood,
        finish.boards,
      )
      f.face(
        [canopy(a, h - 0.28), canopy(next, h - 0.28), canopy(next, h), canopy(a, h)],
        [Math.cos(a), 0, -Math.sin(a)],
        paint,
        finish.stucco,
      )
    }
    f.box(0, wall - 0.19, front, 6.68, 0.21, 0.153, trim, finish.frame)
  }
  if (p.design === "Lanai" && d) {
    const width = b.core.w + 1.2
    const z = front - 1.2
    for (let j = 0; j < 19; j++)
      f.box(b.core.x + ((j - 9) * width) / 19, wall - 0.08, z + 0.51, 0.147, 0.21, 2.15, wood, finish.boards)
    f.box(b.core.x, wall - 0.14, z - 0.33, width, 0.13, 0.192, trim, finish.frame)
  }
}
