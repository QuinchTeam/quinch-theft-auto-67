import { barriers, ladderLanding, restSeat } from "../../../../shared/smokey/sites.js"
import { summitGate, lookout, summit, summitScope, gateWidth } from "../../../../shared/smokey/route.js"
import { metal, concrete, glass, planks, light, fabric } from "../../rendering/frame.js"
import { Kit, type Patch } from "../props/smokey-mountain/kit.js"
import type { Detail } from "../../rendering/lod.js"
import {
  rust,
  birch,
  iron,
  soot,
  ash,
  tin,
  ochre,
  moss,
  snow,
  lead,
  red,
  brass,
  ore,
} from "../palettes/smokey-mountain.js"

function chainLink(g: Kit, w: number, h: number, y: number, z: number) {
  const pitch = 0.48
  for (let x = -w / 2 - h; x < w / 2; x += pitch) {
    const a = Math.max(0, -w / 2 - x),
      b = Math.min(h, w / 2 - x)
    // A cut at the exact corner can leave a sub-millimetre sliver. Don't
    // normalize the zero-length wire left by floating-point roundoff.
    if (b - a < .001) continue
    for (const s of [-1, 1]) g.slab([s * (x + a), y + a, z], [s * (x + b), y + b, z], 0.026, ash)
  }
}
function fence(g: Kit, n: number, width: number, rise: number) {
  const h = 5.1 + rise
  const clear = n % 4 === 2
  const w = width + 0.06
  const cap = h - (clear ? 2.86 : 1.62)
  const tint = [lead, 0x626566, tin, 0x93745b, 0x766962, rust][n % 6]
  g.box(0, -0.77, 0, w, 1.52, 0.44, 0x68615b, concrete)
  g.box(0, 0.62, 0, w, cap - 0.53, 0.125, tint, metal)
  g.box(-w / 2, -0.7, 0, 0.29, h + 1.15, 0.33, iron, metal)
  g.box(0, h - 0.14, 0, w, 0.13, 0.19, iron, metal)
  if (!g.detail) return
  g.box(0, cap - 0.1, 0, w, 0.22, 0.22, soot, metal)
  g.slab([-w / 2, 0.5, -0.1], [w / 2, cap, -0.1], 0.15, iron)
  g.slab([w / 2, 0.5, 0.1], [-w / 2, cap, 0.1], 0.15, iron)
  if (n % 9 === 4) {
    const id = n % 2 === 0 ? "danger" : "hazard"
    g.sign(id, 0, 1.02, -0.19, 3.55, 1.58)
    if (n % 2 === 0) g.sign("closed", 0, 1.02, 0.19, 3.55, 1.58, 1)
  }
  g.slab([-w * 0.5, h - 0.23, 0], [-w * 0.5, h + 0.53, -0.46], 0.13, iron)
  for (let i = 0; i < 3; i++) g.box(0, h + 0.14 + i * 0.17, -0.13 * i, w, 0.036, 0.03, soot)
  if (g.detail < 2) return
  chainLink(g, w, h - cap, cap, 0)
  for (let i = 0; i < 14; i++) {
    const x = w * (i / 14 - 0.5)
    g.slab([x - 0.086, h + 0.35, -0.29], [x + 0.086, h + 0.59, -0.26], 0.03, iron)
    g.slab([x + 0.086, h + 0.35, -0.28], [x - 0.086, h + 0.59, -0.26], 0.03, iron)
  }
  for (const x of [-w * 0.46, w * 0.46])
    for (const y of [0.91, cap - 0.26]) {
      g.oval([x, y, -0.09], [0.067, 0.067, 0.06], ash, 4)
    }
  if (n % 6 === 1) {
    g.sheet(0.68, 0.38, -0.13, 1.72, 0.43, 0.06, -0.07, rust)
    g.sheet(-0.93, 0.89, -0.13, 1.04, 1.63, -0.09, -0.06, moss)
  }
}

function entrance(detail: Detail) {
  const g = new Kit(detail)
  for (const s of [-1, 1]) {
    const x = s * (gateWidth / 2 + 0.12)
    g.box(x, -1, 0, 1.15, 10, 0.74, iron, metal)
    g.box(x, -0.31, 0, 1.48, 1.83, 1.39, ash, concrete)
    g.box(x, 1.52, -0.38, 0.84, 7.52, 0.3, rust, metal)
    g.box(x, 1.39, 0, 1.53, 0.31, 1.35, soot, metal)
    g.slab([x, 5.23, -0.37], [x - s * 2.7, 8, -0.37], 0.21, iron)
    g.box(x, 8.91, 0, 1.37, 0.18, 1, lead)
    g.box(x, 9.04, 0, 0.68, 0.36, 0.57, red, light)
    if (detail) {
      // Welded hinges hold what's left of the two leaves against the fence.
      const child = new Kit(detail),
        left = s < 0
      const extent = left ? 4.6 : 3.1
      const h = left ? 2.29 : 1.25
      child.sheet(0, 0.14, 0, extent, h, 0.62 * s, 0.26, 0x745649)
      child.box(0, 0.03, 0, extent, 0.19, 0.22, soot)
      child.slab([-extent / 2, 0.15, 0.01], [extent / 2, h + 0.28, 0.21], 0.21, rust)
      for (let i = 0; i < 6; i++) {
        const u = extent * (i / 6 - 0.48)
        child.beam([u, 0.14, -0.015], [u + s * 0.6, h + 0.31 + 0.3 * Math.sin(i * 2.1), 0.21], 0.072, iron)
      }
      child.sign("closed", 0, 0.29, -0.14, 2.53, 0.98)
      g.join(child, x + s * extent * 0.37, 0.1, -2.1, -s * 0.84)
      g.stripe(x, 1.75, -0.59, 1.02, 0.39, s)
      g.stripe(x, 3.39, -0.59, 1.02, 0.39, s)
      g.pole(x + s * 1.88, 0.1, 4.95, 4.03, 0.088, iron)
      for (let j = 0; j < 3; j++)
        g.beam([x, 4.25 + j * 0.41, -0.73], [x + 0.5 * s, 4.25 + j * 0.41, -0.73], 0.057, ash)
    }
  }
  g.box(0, 6.57, 0, 13.7, 2.8, 0.55, iron, metal)
  g.stripe(0, 6.23, -0.18, 13.43, 0.44)
  g.sign("entry", 0, 6.78, -0.43, 11.02, 2.37)
  g.sign("hazard", 0, 6.78, 0.43, 11.02, 2.37, 1)
  g.box(0, 9.31, 0, 14.36, 0.21, 1.46, soot, metal)
  if (detail) {
    for (let i = -2; i < 3; i++) {
      g.box(i * 2.47, 9.18, -0.9, 0.17, 0.36, 0.87, iron)
      g.box(i * 2.47, 9, -1.32, 0.75, 0.19, 0.51, lead)
      g.box(i * 2.47, 8.96, -1.32, 0.66, 0.065, 0.42, 0xffc46b, light)
    }
    g.beam([-7.85, 8.56, 0], [-10.22, 6.58, 1], 0.042, soot)
    g.beam([-10.22, 6.58, 1], [-13.49, 5.49, 0.6], 0.042, soot)
    for (const s of [-1, 1]) {
      const x = s * 8.9
      g.box(x, 5.1, -0.5, 5.8, 2.88, 0.19, iron, metal)
      g.stripe(x, 5.08, -0.76, 5.88, 0.37)
      g.sign("danger", x, 5.56, -0.72, 5.52, 2.32)
      g.box(x + s * 1.85, 4.83, -0.45, 0.15, 3.34, 0.24, iron)
      g.box(x - s * 1.85, 4.83, -0.45, 0.15, 3.34, 0.24, iron)
    }
  }
  return g
}

function tower(detail: Detail) {
  const g = new Kit(detail)
  const roof = lookout.height - summit.height
  g.box(0, -0.68, 0, 10.1, 0.86, 10.1, ash, concrete)
  g.box(0, 0.16, 0, 8.1, 2.13, 8.1, lead, metal)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const x = s * 4.63,
        z = t * 4.63
      g.box(x, -0.22, z, 0.64, roof, 0.64, iron, metal)
      g.box(x, -0.41, z, 1.08, 1.56, 1.08, ash, concrete)
      for (let j = 0; j < 6; j++)
        g.box(x - 0.04 * s, 1.23 + j * 6.99, z - 0.04 * t, 0.82, 1.2, 0.82, j % 2 ? birch : red, metal)
    }
  g.box(0, 1.53, 0, 4.95, roof - 2.76, 4.95, lead, metal)
  for (let j = 0; j < 7; j++) {
    const y = j * 6.17 + 0.51
    g.box(0, y, 0, 9.88, 0.33, 9.88, j > 4 ? 0xa85442 : iron, metal)
  }
  for (let side = 0; side < 4; side++) {
    const f = new Kit(detail)
    for (let i = 0; i < 7; i++) {
      const y = i * 6.17 + 0.64
      const tint = (i + side) % 2 === 0 ? 0xbb7154 : 0xa45341
      f.slab([-4.43, y, -4.66], [4.43, y + 6.17, -4.66], 0.33, tint)
      f.slab([4.43, y, -4.67], [-4.43, y + 6.17, -4.67], 0.33, tint)
      if (detail) {
        f.box(0, y + 2.81, -4.68, 0.95, 0.6, 0.23, iron, metal)
        f.box(-4.48, y + 0.39, -4.9, 0.52, 0.36, 0.14, brass)
        f.box(4.48, y + 0.39, -4.9, 0.52, 0.36, 0.14, brass)
        for (const s of [-1, 1]) f.box(s * 2.86, y + 0.25, -4.77, 2.44, 0.125, 0.39, snow)
      }
    }
    for (const s of [-1, 1]) {
      f.box(s * 0.73, 0.13, -4.99, 0.13, roof - 0.04, 0.16, ochre, metal)
      f.box(s * 2.94, roof + 0.04, -4.87, 3.63, 0.1, 0.13, lead, metal)
      f.box(s * 2.94, roof + 0.93, -4.87, 3.63, 0.1, 0.13, lead, metal)
      f.box(s * 2.94, roof + 1.035, -4.87, 3.63, 0.061, 0.17, snow)
      for (const x of [1.15, 2.55, 4.72]) f.box(s * x, roof - 0.04, -4.87, 0.099, 1.03, 0.13, lead, metal)
    }
    if (detail) {
      const { width, depth } = ladderLanding
      const mid = -5 + depth / 2
      f.box(0, roof + 0.006, mid, width, 0.019, depth, iron, metal)
      for (const edge of [-1, 1]) {
        f.box(edge * (width / 2 - 0.061), roof + 0.026, mid, 0.12, 0.014, depth, ochre)
      }
      for (let rung = 0; rung < 9; rung++) {
        const z = -5 + ((rung + 0.5) * depth) / 9
        f.box(0, roof + 0.026, z, width - 0.24, 0.012, 0.088, rung % 4 ? lead : ochre, metal)
      }
      for (let k = 0; k < 111; k++) {
        const y = 0.32 + 0.392 * k
        f.box(0, y, -5, 1.54, 0.077, 0.12, k % 5 === 0 ? ochre : ash, metal)
      }
      if (side === 0) {
        f.sign("climb", 2.86, 1.19, -5.025, 3.18, 1.61)
        f.sign("peak", -2.86, 1.19, -5.025, 3.18, 1.61)
        f.sign("deck", 2.84, 39.22, -5.02, 3.58, 1.67)
        f.sign("descent", 2.89, roof + 0.26, -4.77, 2.6, 0.64, 1)
      }
      f.sign((["south", "east", "north", "west"] as const)[side], -2.89, roof + 0.26, -4.77, 2.6, 0.64, 1)
    }
    g.join(f, 0, 0, 0, (side * Math.PI) / 2)
  }
  g.box(0, roof - 0.82, 0, 10.02, 0.64, 10.02, iron, metal)
  g.box(0, roof - 0.34, 0, 9.98, 0.316, 9.98, birch, planks)
  g.box(0, roof - 0.1, 0, 10, 0.1, 10, snow)
  // A brass wind rose marks the cabin roof, with the north needle picked out in red.
  if (detail) {
    const disk = 2.86
    g.g.loft(
      [
        [roof + 0.006, disk, disk],
        [roof + 0.04, disk, disk],
        [roof + 0.04, 0, 0],
      ],
      iron,
      40,
      metal,
    )
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * i) / 8,
        b = a + Math.PI / 16
      const d = i % 4 === 0 ? 2.64 : i % 2 === 0 ? 2 : 1.33
      const tint = i === 0 ? red : i % 2 === 0 ? brass : snow
      g.face(
        [
          [0, roof + 0.052, 0],
          [d * Math.sin(a), roof + 0.052, d * Math.cos(a)],
          [0.75 * Math.sin(b), roof + 0.052, 0.75 * Math.cos(b)],
        ],
        [0, 1, 0],
        tint,
        0,
      )
      g.face(
        [
          [0, roof + 0.052, 0],
          [d * Math.sin(a), roof + 0.052, d * Math.cos(a)],
          [
            -0.75 * Math.sin(b - Math.PI - Math.PI / 8),
            roof + 0.052,
            -0.75 * Math.cos(b - Math.PI - Math.PI / 8),
          ],
        ],
        [0, 1, 0],
        ore,
        0,
      )
    }
    for (let i = 0; i < 32; i++) {
      const a = (Math.PI * i) / 16
      g.oval([2.72 * Math.sin(a), roof + 0.056, 2.72 * Math.cos(a)], [0.052, 0.044, 0.052], brass, 4)
    }
  }
  g.pole(-4.64, 4.64, roof, 5.87, 0.087, lead)
  g.oval([-4.64, roof + 5.91, 4.64], [0.17, 0.23, 0.17], brass, 6, light)
  g.face(
    [
      [-4.64, roof + 5.47, 4.64],
      [-6.98, roof + 5.08, 4.72],
      [-4.64, roof + 4.34, 4.64],
    ],
    [0, 0, -1],
    red,
    fabric,
  )
  const x = summitScope.x - lookout.x,
    z = summitScope.z - lookout.z
  g.pole(x, z, roof, 1.43, 0.11, iron)
  g.pole(x, z, roof, 0.086, 0.31, brass)
  g.pole(x, z, roof + 1.09, 0.24, 0.18, brass)
  g.g.tube([x - 0.24, roof + 1.52, z - 0.46], [x + 0.29, roof + 1.31, z + 0.53], 0.19, 0.32, moss, 11, metal)
  g.g.tube([x - 0.31, roof + 1.54, z - 0.58], [x - 0.22, roof + 1.51, z - 0.42], 0.16, 0.19, iron, 9, metal)
  g.g.tube([x + 0.27, roof + 1.32, z + 0.51], [x + 0.34, roof + 1.29, z + 0.6], 0.34, 0.34, brass, 11, metal)
  g.oval([x + 0.33, roof + 1.29, z + 0.6], [0.27, 0.28, 0.18], 0x63949f, 9, glass)
  g.oval([x - 0.31, roof + 1.54, z - 0.58], [0.124, 0.121, 0.084], 0x33434b, 7, glass)
  if (detail) {
    const bench = new Kit(detail)
    for (const s of [-1, 1]) {
      bench.box(s * 1.45, -0.2, 0, 0.17, 0.71, 0.81, iron, metal)
      bench.box(s * 1.45, 0.37, 0.36, 0.14, 0.69, 0.17, iron, metal)
    }
    for (let j = 0; j < 4; j++) bench.box(0, 0.45, j * 0.206 - 0.32, 3.8, 0.1, 0.18, 0x8d543b, planks)
    for (let j = 0; j < 2; j++) bench.box(0, 0.73 + j * 0.22, 0.34, 3.8, 0.19, 0.18, birch, planks)
    bench.box(0, 1.13, 0.34, 3.87, 0.064, 0.21, snow)
    bench.oval([1.21, 0.52, 0], [0.78, 0.11, 0.41], snow, 7)
    g.join(bench, restSeat.x - lookout.x, 0, restSeat.z - lookout.z, restSeat.angle)
    // Low wind drifts gather against the footings away from the ladders.
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        g.oval([s * 4.7, 0.01, k * 4.93], [1.76, 0.39, 1.19], snow, 8)
        g.oval([s * 5.88, -0.065, k * 4.58], [1.16, 0.29, 1.59], snow, 7)
      }
  }
  return g
}

export function perimeter(): Patch[] {
  const patches: Patch[] = [
    { ...summitGate, name: "The Breach", y: 98, radius: 12, model: entrance },
    { x: lookout.x, z: lookout.z, name: "High Point", y: summit.height, radius: 23, model: tower },
  ]
  for (let start = 0; start < barriers.length; start += 6) {
    const piece = barriers.slice(start, start + 6)
    const { x, y, z } = piece[3]
    patches.push({
      name: "Exclusion fence",
      x,
      y,
      z,
      radius: 22,
      model(detail) {
        const kit = new Kit(detail)
        for (const section of piece) {
          const child = new Kit(detail)
          fence(child, section.index, section.width, section.rise)
          kit.join(child, section.x - x, section.y - y, section.z - z, section.angle)
        }
        return kit
      },
    })
  }
  return patches
}
