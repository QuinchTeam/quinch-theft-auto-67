import type { Lot } from "../../../../../shared/metro/blocks.js"
import { door } from "../../../../../shared/metro/interiors.js"
import { Frame, light } from "../../../rendering/frame.js"
import { vine } from "../../vegetation/foliage.js"
import { dark, fin, porcelain } from "./cladding.js"
import { glazing, patterns } from "./fenestration.js"
import { finish } from "./material.js"
import { label } from "./signs.js"
import { sill } from "./windows.js"

const roofs = [0xa44d35, 0x547971, 0xa86a3a, 0x6a737c]
const slats = [0x784c37, 0x415355, 0x6d7665, 0x724746]

function entrance(b: Lot) {
  const side = b.seed % 2 === 0 ? -1 : 1
  const width = Math.min(1.79, b.width * 0.237)
  const left = b.width * 0.5 - width - 0.682
  const hinge = side * (left + width * 0.5)
  return { width, hinge, side, window: -side * (width * 0.5 + 0.067), span: b.width - width - 1.52 }
}

// Older homes are asymmetric. A single leaf or pair of timber gates
// sits next to a screened living room under a bent sheet of galvanized iron.
export function porch(f: Frame, b: Lot, d: 1 | 2) {
  const { width, hinge, window, span } = entrance(b)
  const roof = roofs[b.paint % 4]
  const timber = slats[b.seed % 4]
  const leave = b.open ? 0 : hinge
  const extent = b.open ? door(b) : width
  if (!b.open) {
    f.panel(hinge, 0.069, -0.035, width, 2.467, timber, finish.boards)
    for (const side of [-1, 1]) fin(f, hinge + side * width * 0.5, 0, 0.119, 2.664, 0.125, dark)
    f.panel(hinge, 1.567, -0.055, width - 0.288, 0.692, 0x486271, finish.window)
    f.panel(hinge, 2.56, -0.041, width, 0.323, dark, finish.louvers)
    const front = new Frame(f.g, 0, b.depth / 2 + 0.028)
    glazing(front, window, 0.667, span, 2.365, porcelain, b.seed % 2 ? patterns.shutters : patterns.home)
    f.panel(window, 0.726, -0.059, span, 0.095, dark, finish.frame)
    f.panel(window, 2.881, -0.072, span, 0.097, dark, finish.frame)
  }
  const short = b.seed % 3 === 0
  const z = short ? 0.79 : 1.23
  const wide = short ? Math.min(b.width - 0.32, extent + 0.779) : b.width - 0.389
  const x = short ? leave : 0
  const left = x - wide * 0.5,
    right = x + wide * 0.5
  f.face(
    [
      [left, 3.684, 0],
      [right, 3.684, 0],
      [right, 3.141, -z],
      [left, 3.141, -z],
    ],
    [0, 0.917, -0.399],
    roof,
    finish.sheet,
  )
  f.panel(x, 3.037, -z, wide, 0.116, roof, finish.frame)
  if (b.open) {
    const plaque = Math.min(b.width * 0.45, 3.418)
    f.box(0, 3.698, -0.137, plaque + 0.158, 0.643, 0.28, timber, finish.boards)
    label(f, b.label, 0, 3.738, -0.281, plaque, 0.55)
  }
  if (d === 1) return
  for (const s of [-1, 1]) {
    const u = x + s * (wide / 2 - 0.157)
    f.g.tube(f.at(u, 2.64, 0), f.at(u, 3.097, -z + 0.02), 0.037, 0.037, dark, 4, finish.frame, finish.frame)
    f.box(u, 3.055, -z * 0.5, 0.075, 0.082, z, dark, finish.frame)
  }
  // Bare bulb with a little enamel shade above the gate.
  f.box(leave, 3.085, -0.312, 0.312, 0.129, 0.378, dark, finish.frame)
  f.box(leave, 3.016, -0.313, 0.163, 0.072, 0.157, 0xffd996, light)
}

export function closePorch(f: Frame, b: Lot) {
  const { width, hinge, side, window, span } = entrance(b)
  if (!b.open) {
    const end = hinge - side * (width / 2 - 0.212)
    f.box(end, 0.897, -0.11, 0.079, 0.348, 0.136, 0xb88e52, finish.frame)
    for (const y of [0.306, 0.576, 1.542, 2.238])
      f.box(hinge, y, -0.067, width - 0.152, 0.082, 0.083, 0x926e50, finish.boards)
    if (width > 1.54) fin(f, hinge, 0.058, 0.046, 2.484, 0.116, dark)
    sill(f, window, 0.697, span + 0.057, 0.138, 0.229, porcelain, finish.cement)
    sill(f, window, 2.859, span + 0.136, 0.116, 0.287, porcelain, finish.cement)
    const divisions = Math.ceil(span / 0.297)
    for (let i = 0; i <= divisions; i++)
      fin(f, window + (i / divisions - 0.5) * span, 0.838, 0.026, 2.01, 0.101, dark)
    for (const y of [1.229, 2.389]) f.panel(window, y, -0.103, span, 0.041, dark, finish.frame)
  }
  if (b.seed % 3 === 1) {
    const x = -side * (b.width * 0.5 - 0.662)
    f.box(x, 2.738, -0.702, 0.022, 0.486, 0.022, dark, finish.frame)
    f.box(x, 2.579, -0.702, 0.316, 0.19, 0.297, 0x9d5434, finish.stucco)
    vine(f, [x, 2.73, -0.77], [x - side * 0.23, 1.785, -0.803], 0.201, 0x567b42, 1)
  }
}
