import type { Building } from "../../../../../shared/terrain.js"
import { Frame, concrete, glass, light, masonry, metal, planks, plaster, wood } from "../../../rendering/frame.js"
import { cane, gold, lagoon, scarlet } from "../../palettes/pantalan.js"
import { hoop } from "../../props/crafts.js"
import { TAU, type Geometry, type XYZ } from "../../../rendering/geometry.js"
import { charcoal, ivory, timber } from "../../props/household.js"
import type { paintwork } from "./palette.js"
import { sign } from "../../props/signs/panel.js"
import { doorstep } from "./veranda.js"

type Paint = ReturnType<typeof paintwork>

function arch(
  f: Frame,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  c: number,
  edge: number,
  finish = glass,
) {
  const r = w / 2
  const point = (i: number): XYZ => [
    x + r * Math.cos((i * Math.PI) / 12),
    y + h - r + r * Math.sin((i * Math.PI) / 12),
    z,
  ]
  f.panel(x, y, z, w, h - r, c, finish)
  for (let i = 0; i < 12; i++) {
    f.face([[x, y + h - r, z], point(i), point(i + 1)], [0, 0, -1], c, finish)
    f.beam(point(i), point(i + 1), w * 0.047, edge)
  }
  for (const s of [-1, 1]) f.box(x + s * r, y, z, 0.086 * w, h - r, 0.12, edge, plaster)
}

export function streetGable(f: Frame, b: Building, c: Paint, detail: boolean) {
  const w = b.width / 2,
    d = b.depth / 2,
    y = b.eaves,
    r = b.rise
  const edge = y - (r * 0.38) / w
  for (const s of [-1, 1]) {
    const u = s * (w + 0.38)
    f.face(
      [
        [u, edge, -d - 0.62],
        [u, edge, d + 0.38],
        [0, y + r, d + 0.38],
        [0, y + r, -d - 0.62],
      ],
      [(s * r) / w, 1, 0],
      c.roof,
      metal,
    )
    f.face(
      [
        [-w, y, s * d],
        [w, y, s * d],
        [0, y + r, s * d],
      ],
      [0, 0, s],
      c.upper,
      planks,
    )
    if (!detail) continue
    f.beam([u, edge, -d - 0.62], [0, y + r, -d - 0.62], 0.117, ivory)
    f.beam([u, edge, d + 0.38], [0, y + r, d + 0.38], 0.091, c.wood)
    f.beam([0, y + r * 0.79, -d - 0.17], [s * w * 0.66, y, -d - 0.17], 0.084, c.trim)
    f.box(s * w * 0.22, y - 0.08, -d - 0.17, 0.12, r * 0.67, 0.16, c.trim)
    f.box(u, edge - 0.11, -0.12, 0.095, 0.174, 2 * d + 1, c.wood)
  }
  f.box(0, y - 0.14, -d - 0.14, 2 * w + 0.17, 0.21, 0.27, c.wood)
  f.box(0, y + r - 0.077, -0.13, 0.19, 0.137, 2 * d + 1.12, c.roof)
  if (detail)
    for (let i = 0; i < 4; i++) f.panel(0, y + 0.18 + i * 0.143, -d - 0.194, w * 0.3, 0.085, charcoal)
}

export function cornice(g: Geometry, b: Building, c: Paint) {
  const f = new Frame(g, 0, b.depth / 2)
  for (let i = 0; i < 3; i++) {
    f.box(
      0,
      b.eaves - 0.33 + i * 0.28,
      -0.104,
      b.width * (1.04 - i * 0.205),
      0.31,
      0.45,
      i === 1 ? c.trim : ivory,
      plaster,
    )
  }
  for (let i = -1; i <= 1; i++)
    f.box(
      -b.width * 0.32 + i * 0.28,
      0.17,
      -0.176,
      0.174,
      b.eaves + 0.86 - 0.26 * Math.abs(i),
      0.28,
      i ? c.trim : ivory,
      plaster,
    )
}

// Ventanillas below sliding capiz panels, turned wood posts and a continuous sill.
function capiz(
  f: Frame,
  b: Building,
  c: Paint,
  x: number,
  y: number,
  w: number,
  front: boolean,
  detail: boolean,
) {
  const panels = Math.max(3, Math.floor(w / 1.46) | 1),
    bay = (w - 0.41) / panels
  f.box(x, y - 0.24, -0.175, w + 0.16, 0.31, 0.44, c.wood)
  if (front && b.veranda) {
    const half = (w - bay) / 2
    for (const s of [-1, 1]) f.box(x + (s * (half + bay)) / 2, y + 0.82, -0.181, half, 0.15, 0.45, c.wood)
    if (detail) doorstep(f, b.household, y, c.trim)
  } else f.box(x, y + 0.82, -0.181, w + 0.07, 0.15, 0.45, c.wood)
  f.box(x, y + b.floor - 0.49, -0.162, w + 0.27, 0.45, 0.41, c.wood)
  for (let i = 0; i < panels; i++) {
    const u = x + (i - (panels - 1) / 2) * bay
    const door = front && b.veranda && i === (panels - 1) / 2
    const open = (i + b.seed) % 5 === 1
    f.panel(
      u,
      door ? y : y + 0.985,
      -0.128,
      bay - 0.064,
      door ? 3.27 : b.floor - 1.59,
      door ? c.trim : open ? 0x263637 : 0xddd2ac,
      door ? planks : plaster,
    )
    if (!detail) continue
    f.box(u - bay / 2, y, -0.176, 0.098, b.floor - 0.38, 0.18, c.wood)
    if (door) {
      f.panel(u, y + 1.175, -0.173, bay - 0.39, 1.59, c.wood, planks)
      f.panel(u, y + 1.261, -0.184, bay - 0.55, 1.412, open ? 0xffcf79 : 0x80a6a4, open ? light : glass)
      for (const a of [-1, 0, 1]) f.panel(u + (a * (bay - 0.55)) / 4, y + 1.242, -0.197, 0.038, 1.44, c.wood)
      for (const a of [1, 2, 3]) f.panel(u, y + 1.251 + a * 0.343, -0.202, bay - 0.55, 0.042, c.wood)
      f.box(u + 0.486, y + 0.937, -0.227, 0.068, 0.198, 0.149, gold)
      f.panel(u, y + 0.248, -0.141, bay - 0.527, 0.584, c.wood, planks)
      f.panel(u, y + 0.297, -0.146, bay - 0.68, 0.493, c.trim, planks)
      continue
    }
    f.panel(u, y + 0.12, -0.131, bay - 0.14, 0.66, 0x36271e)
    for (let k = -2; k <= 2; k++) f.box(u + (k * bay) / 6, y + 0.091, -0.162, 0.062, 0.748, 0.076, 0xbb8656)
    if (open) {
      f.panel(u - bay * 0.32, y + 1.02, -0.202, bay * 0.29, 2.31, c.trim, planks)
      f.panel(u + bay * 0.32, y + 1.02, -0.202, bay * 0.29, 2.31, c.trim, planks)
      continue
    }
    for (let j = 0; j < 4; j++)
      f.panel(u + bay * (j / 4 - 0.5), y + 0.978, -0.226, 0.03, b.floor - 1.53, c.wood)
    for (let j = 0; j < 7; j++) f.panel(u, y + 0.976 + (j * (b.floor - 1.53)) / 7, -0.225, bay, 0.03, c.wood)
  }
  for (const s of [-1, 1]) f.box(x + s * (w / 2 - 0.13), y, -0.15, 0.22, b.floor, 0.31, c.wood)
}

export function periodFacade(
  f: Frame,
  b: Building,
  c: Paint,
  mid: number,
  w: number,
  side: number,
  level: number,
  y: number,
  detail: boolean,
) {
  if (b.kind === "chapel") {
    if (side === 2 || level) return true
    for (const s of [-1, 0, 1]) {
      arch(f, s * w * 0.286, 1.76, -0.1, 2.04, 5.77, 0x407283, ivory)
      f.box(s * w * 0.286, 1.86, -0.15, 0.1, 4.98, 0.082, cane)
    }
    return true
  }
  if (b.form === "stone") {
    if (level) {
      capiz(f, b, c, mid, y, w, !side, detail)
      return true
    }
    if (!side && b.kind !== "home") return false
    if (!side) {
      arch(f, 0, 0.12, -0.116, Math.min(w * 0.37, 2.9), 3.9, c.wood, 0xceab79, planks)
      f.panel(0, 0.15, -0.132, 0.04, 3.7, charcoal)
      for (const s of [-1, 1]) f.box(s * 0.11, 1.18, -0.183, 0.056, 0.41, 0.16, gold)
    }
    for (const s of [-1, 1]) {
      const x = s * w * 0.341
      f.box(s * (w / 2 - 0.21), -0.38, -0.095, 0.43, 4.98, 0.286, 0xd4b990, masonry)
      arch(f, x, 1.05, -0.103, Math.min(1.67, w * 0.193), 2.54, 0x213f47, 0xedddb1)
      if (detail) for (let i = -2; i <= 2; i++) f.panel(x + i * 0.17, 1.046, -0.146, 0.048, 2.22, charcoal)
    }
    return true
  }
  if (b.form === "deco" && level && !side) {
    for (let j = 0; j < 3; j++)
      f.box(0, y - 0.12 + j * 0.124, -0.121, w + 0.18, 0.073, 0.29, j === 1 ? ivory : c.trim, plaster)
    f.panel(w * 0.089, y + 0.81, -0.061, w * 0.642, 1.86, 0x2d5058, glass)
    for (let i = -3; i <= 3; i++)
      f.box(w * (0.09 + i * 0.105), y + 0.764, -0.124, 0.095, 2.04, 0.139, ivory, concrete)
    f.box(w * 0.09, y + 2.726, -0.191, w * 0.689, 0.16, 0.49, c.trim, concrete)
    if (detail) f.box(w * 0.09, y + 2.09, -0.129, w * 0.641, 0.064, 0.095, c.trim)
    return true
  }
  if (b.form === "tenement" && level && side === 0) {
    const n = Math.max(2, Math.floor(w / 2.74))
    for (let i = 0; i < n; i++) {
      const u = ((i - (n - 1) / 2) * w) / n
      f.panel(u, y + 0.025, -0.05, 1.199, 2.81, i % 2 ? c.trim : c.wood, planks)
      f.panel(u, y + 1.445, -0.076, 0.927, 0.97, 0x26424b, glass)
      f.box(u + (w / n) * 0.38, y, -0.094, 0.124, 3.64, 0.191, c.trim, concrete)
      if (detail) {
        f.panel(u + 0.377, y + 1.11, -0.115, 0.08, 0.169, gold)
        f.box(u, y + 2.976, -0.119, 0.35, 0.104, 0.16, 0xf9e9ae, light)
      }
    }
    f.box(0, y - 0.22, -0.614, w + 0.12, 0.233, 1.35, ivory, concrete)
    f.box(0, y + 0.86, -1.22, w, 0.105, 0.094, c.trim, plaster)
    if (detail)
      for (let i = 0; i <= Math.floor(w / 0.28); i++)
        f.panel(i * 0.28 - w / 2, y, -1.216, 0.057, 0.92, c.trim)
    return true
  }
  if (b.form === "shed" && !level && !side && b.kind === "home") {
    f.box(0, 0.04, -0.067, w * 0.74, 3.09, 0.154, 0x535f60, metal)
    for (let i = 0; i < 12; i++)
      f.box(0, 0.13 + i * 0.241, -0.168, w * 0.744, 0.049, 0.047, 0x899794, plaster)
    f.box(0, 3.13, -0.131, w * 0.9, 0.35, 0.48, c.trim, concrete)
    f.panel(0, 0.08, -0.197, 1.34, 2.41, c.wood, planks)
    f.panel(0, 1.4, -0.205, 1.11, 0.87, 0x34575d, glass)
    return true
  }
  if (b.form === "bamboo" && !level && !side) {
    f.panel(0, 0.14, -0.12, 1.31, 2.6, c.wood, planks)
    for (const s of [-1, 1]) {
      const u = s * w * 0.294
      f.panel(u, 1.21, -0.079, w * 0.262, 1.394, 0x2c3c37)
      f.box(u, 1.09, -0.152, w * 0.301, 0.123, 0.31, cane)
      for (let i = 0; i < 5; i++) f.panel(u + (i - 2) * 0.19, 1.21, -0.139, 0.036, 1.37, cane)
      f.face(
        [
          [u - w * 0.157, 2.67, -0.12],
          [u + w * 0.157, 2.67, -0.12],
          [u + w * 0.157, 2.38, -0.94],
          [u - w * 0.157, 2.38, -0.94],
        ],
        [0, 1, -0.36],
        0xb4864c,
        wood,
      )
      if (detail) f.beam([u, 0.98, -0.148], [u, 2.41, -0.916], 0.027, cane)
      f.box(s * (w / 2 - 0.1), -0.26, -0.062, 0.123, 4.06, 0.158, timber)
    }
    return true
  }
  return false
}

export function church(g: Geometry, b: Building, detail: boolean) {
  const f = new Frame(g, 0, b.depth / 2)
  const stone = 0xd4af76,
    cream = 0xfae8c9,
    blue = 0x215270
  for (const s of [-1, 1]) {
    const x = s * 7.2
    f.box(x, -0.5, 0.81, 3.54, 11.65, 2.32, stone, masonry)
    f.box(x, 10.87, 1.14, 3.22, 4.34, 3.47, cream, concrete)
    for (const y of [0.77, 4.8, 9.3, 10.72, 14.79]) f.box(x, y, 0.944, 3.95, 0.361, 3.55, ivory, plaster)
    arch(f, x, 11.32, -0.725, 1.817, 2.97, 0x333839, stone)
    f.oval([x, 12.79, -0.812], [0.57, 0.712, 0.19], gold, 9)
    f.box(x, 12.21, -0.819, 1.21, 0.166, 0.17, 0x95622a)
    f.oval([x, 12.01, -0.856], [0.118, 0.153, 0.09], gold, 6)
    const [u, , v] = f.at(x, 0, 1.07)
    g.loft(
      [
        [15.1, 2.38, 2.38, u, v],
        [15.53, 1.75, 1.75, u, v],
        [18.1, 0.14, 0.14, u, v],
      ],
      blue,
      8,
      metal,
    )
    f.box(x, 17.96, 1.07, 0.127, 1.681, 0.14, gold)
    f.box(x, 19, 1.07, 0.94, 0.144, 0.136, gold)
    arch(f, x, 1.93, -0.486, 1.29, 2.19, blue, ivory)
    arch(f, x, 5.65, -0.51, 1.41, 2.83, blue, ivory)
    for (const dx of [-1, 1]) f.box(x + dx * 1.464, -0.03, -0.411, 0.358, 10.71, 0.411, cream, concrete)
    f.box(4.37 * s, 0.21, -0.31, 0.65, 8.83, 0.766, stone, plaster)
    f.face(
      [
        [0, 12.15, -0.45],
        [5.61 * s, 9.1, -0.45],
        [0, 9.1, -0.45],
      ],
      [0, 0, -1],
      cream,
    )
    f.beam([0, 12.18, -0.46], [s * 5.58, 9.14, -0.46], 0.22, stone)
    arch(f, s * 3.47, 1.48, -0.151, 1.06, 2.51, blue, stone)
  }
  f.box(0, 8.8, -0.265, 10.94, 0.45, 0.746, stone, plaster)
  f.box(0, 11.79, -0.35, 0.214, 2.866, 0.284, 0x614627)
  f.box(0, 13.69, -0.35, 1.68, 0.236, 0.284, 0x614627)
  arch(f, 0, 0.06, -0.249, 4.4, 5.65, stone, cream)
  arch(f, 0, 0.049, -0.352, 3.54, 5.037, 0x693b27, 0xa07a45, planks)
  f.box(0, 0.07, -0.419, 0.08, 4.97, 0.131, 0x41231c)
  const y = 7.23
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    f.oval(
      [0.776 * Math.cos(a), y + 0.776 * Math.sin(a), -0.33],
      [0.352, 0.352, 0.12],
      i % 2 ? blue : lagoon,
      7,
      glass,
    )
  }
  f.oval([0, y, -0.373], [0.475, 0.475, 0.156], gold, 10, light)
  hoop(f, 0, y, -0.329, 1.216, 0.138, stone, 24)
  if (detail) {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++)
        f.box(s * 0.924, 0.28 + j * 0.933, -0.402, 1.32, 0.773, 0.07, 0x80492d, planks)
      f.box(s * 0.181, 1.12, -0.475, 0.099, 0.545, 0.124, gold)
    }
    sign(f, 28, -3.36, 0.19, -0.319, 2.22, 0.833)
  }
}

export function pictureHouse(g: Geometry, b: Building, detail: boolean) {
  const f = new Frame(g, 0, b.depth / 2),
    red = 0x9c2f29,
    blue = 0x173e52
  const h = b.eaves
  for (let i = 0; i < 4; i++)
    f.box(
      0,
      h - 0.77 + 0.59 * i,
      -0.217,
      b.width + 0.33 - 2.85 * i,
      0.61,
      0.73,
      i % 2 ? ivory : scarlet,
      plaster,
    )
  for (const s of [-1, 1]) {
    f.box(s * 7.55, 0, -0.187, 1.98, h + 0.27, 0.7, blue, plaster)
    for (let i = -1; i <= 1; i++)
      f.box(
        s * 7.55 + i * 0.441,
        0.25,
        -0.57,
        0.177,
        h + 1.1 - Math.abs(i) * 0.59,
        0.22,
        i ? gold : ivory,
        light,
      )
    f.panel(5.16 * s, 0.63, -0.111, 2.26, 3.33, blue)
    sign(f, 50, 5.16 * s, 0.79, -0.133, 2.04, 3.03)
    for (let i = 0; i < 3; i++) f.box(s * 4.284, 8.47 + i * 0.433, -0.246, 4.24, 0.162, 0.354, ivory, plaster)
  }
  for (let i = 0; i < 5; i++)
    f.box((i - 2) * 0.73, 8.04, -0.296, 0.54, 9.54 - Math.abs(i) * 1.53, 0.546, i % 2 ? red : blue, plaster)
  hoop(f, 0, 11, -0.633, 1.63, 0.182, ivory, 22)
  f.oval([-0.45, 11, -0.674], [0.94, 1.17, 0.13], gold, 12, light)
  f.oval([-0.083, 11.28, -0.748], [0.849, 1.06, 0.14], blue, 12)
  for (let j = -2; j <= 2; j++) {
    f.box(j * 1.326, 0.06, -0.127, 1.29, 3.68, 0.246, blue, glass)
    f.panel(j * 1.326, 2.37, -0.291, 1.23, 0.123, ivory)
    f.box(j * 1.326 + 0.53, 1.12, -0.33, 0.067, 0.47, 0.13, gold)
  }
  f.box(0, 4.343, -1.642, 14.29, 0.372, 3.42, red, plaster)
  f.box(0, 4.71, -2.84, 14.04, 2.96, 0.764, blue, plaster)
  sign(f, 49, 0, 4.928, -3.24, 13.68, 2.55)
  if (detail)
    for (let i = -16; i <= 16; i++)
      for (const y of [4.75, 7.61]) f.oval([i * 0.42, y, -3.292], [0.092, 0.092, 0.097], gold, 6, light)
}
