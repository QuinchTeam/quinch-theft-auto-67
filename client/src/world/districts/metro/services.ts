import type { Lot } from "../../../../../shared/metro/blocks.js"
import {
  residenceName,
  stairWidth,
  type Residence,
  type Wing,
} from "../../../../../shared/metro/residences.js"
import { Frame, light, metal } from "../../../rendering/frame.js"
import type { Geometry } from "../../../rendering/geometry.js"
import { vine } from "../../vegetation/foliage.js"
import { finish } from "./material.js"
import { label } from "./signs.js"

const steel = 0x67767c,
  ivory = 0xdedac5,
  iron = 0x37414c,
  brass = 0xdc9c41
function flank(g: Geometry, b: Lot, p: Residence, w: Wing) {
  const extent = w.width + stairWidth - b.width / 2
  const f = new Frame(g, p.side > 0 ? 3 : 1, extent)
  const center = -p.side * w.z
  const stack = center - p.side * w.depth * 0.441
  const drain = center + p.side * w.depth * 0.417
  return { f, center, stack, drain }
}

// Rainwater leaders follow the setbacks. A common service bay carries
// the smaller conduits for the condensers. Both terminate at the ledge.
export function serviceRuns(g: Geometry, b: Lot, p: Residence, trim: boolean) {
  const { side } = p
  for (const [i, w] of p.wings.entries()) {
    const { f, center, stack, drain } = flank(g, b, p, w)
    const base = i === 0 ? 0.06 : w.bottom
    const height = w.top - base
    const brick = b.seed % 4 === 0
    f.box(drain, base, -0.122, 0.138, height, 0.167, brick ? iron : steel, finish.pipe)
    f.box(stack, base, -0.103, 0.213, height, 0.203, ivory, finish.pipe)
    f.box(center, w.top - 0.174, -0.042, w.depth, 0.18, 0.22, ivory, finish.cement)
    if (!trim) continue
    f.box(stack + 0.201, base, -0.086, 0.093, height, 0.125, iron, finish.pipe)
    const back = new Frame(g, 2, w.z + w.depth / 2)
    const x = -w.x + side * w.width * 0.369
    back.box(x, base, -0.116, 0.237, height, 0.238, steel, finish.pipe)
    back.box(-w.x, w.top - 0.193, -0.039, w.width + 0.143, 0.196, 0.228, ivory, finish.cement)
    if (i === 0) {
      const span = Math.min(5, w.depth * 0.47)
      f.box(center, 4.84, -0.134, span + 0.24, 1.72, 0.229, iron, metal)
      label(f, residenceName(b), center, 4.931, -0.296, span, 1.52)
      for (const s of [-1, 1]) f.box(center + s * span * 0.34, 6.493, -0.235, 0.07, 0.185, 0.46, steel, metal)
      f.box(center, 6.53, -0.423, span * 0.73, 0.086, 0.113, 0xffd990, light)
    }
    for (let l = w.first; l < w.last; l++) {
      const y = p.levels[l]
      const u = center + side * w.depth * 0.218
      if (brick && l > 1 && l % 2 === 0) {
        // A narrow projecting bay breaks the long masonry end.
        f.box(u, y + 0.637, -0.076, 1.973, 1.793, 0.289, ivory, finish.stucco)
        f.panel(
          u,
          y + 0.74,
          -0.229,
          1.706,
          1.537,
          (l + b.paint) % 4 === 0 ? 0xe7bf78 : 0x467384,
          finish.window,
        )
        f.box(u, y + 0.582, -0.151, 2.094, 0.159, 0.607, steel, finish.cement)
      }
      if ((l + b.paint) % 3 === 0) {
        const backRun = -w.x - side * w.width * 0.119
        back.box(backRun, y - 0.116, -0.217, w.width * 0.546, 0.18, 0.481, ivory, finish.stucco)
        back.box(backRun, y + 0.047, -0.209, w.width * 0.523, 0.207, 0.402, 0x60636a, finish.louvers)
      }
    }
  }
}

function controls(f: Frame, x: number) {
  f.box(x, 0.35, -0.089, 1.38, 1.452, 0.271, 0x5c6358, finish.panel)
  f.box(x, 1.76, -0.111, 1.503, 0.073, 0.399, iron, metal)
  for (const s of [-1, 1]) {
    const u = x + s * 0.332
    f.box(u, 0.426, -0.228, 0.609, 1.298, 0.089, steel, metal)
    f.panel(u, 0.57, -0.281, 0.449, 0.306, iron, finish.vent)
    f.box(u, 1.126, -0.284, 0.438, 0.401, 0.123, ivory, finish.panel)
    f.panel(u, 1.242, -0.35, 0.312, 0.177, iron, finish.window)
    f.box(u, 0.014, -0.102, 0.077, 0.382, 0.083, steel, finish.pipe)
    f.box(u, 1.824, -0.059, 0.061, 2.694, 0.067, steel, finish.pipe)
  }
}

// Less visible alley walls carry services and ladders rather than
// repeating the apartment windows on every side.
export function utilityHardware(g: Geometry, b: Lot, p: Residence, low: number, high: number) {
  for (const [i, w] of p.wings.entries()) {
    if (w.bottom > high + 5 || w.top < low) continue
    const { f, center, drain, stack } = flank(g, b, p, w)
    const axis = center - p.side * w.depth * 0.199
    const ladders = b.seed % 3 !== 1
    if (i === 0 && low < 4.49) {
      controls(f, drain - p.side * 1.37)
      if (b.seed % 3 === 2) {
        const x = axis + p.side * 0.182
        f.box(x, 0, -0.058, 1.432, 2.612, 0.212, steel, metal)
        f.panel(x, 0.077, -0.174, 1.261, 2.446, iron, finish.louvers)
        f.box(x, 2.62, -0.21, 1.703, 0.116, 0.68, 0x996346, finish.sheet)
        f.box(x, 1.1, -0.212, 1.17, 0.083, 0.109, steel, metal)
      } else if (b.seed % 5 === 0) {
        f.panel(axis, 0.427, -0.029, w.depth * 0.328, 2.74, 0x365363, finish.mural)
      }
      if (b.seed % 2 === 0)
        vine(f, [stack - 0.12, 0.016, -0.247], [stack + 0.28, 3.675, -0.189], 0.483, 0x4c7b35, 1)
    }
    for (let l = w.first; l < w.last; l++) {
      const y = p.levels[l],
        h = p.levels[l + 1] - y
      if (y + h < low || y > high) continue
      for (const u of [drain, stack]) {
        f.box(u, y + 0.209, -0.108, u === stack ? 0.301 : 0.215, 0.106, 0.26, iron, metal)
        f.box(u, y + h - 0.313, -0.12, 0.268, 0.098, 0.247, steel, metal)
      }
      if (ladders) {
        const u = axis + p.side * w.depth * 0.083
        for (const s of [-1, 1]) {
          f.box(u + s * 0.316, y, -0.276, 0.062, h, 0.073, iron, metal)
          f.box(u + s * 0.316, y + 0.831, -0.117, 0.073, 0.069, 0.313, steel, metal)
        }
        const count = Math.ceil(h / 0.374)
        for (let j = 0; j < count; j++)
          f.box(
            u,
            y + ((j + 0.5) * h) / count,
            -0.267,
            0.627,
            0.042,
            0.058,
            j % 4 === 0 ? brass : steel,
            metal,
          )
      }
      if ((l + b.paint) % 2 === 1) {
        const u = stack + p.side * 0.932
        f.box(u, y + 0.533, -0.21, 0.866, 0.58, 0.427, ivory, finish.panel)
        f.panel(u, y + 0.591, -0.434, 0.738, 0.448, iron, finish.vent)
        f.box(u - p.side * 0.622, y + 0.776, -0.132, 0.416, 0.097, 0.143, steel, finish.pipe)
        f.box(u, y + 0.458, -0.175, 1.019, 0.078, 0.588, steel, metal)
      }
      if (b.seed % 4 === 0 && l > 1 && l % 2 === 0) {
        const u = center + p.side * w.depth * 0.218
        f.box(u, y + 0.67, -0.272, 0.065, 1.659, 0.137, iron, metal)
        f.box(u, y + 1.873, -0.264, 1.75, 0.061, 0.156, iron, metal)
        f.box(u, y + 2.423, -0.176, 2.143, 0.095, 0.688, 0x9c6341, finish.sheet)
      }
    }
  }
}
