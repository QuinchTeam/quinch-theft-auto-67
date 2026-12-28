import { walks, type Point, type Walk } from "../../../../../shared/waterfront/survey.js"
import { concrete, Frame, masonry, planks } from "../../../rendering/frame.js"
import type { Geometry, XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { gold, ivory, teal } from "./kit.js"

type End = Point & { nx: number; nz: number }
export type Section = Point & { a: End; b: End; walk: Walk; index: number; length: number }

// Adjacent quads share both edges, even at the sweeping turns into the
// bridge crossings. The bicycle markings use the same offset vectors.
export const sections: Section[] = []
for (const walk of walks) {
  const normal = walk.points.slice(1).map((p, i) => {
    const a = walk.points[i]
    const length = Math.hypot(p.x - a.x, p.z - a.z)
    return { x: (a.z - p.z) / length, z: (p.x - a.x) / length, length }
  })
  const ends = walk.points.map(({ x, z }, i) => {
    const a = normal[i - 1] ?? normal[0],
      b = normal[i] ?? a
    const k = 1 / (1 + a.x * b.x + a.z * b.z)
    return { x, z, nx: (a.x + b.x) * k, nz: (a.z + b.z) * k }
  })
  for (const [i, b] of ends.slice(1).entries()) {
    const a = ends[i]
    sections.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, walk, index: i, length: normal[i].length, a, b })
  }
}
export function paintPath(g: Geometry, s: Section, d: Detail) {
  const f = new Frame(g),
    h = s.walk.width / 2,
    y = s.walk.y
  const old = s.walk.style === "west" || s.x < 200
  const narrow = s.walk.style === "entry"
  const point = (p: End, v: number, height: number): XYZ => [p.x + p.nx * v, height, p.z + p.nz * v]
  function stripe(v: number, w: number, dy: number, color: number, finish = 0) {
    f.face(
      [point(s.a, v, y + dy), point(s.b, v, y + dy), point(s.b, v + w, y + dy), point(s.a, v + w, y + dy)],
      [0, 1, 0],
      color,
      finish,
    )
  }
  const surface = old ? 0x967f66 : narrow ? 0xddceb8 : 0xead7b3
  stripe(-h, 2 * h, 0, surface, old ? planks : masonry)
  for (const sign of [-1, 1]) {
    const v = h * sign
    const base = y - (old && Math.abs(s.z - 1154) < 32 ? 0.77 : 0.25)
    f.face(
      [point(s.a, v, y), point(s.b, v, y), point(s.b, v, base), point(s.a, v, base)],
      [s.a.nx * sign, 0, s.a.nz * sign],
      old ? 0x514b44 : 0xad9d86,
      concrete,
    )
  }
  if (!old && !narrow) stripe(h - 3.33, 2.98, 0.009, teal, concrete)
  if (!d) return
  for (const side of [-1, 1]) {
    const lip = side < 0 ? -h : h - 0.33
    stripe(lip, 0.33, 0.015, old ? 0x51443a : 0xc2ac90, concrete)
    stripe(lip + 0.08, 0.13, 0.023, old ? 0xc59441 : ivory)
  }
  if (narrow) return
  if (old) {
    for (const a of [-1, 1]) stripe(a * 2.93, 0.095, 0.018, 0x544333)
  } else {
    stripe(h - 3.43, 0.115, 0.016, ivory)
    stripe(-h + 0.65, 0.37, 0.012, gold)
    if (d === 2) for (const dz of [0.71, 0.82, 0.93]) stripe(-h + dz, 0.035, 0.018, 0xd18c32)
  }
  const flags = (u: number, v: number, w: number, h: number, c: number, height = 0.032) => {
    const x = s.b.x - s.a.x,
      z = s.b.z - s.a.z
    const dot = (i: number, j: number): XYZ => [
      s.x + (i * x - j * z) / s.length,
      y + height,
      s.z + (i * z + j * x) / s.length,
    ]
    f.face([dot(u, v), dot(u + w, v), dot(u + w, v + h), dot(u, v + h)], [0, 1, 0], c)
  }
  if (!old) flags(-0.9, h - 1.93, 1.8, 0.085, ivory)
  if (d !== 2) return
  if (s.index % 3 === 1) {
    const v = old ? -h + 0.47 : -h + 1.21
    flags(-0.55, v, 1.1, 0.36, 0x353b3d)
    for (let i = 0; i < 8; i++) flags(-0.48 + i * 0.13, v + 0.02, 0.041, 0.32, 0x8d9084, 0.041)
  }
  if (!old && s.index % 6 === 0) {
    // Mirror the directional arrows about the dashed centre line.
    for (const side of [-1, 1]) {
      const v = h - 1.88 + side * 0.73
      flags(-0.45, v - 0.077, 0.9, 0.154, ivory)
      for (let i = 0; i < 4; i++)
        flags(side * (0.35 + 0.097 * i) - 0.05, v - 0.31 + 0.073 * i, 0.107, 0.62 - 0.146 * i, ivory)
    }
  }
}
