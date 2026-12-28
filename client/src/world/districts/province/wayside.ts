import {
  barriers,
  bridges,
  lines,
  lookouts,
  milestones,
  shelters,
  signs,
} from "../../../../../shared/province/wayside.js"
import { worldPoint } from "../../../../../shared/plots.js"
import { serviceLines, sluices } from "../../../../../shared/province/utilities.js"
import { elevation } from "../../../../../shared/terrain.js"
import { concrete, Frame, light, metal } from "../../../rendering/frame.js"
import { Geometry, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { at, beam, bench, brass, column, cream, iron, roof } from "../../props/fixtures.js"
import { text } from "../../props/pixel-letters.js"
import type { ProvinceSite } from "./sites.js"
import { spanModel } from "./bridges.js"
import { vistaModel } from "./lookouts.js"
import { sluice } from "./irrigation.js"

const white = 0xfff3d9,
  yellow = 0xffbf22,
  green = 0x19614b
const liveries = [0xb84131, 0x23607a, 0x298271]
function waitingShed(b: (typeof shelters)[number], detail: Detail) {
  const g = new Geometry(),
    f = new Frame(g)
  const tint = liveries[b.variant]
  f.box(0, -0.31, 0, b.width, 0.31, b.depth, 0xaaa390, concrete)
  f.box(0, 0.03, 1.29, 6.86, 2.77, 0.24, cream, concrete)
  f.box(0, 2.83, 0, 8.14, 0.11, 4.21, cream, concrete)
  if (b.variant === 2) roof(f, 0, 3.09, 0, 8.25, 4.22, 0.78, tint, metal)
  else f.box(0, 2.94, 0, 8.18, 0.18, 4.23, tint, metal)
  f.box(0, 2.4, -1.88, 7.84, 0.61, 0.163, tint, metal)
  for (const s of [-1, 1]) {
    f.box(s * 3.32, -0.09, -1.2, 0.18, 3, 0.18, tint, metal)
    if (!detail) continue
    f.box(s * 3.32, 0, -1.2, 0.37, 0.61, 0.38, 0xa49b86, concrete)
    f.box(s * 3.32, 0, 0.86, 0.2, 2.87, 0.21, tint, metal)
    f.beam([s * 3.32, 1.93, -1.22], [s * 3.32, 2.84, 0.36], 0.084, tint)
    for (let j = 0; j < 4; j++) f.box(3.32 * s, 0.68 + j * 0.24, 0.15, 0.071, 0.11, 1.53, tint)
  }
  if (!detail) return g
  f.box(0, 0.97, 1.14, 6.85, 0.13, 0.086, tint)
  bench(f, 0, 0, 0.643, 0x9e663c, 4.9)
  f.panel(0, 1.33, 1.143, 5.28, 1.145, green)
  text(f, "SAKAYAN", 0, 2.48, -2.016, 0.072, white)
  const label = b.road.name.toUpperCase()
  text(f, label, 0, 1.734, 1.102, Math.min(0.084, 4.91 / (4 * label.length)), white)
  if (detail === 2) {
    f.box(0, 2.68, -0.25, 2.34, 0.168, 0.27, iron, metal)
    f.box(0, 2.626, -0.25, 2.14, 0.071, 0.23, 0xffe2ac, light)
    f.box(0, 2.391, -1.965, 7.85, 0.064, 0.076, yellow)
    f.box(0, 0.01, -1.852, 7.64, 0.015, 0.074, yellow)
    for (let j = -3; j <= 3; j++) {
      f.box(j * 0.9, 1.518, 1.107, 0.929, 0.033, 0.026, cream)
      f.box(j * 0.9, 1.48, 1.04, 0.112, 0.11, 0.092, yellow)
    }
    for (let j = -7; j <= 7; j++) f.box(j * 0.49, -0.011, -1.865, 0.226, 0.08, 0.062, j % 2 ? tint : white)
    column(f, -2.91, 0.011, -0.14, 0.91, 0.291, green)
    column(f, -2.91, 0.902, -0.14, 0.081, 0.32, iron, metal)
    f.box(-2.91, 0.95, -0.14, 0.432, 0.039, 0.47, iron)
  }
  return g
}

function arrow(f: Frame, x: number, y: number, turn: number) {
  const cos = turn,
    sin = turn === 0 ? 1 : 0
  const point = (u: number, v: number): XYZ => [x + cos * u - sin * v, y + sin * u + cos * v, -0.187]
  f.face(
    [point(-0.298, -0.049), point(0.117, -0.049), point(0.117, 0.049), point(-0.298, 0.049)],
    [0, 0, -1],
    white,
    light,
  )
  f.face([point(0.31, 0), point(0.026, 0.24), point(0.026, -0.24)], [0, 0, -1], white, light)
}

function guide(f: Frame, sign: (typeof signs)[number], detail: Detail) {
  const h = sign.links.length * 0.87
  for (const s of [-1, 1]) {
    const base = sign.feet[s < 0 ? 0 : 1] - sign.y
    f.box(s * 1.96, base - 1.1, 0, 0.145, h + 3.3 - base, 0.17, 0x949e99, metal)
    if (detail === 2) {
      f.box(s * 1.96, base - 0.66, 0, 0.37, 0.975, 0.4, 0x857d72, concrete)
      f.box(s * 1.96, base + 0.22, 0, 0.18, 0.48, 0.18, yellow)
    }
  }
  f.box(0, 2.2, 0, 5.48, h, 0.26, iron, metal)
  for (const [i, { label, turn }] of sign.links.entries()) {
    const y = 2.2 + i * 0.87
    f.panel(0, y + 0.011, -0.155, 5.42, 0.844, green)
    f.panel(0, y + 0.799, -0.17, 5.43, 0.053, white)
    arrow(f, 2.21, y + 0.435, turn)
    const size = Math.min(0.092, 4.05 / (4 * label.length))
    text(f, label, -0.36, y + 0.435 - 2.5 * size, -0.209, size, white)
    if (detail === 2) f.box(0, y + 0.38, 0.16, 5.08, 0.147, 0.11, 0x838989, metal)
  }
}

function milestone(f: Frame, b: (typeof milestones)[number]) {
  f.box(0, -0.44, 0, 0.65, 1.539, 0.39, yellow, concrete)
  f.box(0, 1.08, 0, 0.66, 0.22, 0.41, 0xf6c74f, concrete)
  f.box(0, -0.12, 0, 0.71, 0.376, 0.445, 0x938873, concrete)
  for (const side of [0, 2]) {
    const face = new Frame(f.g, side)
    face.panel(0, 0.44, -0.22, 0.58, 0.585, 0x282722)
    text(face, "KM", 0, 0.791, -0.249, 0.037, cream)
    text(face, b.km, 0, 0.496, -0.249, 0.044, cream)
  }
}

type Pole = (typeof lines)[number][number]
function pole(f: Frame, p: Pole, detail: Detail) {
  f.g.tube([0, -0.6, 0], [0, 9.83, 0], 0.186, 0.099, 0xa29a8e, 7, concrete, concrete)
  f.box(0, 9.39, 0, 0.175, 0.133, 2.45, iron, metal)
  f.box(0, 8.16, 0, 0.19, 0.115, 1.62, beam)
  for (const s of [-1, 1]) {
    column(f, 0, 9.49, s, 0.32, 0.073, iron, metal)
    if (detail === 2) {
      f.beam([0, 8.81, 0], [0, 9.424, s * 0.847], 0.035, iron)
      for (const y of [9.55, 9.68]) column(f, 0, y, s, 0.065, 0.141, 0x5b8784, metal)
    }
  }
  if (p.lamp) {
    f.beam([0, 6.74, 0], [0, 7.56, -2.24], 0.067, iron)
    f.beam([0, 7.56, -2.24], [0, 7.56, -3.75], 0.067, iron)
    f.box(0, 7.43, -3.72, 0.451, 0.17, 1.18, iron, metal)
    f.box(0, 7.34, -3.69, 0.373, 0.11, 0.903, 0xffd987, light)
    if (detail === 2) {
      f.beam([0, 6.12, 0], [0, 7.51, -2.22], 0.055, iron)
      f.box(0, 2.22, -0.18, 0.44, 0.62, 0.23, 0x6e7775, metal)
      f.box(0, 2.42, -0.31, 0.28, 0.21, 0.05, iron, metal)
    }
  }
  if (detail === 2) {
    for (let j = 0; j < 4; j++) column(f, 0, 0.125 + j * 0.317, 0, 0.16, 0.193, j % 2 ? yellow : iron, metal)
    if (p.n % 4 === 2) {
      column(f, 0.05, 7.49, 0.495, 0.978, 0.305, 0xa9b3a3, metal)
      column(f, 0.05, 8.41, 0.495, 0.11, 0.341, iron, metal)
      column(f, 0.05, 8.51, 0.495, 0.34, 0.074, brass, metal)
    }
  }
}

function barrier(f: Frame, b: (typeof barriers)[number], detail: Detail) {
  const w = b.width * 0.5
  const profile = [
    [-0.41, 0.3],
    [0.226, 0.3],
    [0.53, 0.143],
    [0.89, 0.106],
  ]
  const start = f.g.positions.length
  for (const s of [-1, 1]) {
    for (let i = 1; i < profile.length; i++) {
      const [a, u] = profile[i - 1],
        [c, v] = profile[i]
      f.face(
        [
          [-w, a, s * u],
          [w, a, s * u],
          [w, c, s * v],
          [-w, c, s * v],
        ],
        [0, u - v, s * (c - a)],
        i === 3 ? 0xb6ad9d : 0x898475,
        concrete,
      )
    }
    f.face(
      [
        [s * w, -0.31, -0.3],
        [s * w, -0.31, 0.3],
        [s * w, 0.26, 0.3],
        [s * w, 0.26, -0.3],
      ],
      [s, 0, 0],
      0x958c7e,
      concrete,
    )
    f.face(
      [
        [s * w, 0.26, -0.3],
        [s * w, 0.26, 0.3],
        [s * w, 0.89, 0.106],
        [s * w, 0.89, -0.106],
      ],
      [s, 0, 0],
      0xb2a994,
      concrete,
    )
  }
  f.box(0, 0.878, 0, b.width, 0.022, 0.219, 0x908579, concrete)
  f.panel(0, 0.519, -0.145, 3.32, 0.343, yellow)
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.346
    f.face(
      [
        [x - 0.175, 0.519, -0.151],
        [x, 0.519, -0.151],
        [x + 0.18, 0.862, -0.151],
        [x + 0.005, 0.862, -0.151],
      ],
      [0, 0, -1],
      0x2a2b2b,
    )
  }
  if (detail === 2) for (const s of [-1, 1]) f.box(s * 1.43, 0.89, 0, 0.148, 0.069, 0.139, white, light)
  for (let i = start; i < f.g.positions.length; i += 3) f.g.positions[i + 1] += b.slope * f.g.positions[i]
}

type Anchor = { x: number; y: number; z: number }
type Placement = Anchor & { angle: number }
type Piece = Anchor & { reach: number; draw: (g: Geometry, o: Anchor, d: Detail) => void }
const groups = new Map<number, Piece[]>()
function add(p: Piece) {
  const key = Math.floor(p.x / 72) + Math.floor(p.z / 72) * 256
  if (!groups.has(key)) groups.set(key, [])
  groups.get(key)!.push(p)
}
function place<T extends Placement>(p: T, reach: number, draw: (f: Frame, p: T, d: Detail) => void) {
  add({
    ...p,
    reach,
    draw: (g, o, d) => at(g, p.x - o.x, p.y - o.y, p.z - o.z, p.angle, (f) => draw(f, p, d)),
  })
}

function connect(a: Pole, b: Pole) {
  if (b.n !== a.n + 1) return
  const x = (a.x + b.x) / 2,
    z = (a.z + b.z) / 2
  // A service line ends at a sharp spur rather than passing through
  // the hillside across the inside of a hairpin.
  for (let i = 1; i < 6; i++) {
    const t = i / 6,
      y = a.y + t * (b.y - a.y)
    if (elevation(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) > y + 2.38) return
  }
  add({
    x,
    z,
    y: a.y + 9,
    reach: Math.hypot(a.x - b.x, a.z - b.z) / 2 + 2,
    draw(g, o, detail) {
      for (const v of [-1, 1]) {
        const p = worldPoint(a, 0, v),
          q = worldPoint(b, 0, v)
        const n = detail === 2 ? 9 : 4
        const point = (t: number): XYZ => [
          p.x - o.x + t * (q.x - p.x),
          a.y + 9.74 - o.y + t * (b.y - a.y) - 5.8 * t * (1 - t),
          p.z - o.z + t * (q.z - p.z),
        ]
        for (let i = 0; i < n; i++)
          g.tube(point(i / n), point((i + 1) / n), 0.027, 0.027, 0x343734, 4, metal, metal)
      }
    },
  })
}

for (const b of barriers) place(b, 2.3, barrier)
for (const p of milestones) place(p, 1.4, milestone)
for (const b of signs) place(b, 3.5, guide)
for (const poles of lines) {
  for (const [i, p] of poles.entries()) {
    place(p, 4, pole)
    if (i > 0) connect(poles[i - 1], p)
  }
}
for (const gate of sluices) place(gate, 3.1, sluice)
for (const branch of serviceLines) {
  place(branch.pole, 4, pole)
  connect(branch.source, branch.pole)
}

function clusters(): ProvinceSite[] {
  return Array.from(groups, ([k, pieces]) => {
    const { x, y, z } = pieces[Math.floor(pieces.length / 2)]
    const radius = Math.max(...pieces.map((p) => p.reach + Math.hypot(p.x - x, p.z - z)))
    return {
      name: "Roadside " + k,
      x,
      y,
      z,
      radius,
      minDetail: 1,
      model(detail) {
        const g = new Geometry()
        if (detail) for (const p of pieces) p.draw(g, { x, y, z }, detail)
        return g
      },
    }
  })
}

export const wayside: ProvinceSite[] = [
  ...bridges.map((b) => ({
    ...b,
    radius: Math.hypot(b.width / 2, b.depth / 2) + 3,
    model: (d: Detail) => spanModel(b, d),
  })),
  ...lookouts.map((b) => ({ ...b, radius: 12, model: (d: Detail) => vistaModel(b, d) })),
  ...shelters.map((b, i) => ({
    ...b,
    name: "Sakayan " + (i + 1) + " · " + b.road.name,
    radius: 5,
    model: (d: Detail) => waitingShed(b, d),
  })),
  ...clusters(),
]
