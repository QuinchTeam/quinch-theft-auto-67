import type { Property } from "../../../../../shared/baguio/city.js"
import type { HillsideHome } from "../../../../../shared/baguio/homes.js"
import { balcony, railHeight } from "../../../../../shared/baguio/balconies.js"
import { elevation } from "../../../../../shared/terrain.js"
import { worldPoint } from "../../../../../shared/plots.js"
import { Frame, light, masonry, metal, planks, wood } from "../../../rendering/frame.js"
import type { Detail } from "../../../rendering/lod.js"
import { brass, cream, iron, planter, roses } from "../../props/fixtures.js"

// Build the tread noses, railings and landings from the collision survey.
// The two ends have different jobs, so the stairs and the garden can mirror
// with the plot without moving the open doorway between them.
export function gallery(f: Frame, b: Property | HillsideHome, detail: Detail) {
  const a = balcony(b)
  const { seed, side, stair, lane, depth, half, terrace, level, slabs, rails } = a
  const trim = "trim" in b ? b.trim : b.roof
  const woodwork = seed % 3 !== 1
  const timber = woodwork ? 0x684032 : 0x314b50
  const cap = woodwork ? cream : trim
  const close = detail === 2
  for (const slab of slabs) {
    const { x, z, y, w, d, h } = slab
    f.box(x, y, z, w, h, d, woodwork ? 0xba8555 : 0xcab79b, planks)
    if (detail) f.box(x, y - 0.08, z - d / 2 + 0.05, w, 0.21, 0.16, trim, wood)
  }
  for (const r of rails) {
    const horizontal = r.w > r.d
    const span = Math.max(r.w, r.d)
    f.box(r.x, r.y + r.h - 0.1, r.z, r.w, 0.1, r.d, cap)
    if (!detail) continue
    f.box(r.x, r.y + 0.16, r.z, r.w, 0.08, r.d, timber)
    const n = Math.max(1, Math.ceil(span / (close ? 0.37 : 1.25)))
    for (let i = 0; i <= n; i++) {
      const u = (i / n - 0.5) * (span - 0.1)
      const x = r.x + (horizontal ? u : 0),
        z = r.z + (horizontal ? 0 : u)
      const post = !i || i === n || i % 5 === 0
      const width = post ? 0.134 : woodwork ? 0.072 : 0.046
      f.box(x, r.y, z, width, r.h, width, post ? trim : timber)
      if (close && post) f.box(x, r.y + r.h, z, 0.17, 0.064, 0.17, brass)
    }
  }
  const { count, rise, run, bottom, z } = stair
  const x = (t: number) => side * (a.start + run * t)
  const y = (t: number) => bottom + rise * t
  if (detail) {
    for (let i = 0; i < count; i++) {
      const u = x((i + 0.5) / count),
        h = y((i + 1) / count)
      f.box(u, h - 0.12, z, run / count + 0.02, 0.12, lane, i % 2 ? 0xb09170 : 0xc2a17f, planks)
      if (close) f.box(x(i / count), h - 0.07, z, 0.04, 0.07, lane, cream)
    }
  } else {
    f.face(
      [
        [x(0), y(0), z - lane / 2],
        [x(1), y(1), z - lane / 2],
        [x(1), y(1), z + lane / 2],
        [x(0), y(0), z + lane / 2],
      ],
      [-side * rise, run, 0],
      timber,
    )
  }
  for (const s of [-1, 1]) {
    const v = z + s * (lane / 2 - 0.055)
    f.beam([x(0), y(0) + railHeight, v], [x(1), y(1) + railHeight, v], 0.062, cap)
    if (!detail) continue
    f.beam([x(0), y(0) - 0.13, v], [x(1), y(1) - 0.13, v], 0.136, timber)
    const n = close ? Math.ceil(count / 2) : 4
    for (let i = 0; i <= n; i++) {
      const t = i / n
      f.box(x(t), y(t) - 0.17, v, 0.088, railHeight + 0.2, 0.088, i % 2 ? timber : trim)
    }
    for (const u of [-half + 0.16, -half + terrace - 0.16, a.end + a.landing - 0.16]) {
      if (s > 0 && u < 0 && u !== -half + 0.16) continue
      const p = worldPoint(b, side * u, v - b.depth / 2)
      const foot = Math.min(0, elevation(p.x, p.z) - b.y - 0.15)
      f.box(side * u, foot, v, 0.19, level - foot, 0.19, timber)
      f.box(side * u, foot, v, 0.33, 0.78 - foot, 0.33, 0x88766c, masonry)
      if (close) f.beam([side * u, level - 1.24, v], [side * u, level - 0.22, v + 0.91], 0.085, timber)
    }
  }
  if (!close) return
  const edge = -depth - lane
  const centre = -side * (half - terrace / 2)
  planter(f, centre, level + 0.28, edge - 0.28, Math.min(3.21, terrace - 0.4), roses[seed % roses.length])
  // The lamps project outside the walking line, including on the narrowest hut.
  for (const u of [-half, a.end + a.landing]) {
    f.box(side * u, level + 1.05, edge, 0.21, 0.14, 0.21, iron, metal)
    f.box(side * u, level + 1.19, edge, 0.15, 0.27, 0.15, 0xffd487, light)
    f.box(side * u, level + 1.46, edge, 0.25, 0.06, 0.25, trim)
  }
}
