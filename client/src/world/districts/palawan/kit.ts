import { Frame, fabric, light, metal, thatch, tile, wood, woven } from "../../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { text } from "../../props/pixel-letters.js"
import { fan } from "../../vegetation/foliage.js"

export const pearl = 0xffefd1, brass = 0xdba754, dark = 0x38312c, teak = 0x835039,
  rattan = 0xc49760, teal = 0x13645f, jade = 0x174341, coral = 0xd95739

// Roof planes meet along a short ridge. A second, shallower skirt catches
// the light at the eaves, with fascia and a darker exposed underside.
export function canopy(f: Frame, x: number, y: number, z: number, w: number, d: number,
  h: number, colour: number, detail: Detail, finish = thatch) {
  const a = w / 2, b = d / 2, ridge = Math.max(0.08, a - b * 0.77)
  const ring = (u: number, v: number, lift: number): XYZ[] => [
    [x - u, y + lift, z - v], [x + u, y + lift, z - v],
    [x + u, y + lift, z + v], [x - u, y + lift, z + v],
  ]
  const outer = ring(a, b, 0), inner = ring(a * 0.78 + ridge * 0.22, b * 0.78, h * 0.127)
  const top = ring(ridge, 0.042, h)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const nx = i === 1 ? 1 : i === 3 ? -1 : 0, nz = i === 0 ? -1 : i === 2 ? 1 : 0
    const m = (nx ? a - ridge : b) / h
    const plane = (from: XYZ[], to: XYZ[], tilt: number, tint: number) =>
      f.face([from[i], from[j], to[j], to[i]], [nx, tilt, nz], tint, finish)
    if (detail) {
      plane(outer, inner, m * 1.7, colour)
      plane(inner, top, m * 0.88, colour)
      f.beam(outer[i], inner[i], 0.097, dark)
      f.beam(inner[i], top[i], 0.099, dark)
      f.beam(outer[i], outer[j], 0.103, finish === tile ? brass : rattan)
    } else plane(outer, top, m, colour)
  }
  f.face(outer, [0, -1, 0], dark, wood)
  f.box(x, y + h - 0.075, z, 2 * ridge + 0.64, 0.17, 0.27, finish === tile ? brass : teak, metal)
}

export function board(f: Frame, title: string, x: number, y: number, z: number, size: number,
  front: number, colour = jade, tint = pearl) {
  const w = (title.length * 4 + 4) * size
  f.box(x, y - 2 * size, z, w, 9 * size, 0.15, colour, wood)
  for (const s of [-1, 1]) {
    f.box(x, y + (2.28 + s * 4.28) * size, z, w, 0.44 * size, 0.18, brass, metal)
    f.box(x + s * w / 2, y - 2 * size, z, 0.54 * size, 9 * size, 0.18, brass, metal)
  }
  text(new Frame(f.g, front > 0 ? 2 : 0), title, -front * x, y, -front * z - 0.077 - 0.39 * size, size, tint)
}

export function lantern(f: Frame, x: number, y: number, z: number, drop: number, r: number, d: Detail) {
  if (!d) return
  f.beam([x, y, z], [x, y - drop, z], 0.018, dark)
  const h = y - drop
  f.oval([x, h, z], [r, r * 1.25, r], 0xffcb68, d === 2 ? 8 : 5, light)
  for (const s of [-1, 1]) f.box(x, h + s * r - 0.045, z, r * 1.43, 0.09, r * 1.43, brass, metal)
  if (d === 2) for (let i = 0; i < 6; i++) {
    const u = x + Math.sin(i * Math.PI / 3) * r, v = z + Math.cos(i * Math.PI / 3) * r
    f.beam([u, h - r, v], [u, h + r, v], 0.014, teak)
  }
}

export function parasol(f: Frame, x: number, z: number, r: number, colour: number, d: Detail) {
  f.g.tube([x, 0, z], [x, 2.74, z], 0.056, 0.034, teak, 6, wood)
  const point = (i: number, t: number, h: number): XYZ =>
    [x + r * t * Math.sin(i * TAU / 12), h, z + r * t * Math.cos(i * TAU / 12)]
  for (let i = 0; i < 12; i++) {
    const a = (i + 0.5) * TAU / 12
    const c = i % 2 ? colour : pearl
    const n: XYZ = [0.36 * Math.sin(a), 1, 0.36 * Math.cos(a)]
    f.face([[x, 2.77, z], point(i, 1, 2.21), point(i + 1, 1, 2.21)], n, c)
    if (d) f.face([point(i, 1, 2.22), point(i + 1, 1, 2.22), point(i + 0.5, 0.97, 2.015)], n, c, fabric)
    if (d === 2) f.beam([x, 2.58, z], point(i, 0.91, 2.21), 0.017, rattan)
  }
}

export function lounger(f: Frame, x: number, z: number, colour: number, d: Detail) {
  f.box(x, 0.28, z, 0.86, 0.095, 2.12, rattan)
  f.box(x, 0.375, z + 0.32, 0.81, 0.112, 1.46, pearl, woven)
  for (const side of [-1, 1]) {
    if (d === 2) for (const v of [-0.84, 0.84])
      f.box(x + side * 0.35, 0, z + v, 0.087, 0.28, 0.087, teak)
    f.beam([x + side * 0.419, 0.366, z - 0.39], [x + side * 0.419, 0.91, z - 1.01], 0.042, rattan)
  }
  f.face([[x - 0.41, 0.48, z - 0.39], [x + 0.41, 0.48, z - 0.39],
    [x + 0.41, 0.96, z - 1.04], [x - 0.41, 0.96, z - 1.04]], [0, 0.8, 0.6], pearl, woven)
  if (d) f.box(x, 0.487, z + 0.54, 0.85, 0.03, 0.47, colour, woven)
}

// Screw pines prop themselves above shifting sand on exposed aerial roots.
// Their corkscrew rosettes have a different silhouette from the tall coconuts.
export function pandan(f: Frame, x: number, y: number, z: number, size: number, seed: number, d: Detail) {
  const crown: XYZ = [x + size * 0.22 * Math.sin(seed), y + size, z + size * 0.17 * Math.cos(seed)]
  const fork: XYZ = [x, y + size * 0.49, z]
  f.g.tube(fork, crown, size * 0.09, size * 0.063, teak, 6, wood)
  for (let i = 0; i < (d ? 6 : 3); i++) {
    const a = seed + 2.4 * i
    f.g.tube([x + 0.33 * size * Math.sin(a), y - 0.21, z + 0.33 * size * Math.cos(a)],
      fork, size * 0.024, size * 0.063, 0x826044, 4, wood)
  }
  fan(f, crown, [size * 0.93, size * 1.26, size * 0.93], 0x649138, d, seed)
  if (d) {
    const tip: XYZ = [x - size * 0.44, y + size * 0.72, z + size * 0.3]
    f.g.tube(fork, tip, size * 0.08, size * 0.046, rattan, 6, wood)
    fan(f, tip, [size * 0.69, size * 0.94, size * 0.67], 0x47743c, d, seed + 0.5)
    if (d === 2) f.oval([tip[0], tip[1] - 0.14, tip[2]], [0.13, 0.18, 0.13], 0xd16c23, 7)
  }
}

export function local(draw: (f: Frame) => void) {
  const f = new Frame(new Geometry())
  draw(f)
  return f.g
}
