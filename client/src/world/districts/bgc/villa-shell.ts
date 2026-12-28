import { Frame } from "../../../rendering/frame.js"
import type { XYZ } from "../../../rendering/geometry.js"
import { finish } from "../metro/material.js"
import type { Studio } from "./estate-style.js"
import { wing } from "./villa-windows.js"
import { portico } from "./villa-porch.js"

// Model the cut end of a pitched slab, including the deep hardwood soffit.
// The last two vertices on either end follow the same plane as the walkable roof.
function canopy(s: Studio, k: number) {
  const { b, f, d, wood, trim, paint } = s
  const a = b.caps[k],
    o = b.roof[b.p.design === "Butterfly" ? 0 : k]
  const { x, z, w, h, y, slope } = a
  const l = x - w / 2,
    r = x + w / 2,
    start = z - a.d / 2,
    end = z + a.d / 2
  const bottom = (u: number) => y + (u - x) * slope
  for (const side of [-1, 1]) {
    const v = side < 0 ? start : end,
      u = side < 0 ? l : r
    const q = bottom(u)
    const top = side > 0 ? h : 0
    f.face(
      [
        [l, bottom(l) + top, start],
        [r, bottom(r) + top, start],
        [r, bottom(r) + top, end],
        [l, bottom(l) + top, end],
      ],
      [-slope * side, side, 0],
      side > 0 ? trim : wood,
      side > 0 ? finish.panel : finish.boards,
    )
    f.face(
      [
        [l, bottom(l), v],
        [r, bottom(r), v],
        [r, bottom(r) + h, v],
        [l, bottom(l) + h, v],
      ],
      [0, 0, side],
      paint,
      finish.stucco,
    )
    f.face(
      [
        [u, q, start],
        [u, q, end],
        [u, q + h, end],
        [u, q + h, start],
      ],
      [side, 0, 0],
      paint,
      finish.stucco,
    )
    if (slope) {
      const x0 = Math.max(l, o.x - o.w / 2),
        x1 = Math.min(r, o.x + o.w / 2)
      const lowest = o.y + o.h
      const face = o.z + (side * o.d) / 2
      f.face(
        [
          [x0, lowest, face],
          [x1, lowest, face],
          [x1, bottom(x1), face],
          [x0, bottom(x0), face],
        ],
        [0, 0, side],
        0x49778a,
        finish.window,
      )
      const pillar = side < 0 ? x0 : x1
      if (Math.abs(pillar - o.x) >= o.w / 2 - 0.02)
        f.box(pillar, lowest, z, 0.075, bottom(pillar) - lowest, o.d, wood, finish.boards)
      if (d === 2) {
        const n = Math.ceil((x1 - x0) / 1.26)
        for (let i = 0; i < n; i++) {
          const t = x0 + ((i + 0.5) * (x1 - x0)) / n
          f.box(t, lowest, face, 0.064, bottom(t) - lowest, 0.17, trim, finish.frame)
        }
      }
    }
    if (d === 2)
      f.g.tube(
        [l, bottom(l) + 0.07, v],
        [r, bottom(r) + 0.07, v],
        0.031,
        0.031,
        trim,
        4,
        finish.frame,
        finish.frame,
      )
  }
}

function stairway(s: Studio) {
  const { f, d, b, stone, trim, wood } = s
  const a = b.stair
  const left = a.x - a.w / 2,
    right = a.x + a.w / 2
  const lo = a.z - a.d / 2,
    hi = a.z + a.d / 2
  const steps = Math.ceil(a.h / 0.169)
  const run = a.d / steps,
    rise = a.h / steps
  const side = (x: number, dy: number): XYZ[] => [
    [x, dy, lo],
    [x, a.h + dy, hi],
    [x, a.h + dy - 0.2, hi],
    [x, dy - 0.2, lo],
  ]
  for (const sign of [-1, 1]) {
    const x = sign === 1 ? right : left
    f.face(side(x, 0), [sign, 0, 0], stone, finish.cement)
  }
  for (const sign of [-1, 1]) {
    const y = sign === 1 ? 0 : -0.2
    f.face(
      [
        [left, y, lo],
        [right, y, lo],
        [right, a.h + y, hi],
        [left, a.h + y, hi],
      ],
      [0, sign, (-sign * a.h) / a.d],
      stone,
      finish.cement,
    )
  }
  if (!d) return
  const x = a.x - b.side * (a.w / 2 - 0.1)
  for (let i = 0; i < steps; i++) {
    if (d === 2) {
      f.box(
        a.x,
        (i - 0.53) * rise,
        lo + (i + 0.5) * run,
        a.w + 0.029,
        rise * 1.5,
        run + 0.012,
        stone,
        finish.stone,
      )
      f.box(a.x, (i + 0.81) * rise, lo + i * run, a.w + 0.042, 0.039, 0.069, trim, finish.frame)
    }
    if (i % 4 === 0) f.box(x, i * rise, lo + i * run, 0.069, 0.98, 0.069, trim, finish.frame)
  }
  f.g.tube([x, 0.991, lo], [x, 0.991 + a.h, hi], 0.064, 0.064, wood, 6, finish.boards, finish.boards)
}

function balcony(s: Studio) {
  const { b, trim, wood, d, g, f } = s
  for (const [i, a] of b.rails.entries()) {
    const end = a.d > a.w
    const frame = end ? new Frame(g, 1, a.x) : new Frame(g, 0, -a.z)
    const span = end ? a.d : a.w
    const middle = end ? a.z : a.x
    frame.box(middle, a.y + 0.965, 0, span, 0.085, 0.098, trim, finish.frame)
    if (!d) continue
    if (b.p.design === "Limestone" || b.p.design === "Gallery") {
      frame.box(middle, a.y + 0.084, 0, span, 0.581, 0.159, s.paint, finish.stucco)
      frame.box(middle, a.y + 0.661, 0, span, 0.093, 0.206, wood, finish.boards)
    } else if (b.p.design === "Lanai" || b.p.design === "Orchard") {
      for (let k = 0; k < 4; k++)
        frame.box(middle, a.y + 0.148 + k * 0.191, 0, span, 0.097, 0.095, wood, finish.boards)
    } else frame.panel(middle, a.y + 0.109, 0, span, 0.82, 0x719da0, finish.display)
    frame.box(middle, a.y + 0.038, 0, span, 0.067, 0.109, trim, finish.frame)
    const n = Math.ceil(span / 1.97)
    if (d === 2)
      for (let j = 0; j <= n; j++)
        frame.box(middle + span * (j / n - 0.5), a.y, 0, 0.055, 0.973, 0.082, trim, finish.frame)
    if (d === 2 && i === 0) frame.box(middle, a.y + 1.048, 0, span, 0.044, 0.128, wood, finish.boards)
  }
  const { front, w, wall } = b
  f.box(0, wall - 0.045, front + 0.063, w * 2 + 0.16, 0.112, 0.16, trim, finish.frame)
  if (d === 2) f.box(0, wall - 0.053, front + 0.27, w * 2, 0.039, 0.118, 0xffcb85, finish.neon)
}

// Roof gardens occupy the unbuilt part of an Orchard house. A taller
// airy crown bridges the two masonry volumes on an Atrium plan.
function shade(s: Studio) {
  const { b, f, trim, d, wood } = s
  const atrium = b.p.design === "Atrium"
  if (!atrium && b.p.design !== "Orchard") return
  const roof = b.roof[0]
  const width = atrium ? 6.43 : 5.22
  const x = atrium ? 0 : b.side * (b.w - 4.54)
  const z = atrium ? roof.z : 1.91
  const y = atrium ? b.level + 3.55 : b.level + 2.92
  for (const side of [-1, 1]) {
    f.box(x, y, z + side * 1.72, width, 0.2, 0.21, trim, finish.frame)
    if (!atrium)
      for (const k of [-1, 1])
        f.box(
          x + side * (width / 2 - 0.13),
          b.level,
          z + 1.72 * k,
          0.143,
          y - b.level,
          0.143,
          wood,
          finish.boards,
        )
  }
  if (!d) return
  for (let i = 0; i < 14; i++)
    f.box(x + ((i - 6.5) * width) / 14, y + 0.2, z, 0.137, 0.21, 4.29, wood, finish.boards)
}

export function shell(s: Studio) {
  const { b, f, d, stone, wood, trim, paint, block } = s
  block(b.floor, stone, finish.stone)
  block(b.deck, paint, finish.stucco)
  block(b.landing, paint, finish.stucco)
  for (const c of b.columns) {
    block(c, trim, finish.frame)
    if (d) f.box(c.x, 0.193, c.z - 0.227, 0.237, c.h - 0.21, 0.058, wood, finish.boards)
  }
  wing(s, b.core, -1)
  wing(s, b.utility, -2)
  for (const [i, a] of b.roof.entries()) wing(s, a, i)
  for (let i = 0; i < b.caps.length; i++) canopy(s, i)
  stairway(s)
  balcony(s)
  shade(s)
  portico(s)
  if (d) {
    for (const k of [-1, 1]) {
      f.box(b.w * k, b.wall + 0.094, b.deck.z, 0.15, 0.061, b.deck.d, trim, finish.frame)
      f.box(b.w * k, 0.097, b.floor.z, 0.093, 0.096, b.floor.d, trim, finish.frame)
    }
    f.box(0, b.wall - 0.034, b.rear - 0.19, b.w * 2, 0.071, 0.34, wood, finish.boards)
    if (b.p.design === "Limestone" || b.p.design === "Pavilion" || b.p.design === "Gallery") {
      s.block(b.screen, stone, finish.stone)
      f.box(b.screen.x, b.wall * 0.61, b.front - 0.04, 1.48, 0.072, 0.135, trim, finish.frame)
      f.box(b.screen.x, b.wall * 0.61 - 0.033, b.front - 0.04, 1.36, 0.038, 0.116, 0xffdb92, finish.neon)
    } else
      for (let i = 0; i < 8; i++)
        f.box(
          b.screen.x + (i - 3.5) * 0.3,
          b.screen.y,
          b.screen.z,
          0.143,
          b.screen.h,
          0.42,
          wood,
          finish.boards,
        )
  }
}
