import { businesses } from "../../../../../shared/metro/blocks.js"
import type { Prop } from "../../../../../shared/metro/street.js"
import { upperSquare } from "../../../../../shared/metro/transit.js"
import { Frame, concrete, fabric, light, metal, plaster, wood } from "../../../rendering/frame.js"
import type { Geometry, XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { finish } from "./material.js"
import { label, lights, posters } from "./signs.js"

const lacquer = 0x2a2838,
  slate = 0x465062,
  cream = 0xffe3b5
const awnings = [0xcf354e, 0x285b7b, 0xe18533, 0x7c3457, 0x326861, 0x873f34]
const menus = [...businesses.eatery, "Botika Uno", "Ani Fresh", "Neon KTV", "Piso Link"]
export function canteen(f: Frame, p: Prop, d: Detail, vendor: (f: Frame, seed: number) => void) {
  const w = p.width
  const unit = Math.round((p.x - upperSquare.x) / 8.61)
  const slot = unit + (unit > 0 ? 3 : 4) + (p.z > upperSquare.z ? 8 : 0)
  const lamp = lights[p.seed % lights.length]
  const color = awnings[p.seed % awnings.length]
  const front = -p.depth * 0.5
  f.box(0, 0, 1.85, w, 4.7, 0.58, slate, finish.bricks)
  for (const s of [-1, 1]) {
    f.box(s * 3.61, 0, 0, 0.29, 4.7, p.depth, slate, concrete)
    f.box(s * 3.61, 0.12, front, 0.11, 3.22, 0.16, lamp, finish.neon)
  }
  f.box(0, 0, -1.21, w - 0.47, 0.98, 1.26, color, finish.panel)
  f.box(0, 0.98, -1.21, w - 0.42, 0.1, 1.37, cream, wood)
  f.box(0, 0.79, -1.85, w - 0.55, 0.11, 0.06, lamp, finish.neon)
  f.box(0, 3.37, 0.1, w, 1.33, p.depth + 0.17, lacquer, metal)
  f.box(0, 3.23, -2.67, w, 0.17, 1.83, color, metal)
  f.box(0, 4.66, 0, w + 0.12, 0.17, p.depth + 0.14, slate, metal)
  label(f, menus[slot], 0, 3.467, -2.22, w - 0.67, 1.16)
  if (d < 2) return
  for (let i = -5; i <= 5; i++) {
    const u = (w * i) / 11
    f.box(u, 3.28, -2.66, w / 11, 0.13, 1.94, i % 2 ? color : cream, plaster)
    f.panel(u, 2.87, -3.61, w / 11, 0.41, i % 2 ? color : cream, fabric)
  }
  f.box(0, 3.19, 0.65, 4.56, 0.14, 0.16, cream, light)
  const side = p.seed % 2 ? 1 : -1
  label(f, posters[slot][0], side * 1.86, 1.49, 1.54, 2.54, 1.57)
  for (let i = 0; i < 3; i++) {
    f.box(side * -1.65, 1.17 + i * 0.58, 1.25, 2.72, 0.081, 0.51, 0xb9724b, wood)
    for (let j = -3; j <= 3; j++) {
      const tint = lights[(slot + i + j + 10) % 10]
      f.box(
        side * -1.65 + j * 0.35,
        1.25 + i * 0.58,
        1.26,
        0.24,
        0.21 + ((j + 4) % 3) * 0.059,
        0.25,
        tint,
        plaster,
      )
    }
  }
  vendor(f, p.seed)
  // Cooking pots, stacked bowls and a cash terminal along the long counter.
  for (const x of [-1.08, -1.86, -2.64]) {
    f.g.tube([x, 1.07, -1.19], [x, 1.45, -1.19], 0.259, 0.298, 0x998680, 8, metal, metal)
    f.oval([x, 1.45, -1.19], [0.314, 0.061, 0.314], cream, 6, metal)
    f.box(x, 1.49, -1.19, 0.17, 0.073, 0.13, lacquer, metal)
  }
  for (let i = 0; i < 4; i++) f.oval([1.34, 1.18 + i * 0.079, -1.2], [0.267, 0.135, 0.267], cream, 6, plaster)
  f.box(2.52, 1.08, -1.17, 0.84, 0.61, 0.64, lacquer, metal)
  f.panel(2.52, 1.28, -1.5, 0.69, 0.31, 0x46e2dc, finish.screen)
  for (const s of [-1, 1]) {
    f.box(s * 2.92, 2.68, -1.89, 0.03, 0.7, 0.03, lacquer, metal)
    f.oval([s * 2.92, 2.51, -1.89], [0.23, 0.342, 0.23], lamp, 7, light)
  }
}

export function table(f: Frame, p: Prop, d: Detail) {
  const color = awnings[p.seed % awnings.length]
  const lamp = lights[p.seed % lights.length]
  f.box(0, 0, 0, 0.21, 0.74, 0.2, slate, metal)
  f.box(0, 0.74, 0, 1.31, 0.093, 1.36, 0xb77045, wood)
  for (const s of [-1, 1]) {
    f.box(s * 1.125, 0, 0, 0.144, 0.39, 0.97, lacquer, metal)
    f.box(s * 1.125, 0.39, 0, 0.45, 0.102, 1.31, color, wood)
  }
  if (!(p.id % 2)) {
    f.box(0, 0.83, 0, 0.074, 1.81, 0.074, slate, metal)
    f.g.loft(
      [
        [2.29, 1.43, 1.43],
        [2.44, 1.43, 1.43],
        [2.67, 0.02, 0.02],
      ],
      color,
      8,
      fabric,
    )
    f.g.loft(
      [
        [2.31, 1.438, 1.438],
        [2.35, 1.438, 1.438],
      ],
      lamp,
      8,
      light,
    )
  }
  if (d === 2) {
    for (const s of [-1, 1]) {
      f.oval([0.34 * s, 0.917, 0.19 * s], [0.21, 0.104, 0.21], cream, 6, plaster)
      f.g.tube(
        [s * 0.35, 0.83, -s * 0.28],
        [s * 0.35, 1.055, -s * 0.28],
        0.06,
        0.072,
        lamp,
        5,
        plaster,
        plaster,
      )
    }
  }
}

export function directory(f: Frame, p: Prop, d: Detail) {
  f.box(0, 0, 0, p.width, p.height, p.depth, lacquer, finish.panel)
  for (const a of [0, 2]) {
    const front = new Frame(f.g, a, 0.35)
    label(front, "LIMA", 0, 3.29, -0.02, 2.03, 0.9)
    label(front, "Hagdan Plaza", 0, 0.51, -0.02, 1.92, 0.77)
    front.box(0.92, 0.13, 0, 0.067, 2.99, 0.06, 0x69f7cd, finish.neon)
    if (d === 2) {
      for (let i = 0; i < 8; i++)
        front.panel(-0.19, 1.55 + i * 0.184, -0.04, 1.31, 0.077, i % 3 ? 0xd79c5e : cream, light)
    }
  }
}

// The strings cross the aisle as well as running above the stalls. A little
// fabric motion at the pennants uses the same wind finish as awnings.
export function festoon(g: Geometry, a: Prop, b: Prop, d: Detail) {
  const x = b.x - a.x,
    z = b.z - a.z
  const span = Math.hypot(x, z)
  const side: [number, number] = [x / span, z / span]
  const height = a.y + a.height - 0.22
  const fall = 1.1 + (a.seed % 4) * 0.24
  const at = (t: number): XYZ => [a.x + x * t, height - 4 * fall * t * (1 - t), a.z + z * t]
  const count = d === 2 ? 15 : 7
  const f = new Frame(g)
  for (let i = 0; i < count; i++) {
    const p = at(i / count)
    g.tube(p, at((i + 1) / count), 0.033, 0.033, lacquer, 3, metal, metal)
    if (!i) continue
    const [u, y, v] = p
    const tint = lights[(a.seed + i) % 10]
    if (i % 3 === 0) {
      f.box(u, y - 0.29, v, 0.043, 0.29, 0.043, lacquer, metal)
      f.oval([u, y - 0.44, v], [0.194, 0.26, 0.194], tint, d === 2 ? 6 : 4, light)
    } else {
      const dx = 0.29 * side[0],
        dz = 0.29 * side[1]
      f.face(
        [
          [u - dx, y, v - dz],
          [u + dx, y, v + dz],
          [u, y - 0.77, v],
        ],
        [side[1], 0, -side[0]],
        tint,
        fabric,
      )
    }
  }
}
