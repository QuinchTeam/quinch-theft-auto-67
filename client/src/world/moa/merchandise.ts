import { Frame, fabric, glass, light, metal, plaster, tile, wood } from "../../rendering/frame.js"
import { Geometry, type XYZ } from "../../rendering/geometry.js"
import { shopCeiling, showcases, type Shop } from "../../../../shared/moa/retail.js"
import { flat } from "./boulevard.js"
import { ends } from "../../../../shared/moa/galleries.js"
import { bright, gold, ink, mirror, pearl, rod, screen, sign, type Detail } from "./kit.js"

export const goods = [0x193b6b, 0x499c9e, 0xf5be53, 0xf3efe3, 0xd54340, 0xe393bd, 0x6865b1, 0xa58a72]
const brass = 0xc58b45,
  walnut = 0x845133,
  white = 0xf8f4e3
const cotton = (index: number) => goods[Math.abs(index) % goods.length]

function shirt(f: Frame, x: number, y: number, z: number, tint: number, scale: number) {
  const p = (u: number, v: number): XYZ => [x + u * scale, y + v * scale, z]
  const a = p(-0.22, 0),
    b = p(0.22, 0),
    c = p(0.25, 0.68),
    d = p(-0.25, 0.68)
  f.face([a, b, c, d], [0, 0, -1], tint, fabric)
  for (const side of ends)
    f.face(
      [p(side * 0.2, 0.48), p(side * 0.35, 0.32), p(side * 0.46, 0.44), p(side * 0.23, 0.68)],
      [0, 0, -1],
      tint,
      fabric,
    )
  f.face([p(-0.092, 0.68), p(0.092, 0.68), p(0, 0.58)], [0, 0, -1], 0x614538, fabric)
}

function mannequin(g: Geometry, x: number, z: number, i: number, detail: Detail) {
  const f = new Frame(g)
  f.box(x, 0, z, 1.14, 0.22, 1.15, pearl, plaster)
  const color = cotton(i)
  for (const s of ends) {
    g.tube(
      [x + s * 0.148, 0.26, z],
      [x + s * 0.111, 1.1, z],
      0.079,
      0.134,
      i % 2 ? 0x2d4051 : 0xc39773,
      6,
      fabric,
      fabric,
    )
    f.box(x + s * 0.149, 0.25, z - 0.045, 0.18, 0.1, 0.29, 0x333a40, fabric)
    if (detail === 2) rod(g, [x + s * 0.224, 1.65, z], [x + s * 0.322, 1.06, z - 0.06], 0.071, white, plaster)
  }
  g.loft(
    [
      [0.94, 0.26, 0.17, x, z],
      [1.28, 0.19, 0.142, x, z],
      [1.61, 0.28, 0.173, x, z],
      [1.71, 0.117, 0.1, x, z],
    ],
    color,
    7,
    fabric,
  )
  g.oval([x, 1.871, z], [0.16, 0.213, 0.165], white, 7, plaster)
  if (detail === 2) {
    f.box(x, 1.11, z - 0.02, 0.42, 0.051, 0.35, brass, metal)
    if (i % 2 === 0) f.box(x, 1.889, z - 0.158, 0.29, 0.065, 0.05, ink, mirror)
    else
      g.loft(
        [
          [1.966, 0.238, 0.213, x, z - 0.035],
          [2.026, 0.19, 0.167, x, z],
          [2.091, 0.096, 0.08, x, z],
        ],
        0xc48351,
        7,
        fabric,
      )
  }
}

function fashionRack(g: Geometry, x: number, z: number, id: number, detail: Detail) {
  const f = new Frame(g)
  f.box(x, 0, z, 2.4, 0.15, 0.93, 0xa78566, wood)
  for (const side of ends) f.box(x + side * 1.09, 0.1, z, 0.063, 1.78, 0.069, brass, metal)
  f.box(x, 1.86, z, 2.28, 0.08, 0.09, brass, metal)
  for (let j = 0; j < (detail === 2 ? 10 : 5); j++) {
    const px = x + (detail === 2 ? (j - 4.5) * 0.199 : (j - 2) * 0.386)
    f.box(px, 0.68, z, 0.13, 0.95, 0.53, cotton(id + Math.floor(j / 3)), fabric)
    if (detail === 2) rod(g, [px, 1.86, z], [px, 1.58, z], 0.017, 0x684331)
  }
}

function play(g: Geometry, x: number, z: number, i: number, side: number, detail: Detail) {
  const f = new Frame(g)
  const tint = cotton(i)
  f.box(x, 0, z, 1.38, 2.7, 1.67, tint, plaster)
  f.box(x - side * 0.74, 1.17, z, 0.09, 1.28, 1.6, ink, metal)
  f.box(x - side * 0.799, 1.3, z, 0.041, 0.99, 1.38, 0x674bec, screen)
  f.box(x - side * 0.83, 0.9, z, 0.68, 0.21, 1.59, ink, metal)
  f.box(x - side * 0.71, 2.5, z, 0.13, 0.34, 1.63, 0x60e6fa, light)
  if (detail === 2) {
    f.box(x - side * 1.04, 1, z - 0.44, 0.088, 0.23, 0.083, bright, metal)
    f.oval([x - side * 1.04, 1.25, z - 0.44], [0.095, 0.084, 0.093], 0xe7343f, 6, light)
    for (let j = 0; j < 7; j++)
      f.box(
        x - side * 0.83,
        1.52 + (j % 3) * 0.19,
        z + (j - 3) * 0.15,
        0.07,
        0.14,
        0.135,
        cotton(j + 3),
        light,
      )
  }
}

function shelves(g: Geometry, k: Shop, x: number, side: number, detail: Detail) {
  const f = new Frame(g)
  const { trade, d, id } = k
  const span = d * 0.62
  const n = Math.max(3, Math.floor(span / 2.56))
  if (trade === "games") {
    for (let i = 0; i < n; i++) play(g, x, span * ((i + 0.5) / n - 0.5), i + id, side, detail)
    return
  }
  const tone = trade === "books" || trade === "design" ? walnut : 0xd7d6ce
  const high = trade === "tech" || trade === "jewel" ? 2 : 4
  f.box(x + side * 0.63, 0, 0, 0.19, high * 0.74 + 0.43, span, tone, wood)
  for (let j = 0; j <= high; j++) {
    const y = 0.23 + j * 0.74
    f.box(x, y, 0, 1.33, 0.095, span, tone, wood)
    if (detail === 2) f.box(x - side * 0.65, y, 0, 0.072, 0.065, span, j === 0 ? brass : 0xffefb1, light)
    if (j === high) break
    const m = detail === 2 ? n * (trade === "books" ? 10 : 4) : n
    for (let i = 0; i < m; i++) {
      const z = span * ((i + 0.5) / m - 0.5),
        tint = cotton(i + j * 3 + id),
        size = span / m
      if (trade === "sports" && detail === 2) {
        f.box(x, y + 0.16, z, 0.71, 0.13, 0.31, tint, fabric)
        f.box(x + 0.12 * side, y + 0.29, z, 0.41, 0.21, 0.28, tint, fabric)
        f.box(x, y + 0.114, z, 0.74, 0.07, 0.32, white, plaster)
      } else if (trade === "tech") {
        f.box(x, y + 0.15, z, 0.33, 0.06, size * 0.7, ink, metal)
        f.box(x, y + 0.19, z, 0.12, 0.38, size * 0.56, ink, metal)
        f.box(x - side * 0.084, y + 0.21, z, 0.026, 0.33, size * 0.5, tint, screen)
      } else if (trade === "jewel" && detail === 2) {
        f.box(x, y + 0.145, z, 0.62, 0.13, 0.43, 0x25445b, fabric)
        f.oval([x - side * 0.08, y + 0.28, z], [0.13, 0.108, 0.112], i % 2 ? gold : 0x6cf0e8, 5, metal)
      } else if (trade === "design" && detail === 2) {
        g.loft(
          [
            [y + 0.1, 0.14, 0.14, x, z],
            [y + 0.4, 0.228, 0.228, x, z],
            [y + 0.57, 0.109, 0.109, x, z],
          ],
          tint,
          6,
          plaster,
        )
      } else {
        const h = 0.327 + ((i * 7 + j * 3 + id) % 13) * 0.022
        f.box(x, y + 0.095, z, 0.65, h, size * 0.84, tint, trade === "books" ? fabric : plaster)
        if (detail === 2 && trade === "toy")
          f.box(x - side * 0.33, y + h * 0.56, z, 0.028, h * 0.58, size * 0.51, pearl, plaster)
      }
    }
  }
  for (const k of [-1, 0, 1]) f.box(x, 0, span * 0.5 * k, 1.34, 0.34 + high * 0.74, 0.076, tone, wood)
}

function cafe(g: Geometry, k: Shop, detail: Detail, color: number) {
  const f = new Frame(g)
  const { w, d, id } = k,
    back = d * 0.5 - 1.64,
    n = Math.max(2, Math.floor(d / 5))
  const seatColor = k.trade === "tea" ? 0x418377 : k.trade === "dining" ? 0xba5940 : 0xab783f
  for (const s of ends) {
    const x = s * (w / 2 - 1.04)
    f.box(x, 0.06, 0, 1.29, 0.55, d * 0.62, seatColor, fabric)
    f.box(x + s * 0.54, 0.49, 0, 0.23, 0.79, d * 0.62, seatColor, fabric)
    for (let j = 0; j < n; j++) {
      const z = d * 0.56 * ((j + 0.5) / n - 0.5),
        a = x - s * 1.15
      f.box(a, 0.8, z, 1.38, 0.11, 1.58, 0xc09261, wood)
      f.box(a, 0, z, 0.17, 0.8, 0.17, ink, metal)
      f.box(a - s * 1.14, 0.06, z, 0.65, 0.52, 0.68, walnut, wood)
      f.box(a - s * 1.4, 0.58, z, 0.13, 0.53, 0.71, walnut, wood)
      if (detail === 2) {
        for (const q of ends) {
          g.tube([a, 0.905, z + q * 0.31], [a, 0.977, z + q * 0.31], 0.177, 0.192, bright, 8, plaster)
          g.oval([a, 0.981, z + q * 0.31], [0.11, 0.076, 0.12], iColor(j + id, q), 6)
        }
        f.box(a + 0.38, 0.94, z, 0.116, 0.22, 0.123, 0x7d9fb6, glass)
        rod(g, [a, shopCeiling(k.floor), z], [a, 3.02, z], 0.019, ink)
        g.tube([a, 3.05, z], [a, 2.71, z], 0.078, 0.32, 0xedaa50, 8, metal, metal)
        f.oval([a, 2.7, z], [0.21, 0.097, 0.21], 0xffe099, 6, light)
      }
    }
  }
  f.box(0, 0, back - 0.61, w * 0.67, 1.12, 1.21, color, tile)
  f.box(0, 1.12, back - 0.61, w * 0.69, 0.13, 1.37, pearl, plaster)
  f.box(0, 0, back + 0.94, w - 0.5, 1.43, 1.18, 0x826148, wood)
  for (let j = -1; j <= 1; j++) {
    const x = w * 0.22 * j
    f.box(x, 2.05, back + 1.19, w * 0.215, 1.86, 0.17, ink, plaster)
    sign(
      g,
      ["FRESH DAILY", "HOUSE SPECIALS", "COLD DRINKS"][j + 1],
      x,
      3.22,
      back + 1.079,
      w * 0.21,
      0.64,
      0,
      ink,
      0xffe59f,
      "menu",
    )
    if (detail === 2)
      for (let i = 0; i < 5; i++) {
        const z = back + 1.08
        f.box(
          x - 0.18,
          2.26 + i * 0.15,
          z,
          w * (0.095 + 0.008 * ((i + j + 4) % 4)),
          0.051,
          0.02,
          pearl,
          light,
        )
        f.box(x + w * 0.07, 2.26 + i * 0.15, z, w * 0.024, 0.051, 0.02, 0xf1aa51, light)
      }
  }
  f.box(-1.8, 1.25, back - 0.67, 1.45, 0.73, 0.83, 0xaebdc2, metal)
  for (let i = -3; i <= 3; i++) {
    const x = 1.3 + i * 0.22
    g.tube([x, 1.255, back - 0.99], [x, 1.53, back - 0.99], 0.07, 0.097, cotton(id + 4), 6, fabric, fabric)
  }
}
function iColor(j: number, q: number) {
  return (j + q) % 2 ? 0xe7a939 : 0xa94928
}

// Hand-height displays flank the accessible centre aisle, picked from the
// same floor plan the server uses for movement and camera obstruction.
function islands(g: Geometry, k: Shop, detail: Detail, color: number) {
  const f = new Frame(g)
  for (const row of showcases(k)) {
    const { x, z, width: w, depth: d, seed, s } = row
    flat(f, x, 0.039, z, w + 0.36, d + 0.34, 0x615345)
    if (k.trade === "style") {
      fashionRack(g, x, z, seed, detail)
      continue
    }
    const casework = k.trade === "jewel" || k.trade === "tech"
    f.box(x, 0.03, z, w - 0.24, 0.12, d - 0.17, ink, metal)
    f.box(x, 0.15, z, w - 0.09, 0.75, d - 0.07, casework ? ink : color, casework ? plaster : wood)
    f.box(x, 0.87, z, w, 0.096, d, casework ? white : 0xe1b77e, wood)
    if (casework) {
      f.box(x, 1.28, z, w, 0.053, d, 0xafd8de, glass)
      for (const edge of ends) f.box(x + w * 0.45 * edge, 0.94, z, 0.038, 0.36, d - 0.12, 0x87abbd, glass)
    }
    for (let j = -2; j <= 2; j++) {
      const a = z + j * 0.61,
        tint = cotton(seed + j)
      if (k.trade === "tech") {
        f.box(x, 0.981, a, 0.46, 0.043, 0.48, ink, metal)
        f.box(x + 0.2 * s, 0.99, a, 0.039, 0.34, 0.48, 0x768599, metal)
        f.box(x + 0.174 * s, 1.03, a, 0.021, 0.26, 0.446, tint, screen)
      } else if (k.trade === "jewel") {
        f.box(x, 0.963, a, 0.62, 0.082, 0.48, navyBlue, fabric)
        g.oval([x, 1.119, a], [0.125, 0.13, 0.126], j % 2 ? 0x66ccff : gold, 5, metal)
      } else if (k.trade === "design" || k.trade === "toy") {
        f.box(x, 0.966, a, 0.46, 0.32, 0.46, tint, plaster)
        if (detail === 2) f.box(x - s * 0.236, 1.02, a, 0.025, 0.21, 0.33, white, plaster)
      } else {
        const n = detail === 2 ? 3 : 1
        for (let a1 = 0; a1 < n; a1++)
          f.box(x, 0.97 + a1 * 0.09, a, 0.63 - a1 * 0.068, 0.087, 0.46, cotton(seed + j + a1), fabric)
      }
    }
    if (detail === 2) {
      const price = k.trade === "tech" ? "DEMO" : k.trade === "books" ? "STAFF PICKS" : "NEW IN"
      f.box(x, 0.97, z, 0.081, 0.93, 0.092, brass, metal)
      sign(g, price, x, 1.65, z - 0.055, 1.23, 0.44, 0, ink, pearl)
    }
  }
}
const navyBlue = 0x173e56

function sideGallery(g: Geometry, k: Shop, detail: Detail) {
  const { w, d, id, trade } = k,
    ceiling = shopCeiling(k.floor)
  const food = trade === "kitchen" || trade === "tea" || trade === "dining"
  const style = trade === "style"
  const base = food ? 1.53 : style ? 2.08 : 3.61
  const h = ceiling - base - 0.97
  const n = Math.max(2, Math.round(d / 4.45))
  for (const s of ends) {
    const face = new Frame(g, -s, 0.36 - w / 2)
    const step = (d * 0.83) / n
    for (let j = 0; j < n; j++) {
      const x = step * (j + 0.5 - n * 0.5),
        index = id + 3 * j + s
      const frame = food ? walnut : j % 2 ? brass : ink
      face.box(x, base, 0, step * 0.88, h, 0.15, frame, wood)
      face.panel(x, base + 0.078, -0.086, step * 0.85, h - 0.156, food ? 0xead4ad : cotton(index), plaster)
      if (style) {
        face.panel(x, base + 0.096, -0.096, step * 0.836, h - 0.19, white, plaster)
        shirt(face, x, base + 0.29, -0.118, cotton(index + 2), Math.min((h - 0.66) / 0.68, step * 0.73))
        face.panel(x, base + h - 0.23, -0.122, step * 0.63, 0.09, ink, plaster)
      } else {
        // Stacked, cut-paper mountain prints in the dining booths.
        const start = x - step * 0.42
        for (let m = 0; m < 3; m++) {
          const bot = base + 0.091
          face.face(
            [
              [start, bot, -0.102 - m * 0.012],
              [start + step * 0.84, bot, -0.102 - m * 0.012],
              [start + step * (0.24 + m * 0.205), bot + h * (0.81 - 0.17 * m), -0.102 - m * 0.012],
            ],
            [0, 0, -1],
            cotton(index + m),
            plaster,
          )
        }
        if (detail === 2 && food)
          face.oval([x + 0.19 * step, base + h * 0.74, -0.115], [0.31, 0.31, 0.08], 0xea8143, 7, plaster)
      }
      if (detail === 2) face.box(x, base + h - 0.04, -0.12, step * 0.87, 0.042, 0.18, 0xffdfa9, light)
    }
  }
}

export function stock(g: Geometry, k: Shop, detail: Detail, color: number) {
  const { trade, w, d, id } = k
  const f = new Frame(g)
  sideGallery(g, k, detail)
  if (trade === "tea" || trade === "dining" || trade === "kitchen") return cafe(g, k, detail, color)
  islands(g, k, detail, color)
  for (const s of ends) {
    const x = (w * 0.5 - 1.06) * s
    if (trade === "style") {
      f.box(x, 0, 0, 1.43, 0.18, d * 0.62, 0xa47f57, wood)
      const count = Math.max(3, Math.floor(d / 2.9))
      for (let j = 0; j < count; j++) {
        const z = d * 0.59 * ((j + 0.5) / count - 0.5)
        const tint = cotton(id + j + 2 * s)
        f.box(x, 0.19, z, 0.84, 1.44, 0.49, tint, fabric)
        f.box(x - s * 0.15, 1.67, z, 0.07, 0.08, 0.9, brass, metal)
        if (detail === 2)
          for (let i = 0; i < 5; i++)
            f.box(x - s * 0.42, 0.45, z + (i - 2) * 0.118, 0.57, 0.86, 0.094, cotton(i + j + id), fabric)
      }
      mannequin(g, (w + k.door) * 0.25 * s, -d / 2 + 1.44, id + s, detail)
    } else shelves(g, k, x, s, detail)
  }
  const back = d * 0.5 - 2.05
  f.box(0, 0, back, Math.min(6, w * 0.54), 1.04, 1.26, color, wood)
  f.box(0, 1.05, back, Math.min(6, w * 0.54) + 0.14, 0.101, 1.35, 0xd0b686, wood)
  f.box(1.11, 1.14, back, 0.54, 0.48, 0.15, ink, metal)
  const title =
    trade === "books"
      ? "NEW ARRIVALS"
      : trade === "tech"
        ? "EXPERIENCE"
        : trade === "games"
          ? "GAME TOKENS"
          : "COLLECTION"
  const counterWidth = Math.min(7, w * 0.66)
  f.box(0, 2.09, d * 0.5 - 0.34, counterWidth + 0.42, 2.12, 0.18, brass, wood)
  f.box(0, 2.11, d * 0.5 - 0.44, counterWidth + 0.23, 2.08, 0.075, ink, metal)
  sign(g, title, 0, 2.45, d * 0.5 - 0.58, counterWidth, 1.39, 0, ink, pearl, "sans")
  for (const s of ends) {
    const end = (w + counterWidth) * 0.25 * s
    f.box(end, 2.12, d * 0.5 - 0.32, (w - counterWidth) * 0.39, 2.08, 0.18, 0xf4e4c6, plaster)
    if (trade === "style") shirt(f, end, 2.43, d * 0.5 - 0.44, cotton(id + s), 2)
    else
      for (let j = 0; j < 3; j++)
        f.box(
          end,
          2.37 + j * 0.49,
          d * 0.5 - 0.47,
          (w - counterWidth) * (0.29 - 0.04 * j),
          0.26,
          0.12,
          cotton(id + j),
          plaster,
        )
  }
  if (detail === 2 && w > 12) {
    f.box(-2.1, 1.18, back, 0.77, 0.31, 0.89, 0xac6b44, wood)
    f.box(-2.1, 1.37, back - 0.04, 0.85, 0.11, 0.91, pearl, plaster)
  }
}
