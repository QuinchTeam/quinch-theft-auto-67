import { region } from "./plan.js"
import { plaza } from "./site.js"

export const seasideWall = 276
export const seasidePortals = [
  { v: -176, w: 12, start: -248, end: -157, name: "SM GAME PARK" },
  { v: -138, w: 16, start: -157, end: -103, name: "SOUTH ARCADE" },
  { v: -70, w: 14, start: -103, end: -42, name: "MAIN MALL" },
  { v: 0, w: 42, start: -42, end: 42, name: "MUSIC HALL" },
  { v: 70, w: 14, start: 42, end: 103, name: "MAIN MALL" },
  { v: 138, w: 16, start: 103, end: 157, name: "NORTH ARCADE" },
  { v: 176, w: 12, start: 157, end: 248, name: "IMAX" },
]
type Portal = (typeof seasidePortals)[number]

export function seasideDirectory({ v, w }: Portal) {
  return { v, length: v === 0 ? 16.9 : w - 2.93, bottom: plaza + 4.57, height: 1.14, out: 0.43, depth: 0.51 }
}

export const transom = { bottom: plaza + 5.72, height: 2.21, out: 0.131, depth: 0.22 }

// t runs across the doorway, from –1 to +1. The cantilevers taper back
// inside each opening so the climbing line on either jamb stays clear.
export function seasideEave({ v, w }: Portal, t: number) {
  const kind = Math.abs(v)
  const swell = 1 - t * t
  const crest =
    kind === 0
      ? 6.27 + 0.94 * swell + 0.19 * Math.cos(t * Math.PI * 2)
      : kind === 70
        ? 6.52 + 0.61 * Math.sin(t * Math.sign(v) * 2.1)
        : kind === 138
          ? 6.34 + 0.61 * swell + 0.21 * Math.cos(t * Math.PI * 2)
          : 6.24 + 0.69 * swell
  const out =
    kind === 0
      ? 0.85 + 2.89 * swell
      : kind === 70
        ? 1.12 + 2.26 * swell + 0.38 * t * Math.sign(v)
        : kind === 138
          ? 0.94 + 2.51 * (1 - Math.abs(t) * 0.73)
          : 1.34 + 2.22 * Math.sqrt(Math.max(0, swell))
  return { v: v + t * (w / 2 - 0.52), y: plaza + crest, out }
}

export const eaveRoot = 0.052
export const eaveRise = 0.41

const shell = region()
for (const p of seasidePortals) {
  const sign = seasideDirectory(p)
  shell.box(seasideWall + sign.out, sign.bottom, p.v, sign.depth, sign.height, sign.length)
  shell.box(seasideWall + transom.out, transom.bottom, p.v, transom.depth, transom.height, p.w - 0.12)
  // Separate the pitched glass and its deep leading lip. A solid box
  // covering the full canopy would stop the camera below the high points.
  const panels = p.v === 0 ? 24 : 12
  for (let i = 0; i < panels; i++) {
    const a = seasideEave(p, (2 * i) / panels - 1)
    const b = seasideEave(p, (2 * (i + 1)) / panels - 1)
    const mid = seasideEave(p, (2 * i + 1) / panels - 1)
    shell.slope(
      { u: seasideWall + eaveRoot, v: mid.v },
      { u: seasideWall + mid.out, v: mid.v },
      mid.y - eaveRise,
      mid.y,
      b.v - a.v,
      0.21,
    )
    shell.span(
      { u: seasideWall + a.out, v: a.v },
      { u: seasideWall + b.out, v: b.v },
      Math.min(a.y, b.y) - 0.49,
      Math.abs(a.y - b.y) + 0.57,
      0.09,
    )
  }
}
export const seasideSolids = shell.solids
