import type { Part } from "../../../shared/smokey/sites.js"
import { metal, glass, light } from "../rendering/frame.js"
import { Kit } from "../world/props/smokey-mountain/kit.js"
import {
  ash,
  birch,
  brass,
  frost,
  iron,
  lead,
  ochre,
  oil,
  ore,
  red,
  rust,
  snow,
  soot,
  tin,
} from "../world/palettes/smokey-mountain.js"
import { junk } from "../world/props/smokey-mountain/salvage.js"

function wheel(g: Kit, x: number, z: number, r: number, side: number) {
  const y = r * 0.86,
    front = z + side * r * 0.33,
    n = g.detail === 2 ? 12 : 8
  g.g.tube([x, y, z - side * r * 0.38], [x, y, front], r, r, soot, n)
  g.g.tube([x, y, front], [x, y, front + 0.01 * side], r, 0, 0x252529, n)
  if (!g.detail) return
  g.g.tube([x, y, front], [x, y, front + 0.025 * side], 0.57 * r, 0, ore, n)
  g.g.tube([x, y, front], [x, y, front + 0.08 * side], 0.31 * r, 0, ash, n)
  if (g.detail < 2) return
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257
    g.oval(
      [x + r * 0.45 * Math.cos(a), y + r * 0.45 * Math.sin(a), front + 0.024 * side],
      [r * 0.083, r * 0.083, 0.026],
      oil,
      4,
    )
  }
}

// The broken-down fleet has missing glass, rusted wheels and visible seats.
// These static shells are deliberately distinct from the driveable sedans.
function wreck(g: Kit, p: Part, cold: boolean) {
  const tint = [0x467678, 0xb44a2e, 0x995a39, 0xb09e68, 0x878474][p.seed % 5]
  g.box(0, 0.18, 0, 4.35, 0.6, 2.02, tint, metal)
  g.box(0.06, 0.73, 0, 3.11, 0.17, 1.91, oil)
  g.box(-0.04, 1.31, 0.02, 2.04, 0.14, 1.82, tint, metal)
  if (cold) g.box(-0.04, 1.43, 0.02, 2.06, 0.13, 1.85, snow, 0)
  for (const s of [-1, 1]) {
    g.box(s * 2.1, 0.18, 0, 0.26, 0.14, 2.12, iron, metal)
    for (const x of [-1.33, 1.33]) wheel(g, x, 0.92 * s, 0.39, s)
    if (!g.detail) continue
    g.box(0.1, 0.74, s * 0.87, 0.09, 0.6, 0.09, ore, metal)
    for (const k of [-1, 1]) {
      g.beam([1.58 * k, 0.81, 0.91 * s], [k * 0.96, 1.35, 0.83 * s], 0.064, tint)
      g.box(k * 0.65, 0.78, s * 0.41, 0.25, 0.42, 0.54, ore)
      g.box(k * 0.83, 0.55, s * 1.017, 0.25, 0.06, 0.036, ash)
      g.box(s * 2.17, 0.49, 0.69 * k, 0.07, 0.21, 0.44, s === 1 ? birch : red)
    }
    g.sheet(-0.37, 0.17, s * 1.027, 0.25, 0.52, 0.24, 0, rust)
    g.beam([-1.83, 0.41, s * 1.045], [-0.38, 0.26, s * 1.046], 0.018, ash)
  }
  if (g.detail) {
    g.face(
      [
        [-1.56, 0.81, -0.84],
        [-1.56, 0.81, 0.84],
        [-0.96, 1.3, 0.84],
        [-1.19, 1.08, 0.09],
      ],
      [-1, 0.92, 0],
      tin,
      glass,
    )
    g.face(
      [
        [1.66, 0.79, -0.97],
        [1.66, 0.79, 0.97],
        [2.23, 1.07, 0.85],
        [2.13, 1.24, -0.94],
      ],
      [0, 1, 0],
      rust,
      metal,
    )
  }
}

function coach(g: Kit) {
  g.box(0, 0.49, 0, 11.48, 1.42, 3.46, 0x39706b, metal)
  g.box(0, 1.79, 0, 11.53, 0.22, 3.5, brass)
  g.box(0, 3.16, 0, 11.6, 0.33, 3.61, birch, metal)
  g.box(0, 3.46, 0, 11.51, 0.13, 3.53, snow, 0)
  g.box(-1.87, 3.49, 0.4, 2.74, 0.31, 1.58, lead, metal)
  g.box(-1.87, 3.76, 0.4, 2.76, 0.125, 1.61, snow, 0)
  for (const s of [-1, 1]) {
    for (const x of [-3.54, 3.54]) wheel(g, x, 1.63 * s, 0.68, s)
    g.box(5.46 * s, 1.91, 0, 0.54, 1.28, 3.42, oil)
    if (!g.detail) continue
    for (let i = 0; i <= 8; i++) {
      const x = -5.17 + i * 1.26
      g.box(x, 1.9, 1.67 * s, 0.15, 1.36, 0.16, iron, metal)
      if (i === 8) break
      const lost = (i + 3 * s) % 3 === 0
      if (!lost) g.box(x + 0.6, 1.95, s * 1.61, 1.09, 1.22, 0.09, lead, glass)
      else g.sheet(x + 0.66, 2.81, 1.62 * s, 1.08, 0.38, -0.25, 0, tin, glass)
      g.box(x + 0.33, 1.91, s * 0.94, 0.23, 0.72, 1.03, 0x714d42)
      g.box(x + 0.28, 2.45, s * 0.94, 0.23, 0.11, 0.98, brass)
      if ((i + s) % 2 === 0) g.sheet(x + 0.47, 0.62, s * 1.749, 0.37, 0.62, 0.25, 0, rust)
    }
    g.box(0, 0.62, s * 1.74, 11.52, 0.13, 0.06, ore, metal)
    g.box(s * 5.73, 1.89, 0, 0.065, 1.24, 3, tin, glass)
    g.box(5.75 * s, 0.58, 0, 0.13, 0.29, 3.59, ash, metal)
    for (const k of [-1, 1]) g.box(5.77 * s, 1.25, k * 1.2, 0.08, 0.27, 0.52, s < 0 ? red : birch, 0)
    if (g.detail === 2) {
      g.box(4.35, 0.52, 1.789 * s, 1.32, 2.59, 0.069, oil, metal)
      for (const x of [4.04, 4.67]) g.box(x, 1.4, 1.82 * s, 0.46, 1.37, 0.063, lead, glass)
      g.box(1.22, 0.97, 1.77 * s, 2.1, 0.74, 0.08, lead, metal)
      for (let j = 0; j < 7; j++) g.box(1.22, 1.03 + j * 0.099, 1.817 * s, 1.89, 0.043, 0.03, soot)
    }
  }
}

function truck(g: Kit, p: Part, cold: boolean) {
  const large = p.kind === "tipper",
    s = large ? 1 : 0.69
  const h = large ? 1.75 : 1.42,
    l = p.width,
    d = p.depth,
    tint = large ? ochre : 0x657b70
  const x = l / 2 - 1.53 * s
  g.box(0, h * 0.5, 0, l - 0.41, h * 0.59, d * 0.83, iron, metal)
  g.box(l * 0.5 - 0.12, h * 0.65, 0, 0.24, 0.37, d * 0.97, ash, metal)
  g.box(x, h * 0.8, 0, 2.91 * s, h * 0.71, d * 0.94, tint, metal)
  g.box(x, h * 1.49, 0, 2.58 * s, h * 0.78, d * 0.89, lead, glass)
  g.box(x, h * 2.27, 0, 2.81 * s, 0.35, d * 0.97, tint, metal)
  const tray = d * 0.5 - 0.06,
    top = h * 1.12
  g.box(-1.39 * s, top - 0.23, 0, l - 3.1 * s, 0.43, d, ore, metal)
  g.box(-1.53 * s, top, 0, l - 3.45 * s, 1.35, d - 0.32, oil, metal)
  for (const k of [-1, 1]) {
    g.box(-1.47 * s, top, tray * k, l - 3.12 * s, 1.58, 0.15, tint, metal)
    g.box(-1.44 * s, top + 1.5, tray * k, l - 3.02 * s, 0.16, 0.26, iron, metal)
    for (const axle of [-0.37, -0.18, 0.35]) wheel(g, l * axle, d * 0.414 * k, h * 0.603, k)
    if (!g.detail) continue
    for (let j = 0; j < 6; j++) {
      const u = -l * 0.47 + (j * (l - 3.56 * s)) / 5
      g.slab([u, top, (tray + 0.087) * k], [u + 0.22, top + 1.54, (tray + 0.074) * k], 0.19, ore)
    }
    for (const a of [-1, 1])
      g.box(x + 1.27 * s * a, h * 1.44, k * d * 0.439, 0.15, h * 0.87, 0.17, iron, metal)
    g.box(x + 0.11, h * 1.44, k * d * 0.447, 0.091, h * 0.87, 0.08, tint, metal)
    g.box(l * 0.5 - 0.08, h * 1.18, k * d * 0.33, 0.14, 0.34, 0.56, birch, 0)
    g.box(x - 1.43 * s, h * 1.03, k * d * 0.4, 0.19, h * 1.34, 0.23, iron, metal)
    if (g.detail === 2) {
      g.box(x + 0.88 * s, h * 1.98, k * d * 0.55, 0.33, 0.51, 0.12, soot)
      g.beam([x + 0.88 * s, h * 1.98, k * d * 0.54], [x + 0.94 * s, h * 2.17, k * d * 0.42], 0.042, iron)
      g.box(x, h * 1.08, k * d * 0.482, 1.96 * s, 0.1, 0.068, birch)
      g.box(x, h * 0.85, k * d * 0.48, 2.4 * s, 0.16, 0.37, ash, metal)
      g.oval([x, h * 2.46, k * d * 0.29], [0.16, 0.234, 0.15], red, 6, light)
    }
  }
  if (g.detail)
    for (let j = 0; j < (large ? 17 : 9); j++) {
      const a = j * 2.41
      g.join(
        junk(g.detail, p.seed + j * 3, cold),
        -1.44 * s + 0.37 * (l - 3.56 * s) * Math.sin(a),
        top + 1.06 + 0.25 * Math.cos(a),
        Math.cos(a * 4) * d * 0.32,
        a,
      )
    }
  if (cold) g.box(x, h * 2.27 + 0.32, 0, 2.9 * s, 0.16, d * 0.99, frost, 0)
}
export function vehicle(g: Kit, p: Part, cold: boolean) {
  if (p.kind === "car") wreck(g, p, cold)
  else if (p.kind === "bus") coach(g)
  else truck(g, p, cold)
}
