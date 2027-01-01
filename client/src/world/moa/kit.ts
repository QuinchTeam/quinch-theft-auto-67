import { Frame, light, metal, plaster, wood, foliage } from "../../rendering/frame.js"
import { Geometry, type XYZ } from "../../rendering/geometry.js"

// Meshes use (u, absolute elevation, v). The district root moves them to
// (mallX, 0, mallZ). 0 is skyline, 1 is street distance, 2 is close detail.
export type Detail = 0 | 1 | 2
export type Exhibit = {
  name: string
  u: number
  v: number
  y: number
  radius: number
  /** A shell visible in the skyline, a roof, or interior furnishing. */
  zone: "outside" | "roof" | "inside"
  draw: (g: Geometry, detail: Detail) => void
}

export const porcelain = 18,
  terrazzo = 19,
  mirror = 20,
  skylineLattice = 21,
  aquarium = 22,
  screen = 23,
  turf = 24,
  tarmac = 25,
  skylineRecess = 26,
  ice = 27,
  solar = 28,
  skylineShell = 29
export const navy = 0x143f86,
  ink = 0x122f4e,
  pearl = 0xfff8e8,
  bright = 0xfffcf4,
  gold = 0xf6b33f,
  aqua = 0x40dae8
export const plateStyles = [
  "sans",
  "serif",
  "sport",
  "neon",
  "directory",
  "monogram",
  "earth",
  "arcade",
  "menu",
  "film",
] as const
export type PlateStyle = (typeof plateStyles)[number]
export type Plate = { text: string; base: number; ink: number; style: PlateStyle }
export const plates: Plate[] = []
const indices = new Map<string, number>()
export const columns = 12,
  rows = 48

// Normals follow Frame. Angle 0 faces south (-v), +PI/2 faces east (+u).
// The atlas stores the full lettering, preserving its contrast at a distance.
export function sign(
  g: Geometry,
  text: string,
  u: number,
  y: number,
  v: number,
  w: number,
  h: number,
  angle = 0,
  base = navy,
  color = bright,
  style: PlateStyle = "sans",
) {
  const key = [text, base, color, style].join("|")
  let i = indices.get(key)
  if (i === undefined) {
    if (plates.length >= columns * rows) throw new Error("MOA lettering atlas is full")
    indices.set(key, (i = plates.length))
    plates.push({ text, base, ink: color, style })
  }
  const x = Math.cos(angle),
    z = Math.sin(angle),
    start = g.positions.length / 3
  for (const [a, b] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]) {
    const offset = (a - 0.5) * w
    g.point(
      u + x * offset,
      y + b * h,
      v + z * offset,
      (a << 16) + (b << 8) + (i % 256),
      z,
      0,
      -x,
      30 + Math.floor(i / 256),
    )
    const c = g.colors
    c[c.length - 4] = a
    c[c.length - 3] = b
  }
  g.quad(start, start + 1, start + 2, start + 3)
}

export function rod(g: Geometry, a: XYZ, b: XYZ, r: number, tint: number, finish = metal, n = 6) {
  g.tube(a, b, r, r, tint, n, finish, finish)
}

export function planter(
  g: Geometry,
  u: number,
  y: number,
  v: number,
  r: number,
  detail: Detail,
  tint = pearl,
) {
  const h = r * 0.9
  g.loft(
    [
      [y, r * 0.69, r * 0.69, u, v],
      [y + h, r, r, u, v],
      [y + h + 0.06, r * 0.84, r * 0.84, u, v],
      [y + h, 0.01, 0.01, u, v],
    ],
    tint,
    10,
    plaster,
  )
  g.tube([u, y + h, v], [u, y + h + 0.025, v], r * 0.85, r * 0.86, 0x644536, 10, wood, wood)
  if (!detail) return
  for (let j = 0; j < (detail === 2 ? 15 : 7); j++) {
    const a = j * 2.4,
      c = Math.cos(a),
      s = Math.sin(a),
      length = r * (0.66 + (j % 5) * 0.11)
    const top = h + r * (j % 3 === 0 ? 1.64 : 1.03),
      x = u + c * length,
      z = v + s * length
    const f = new Frame(g)
    f.face(
      [
        [u, y + h, v],
        [u + c * length * 0.54 - s * r * 0.21, y + top, z - s * length * 0.46 + c * r * 0.21],
        [x, y + top - r * 0.34, z],
        [u + c * length * 0.54 + s * r * 0.21, y + top - r * 0.12, z - s * length * 0.46 - c * r * 0.21],
      ],
      [c, 0.65, s],
      [0x16855e, 0x66b644, 0x25805c, 0x98c940][j % 4],
      foliage,
    )
  }
}

export function glowStrip(g: Geometry, a: XYZ, b: XYZ, r = 0.065, tint = 0xffefbf) {
  rod(g, a, b, r, tint, light, 5)
}
