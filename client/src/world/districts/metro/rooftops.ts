import type { Lot } from "../../../../../shared/metro/blocks.js"
import { Frame, light } from "../../../rendering/frame.js"
import { Geometry } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { alloy, dark, porcelain } from "./cladding.js"
import { finish } from "./material.js"
import { label, lights } from "./signs.js"

const faded = 0x697a80,
  orange = 0xe89f40

function condenser(f: Frame, x: number, h: number, z: number, wide: boolean, close: boolean) {
  const count = wide ? 2 : 1
  const w = 1.57 * count
  if (!close) {
    f.box(x, h, z, w, 1.126, 1.58, 0x90989a, finish.vent)
    return
  }
  for (const s of [-1, 1]) {
    f.box(x, h, z + s * 0.526, w + 0.18, 0.136, 0.108, dark, finish.frame)
    f.panel(x, h + 0.259, z + s * 0.8, w - 0.2, 0.72, dark, finish.louvers)
  }
  f.box(x, h + 0.128, z, w, 0.118, 1.63, alloy, finish.frame)
  f.box(x, h + 0.991, z, w, 0.154, 1.63, 0xc1c5bb, finish.frame)
  for (let i = 0; i <= count; i++)
    f.box(x - w / 2 + i * 1.57, h + 0.246, z, 0.13, 0.752, 1.6, alloy, finish.frame)
  for (let i = 0; i < count; i++) {
    const u = x - w / 2 + 0.785 + i * 1.57
    const axis = f.point(u, h + 1.177, z, dark, 0, 1, 0, finish.frame)
    for (let j = 0; j <= 14; j++) {
      const a = (j * Math.PI) / 7
      const v = f.point(
        u + Math.cos(a) * 0.56,
        h + 1.163,
        z + Math.sin(a) * 0.56,
        j % 2 ? dark : faded,
        0,
        1,
        0,
        finish.frame,
      )
      if (j) f.g.indices.push(axis, v - 1, v)
    }
    for (let j = -3; j <= 3; j++)
      f.box(u, h + 1.176, z + j * 0.142, 1.15 - j * j * 0.039, 0.027, 0.032, 0x738087, finish.frame)
  }
}

function reservoir(f: Frame, x: number, h: number, z: number, s: number, colour: number, close: boolean) {
  const y = h + 0.37 * s
  if (!close) {
    f.box(x, h, z, 1.46 * s, 0.39 * s, 1.46 * s, faded, finish.cement)
    f.g.loft(
      [
        [y, 0.698 * s, 0.698 * s, x, z],
        [y + s * 1.63, 0.698 * s, 0.698 * s, x, z],
        [y + s * 1.97, 0.233 * s, 0.233 * s, x, z],
      ],
      colour,
      10,
      finish.frame,
    )
    f.box(x, y + s * 1.966, z, 0.45 * s, 0.09 * s, 0.449 * s, dark, finish.frame)
    return
  }
  for (const d of [0.21, 0.79, 1.51]) {
    const c = y + d * s
    f.g.loft(
      [
        [c, 0.733 * s, 0.733 * s, x, z],
        [c + 0.063 * s, 0.733 * s, 0.733 * s, x, z],
      ],
      alloy,
      10,
      finish.frame,
    )
  }
  f.box(x + s * 0.75, y, z, 0.106 * s, 1.167 * s, 0.106 * s, dark, finish.pipe)
  f.box(x + s * 0.522, y + 1.098 * s, z, 0.55 * s, 0.087 * s, 0.087 * s, alloy, finish.pipe)
}

function dish(g: Geometry, x: number, h: number, z: number, e: number) {
  const post = new Frame(g)
  post.box(x, h, z, 0.081, 1.28, 0.084, faded, finish.frame)
  const screen = new Geometry()
  const f = new Frame(screen)
  const axis = f.point(0, 0, 0, alloy, 0, 0.56, -0.84, finish.frame)
  for (let i = 0; i <= 14; i++) {
    const angle = (i * Math.PI) / 7
    const u = 0.643 * Math.cos(angle)
    const v = 0.622 * Math.sin(angle)
    const edge = f.point(
      u,
      v * 0.857 + 0.117,
      v * 0.516 - 0.139,
      porcelain,
      -u * 0.28,
      0.573 - 0.256 * v,
      -0.85 - 0.18 * v,
      finish.frame,
    )
    if (i) screen.indices.push(axis, edge - 1, edge)
  }
  screen.tube([0, -0.418, -0.406], [0, 0.437, -0.842], 0.029, 0.032, dark, 4, finish.frame, finish.frame)
  f.box(0, 0.365, -0.846, 0.136, 0.145, 0.185, 0x8a9687, finish.frame)
  g.append(screen, x, h + 1.13, z, e)
}

function serviceHatch(f: Frame, x: number, y: number, z: number, close: boolean) {
  if (!close) {
    f.box(x, y, z, 2.38, 2.614, 2.76, 0xc7c1ac, finish.cement)
    f.box(x, y + 2.614, z, 2.7, 0.195, 2.94, faded, finish.frame)
    return
  }
  f.box(x, y, z - 1.422, 1.19, 2.18, 0.149, dark, finish.frame)
  f.panel(x, y + 0.04, z - 1.509, 1.025, 2.04, 0x65797c, finish.frame)
  f.panel(x, y + 0.213, z - 1.524, 0.78, 0.349, dark, finish.vent)
  f.box(x + 0.34, y + 1.008, z - 1.612, 0.187, 0.06, 0.127, orange, finish.frame)
  label(f, "ROOF DECK", x, y + 1.437, z - 1.531, 0.936, 0.255)
  f.box(x, y + 2.348, z - 1.489, 0.724, 0.081, 0.186, 0xffd08b, light)
}

function masts(f: Frame, b: Lot, h: number, w: number, depth: number, d: Detail) {
  const length = Math.min(18, b.height * 0.108)
  const x = w * 0.138,
    z = depth * 0.113
  f.g.tube(
    [x, h, z],
    [x, h + length, z],
    Math.min(0.31, w * 0.036),
    0.076,
    faded,
    5,
    finish.frame,
    finish.frame,
  )
  f.box(x, h + length - 0.108, z, 0.264, 0.327, 0.264, 0xff3931, finish.warning)
  if (d === 2) {
    for (let i = 1; i <= 3; i++)
      f.box(
        x,
        h + length * (0.41 + i * 0.129),
        z,
        1.37 - i * 0.07,
        0.063,
        0.113,
        lights[b.paint],
        finish.neon,
      )
    if (w > 7 && depth > 6) {
      for (const s of [-1, 1])
        f.g.tube(
          [x, h + length * 0.49, z],
          [x + s * 2, h, z - 1],
          0.036,
          0.036,
          alloy,
          4,
          finish.frame,
          finish.frame,
        )
    }
  }
}

function chimney(f: Frame, b: Lot, h: number, w: number, depth: number, d: Detail) {
  const count = w > 19 ? 3 : 1
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) * 0.5) * 4,
      z = depth * 0.219
    const rise = b.landmark ? 21 : 4 + ((b.seed + i) % 8)
    f.g.tube(
      [x, h, z],
      [x, h + rise, z],
      0.94,
      0.629,
      i % 2 ? 0xad8b6e : 0x934331,
      7,
      finish.bricks,
      finish.bricks,
    )
    f.g.tube(
      [x, h + rise - 0.67, z],
      [x, h + rise, z],
      0.72,
      0.694,
      orange,
      6,
      finish.warning,
      finish.warning,
    )
    if (d) {
      for (let j = 2.48; j < rise - 1; j += 2.6) {
        const r = 0.973 - (0.31 * j) / rise
        f.g.tube([x, h + j, z], [x, h + j + 0.236, z], r, r, porcelain, 7, finish.frame, finish.frame)
      }
    }
  }
}

// Sawtooth monitors admit light on the dockside factories. The gap
// behind them leaves the flues, fans and access stairs unobstructed.
function skylights(f: Frame, w: number, h: number, depth: number, d: Detail) {
  const count = Math.min(15, Math.max(2, Math.floor(w / 5)))
  const pitch = (w * 0.868) / count
  const front = -depth * 0.461,
    back = -depth * 0.302
  const peak = h + Math.min(2.58, pitch * 0.342)
  for (let i = 0; i < count; i++) {
    const a = (i - count / 2) * pitch,
      b = a + pitch
    f.face(
      [
        [a, h, front],
        [a, h, back],
        [b, peak, back],
        [b, peak, front],
      ],
      [-0.308, 0.952, 0],
      faded,
      finish.sheet,
    )
    f.face(
      [
        [b, h, front],
        [b, h, back],
        [b, peak, back],
        [b, peak, front],
      ],
      [1, 0, 0],
      0x6197b1,
      finish.window,
    )
    for (const z of [front, back])
      f.face(
        [
          [a, h, z],
          [b, h, z],
          [b, peak, z],
        ],
        [0, 0, z === front ? -1 : 1],
        porcelain,
        finish.cement,
      )
    if (d === 2) {
      f.box(b, peak - 0.072, (front + back) / 2, 0.136, 0.123, back - front + 0.185, dark, finish.frame)
      for (const z of [front, (front + back) / 2, back])
        f.box(b, h, z, 0.083, peak - h, 0.086, alloy, finish.frame)
    }
  }
}

// A common service plan lets the coarse skyline carry the tank, penthouse
// and aerial while bolts, vents and ladders arrive with the close camera.
export function roofPlant(
  g: Geometry,
  b: Lot,
  h: number,
  w: number,
  depth: number,
  d: Detail,
  close = false,
) {
  const f = new Frame(g)
  const high = b.use === "office" || b.use === "tower"
  const broad = w > 9.2 && depth > 8.5
  if (!close) {
    if (b.use === "factory") {
      chimney(f, b, h, w, depth, d)
      if (d && depth > 11 && b.seed % 3 !== 1) skylights(f, w, h, depth, d)
    }
    if ((high && (b.seed % 4 !== 2 || b.landmark)) || (!high && d && b.seed % 5 === 1))
      masts(f, b, h, w, depth, d)
  }
  if (!d || w < 4.6 || depth < 4.6) return
  if (broad && (high || b.use === "factory" || b.seed % 6 === 0))
    serviceHatch(f, w * 0.23, h, depth * 0.17, close)
  const wet = !high && b.use !== "factory" && b.seed % 4 !== 2
  if (wet)
    reservoir(f, -w * 0.229, h, depth * 0.213, broad ? 1.264 : 0.94, b.paint % 2 ? 0x356e84 : 0x8a9fa4, close)
  if (high || b.seed % 2 === 1) condenser(f, -w * 0.21, h, -depth * 0.195, w > 9, close)
  if (close) {
    if (high || b.seed % 2 === 0) dish(g, w * 0.235, h, -depth * 0.262, ((b.seed % 7) - 3) * 0.55)
    if (high || b.seed % 2 === 1) {
      // Exposed duct and two flange bands feeding the return-air grille.
      const span = Math.min(depth * 0.256, 3.72)
      f.box(-w * 0.21, h + 0.247, -depth * 0.195 + 0.76 + span * 0.5, 0.62, 0.513, span, faded, finish.frame)
      for (const sign of [0.31, 0.78])
        f.box(
          -w * 0.21,
          h + 0.205,
          -depth * 0.195 + 0.76 + span * sign,
          0.71,
          0.6,
          0.087,
          alloy,
          finish.frame,
        )
    }
  }
}

// Handrail, gutter and downpipes share an unglazed return elevation.
export function utilities(g: Geometry, b: Lot, low: number, high: number) {
  const f = new Frame(g, 3, b.width * 0.5)
  const x = b.depth * 0.411
  const y = Math.max(0.11, low - 1.2),
    top = Math.min(b.podium + 0.07, high + 1.2)
  if (top - y > 0.32) {
    for (const i of [0, 1]) {
      const u = x - i * 0.228
      f.g.tube(
        f.at(u, y, -0.144),
        f.at(u, top, -0.144),
        i ? 0.046 : 0.081,
        i ? 0.046 : 0.081,
        i ? alloy : 0x708483,
        6,
        finish.pipe,
        finish.pipe,
      )
    }
    for (let j = Math.ceil(y / 2.9); j < top / 2.9; j++)
      f.box(x - 0.122, j * 2.9, -0.138, 0.418, 0.102, 0.252, faded, finish.frame)
    if (y < 0.49) f.box(x, 0.03, -0.257, 0.162, 0.162, 0.28, 0x777a78, finish.pipe)
  }
  if (b.podium <= high + 2 && low < b.podium + 0.5) {
    f.box(0, b.podium - 0.196, -0.234, b.depth, 0.133, 0.164, alloy, finish.frame)
  }
  if (b.seed % 3 !== 0 && b.use !== "factory") return
  const x0 = -b.depth * 0.209
  const base = Math.max(1.68, low - 0.39),
    end = Math.min(b.podium + 0.73, high + 0.4)
  if (end <= base) return
  for (const s of [-1, 1]) {
    f.box(x0 + s * 0.354, base, -0.326, 0.05, end - base, 0.068, dark, finish.frame)
    for (let q = Math.ceil(base / 2.74); q * 2.74 < end; q++)
      f.box(x0 + s * 0.354, q * 2.74, -0.171, 0.076, 0.097, 0.342, alloy, finish.frame)
  }
  for (let r = Math.ceil(base / 0.31); r * 0.31 < end - 0.09; r++)
    f.box(x0, r * 0.31, -0.319, 0.72, 0.04, 0.053, r % 5 ? alloy : orange, finish.frame)
}
