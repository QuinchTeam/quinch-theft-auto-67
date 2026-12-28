import { hillsideHomes, type HillsideHome } from "../../../../../shared/baguio/homes.js"
import { worldPoint } from "../../../../../shared/plots.js"
import { elevation } from "../../../../../shared/terrain.js"
import {
  Frame,
  concrete,
  light,
  masonry,
  metal,
  planks,
  sawali,
  tile,
} from "../../../rendering/frame.js"
import type { Detail } from "../../../rendering/lod.js"
import { beam, brass, cream, iron, planter, roof, roses, site } from "../../props/fixtures.js"
import { gallery } from "../../buildings/baguio/galleries.js"
import { WindowWall, roomPane } from "../../buildings/baguio/windows.js"

const chalk = 0xf7e5c2
const timber = 0x613d30
const zinc = 0x89a3a1

// A stepped masonry undercroft takes up the fall on the valley side.
// Measure the actual soil at each corner to seat the buttresses.
function foundation(f: Frame, b: HillsideHome, detail: Detail) {
  let low = -0.46
  for (const u of [-1, 0, 1]) {
    const x = (b.width / 2 - 0.21) * u
    for (const v of [-1, 0, 1]) {
      const z = (b.depth / 2 - 0.18) * v
      const p = worldPoint(b, x, z)
      const base = Math.min(-0.24, elevation(p.x, p.z) - b.y - 0.84)
      low = Math.min(low, base)
      if (!detail || base > -1.7) continue
      f.box(x, base, z, 0.96, 0.32 - base, 0.92, 0x918880, concrete)
      if (detail === 2) {
        f.box(x, base, z, 1.22, 1.13, 1.16, 0x756555, masonry)
        f.box(x, -0.7, z, 1.11, 0.78, 1.07, 0xb9ac94, masonry)
      }
    }
  }
  f.box(0, low - 0.9, 0, b.width - 0.14, 1.23 - low, b.depth - 0.14, 0x72665a, masonry)
  f.box(0, 0.15, 0, b.width + 0.32, 0.21, b.depth + 0.34, 0xc7ab86, concrete)
}

function eaves(f: Frame, b: HillsideHome, detail: Detail) {
  const { width: w, depth: d, pitch, h, seed } = b
  const rise = d * 0.5 * pitch
  const gable = h + rise
  const overhang = seed % 2 ? 0.73 : 0.54
  const half = d / 2 + overhang
  const y = h - pitch * overhang
  roof(f, 0, y, 0, w + 1.16, d + overhang * 2, gable - y, b.roof, seed % 4 === 0 ? tile : metal)
  if (seed % 3 !== 0) {
    const x = (seed % 2 ? -1 : 1) * w * 0.286
    f.box(x, gable - 1.84, 1.1, 0.95, 2.65, 0.76, 0x994d3b, masonry)
    f.box(x, gable + 0.76, 1.1, 1.12, 0.19, 0.91, cream, concrete)
    if (detail === 2) {
      for (const side of [-1, 1]) f.box(x + side * 0.36, gable + 0.93, 1.1, 0.13, 0.37, 0.59, timber)
      f.box(x, gable + 1.23, 1.1, 1.21, 0.13, 0.97, iron, metal)
    }
  }
  if (!detail) return
  for (const s of [-1, 1]) {
    const face = new Frame(f.g, s, w / 2 + 0.61)
    face.face(
      [
        [-half, y, 0],
        [half, y, 0],
        [0, gable, 0],
      ],
      [0, 0, -1],
      b.paint,
      planks,
    )
    for (const v of [-1, 1]) {
      face.beam([0, gable + 0.02, -0.06], [half * v, y, -0.06], 0.12, b.roof)
      if (detail === 2) face.beam([v * d * 0.27, h - 0.05, -0.1], [0, h + rise * 0.67, -0.1], 0.075, timber)
    }
    face.box(0, y, -0.048, 0.145, gable - y, 0.17, timber)
    face.box(0, y + 0.056, -0.072, 2 * half, 0.16, 0.15, chalk)
    f.box(0, y - 0.21, s * half, w + 1.23, 0.16, 0.23, zinc, metal)
    if (detail === 2) {
      for (let x = -w * 0.5 - 0.42; x < w * 0.5 + 0.53; x += 0.71)
        f.beam([x, gable + 0.017, 0], [x, y + 0.012, s * half], 0.034, b.roof)
      const x = s * (w * 0.5 - 0.26)
      f.box(x, -0.28, s * (d * 0.5 + 0.18), 0.16, y - 0.25, 0.16, zinc, metal)
      f.beam([x, y - 0.55, s * (d / 2 + 0.18)], [x, y - 0.14, s * half], 0.094, zinc)
    }
  }
}

function facade(f: Frame, b: HillsideHome, side: number, detail: Detail) {
  const street = side === 0,
    end = side % 2 === 1
  const w = end ? b.depth : b.width
  const n = end ? 2 : 3
  const close = detail === 2
  const trim = b.seed % 2 ? b.roof : timber
  const windows = new WindowWall(f, detail, b.seed + side * 9)
  for (let i = 0; i < b.floors; i++) {
    const y = 0.33 + i * 3.25
    const balcony = street && i === 1
    if (detail && i) f.box(0, y - 0.2, -0.05, w, 0.22, 0.25, trim)
    for (let j = 0; j < n; j++) {
      const x = w * ((j + 0.5) / n - 0.5) * 0.93
      if (street && !i && j === 1) {
        f.panel(0, -0.01, -0.1, 1.64, 2.76, trim)
        if (!detail) continue
        f.box(0, 0.13, -0.165, 1.36, 2.49, 0.108, 0xa0673a, planks)
        roomPane(f, 0, 1.37, -0.229, 1.05, 1.04, b.seed, 0x375054)
        f.box(0, 1.88, -0.25, 1.1, 0.09, 0.05, cream)
        if (close) f.oval([0.51, 1.23, -0.29], [0.11, 0.11, 0.09], brass, 8)
        continue
      }
      const french = balcony && j === 1
      const width = Math.min(w / n - 1.35, (b.seed + j) % 3 === 0 ? 2.09 : 2.64)
      const height = french ? 2.47 : 1.58
      const sill = y + (french ? 0.04 : 0.77)
      if (!detail) {
        roomPane(f, x, sill, -0.062, width, height, j + b.seed, 0x37545a)
        continue
      }
      windows.pane(x, sill, width, height, trim, !i || french ? "home" : "upper")
      if (!close) continue
      if (end || i > 0 || balcony) continue
      for (const s of [-1, 1]) {
        const u = x + s * (width * 0.5 + 0.25)
        f.box(u, sill, -0.1, 0.43, height, 0.108, trim, planks)
        for (let k = 0; k < 3; k++) f.box(u, sill + k * 0.56 + 0.19, -0.17, 0.36, 0.082, 0.051, timber)
      }
      if (street && j === 0) planter(f, x, 0.38, -0.52, 2.46, roses[b.seed % roses.length])
    }
  }
  if (street) gallery(f, b, detail)
  if (!detail) return
  windows.finish(w, 0.29, b.h, b.paint, b.seed % 3 ? planks : sawali)
  for (const s of [-1, 1]) {
    f.box(s * (w * 0.5 - 0.13), 0.21, -0.042, 0.196, b.h - 0.33, 0.235, trim)
    if (close && end)
      f.beam([s * 1.87, b.h - 0.17, -0.14], [s * (w / 2 - 0.15), b.h - 2.88, -0.14], 0.083, beam)
  }
  if (!street) return
  f.box(0, -0.14, -0.79, 3.81, 0.32, 1.67, 0xc1aa8c, concrete)
  for (let i = 0; i < 4; i++) f.box(0, -0.12, -2 - i * 0.77, 1.97, 0.165, 0.68, 0x92887b, concrete)
  if (close) {
    f.box(-1.19, 1.99, -0.23, 0.26, 0.63, 0.33, iron, metal)
    f.box(-1.19, 2.06, -0.25, 0.31, 0.44, 0.34, 0xffc668, light)
  }
}

function cottage(f: Frame, b: HillsideHome, detail: Detail) {
  foundation(f, b, detail)
  const { width: w, depth: d, h } = b
  if (!detail) f.box(0, 0.29, 0, w, h - 0.29, d, b.paint, b.seed % 3 ? planks : sawali)
  else f.box(0, h - 0.12, 0, w, 0.12, d, timber)
  eaves(f, b, detail)
  for (let wall = 0; wall < 4; wall++) facade(new Frame(f.g, wall, (wall % 2 ? w : d) / 2), b, wall, detail)
}

export function cottageFeatures() {
  return hillsideHomes.map((b) => site(b, (f, detail) => cottage(f, b, detail)))
}
