import { rampRun, rampWidth } from "../../../../../shared/province/laybys.js"
import type { lookouts } from "../../../../../shared/province/wayside.js"
import { concrete, fabric, Frame, glass, light, metal, planks, thatch } from "../../../rendering/frame.js"
import { Geometry, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { beam, bench, brass, column, cream, iron, planter, roof } from "../../props/fixtures.js"
import { text } from "../../props/pixel-letters.js"

type View = (typeof lookouts)[number]
const teak = 0x9f6240,
  bamboo = 0xc98c4b,
  moss = 0x34604e

function shade(f: Frame, b: View, detail: Detail) {
  const straw = b.canopy === "nipa",
    fabricRoof = b.canopy === "sail"
  const timber = straw ? bamboo : fabricRoof ? iron : beam
  for (const s of [-1, 1]) {
    for (const z of [-4.42, -0.17]) {
      f.box(3.74 * s, 0, z, 0.24, 3.67, 0.24, timber)
      if (!detail) continue
      f.box(3.74 * s, 0, z, 0.43, 0.54, 0.41, 0x87816f, concrete)
      f.box(3.74 * s, 3.15, z, 0.28, 0.11, 0.29, brass, metal)
      f.beam([3.74 * s, 2.45, z], [2.88 * s, 3.49, z], 0.098, timber)
    }
    f.box(3.74 * s, 3.35, -2.3, 0.2, 0.24, 5.61, timber)
  }
  for (const z of [-4.42, -0.17]) f.box(0, 3.39, z, 8.95, 0.22, 0.22, timber)
  if (straw) {
    roof(f, 0, 3.61, -2.3, 8.95, 5.61, 1.78, 0xd4a260, thatch)
    if (detail === 2) {
      for (let i = -21; i <= 21; i++) {
        const x = i * 0.205
        for (const s of [-1, 1])
          f.beam(
            [x, 3.56, -2.3 + s * 2.69],
            [x + 0.018, 3.37 + 0.103 * Math.sin(i * 4.134), -2.3 + s * 2.99],
            0.077,
            i % 3 ? bamboo : 0xdaba76,
          )
      }
    }
  } else if (fabricRoof) {
    // Four alternating corners lift the woven awning above the beams.
    const rows = detail ? 8 : 2
    for (let i = 0; i < rows; i++) {
      const point = (u: number, s: number): XYZ => [u * 4.51, 4.18 + u * s * 0.57, -2.3 + 2.8 * s]
      const a = (2 * i) / rows - 1,
        c = (2 * (i + 1)) / rows - 1
      f.face(
        [point(a, -1), point(c, -1), point(c, 1), point(a, 1)],
        [-0.072, 1, -0.22 * a],
        i % 2 === 0 ? 0xe6883c : 0xd75f2e,
        fabric,
      )
      if (detail) f.beam(point(a, -1), point(a, 1), 0.039, cream)
    }
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        f.beam(
          [3.74 * s, 3.43, -2.3 + 2.12 * t],
          [4.51 * s, 4.18 + s * t * 0.57, -2.3 + 2.8 * t],
          0.093,
          iron,
        )
  } else {
    f.box(0, 3.59, -2.3, 8.94, 0.09, 5.62, moss, metal)
    if (detail) for (let i = -11; i <= 11; i++) f.box(i * 0.383, 3.66, -2.3, 0.19, 0.15, 5.79, teak)
    if (detail === 2)
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) f.box(s * 3.76, 2.09 + i * 0.24, -2.3, 0.08, 0.118, 4.17, teak)
        f.box(s * 3.76, 3.64, -2.3, 0.12, 0.19, 5.99, cream)
      }
  }
  f.box(0, 2.59, -4.52, 5.56, 0.88, 0.184, moss, planks)
  if (!detail) return
  f.box(0, 3.41, -4.538, 5.82, 0.076, 0.26, brass, metal)
  f.box(0, 2.586, -4.538, 5.82, 0.076, 0.26, brass, metal)
  text(f, b.label, 0, 2.757, -4.664, 0.106, cream)
  for (const s of [-1, 1]) {
    f.box(s * 3.18, 2.709, -4.37, 0.09, 0.69, 0.09, iron, metal)
    f.box(s * 3.18, 2.39, -4.37, 0.32, 0.48, 0.32, 0xffd181, light)
    for (const h of [2.36, 2.86]) f.box(s * 3.18, h, -4.37, 0.43, 0.078, 0.43, iron, metal)
  }
}

function rail(f: Frame, x: number, z: number, u: number, v: number, y: number, rise: number, detail: Detail) {
  const n = detail ? Math.ceil(Math.hypot(u - x, v - z) / 1.52) : 1
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = x + (u - x) * t,
      b = z + (v - z) * t,
      h = y + rise * t
    f.box(a, h - 0.037, b, 0.129, 1.154, 0.129, beam)
    if (detail === 2) f.box(a, h + 1.03, b, 0.165, 0.121, 0.165, brass, metal)
  }
  f.beam([x, y + 1.06, z], [u, y + rise + 1.06, v], 0.073, teak)
  if (detail) for (const h of [0.36, 0.69]) f.beam([x, y + h, z], [u, y + rise + h, v], 0.03, iron)
}

function scope(f: Frame, x: number, z: number, near: boolean) {
  column(f, x, 0, z, 0.14, 0.31, iron, metal)
  column(f, x, 0.14, z, 1.24, 0.091, 0x756651, metal)
  column(f, x, 1.07, z, 0.27, 0.137, brass, metal)
  f.box(x, 1.28, z, 0.34, 0.197, 0.28, iron, metal)
  for (const s of [-1, 1]) {
    const u = x + s * 0.094
    f.g.tube([u, 1.42, z - 0.276], [u, 1.48, z + 0.257], 0.084, 0.106, brass, 10, metal, metal)
    if (!near) continue
    f.g.tube([u, 1.48, z + 0.252], [u, 1.49, z + 0.34], 0.136, 0.136, iron, 12, metal, metal)
    f.g.tube([u, 1.422, z - 0.245], [u, 1.407, z - 0.371], 0.079, 0.059, iron, 8, metal, metal)
    f.oval([u, 1.413, z - 0.378], [0.044, 0.044, 0.023], 0x3c6e73, 6, glass)
    f.oval([u, 1.49, z + 0.341], [0.117, 0.117, 0.026], 0x548ba2, 8, glass)
  }
}

function floor(f: Frame, b: View, detail: Detail) {
  const { width: w, depth: d, rise: h } = b,
    a = w / 2,
    v = d / 2,
    m = rampWidth / 2
  f.box(0, -0.34, 0, w, 0.309, d, beam, planks)
  f.box(0, -0.036, 0, w, 0.036, d, 0xb3744b, planks)
  const lower = -v - rampRun
  f.face(
    [
      [-m, -h, lower],
      [m, -h, lower],
      [m, 0, -v],
      [-m, 0, -v],
    ],
    [0, 1, -h / rampRun],
    teak,
    planks,
  )
  for (const { x, z, foot } of b.legs) {
    f.box(x, foot, z, 0.46, -foot - 0.21, 0.46, beam)
    if (detail) {
      f.box(x, foot - 0.1, z, 0.729, Math.min(1.13, -foot - 0.25), 0.729, 0x877c68, concrete)
      const reach = Math.min(1.95, Math.max(0, -foot - 0.83))
      if (reach > 0.43)
        for (const s of [-1, 1]) {
          if (Math.abs(x + reach * s) > a) continue
          f.beam([x, -reach - 0.23, z], [x + reach * s, -0.29, z], 0.128, teak)
        }
    }
  }
  if (detail === 2) {
    for (let i = -14; i <= 14; i++) f.box(0, -0.001, i * 0.35, w, 0.002, 0.025, beam)
    for (let j = 1; j < 13; j++)
      f.box(0, (-h * j) / 13 - 0.008, -v - (rampRun * j) / 13, rampWidth, 0.017, 0.059, bamboo)
  }
  for (const s of [-1, 1]) {
    const edge = s * (a - 0.09),
      side = s * (m - 0.08)
    const x = s * m
    f.face(
      [
        [x, -h - 0.26, lower],
        [x, -h, lower],
        [x, 0, -v],
        [x, -0.26, -v],
      ],
      [s, 0, 0],
      beam,
    )
    rail(f, side, lower, side, -v, -h, h, detail)
    rail(f, side, 0.09 - v, edge, 0.09 - v, 0, 0, detail)
    rail(f, edge, 0.09 - v, edge, v - 0.09, 0, 0, detail)
    if (!detail) continue
    bench(new Frame(f.g, s), -0.98 * s, 0, 5.66, s > 0 ? teak : bamboo, 3.56)
    scope(f, s * 2.57, v - 1.22, detail === 2)
    if (detail === 2) planter(f, s * 5.06, 0, 3.57, 1.92, b.canopy === "nipa" ? 0xffc443 : 0xf65855)
  }
  rail(f, 0.09 - a, v - 0.09, a - 0.09, v - 0.09, 0, 0, detail)
}

export function vistaModel(b: View, detail: Detail) {
  const g = new Geometry(),
    f = new Frame(g)
  floor(f, b, detail)
  shade(f, b, detail)
  return g
}
