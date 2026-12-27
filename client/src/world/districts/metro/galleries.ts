import type { Lot } from "../../../../../shared/metro/blocks.js"
import { door, lobby } from "../../../../../shared/metro/interiors.js"
import {
  lane,
  railHeight,
  residence,
  run,
  type Residence,
  type Wing,
} from "../../../../../shared/metro/residences.js"
import { Frame, light, metal } from "../../../rendering/frame.js"
import type { Geometry, XYZ } from "../../../rendering/geometry.js"
import { fan, shrub } from "../../vegetation/foliage.js"
import { palette, suites } from "./condos.js"
import { finish } from "./material.js"
import { label } from "./signs.js"
import { roofDeck } from "./terraces.js"
import { utilityHardware } from "./services.js"

const dark = 0x34424a,
  aluminum = 0xa9b2af,
  ivory = 0xefe6ce,
  yellow = 0xffad40
const rod = (f: Frame, a: XYZ, b: XYZ, r: number, tint: number) =>
  f.g.tube(f.at(...a), f.at(...b), r, r, tint, 5, finish.pipe, finish.pipe)

export function plaque(f: Frame, number: number, x: number, y: number, z: number, size = 0.25) {
  const text = String(number)
  const w = size * 0.7
  f.box(x, y - 0.04, z, w * text.length + 0.08, size + 0.08, 0.039, aluminum, finish.frame)
  for (let i = 0; i < text.length; i++)
    label(f, text[i], x + (i + 0.5 - text.length / 2) * w, y, z - 0.023, w + 0.001, size)
}

// The collision slope passes through the centre of each tread. Nosing,
// riser and outer handrail all use the same two landing heights.
function flight(f: Frame, x: number, z: number, base: number, top: number, s: number, outer: number) {
  const count = Math.ceil((top - base) / 0.183)
  const going = run / count,
    rise = (top - base) / count
  const left = x - lane / 2,
    right = x + lane / 2
  for (let j = 0; j < count; j++) {
    const y = base + (j + 0.5) * rise
    const a = z + s * j * going,
      c = a + s * going
    const step = (start: number, end: number, height: number, tint: number) =>
      f.face(
        [
          [left, height, start],
          [right, height, start],
          [right, height, end],
          [left, height, end],
        ],
        [0, 1, 0],
        tint,
        finish.cement,
      )
    step(a, c, y, 0xb0a699)
    step(a, a + 0.045 * s, y + 0.004, j % 4 === 0 ? yellow : ivory)
    f.face(
      [
        [left, y, a],
        [right, y, a],
        [right, y - rise, a],
        [left, y - rise, a],
      ],
      [0, 0, -s],
      0x5a6063,
      finish.cement,
    )
  }
  const u = x + outer * (lane / 2 - 0.232)
  for (const h of [0.55, 0.99]) {
    rod(f, [u, base + h, z], [u, top + h, z + run * s], h > 0.8 ? 0.047 : 0.025, h > 0.8 ? yellow : dark)
  }
  for (const t of [0.02, 0.33, 0.66, 0.98]) {
    const level = base + (top - base) * t
    const v = z + s * run * t
    f.box(u, level - 0.076, v, 0.056, 1.08, 0.056, dark, metal)
  }
}

function stairs(f: Frame, b: Lot, p: Residence, i: number) {
  const y = p.levels[i],
    bottom = p.levels[i - 1],
    mid = (y + bottom) / 2
  const { side, well, up, down, start, turn, end } = p
  flight(f, up, start, bottom, mid, 1, side)
  flight(f, down, turn, mid, y, -1, -side)
  f.box(well, mid + 2.29, end - 0.07, 1.79, 0.14, 0.16, 0xffe7a8, light)
  label(f, "EXIT", well, mid + 1.51, end - 0.023, 1.51, 0.55)
  f.box(well, mid + 1.46, end + 0.008, 1.62, 0.65, 0.054, dark, metal)
  for (const s of [-1, 1]) {
    f.box(well + s * 1.42, mid - 0.045, end - 0.033, 0.078, 2.32, 0.091, aluminum, finish.pipe)
    f.box(well + s * 1.42, mid + 0.64, end - 0.045, 0.116, 0.096, 0.13, dark, metal)
  }
  f.box(well, mid + 0.76, end - 0.119, 2.8, 0.1, 0.1, yellow, finish.pipe)
  // A flight terminates at the blue plate. The lit return starts beside it.
  plaque(f, i + 1, well, y + 1.3, start - 0.068, 0.35)
  f.box(well, y - 0.08, start - 0.029, 0.17, 1.26, 0.074, yellow, finish.stucco)
  if (i === p.levels.length - 1) {
    label(f, "ROOF DECK", up, y + 0.34, start - 0.12, 1.58, 0.59)
    return
  }
  const column = new Frame(f.g, side === 1 ? 1 : 3)
  const signU = (side * (turn + end)) / 2
  column.box(signU, mid + 0.52, -b.width / 2, 1.64, 0.37, 0.091, 0x445365, finish.louvers)
}

function shutters(f: Frame, b: Lot, wing: Wing, i: number) {
  const y = residence(b).levels[i]
  const { awning, core } = palette(b)
  const face = new Frame(f.g, 0, -residence(b).start)
  for (const suite of suites(b, wing, i)) {
    const { window: x, width: w, door: d, s, index } = suite
    const seed = (b.seed + index * 23 + i * 13) % 41
    const surround = seed % 3 === 0 ? dark : ivory
    // Set the glass and the wooden entry leaves behind the reveal. Covers,
    // louvres and sockets differ even in neighbouring units.
    for (const side of [-1, 1]) {
      face.box(d + side * 0.539, y, -0.104, 0.079, 2.28, 0.181, core, finish.stucco)
      face.box(x + (side * (w + 0.064)) / 2, y + 0.767, -0.115, 0.084, 1.47, 0.22, surround, finish.frame)
    }
    face.box(d, y + 2.18, -0.116, 1.16, 0.12, 0.22, surround, finish.frame)
    face.box(d, y + 0.006, -0.176, 1.12, 0.048, 0.36, aluminum, finish.stone)
    face.box(d + s * 0.345, y + 0.89, -0.105, 0.066, 0.29, 0.145, aluminum, metal)
    face.panel(d, y + 0.39, -0.037, 0.715, 0.31, dark, finish.vent)
    plaque(face, (i + 1) * 100 + index + 1, d, y + 1.66, -0.056, 0.177)
    face.box(x, y + 0.716, -0.16, w + 0.31, 0.109, 0.37, 0xd5cec3, finish.cement)
    face.box(x, y + 2.19, -0.107, w + 0.168, 0.119, 0.237, surround, finish.frame)
    face.box(x, y + 0.811, -0.091, 0.048, 1.39, 0.106, surround, finish.frame)
    face.box(x, y + 1.9, -0.105, w, 0.052, 0.12, surround, finish.frame)
    if (seed % 5 === 2) {
      for (let j = 0; j < 6; j++)
        face.box(x, y + 1.23 + j * 0.157, -0.101, w, 0.054, 0.18, aluminum, finish.louvers)
    } else if (seed % 4 === 1) {
      face.panel(
        x + s * w * 0.34,
        y + 0.85,
        -0.049,
        0.305 * w,
        1.29,
        seed % 2 ? awning : 0xc8c197,
        finish.boards,
      )
    }
    if (seed % 7 === 0) {
      face.box(x, y + 0.51, -0.242, w * 0.71, 0.25, 0.36, core, finish.bricks)
      for (const a of [-1, 1])
        fan(face, [x + a * w * 0.16, y + 0.76, -0.283], [0.25, 0.43, 0.28], 0x7a9f58, 1, a)
    } else if (seed % 3 === 0) {
      face.box(x - s * (w / 2 - 0.44), y + 0.18, -0.197, 0.776, 0.504, 0.382, ivory, finish.panel)
      face.panel(x - s * (w / 2 - 0.44), y + 0.242, -0.392, 0.646, 0.356, 0x536064, finish.vent)
      face.box(x - s * (w / 2 - 0.44), y + 0.09, -0.19, 0.72, 0.09, 0.34, aluminum, metal)
    }
    face.box(x, y + 2.43, -0.31, w + 0.24, 0.094, 0.61, awning, finish.sheet)
    face.box(d, y + 2.55, -0.174, 0.59, 0.07, 0.25, 0xffebb9, light)
    if (index > 0) {
      const u = suite.x - suite.size / 2
      face.box(u, y, -0.09, 0.089, 2.94, 0.12, 0x7b878e, finish.pipe)
      for (const h of [0.63, 2.23]) face.box(u, y + h, -0.109, 0.125, 0.078, 0.154, dark, finish.frame)
    }
  }
}

function balusters(f: Frame, b: Lot, p: Residence, i: number) {
  const y = p.levels[i],
    depth = p.front + 0.056
  const w = b.width
  f.box(0, y + railHeight - 0.038, depth, w, 0.067, 0.117, dark, metal)
  f.box(0, y + 0.038, depth, w, 0.116, 0.165, 0x68625c, finish.cement)
  const n = Math.ceil(w / 1.27)
  for (let j = 0; j <= n; j++) {
    const x = (j / n - 0.5) * (w - 0.06)
    f.box(x, y, depth, 0.049, railHeight, 0.076, aluminum, finish.frame)
  }
  for (const s of [-1, 1]) {
    const edge = s * (w / 2 - 0.12)
    f.box(edge, y + railHeight, depth + p.galleryDepth / 2, 0.125, 0.052, p.galleryDepth, dark, finish.frame)
  }
  if (i % 4 === b.paint % 4) {
    const x = -p.side * (w / 2 - 1.89)
    f.box(x, y + 0.43, depth - 0.26, 2.47, 0.51, 0.45, 0xba6249, finish.stucco)
    for (let j = -1; j <= 1; j++)
      shrub(f, [x + 0.74 * j, y + 0.99, depth - 0.26], [0.42, 0.29, 0.34], j ? 0x58804a : 0x63964a, 1)
  }
}

function terrace(f: Frame, b: Lot, p: Residence) {
  roofDeck(f, b, p, true)
  const y = b.height
  const { side, well, end } = p
  const top = p.wings.at(-1)!
  for (const a of p.fixtures) {
    const { x, z, width: w, depth: d } = a
    if (a.kind === "planter") {
      f.box(x, y, z, w, 0.72, d, 0xc07858, finish.bricks)
      f.box(x, y + 0.72, z, w + 0.12, 0.076, d + 0.12, ivory, finish.stone)
      for (let i = -1; i <= 1; i++)
        shrub(f, [x, y + 0.896, z + i * d * 0.29], [0.44, 0.59, 0.64], 0x5e893e, 2, 0xe98e53)
    } else if (a.kind === "bench") {
      for (const s of [-1, 1]) f.box(x, y, z + s * 0.65, w, 0.44, 0.145, dark, metal)
      for (let j = -1; j <= 1; j++)
        f.box(x + j * 0.206, y + 0.437, z, 0.172, 0.116, d, 0xaf7243, finish.boards)
      f.box(x - side * 0.29, y + 0.55, z, 0.084, 0.25, d, 0xac784b, finish.boards)
    } else {
      f.box(x, y + 0.02, z, w, 0.176, d, dark, finish.stone)
      f.box(x, y + 0.202, z, w, 0.94, d, 0x888e92, finish.vent)
      for (const sign of [-1, 1]) {
        f.g.tube(
          [x + sign * 0.41, y + 1.145, z],
          [x + sign * 0.41, y + 1.325, z],
          0.39,
          0.34,
          0x32383e,
          12,
          finish.pipe,
          finish.pipe,
        )
        f.oval([x + sign * 0.41, y + 1.32, z], [0.316, 0.043, 0.316], aluminum, 8, finish.vent)
        rod(f, [x + sign * 0.4, y + 0.813, z - 0.54], [x + sign * 0.4, y + 0.813, z - 0.9], 0.065, aluminum)
        rod(f, [x + sign * 0.4, y + 0.814, z - 0.9], [x + sign * 0.4, y, z - 0.9], 0.065, aluminum)
      }
    }
  }
  for (const sign of [-1, 1]) {
    f.box(
      top.x + sign * (top.width / 2 - 0.073),
      y + railHeight,
      top.z,
      0.184,
      0.072,
      top.depth,
      ivory,
      finish.cement,
    )
  }
  const u = well + side * 0.28
  const z = end + Math.min(1.52, (-p.front - end) / 2)
  for (const h of [2.74, 3.29, 3.91])
    f.g.tube(
      [well, y + h, z],
      [well, y + h + 0.073, z],
      1.212,
      1.212,
      aluminum,
      10,
      finish.frame,
      finish.frame,
    )
  f.g.tube([well, y + 4.29, z], [well, y + 4.51, z], 0.41, 0.41, aluminum, 8, finish.vent, finish.vent)
  const v = end - 0.12
  for (const s of [-1, 1]) rod(f, [u + s * 0.331, y, v], [u + s * 0.331, y + 2.92, v], 0.043, aluminum)
  for (let i = 0; i < 9; i++) f.box(u, y + 0.31 * i + 0.17, v, 0.686, 0.048, 0.069, 0xffbc53, finish.frame)
  label(f, "ROOF DECK", well - side * 1.07, y + 1.41, end - 0.036, 1.11, 0.47)
  const pole = well - side * 1.46
  rod(f, [pole, y + 2.35, z], [pole, y + 6.04, z], 0.043, dark)
  for (let j = 0; j < 5; j++)
    f.box(pole, y + 5.1 + 0.178 * j, z, 1.22 - 0.185 * j, 0.048, 0.05, aluminum, metal)
}

function vestibule(f: Frame, b: Lot, p: Residence) {
  // The sliding leaves park beside the opening. Keep the middle completely
  // clear even in the narrowest reception hall.
  const gap = door(p.hall)
  const w = Math.min(gap / 2, (p.hall.width - gap) / 2 - 0.17)
  const v = p.start
  const { pane, awning } = palette(b)
  for (const s of [-1, 1]) {
    const u = s * (gap / 2 + 0.086 + w / 2)
    f.panel(u, 0.07, v - 0.076, w, 2.541, pane, finish.display)
    for (const edge of [-1, 1])
      f.box(u + (edge * w) / 2, 0.049, v - 0.078, 0.071, 2.581, 0.069, aluminum, metal)
    for (const y of [0.048, 2.551]) f.box(u, y, v - 0.091, w, 0.081, 0.079, aluminum, metal)
    f.panel(u, 1.214, v - 0.087, w - 0.06, 0.131, awning, finish.frame)
    f.box(u - s * (w / 2 - 0.113), 0.907, v - 0.158, 0.056, 0.739, 0.074, ivory, metal)
  }
  f.box(0, 2.646, v - 0.083, gap + 2 * w + 0.27, 0.101, 0.162, dark, metal)
  f.box(0, 2.63, v - 0.122, gap * 0.52, 0.031, 0.058, ivory, light)
  f.box(0, 0.019, v - 0.492, gap * 0.88, 0.014, 0.96, dark, finish.vent)
  // Individual mail slots and the intercom sit under the street number.
  f.box(-p.well, 0.648, v - 0.066, 2.166, 0.899, 0.168, dark, metal)
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 5; col++) {
      const x = -p.well + (col - 2) * 0.412,
        y = 0.689 + 0.21 * row
      f.panel(x, y, v - 0.156, 0.392, 0.186, (row + col + b.id) % 7 ? aluminum : ivory, metal)
      f.panel(x, y + 0.115, v - 0.161, 0.311, 0.036, dark, finish.frame)
    }
  const x = -p.well + p.side * 1.334
  f.box(x, 1.073, v - 0.064, 0.28, 0.58, 0.152, aluminum, metal)
  f.panel(x, 1.124, v - 0.149, 0.211, 0.31, dark, finish.vent)
  f.panel(x, 1.471, v - 0.149, 0.213, 0.121, 0x6febbd, light)
}

export function galleryCloseup(g: Geometry, b: Lot, low: number, high: number) {
  const f = new Frame(g)
  const p = residence(b)
  utilityHardware(g, b, p, low, high)
  if (low < lobby) {
    vestibule(f, b, p)
    f.box(0, 0.002, p.front + p.galleryDepth / 2, b.width, 0.026, p.galleryDepth, 0xa7a393, finish.tiles)
    for (const s of [-1, 1]) {
      f.box(
        p.up + s * 0.68,
        0.029,
        p.front + p.galleryDepth / 2,
        0.11,
        0.016,
        p.galleryDepth,
        yellow,
        finish.lane,
      )
      f.box(
        p.up + s * 0.68,
        2.99,
        p.front + p.galleryDepth / 2,
        0.069,
        0.086,
        p.galleryDepth,
        aluminum,
        metal,
      )
    }
    f.box(p.up, 3.05, p.front + p.galleryDepth / 2, 0.11, 0.07, 2.38, ivory, light)
    plaque(f, b.id + 1, -p.well, 1.67, p.start - 0.052, 0.37)
  }
  for (let i = 1; i < p.levels.length; i++) {
    const y = p.levels[i]
    if (y + 3.55 < low || p.levels[i - 1] > high) continue
    stairs(f, b, p, i)
    balusters(f, b, p, i)
    const wing = p.wings.find((w) => w.first <= i && w.last > i)
    if (wing) shutters(f, b, wing, i)
  }
  if (high > b.height - 1 && low < b.height + 7) terrace(f, b, p)
}
