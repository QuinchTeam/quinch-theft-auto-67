import { curbHeight, gutter, type WalkSite } from "../../../../../shared/metro/sidewalks.js"
import { streetHeight } from "../../../../../shared/metro/estero.js"
import { manilaDeck } from "../../../../../shared/metro/transit.js"
import type { Frame } from "../../../rendering/frame.js"
import type { Geometry, XYZ } from "../../../rendering/geometry.js"
import { leaf } from "../../vegetation/foliage.js"
import { finish } from "./material.js"
import { place } from "./transport.js"
import { paint } from "./viaduct.js"

export { walkSites, type WalkSite } from "../../../../../shared/metro/sidewalks.js"

const ochre = 0xe3a435,
  ivory = 0xefe3c6,
  iron = 0x343443
const asphalt = 0x39383e
const surface = curbHeight + 0.01
function grate(f: Frame, x: number) {
  // A shadowed gutter, the frame laid into the pavement and deep slots.
  paint(f, x, 0.289, 1.06, 0.52, 0x625e56, surface + 0.025)
  paint(f, x, 0.289, 1.01, 0.447, 0x1d2229, surface + 0.029)
  for (let i = -4; i <= 4; i++) paint(f, x + i * 0.11, 0.29, 0.043, 0.451, 0x635d59, surface + 0.036)
  f.panel(x, 0.002, -0.018, 0.85, curbHeight, iron, finish.vent)
}

function weeds(f: Frame, x: number, seed: number, depth: number) {
  // A cracked paving stone and small weeds rooted in the joint.
  let u = x - 0.27,
    v = depth
  for (const d of [0.34, -0.16, 0.29, 0.18, -0.13]) {
    const y = surface + 0.017
    f.face(
      [
        [u, y, v],
        [u + 0.034, y, v],
        [u + d + 0.041, y, v - 0.18],
        [u + d, y, v - 0.18],
      ],
      [0, 1, 0],
      asphalt,
      finish.lane,
    )
    u += d
    v -= 0.18
  }
  for (let i = 0; i < 6; i++) {
    const a = seed * 0.24 + 2.38 * i
    leaf(
      f,
      [x + 0.11 * Math.sin(a), surface, depth - 0.19],
      a,
      0.19 + i * 0.03,
      0.066,
      i % 2 === 0 ? 0.23 : 0.14,
      i % 3 ? 0x618240 : 0x9aa84a,
      1,
    )
  }
}

// Each sidewalk also paints its side of the street. Leave the open
// area of an intersection, an elevated ramp and a bridge to their own meshes.
function lines(f: Frame, p: WalkSite, d: 1 | 2) {
  const { route, length, a, b } = p
  if (route.width < 7.4 || length < 0.16) return
  const axis = -route.width / 2 - gutter
  // Offset the ends of every stripe along the tangent bisector. Adjacent
  // stripes meet at the same vertices even on the outside of a tight bend.
  function stripe(z: number, width: number, tint: number) {
    const ax = -length / 2 + a.skew * z,
      bx = length / 2 + b.skew * z
    if (bx - ax > 0.033) paint(f, (ax + bx) / 2, z, bx - ax, width, tint, 0.027)
  }
  stripe(-0.61, 0.11, ivory)
  if (Math.min(a.width, b.width) < route.walk - gutter - 0.05) return
  if (manilaDeck(p.x - p.sin * axis, p.z + p.cos * axis) > -Infinity) return
  if (p.direction === 1 && route.width > 8.4) {
    stripe(axis + 0.125, 0.088, ochre)
    stripe(axis - 0.125, 0.088, ochre)
  }
  if (d === 1 || route.width < 12.5) return
  const n = route.width >= 22 ? 3 : 2
  for (let k = 1; k < n; k++) {
    const z = (axis * k) / n
    const ax = -length / 2 + a.skew * z,
      bx = length / 2 + b.skew * z
    // Keep the pitch through short survey chords and mid-block cut ramps.
    const start = Math.floor((ax + p.chainage) / 6.7) * 6.7 - p.chainage
    for (let i = start; i < bx + 1.49; i += 6.7) {
      const left = Math.max(i - 1.49, ax),
        right = Math.min(i + 1.49, bx)
      if (right - left > 0.035) paint(f, (left + right) * 0.5, z, right - left, 0.112, 0xe0dacc, 0.023)
    }
  }
}

export function drawWalkSite(g: Geometry, p: WalkSite, d: 1 | 2) {
  const { a, b, seed, route, length } = p
  const half = length / 2
  const clean = route.style === "avenue" && (p.z > 1440 || p.x > -530 || p.x < -1520)
  const shade = clean ? 0xafa799 : route.style === "avenue" ? 0x988c81 : 0x897e77
  const material = clean ? finish.stone : route.style === "avenue" ? finish.tiles : finish.cement
  const line = clean ? 0xd6cbb2 : 0xc9ae82
  const width = Math.min(a.width, b.width)
  const flat = Math.min(a.height, b.height) > curbHeight - 0.0001
  const h0 = 0.01 + a.height,
    h1 = 0.01 + b.height
  place(g, p.x, streetHeight, p.z, Math.atan2(p.sin, p.cos), (f) => {
    const A = (v: number, h = 0): XYZ => [-half + a.skew * v, h0 + h, v]
    const B = (v: number, h = 0): XYZ => [half + b.skew * v, h1 + h, v]
    const slope = (h0 - h1) / length
    const s = 1 / Math.hypot(slope, 1)
    const normal: XYZ = [slope * s, s, 0]
    function band(v: number, w: number, tint: number, rise: number, surface = finish.lane) {
      f.face([A(v, rise), B(v, rise), B(v + w, rise), A(v + w, rise)], normal, tint, surface)
    }
    const topA = A(0),
      topB = B(0),
      backA = A(a.width),
      backB = B(b.width)
    f.face([topA, topB, backB, backA], normal, shade, material)
    f.face(
      [[-half, -0.03, 0], [half, -0.03, 0], topB, topA],
      [0, 0, -1],
      flat ? 0x766958 : 0x716961,
      finish.cement,
    )
    f.face(
      [backA, backB, [backB[0], -0.03, b.width], [backA[0], -0.03, a.width]],
      [0, 0, 1],
      0x71665b,
      finish.cement,
    )
    lines(f, p, d)
    if (width < 0.23) return
    band(0, 0.214, flat ? line : 0xd4c7b1, 0.008, finish.cement)
    if (d === 1) return
    band(0, 0.034, ivory, 0.016)
    band(0.184, 0.024, 0x524e48, 0.018)
    if (width > 1.15 && route.walk > 1.8) {
      // Truncated bars become a broad warning field at lowered crossings.
      if (flat) {
        band(0.586, 0.31, ochre, 0.009)
        band(0.66, 0.035, 0xf8c769, 0.016)
        band(0.8, 0.035, 0xf8c769, 0.016)
      } else {
        band(0.35, 0.64, 0xcb862a, 0.013, finish.tiles)
        for (let i = 1; i <= 4; i++) band(0.28 + i * 0.146, 0.054, 0xf0ba4a, 0.019)
      }
    }
    if (!flat || length < 1.19) return
    // Reveal joints between slabs and individually cut curb stones.
    const count = Math.max(1, Math.round(length / 2.76))
    for (let i = 0; i < count; i++) {
      const t = (i + 0.49) / count
      const x = (t - 0.5) * length
      const depth = a.width + t * (b.width - a.width)
      const back = x + (a.skew * (1 - t) + b.skew * t) * depth
      const y = surface + 0.006
      f.face(
        [
          [x - 0.018, y, 0],
          [x + 0.018, y, 0],
          [back + 0.018, y, depth],
          [back - 0.018, y, depth],
        ],
        [0, 1, 0],
        0x635c54,
        finish.lane,
      )
      paint(f, x, 0.095, 0.037, 0.19, asphalt, surface + 0.023)
      if (seed % 4 === 1 && i % 2 === 0) paint(f, x + 0.18, 0.088, 0.21, 0.112, ochre, surface + 0.021)
    }
    if (length < 3.4 || width < 1.18) return
    if (seed % 4 === 0 || length > 12) grate(f, -length * 0.24)
    if (seed % 5 === 1 && !clean) weeds(f, length * 0.19, seed, width - 0.1)
    if (length > 8 && width > 2.35 && seed % 3 === 0) {
      const x = length * 0.29,
        z = width * 0.66
      paint(f, x, z, 0.88, 0.69, iron, surface + 0.013)
      paint(f, x, z, 0.811, 0.62, 0x756e65, surface + 0.019)
      for (let i = -3; i <= 3; i++) paint(f, x, z + i * 0.074, 0.742, 0.025, iron, surface + 0.026)
    }
  })
}
