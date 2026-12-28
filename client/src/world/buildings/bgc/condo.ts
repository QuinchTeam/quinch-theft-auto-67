import {
  cabanas,
  condominium,
  grandLobby,
  grandStair,
  gym,
  loungers,
  palms,
  poolDeck,
  railHeight,
  terrace,
  terraceRails,
  wetSteps,
} from "../../../../../shared/bgc/condo.js"
import { Frame, light, plaster, planks, tile, wood } from "../../../rendering/frame.js"
import type { Geometry } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { displayGlass, glazing, patterns } from "../../../rendering/materials/fenestration.js"
import { brass, ink, marble, oak, walnut } from "../../palettes/bgc.js"
import { board } from "../../props/signs/bgc.js"
import { fan, leaf } from "../../vegetation/foliage.js"
import { perimeter } from "./glazing.js"

const { width, depth, podium: deck } = condominium
const gold = 0xffde9d,
  teal = 0x0e515a,
  linen = 0xf5ebcf

function entrance(g: Geometry) {
  const f = new Frame(g)
  const { half, door, ceiling } = grandLobby
  const { from, to, risers, half: stair } = grandStair
  const front = -depth / 2
  const run = (to - from) / risers
  const rise = deck / risers
  f.box(0, -0.22, 0, width, 0.26, depth, marble, plaster)
  for (const s of [-1, 1]) f.box((s * (width + 2 * half)) / 4, 6.57, 0, width / 2 - half, 0.14, depth, oak)
  f.box(0, 6.57, depth / 2 - 4, 2 * half, 0.14, 8, oak)
  f.box(0, ceiling, from - 0.17, 2 * half, deck - ceiling, 0.3, teal, plaster)
  f.box(0, ceiling, (front + from) / 2, half * 2, 0.23, from - front, oak)
  for (let i = 0; i < risers; i++) {
    const z = from + run * i
    f.box(0, i * rise, z + run / 2, 2 * stair, rise, run, marble, plaster)
    f.panel(
      0,
      i * rise + 0.036,
      z - 0.006,
      2 * stair,
      0.033,
      i % 4 === 0 ? gold : brass,
      i % 4 === 0 ? light : plaster,
    )
  }
  for (const s of [-1, 1]) {
    const u = (s * (half + door)) / 2,
      span = half - door
    f.panel(u, 0.03, front - 0.05, span, 6.68, 0x96c0bd, displayGlass)
    f.box(s * half, 0, (front + from) / 2, 0.16, ceiling, from - front, walnut)
    f.box((s * (stair + half)) / 2, 0, from, half - stair, ceiling, 0.17, teal, plaster)
    f.box(s * 7, 0, -25, 4.5, 0.89, 1.7, walnut)
    f.box(s * 7, 0.89, -25, 4.54, 0.26, 1.74, marble, plaster)
    f.panel(s * 7, 0.74, -25.86, 4.47, 0.045, gold, light)
    board(f, "Pool", s * 7, 2.17, from - 0.11, 4.68, 1.74)
    f.box(s * 7.4, 1.15, -25, 0.57, 0.48, 0.57, brass, plaster)
    fan(f, [s * 7.4, 1.63, -25], [0.69, 0.95, 0.62], 0x6da651, 2)
    f.box(s * (stair + 0.1), 0, (from + to) / 2, 0.2, deck, to - from, 0x16505b, plaster)
    const a = s * (stair - 0.17)
    f.beam([a, 1.03, from], [a, deck + 1.03, to], 0.08, brass)
    for (let j = 0; j < 10; j++) {
      const z = from + ((j + 0.5) * (to - from)) / 10
      f.box(a, ((j + 0.5) * deck) / 10, z, 0.08, 1.06, 0.08, brass, plaster)
      f.box(s * (stair - 0.01), 0, z, 0.046, deck, 0.091, brass, plaster)
    }
  }
  f.box(0, 6.67, front, 2 * half, 1.27, 0.36, walnut)
  f.box(0, deck - 1.5, from - 0.04, stair * 2, 1.54, 0.21, teal, plaster)
  board(new Frame(g, 2), "Residences", 0, deck - 1.47, -from - 0.086, 5.8, 1.4)
}

function guardrails(f: Frame, detail: Detail) {
  for (const [x, z, w, d] of terraceRails) {
    const along = w > d
    const span = along ? w : d
    const q = new Frame(f.g, along ? 0 : 1)
    const u = along ? x : z,
      v = along ? z : -x
    q.box(u, deck + railHeight - 0.075, v, span, 0.075, 0.14, brass, plaster)
    q.panel(u, deck, v, span, railHeight - 0.075, 0x70afbd, displayGlass)
    if (detail === 2) {
      const count = Math.ceil(span / 3.46)
      for (let i = 0; i <= count; i++)
        q.box(u + span * (i / count - 0.5), deck, v, 0.084, railHeight, 0.1, ink, plaster)
    }
  }
}

function poolside(f: Frame, detail: Detail) {
  const { rx, rz, x, z } = poolDeck
  for (const s of [-1, 1]) {
    f.box(x, deck, z + s * (rz + 0.29), 2 * rx + 1.16, 0.055, 0.58, marble, tile)
    f.box(x + s * (rx + 0.29), deck, z, 0.58, 0.055, 2 * rz, marble, tile)
    if (detail === 2)
      for (const k of [-1, 1]) {
        const u = x + s * (rx - 1.1) + k * 0.39
        f.beam([u, deck, z - rz - 0.51], [u, deck + 0.85, z - rz - 0.51], 0.043, brass)
        f.beam([u, deck + 0.85, z - rz - 0.51], [u, deck + 0.85, z - rz + 0.7], 0.043, brass)
        f.beam([u, deck + 0.85, z - rz + 0.7], [u, deck - 0.58, z - rz + 0.7], 0.043, brass)
      }
  }
  for (const u of loungers) {
    f.box(u, deck, -22, 1.3, 0.37, 2.7, oak)
    f.box(u, deck + 0.37, -21.48, 1.22, 0.18, 1.64, linen, plaster)
    if (detail === 2) {
      f.face(
        [
          [u - 0.61, deck + 0.54, -22.3],
          [u + 0.61, deck + 0.54, -22.3],
          [u + 0.61, deck + 1, -23.31],
          [u - 0.61, deck + 1, -23.31],
        ],
        [0, 0.91, 0.414],
        linen,
      )
      f.box(u, deck + 0.55, -21.28, 1.23, 0.044, 0.67, u % 2 ? teal : 0xe4896b, plaster)
      for (const side of [-1, 1])
        f.box(u, deck + 0.6, -21.28 + side * 0.25, 1.23, 0.015, 0.035, linen, plaster)
    }
  }
  for (const [u, v] of palms) {
    f.box(u, deck, v, 2.6, 1.1, 2.6, marble, plaster)
    f.g.tube([u, deck + 1.1, v], [u + 0.36, deck + 5.4, v], 0.23, 0.13, walnut, 6, wood, wood)
    for (let j = 0; j < (detail === 2 ? 15 : 6); j++) {
      leaf(
        f,
        [u + 0.36, deck + 5.4, v],
        j * 2.4,
        j % 2 ? 2.1 : 3,
        0.79,
        j % 2 ? 0.63 : -0.81,
        j % 2 ? 0x86a747 : 0x32744d,
        detail === 2 ? 1 : 0,
      )
    }
    if (detail === 2) fan(f, [u, deck + 1.09, v], [1.58, 1.18, 1.61], 0x629048, 2)
  }
}

function lounge(f: Frame, detail: Detail) {
  for (const x of cabanas) {
    f.box(x, deck + 4, -17, 10.6, 0.41, 7.4, oak, planks)
    for (const s of [-1, 1])
      for (const z of [-20.2, -13.8]) f.box(x + s * 4.8, deck, z, 0.24, 4, 0.24, walnut)
    if (detail !== 2) continue
    for (const s of [-1, 1]) {
      for (const z of [-20.2, -13.8]) {
        f.box(x + s * 4.48, deck + 0.26, z, 0.41, 3.76, 0.38, linen, plaster)
        f.box(x + s * 4.48, deck + 1.67, z, 0.42, 0.22, 0.4, brass, plaster)
      }
      f.box(x + s * 4.8, deck + 3.78, -17, 0.28, 0.16, 6.56, gold, light)
    }
    f.box(x, deck, -18.9, 7.4, 0.34, 2.4, walnut)
    f.box(x, deck + 0.34, -18.84, 7.37, 0.37, 2.19, linen, plaster)
    f.box(x, deck + 0.67, -19.87, 7.37, 0.59, 0.44, linen, plaster)
    for (let i = -2; i <= 2; i++)
      f.box(x + i * 1.4, deck + 0.71, -19.41, 0.76, 0.67, 0.43, i % 2 ? 0xe99464 : teal, plaster)
    f.box(x, deck, -15.5, 3.26, 0.55, 1.41, oak)
    f.box(x, deck + 0.55, -15.5, 3.4, 0.14, 1.5, marble, plaster)
  }
  if (detail !== 2) return
  for (const z of gym) {
    f.box(39.5, deck, z, 2.35, 0.29, 1.12, ink, plaster)
    f.box(39.56, deck + 0.29, z, 1.94, 0.028, 0.86, 0x425769, plaster)
    for (const s of [-1, 1]) {
      f.beam([39.9, deck + 0.29, z + s * 0.47], [40.31, deck + 1.44, z + s * 0.47], 0.073, brass)
      f.beam([40.29, deck + 1.34, z + s * 0.47], [39.65, deck + 1.34, z + s * 0.47], 0.051, ink)
    }
    f.box(40.3, deck + 1.35, z, 0.19, 0.27, 1.1, ink, plaster)
    f.box(40.19, deck + 1.41, z, 0.05, 0.11, 0.48, 0x6fe6d8, light)
  }
  f.box(-25, deck, -3.5, 13, 1.21, 2, oak, planks)
  f.box(-25, deck + 1.21, -3.5, 13.16, 0.11, 2.16, marble, plaster)
  f.box(-25, deck, 0.5, 13, 3.3, 1.3, teal, plaster)
  board(f, "Pool bar", -25, deck + 1.58, -0.18, 6.49, 1.41)
  for (const s of [-1, 1])
    for (let j = 0; j < 5; j++) {
      const u = -25 + s * (3.9 + j * 0.46)
      f.box(u, deck + 1.32, -3.4, 0.27, 0.41, 0.27, j % 2 ? 0xf69e41 : 0xacc15e, plaster)
      f.box(u, deck + 1.73, -3.4, 0.16, 0.18, 0.16, marble, plaster)
    }
}

export function grandPodium(g: Geometry, detail: Detail) {
  const f = new Frame(g)
  const base = detail === 2 ? 6.68 : -0.27
  perimeter(g, width, depth, (face, span) => {
    glazing(face, 0, base, span, deck - base, 0x3e7377, patterns.ribbon)
  })
  if (detail === 2) entrance(g)
  else
    f.box(
      0,
      deck - 0.3,
      (grandStair.from + grandStair.to) / 2,
      grandStair.half * 2,
      0.1,
      grandStair.to - grandStair.from,
      ink,
      plaster,
    )
  for (const s of terrace) f.box(s.x, s.top - 0.27, s.z, s.w, 0.27, s.d, 0xb78056, planks)
  for (const s of wetSteps) f.box(s.x, s.top - 0.3, s.z, s.w, 0.3, s.d, 0x2a9698, tile)
  guardrails(f, detail)
  if (detail) {
    poolside(f, detail)
    lounge(f, detail)
  }
}
