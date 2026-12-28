import { riser, tread, type Farmstead } from "../../../../../shared/province/homes.js"
import {
  concrete,
  Frame,
  light,
  masonry,
  metal,
  planks,
  thatch,
  tile,
  wood,
  woven,
} from "../../../rendering/frame.js"
import { Geometry } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { arch, column, railing, ring } from "../../props/fixtures.js"
import { text } from "../../props/pixel-letters.js"
import { backYard, furnishings } from "./yards.js"
import { bark, brass, jar, model, rattan, roof, shadow, shell, walls, type Model } from "./walls.js"

export { carabao } from "./carabao.js"

function foundation(f: Frame, m: Model) {
  const { w, x, front, apron, rear, floor, treads, stairs, native, raised, detail, trim, kind } = m
  const cast = !(native || raised)
  const tint = cast ? 0xa09683 : native ? rattan : 0x93684a
  const depth = rear - apron
  const low = raised ? floor - 0.162 : -0.42
  f.box(x, low, apron + depth / 2, w, floor - low, depth, tint, cast ? concrete : planks)
  if (native && detail)
    for (const s of [-1, 1]) {
      f.box(x + s * (w / 2 - 0.034), -0.07, apron + depth / 2, 0.18, floor + 0.04, depth, 0x6f553a, planks)
      for (let j = 0; j < 5; j++)
        f.box(x + s * w * 0.5, -0.27, apron + (depth * j) / 4, 0.18, floor + 0.27, 0.18, bark)
    }
  if (raised)
    for (const s of [-1, 1]) {
      const u = x + s * (w / 2 - 0.096)
      for (const z of [front, m.mid, rear - 0.14]) {
        f.box(u, -0.32, z, 0.226, floor + 0.32, 0.226, bark)
        if (detail) {
          f.box(u, -0.19, z, 0.53, 0.66, 0.54, 0x797365, masonry)
          f.beam([u, 1.22, z], [u - s * 0.879, floor - 0.129, z], 0.083, bark)
        }
      }
    }
  for (let j = 1; j < treads; j++) {
    const z = apron - (treads - j - 0.5) * tread
    const y = j * riser
    if (!detail && raised) continue
    f.box(
      x,
      raised ? y - 0.124 : -0.11,
      z,
      stairs,
      raised ? 0.124 : y + 0.11,
      tread,
      tint,
      cast ? concrete : planks,
    )
    if (detail === 2) f.box(x, y - 0.044, z - tread / 2, stairs + 0.04, 0.044, 0.078, trim)
  }
  if (raised) {
    const start = apron - (treads - 1) * tread
    if (!detail) {
      const u = x - stairs / 2,
        v = x + stairs / 2
      f.face(
        [
          [u, 0, start],
          [v, 0, start],
          [v, floor, apron],
          [u, floor, apron],
        ],
        [0, 1, -0.5],
        tint,
        wood,
      )
    }
    for (const s of [-1, 1]) {
      const u = x + s * (stairs / 2 + 0.04)
      f.beam([u, 0, start], [u, floor - 0.14, apron], 0.119, bark)
      if (!detail) continue
      f.beam([u, 0.996, start], [u, floor + 0.907, apron + 0.18], 0.063, trim)
      for (let j = 0; j < treads; j += detail === 2 ? 1 : 3) {
        const y = riser * (j + 1)
        f.box(u, y - 0.29, start + j * tread, 0.076, 1.156, 0.076, trim)
      }
    }
  }
  // Deliberately keep the raised storage bay open beneath the dwelling.
  if (detail === 2 && !raised && kind !== "tindahan") {
    for (const side of [-1, 1])
      f.box(x + side * (w / 2 - 0.09), floor - 0.045, apron + depth / 2, 0.26, 0.055, depth, trim)
  }
}

function veranda(f: Frame, m: Model) {
  const { x, w, height, floor, apron, front, stairs, top, native, raised, chapel, detail, trim, kind } = m
  const shore = apron - 0.292,
    rise = top - 0.084,
    edge = top - 0.459
  const fascia = kind === "tindahan" ? 0x24675f : trim
  const spans = kind === "tindahan" && detail ? 22 : 1
  const length = (w + 0.62) / spans
  for (let i = 0; i < spans; i++) {
    const a = x - (w + 0.62) / 2 + length * i,
      b = a + length
    const tint = spans > 1 ? (i % 2 ? 0xcf5432 : shell) : m.roofTint
    f.face(
      [
        [a, edge, shore],
        [b, edge, shore],
        [b, rise, front],
        [a, rise, front],
      ],
      [0, 1, -0.17],
      tint,
      spans > 1 ? woven : native ? thatch : chapel ? tile : metal,
    )
    if (spans > 1) f.panel((a + b) / 2, edge - 0.23, shore, length, 0.247, tint, woven)
  }
  f.box(x, edge - 0.137, shore, w + 0.68, 0.163, 0.136, fascia)
  for (const side of [-1, 1]) {
    const u = x + side * (w / 2 - 0.096)
    if (native && detail) column(f, u, -0.22, apron + 0.17, edge + 0.22, 0.12, rattan, wood)
    else f.box(u, -0.28, apron + 0.17, 0.209, edge + 0.31, 0.219, trim, chapel ? concrete : wood)
    if (!detail) continue
    f.box(u, floor - 0.08, apron + 0.17, 0.364, 0.529, 0.354, chapel ? shell : trim, concrete)
    f.box(u, edge - 0.344, apron + 0.17, 0.392, 0.339, 0.32, chapel ? shell : trim)
    f.beam([u, edge - 0.79, apron + 0.17], [u - side * 0.729, edge - 0.08, apron + 0.17], 0.079, trim)
    if (native || raised) {
      const center = x + side * (w + stairs) * 0.25
      const width = (w - stairs) * 0.5
      railing(f, center, floor, apron + 0.18, width, 0.91, native ? rattan : trim)
      if (detail === 2)
        for (let j = -1; j <= 1; j++) {
          const v = center + j * width * 0.31
          f.beam(
            [v - 0.233, floor + 0.246, apron + 0.188],
            [v + 0.24, floor + 0.86, apron + 0.188],
            0.032,
            trim,
          )
          f.beam(
            [v + 0.233, floor + 0.246, apron + 0.188],
            [v - 0.24, floor + 0.86, apron + 0.188],
            0.032,
            trim,
          )
        }
    }
  }
  if (detail) {
    const count = detail === 2 ? Math.ceil(w / 1.31) : 2
    for (let i = 0; i <= count; i++) {
      const v = x + w * (i / count - 0.5)
      f.beam([v, edge - 0.093, shore], [v, rise - 0.09, front], 0.061, trim)
    }
    if (height > 3) {
      f.box(x, top - 0.23, m.mid, w - 0.2, 0.09, 0.18, bark)
      f.beam([x, top - 0.206, m.mid], [x, top - 0.604, m.mid], 0.027, shadow)
      f.oval([x, top - 0.616, m.mid], [0.161, 0.138, 0.161], 0xffdf95, 7, light)
    }
  }
}

function chapel(f: Frame, m: Model) {
  const { top, apron, w, floor, rear, front, detail, trim } = m
  const bell = apron + 0.33
  const deck = top + 1.47
  // A projecting bellcote with two open arches above the portico.
  f.box(0, top - 0.45, bell, 2.72, 1.88, 1.56, shell, concrete)
  f.box(0, deck - 0.17, bell, 3.01, 0.25, 1.829, trim, masonry)
  for (const sign of [-1, 1]) {
    f.box(sign * 1.046, deck, bell, 0.344, 2.276, 1.299, shell, concrete)
    f.box(sign * (w / 2 - 0.115), floor, front - 0.164, 0.459, top - floor + 0.29, 0.491, shell, masonry)
    if (detail) {
      for (const i of [0, 0.44, 1]) f.box(sign * 1.048, deck + i * 2, bell, 0.45, 0.139, 1.492, trim)
      f.box(sign * (w / 2 - 0.115), top - 0.76, front - 0.19, 0.682, 0.222, 0.675, trim)
    }
  }
  f.box(0, deck + 2.058, bell, 2.861, 0.216, 1.731, trim)
  for (const s of [-1, 1]) {
    f.face(
      [
        [0, deck + 3, bell - 1.186],
        [0, deck + 3, bell + 1.186],
        [1.62 * s, deck + 2.221, bell + 1.186],
        [1.62 * s, deck + 2.221, bell - 1.186],
      ],
      [s * 0.45, 1, 0],
      m.roofTint,
      tile,
    )
    f.face(
      [
        [-1.54, deck + 2.259, bell + 1.158 * s],
        [1.54, deck + 2.259, bell + 1.158 * s],
        [0, deck + 2.99, bell + 1.158 * s],
      ],
      [0, 0, s],
      shell,
    )
  }
  f.box(0, deck + 2.971, bell, 0.133, 1.548, 0.133, brass)
  f.box(0, deck + 3.921, bell, 1.084, 0.124, 0.139, brass)
  if (!detail) return
  arch(f, 0, deck + 1.306, bell - 0.6, 0.926, 0.741, shell, 0.126)
  column(f, 0, deck + 1.26, bell, 0.841, 0.086, bark)
  f.g.loft(
    [
      [deck + 0.677, 0.58, 0.58, 0, bell],
      [deck + 0.844, 0.481, 0.481, 0, bell],
      [deck + 1.32, 0.327, 0.327, 0, bell],
      [deck + 1.561, 0, 0, 0, bell],
    ],
    brass,
    12,
    metal,
  )
  f.oval([0, deck + 0.67, bell], [0.119, 0.194, 0.119], shadow)
  arch(f, 0, floor + 3.1, front - 0.185, 1.46, 1.12, trim, 0.104)
  f.box(0, top + 0.44, bell - 0.804, 2.481, 0.673, 0.097, shadow)
  text(f, "KAPILYA", 0, top + 0.544, bell - 0.862, 0.083)
  if (detail !== 2) return
  // Raised altar, central aisle and carved pew backs.
  f.box(0, floor + 0.004, (front + rear) / 2, 1.864, 0.027, m.d - 0.362, 0x9a3d2f, woven)
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) {
      const u = s * 2.9,
        z = front + 2.36 + i * 1.74
      f.box(u, floor + 0.454, z, 3.48, 0.096, 0.616, bark, planks)
      f.box(u, floor + 0.55, z - 0.296, 3.48, 0.394, 0.079, jar)
      for (const k of [-1, 1]) f.box(u + k * 1.414, floor, z, 0.124, 0.705, 0.74, bark)
    }
  f.box(0, floor, rear - 1.36, 3.64, 0.923, 1.184, trim, masonry)
  f.box(0, floor + 0.922, rear - 1.36, 4, 0.098, 1.48, shell)
  f.box(0, floor + 1.43, rear - 0.34, 0.169, 2.68, 0.16, brass)
  f.box(0, floor + 3.166, rear - 0.357, 1.56, 0.176, 0.161, brass)
  ring(f, 0, floor + 3.16, rear - 0.39, 0.624, 0.051, brass, true, 20)
  for (const k of [-1, 1]) {
    // Small coloured rose windows flank the bellcote above the porch.
    const dx = 3.06 * k,
      y = top + 0.713,
      z = front - 0.979
    ring(f, dx, y, z, 0.419, 0.063, trim, true, 16)
    for (let j = 0; j < 8; j++) {
      const end = (i: number): [number, number, number] => [
        dx + 0.411 * Math.cos((i * Math.PI) / 4),
        y + 0.411 * Math.sin((i * Math.PI) / 4),
        z,
      ]
      f.face([[dx, y, z], end(j), end(j + 1)], [0, 0, -1], j % 2 ? 0x244c66 : 0xcd9145)
      f.beam([dx, y, z - 0.018], end(j), 0.018, shell)
    }
    for (const v of [front + 0.24, front + m.d * 0.25, front + m.d * 0.5, front + m.d * 0.75, rear - 0.43]) {
      const u = (w * 0.5 + 0.108) * k
      f.box(u, floor, v, 0.412, top - floor, 0.31, 0xe2ccac, masonry)
      f.box(u, floor, v, 0.607, 0.68, 0.51, trim)
      f.box(u, top - 0.61, v, 0.619, 0.179, 0.544, shell)
    }
    for (let i = 0; i < 3; i++) {
      const x = k * (1.1 + 0.24 * i)
      column(f, x, floor + 1.03, rear - 1.36, 0.563, 0.064, shell)
      f.oval([x, floor + 1.647, rear - 1.36], [0.059, 0.133, 0.049], 0xffcc69, 6, light)
    }
  }
}

export function farmhouse(lot: Farmstead, detail: Detail) {
  const g = new Geometry(),
    f = new Frame(g),
    m = model(lot, detail)
  foundation(f, m)
  walls(g, m)
  roof(g, m)
  veranda(f, m)
  if (m.chapel) chapel(f, m)
  else {
    furnishings(f, m)
    backYard(f, m)
  }
  return g
}
