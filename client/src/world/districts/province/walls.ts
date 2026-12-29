import { farmPlan, type Farmstead } from "../../../../../shared/province/homes.js"
import {
  concrete,
  Frame,
  glass,
  jalousie,
  masonry,
  metal,
  plaster,
  planks,
  sawali,
  thatch,
  tile,
  wood,
} from "../../../rendering/frame.js"
import { Geometry, type XYZ } from "../../../rendering/geometry.js"
import { roomWindow } from "../../../rendering/materials/fenestration.js"
import type { Detail } from "../../../rendering/lod.js"
import { arch, at } from "../../props/fixtures.js"

export const shell = 0xf4e6ca,
  bark = 0x604637,
  rattan = 0xb5894d,
  jar = 0x9e6241,
  shadow = 0x334042,
  brass = 0xc08b44
const tin = [0x707a75, 0xba5941, 0x478377, 0x547794, 0x9b4f37, 0x8e9787]
const stucco = [0xd5c3a0, 0xe9d4b5, 0xc0cfac, 0xcc9077, 0xb4c9c1, 0x9ab8c0]
const lumber = [0xc29960, 0xa98058, 0xcd9e68, 0xd4ac76, 0x9b7658, 0xb68552]

export function model(lot: Farmstead, detail: Detail) {
  const a = farmPlan(lot)
  const { kind } = lot
  const seed = Math.abs(lot.seed),
    i = seed % tin.length
  const raised = kind === "silong",
    native = kind === "kubo"
  const tint = native || raised ? lumber[i] : a.chapel ? 0xefdcbc : stucco[i]
  const finish = native ? sawali : raised ? planks : kind === "bodega" ? masonry : plaster
  return {
    ...a,
    seed,
    kind,
    detail,
    native,
    raised,
    tint,
    finish,
    top: a.height + a.floor,
    mid: (a.front + a.rear) * 0.5,
    trim: native || raised ? bark : a.chapel ? 0xb46d49 : tin[(i + 3) % 6],
    roofTint: native ? 0xa27d49 : a.chapel ? 0xae5637 : tin[(i + 1) % 6],
  }
}
export type Model = ReturnType<typeof model>

// Build a wall in three bands. The pane sits inside the jambs, with
// a reveal on both the street and the room side of every window.
function bay(f: Frame, m: Model, x: number, w: number, id: number) {
  const { height, tint, finish, trim, detail, chapel, native, raised } = m
  if (w < 1.25) {
    f.box(x, 0, 0, w, height, 0.18, tint, finish)
    return
  }
  const sill = chapel ? 0.91 : m.kind === "bodega" ? 1.88 : native ? 0.82 : 1.01
  const opening = chapel ? 2.46 : native ? 1.071 : m.kind === "bodega" ? 0.92 : 1.224
  const lintel = sill + opening
  const span = Math.min(w * 0.69, chapel ? 1.37 : native ? 1.55 : 2.051)
  const pier = (w - span) / 2
  const tone = chapel ? [0x428b9a, 0xa84c3e, 0xd29645][id % 3] : raised ? 0x86a3a1 : 0x39565c
  const home = !chapel && m.kind !== "bodega"
  const room = (m.seed % 29) + id
  if (detail < 2) {
    f.box(x, 0, 0, w, height, 0.18, tint, finish)
    if (home) roomWindow(f, x, sill, -0.099, span, opening, tone, room, 0)
    else f.panel(x, sill, -0.099, span, opening, tone, glass)
    if (detail) {
      f.box(x, sill - 0.095, -0.098, span + 0.18, 0.112, 0.286, trim)
      f.panel(x, sill, -0.124, 0.093, opening, trim)
      if (chapel)
        f.face(
          [
            [x - span / 2, lintel, -0.101],
            [x + span / 2, lintel, -0.101],
            [x, lintel + 0.42, -0.101],
          ],
          [0, 0, -1],
          tone,
          glass,
        )
    }
    return
  }
  const base = native || raised ? tint : 0xab9981
  f.box(x, 0, 0, w, sill, 0.18, base, native || raised ? finish : concrete)
  f.box(x, lintel, 0, w, height - lintel, 0.18, tint, finish)
  for (const side of [-1, 1]) f.box(x + (side * (w - pier)) / 2, sill, 0, pier, opening, 0.18, tint, finish)
  if (home) roomWindow(f, x, sill, 0.0125, span, opening, tone, room, 0)
  else f.box(x, sill, 0.027, span, opening, 0.029, tone, m.kind === "bodega" ? jalousie : glass)
  f.box(x, sill - 0.091, -0.06, span + 0.23, 0.133, 0.405, trim)
  f.box(x, lintel - 0.05, -0.06, span + 0.21, 0.114, 0.295, trim)
  for (const dx of [-0.5, 0, 0.5]) f.box(x + dx * span, sill, 0, dx ? 0.103 : 0.071, opening, 0.211, trim)
  if (chapel) {
    arch(f, x, lintel - 0.14, -0.167, span / 2, 0.61, trim, 0.112)
    f.oval([x, lintel - 0.033, -0.103], [span * 0.45, 0.459, 0.041], tone, 9, glass)
  }
  if (raised || chapel) {
    // Capiz grids for the raised home, tall leaded lights for the chapel.
    for (const sign of [-1, 1])
      f.box(x + sign * span * 0.25, sill, -0.008, 0.032, opening, 0.063, raised ? shell : brass)
    const rows = raised ? 5 : 4
    for (let j = 1; j < rows; j++)
      f.box(x, sill + (opening * j) / rows, -0.018, span, 0.031, 0.09, raised ? shell : brass)
    if (chapel) f.box(x, lintel - 0.1, -0.145, 0.041, 0.47, 0.037, brass)
  } else if (native) {
    // A hinged woven panel propped open above the bamboo balusters.
    const a = span / 2 + 0.069
    f.face(
      [
        [x - a, lintel, -0.22],
        [x + a, lintel, -0.22],
        [x + a, lintel - 0.34, -0.826],
        [x - a, lintel - 0.34, -0.826],
      ],
      [0, 1, -0.56],
      m.tint,
      sawali,
    )
    f.box(x, lintel - 0.37, -0.834, 2 * a, 0.066, 0.067, bark)
    for (const s of [-1, 1])
      f.beam([x + s * a * 0.83, sill + 0.16, -0.171], [x + s * a * 0.83, lintel - 0.367, -0.83], 0.029, bark)
    for (let j = -3; j <= 3; j++) f.box(x + (span * j) / 8, sill, -0.125, 0.056, 0.393, 0.06, rattan)
    f.box(x, sill + 0.392, -0.134, span + 0.07, 0.074, 0.085, bark)
  } else if (m.kind !== "bodega") {
    for (let j = 1; j < 6; j++)
      f.box(x, sill + (j * opening) / 6, -0.016, span, 0.032, 0.109, 0xa4b6ae, glass)
    for (const side of [-1, 1])
      f.box(x + side * (span / 2 + 0.179), sill, -0.127, 0.248, opening, 0.076, trim, jalousie)
  }
}

function front(f: Frame, m: Model) {
  const { w, door, height, lintel, tint, finish, trim, detail } = m
  const end = (w - door) / 2
  for (const side of [-1, 1]) {
    const x = (side * (door + end)) / 2
    bay(f, m, x, end, side < 0 ? 1 : 2)
    if (detail) f.box((side * door) / 2, 0, -0.019, 0.122, lintel, 0.241, trim)
  }
  f.box(0, lintel, 0, door, height - lintel, 0.18, tint, finish)
  if (detail) f.box(0, lintel, -0.108, door + 0.32, 0.136, 0.23, trim)
  if (!detail) return
  if (m.kind === "bodega") {
    for (const s of [-1, 1]) {
      const x = s * (door * 0.5 + 1.21)
      f.box(x, 0.036, -0.244, 2.27, lintel - 0.07, 0.134, m.trim, planks)
      f.beam([x - 1.07, 0.14, -0.345], [x + 1.07, lintel - 0.227, -0.345], 0.082, bark)
      f.box(x, lintel - 0.28, -0.341, 2.31, 0.171, 0.068, bark)
    }
    f.box(0, lintel + 0.15, -0.24, w - 0.32, 0.139, 0.313, shadow)
  } else if (m.kind !== "tindahan") {
    // Doors folded back against the inside reveal leave a clear threshold.
    for (const side of [-1, 1]) {
      f.box((door / 2 + 0.03) * side, 0, door * 0.246, 0.111, lintel - 0.09, door * 0.488, bark, planks)
      if (detail === 2) f.oval([(door / 2 - 0.065) * side, 1, door * 0.402], [0.061, 0.055, 0.061], brass, 6)
    }
  }
}
export function walls(g: Geometry, m: Model) {
  const { x, floor, front: z, w, d, rear, mid, height, trim, detail } = m
  if (!detail) {
    const f = new Frame(g)
    f.box(x, floor, mid, w, height, d, m.tint, m.finish)
    f.panel(x, floor, z - 0.021, m.door, m.lintel, shadow)
    for (const side of [-1, 1]) {
      const u = x + side * w * 0.338
      if (m.chapel || m.kind === "bodega") f.panel(u, floor + 0.98, z - 0.018, 1.47, 1.12, shadow)
      else roomWindow(f, u, floor + 0.98, z - 0.018, 1.47, 1.12, shadow, (m.seed % 29) + (side < 0 ? 1 : 2), 0)
    }
    return
  }
  at(g, x, floor, z, 0, (f) => front(f, m))
  for (const side of [-1, 1]) {
    at(g, x + side * (w / 2 - 0.095), floor, mid, (side * Math.PI) / 2, (f) => {
      const n = m.chapel ? 4 : d > 8.2 ? 3 : 2
      for (let j = 0; j < n; j++) bay(f, m, ((j + 0.5 - n / 2) * d) / n, d / n, j)
      for (const t of [-1, 1]) f.box(t * (d / 2 - 0.076), -0.04, -0.062, 0.19, height + 0.18, 0.251, trim)
    })
  }
  at(g, x, floor, rear - 0.089, Math.PI, (f) => {
    for (const u of [-1, 0, 1]) bay(f, m, (u * w) / 3, w / 3, u + 1)
  })
}

export function roof(g: Geometry, m: Model) {
  const { x, mid, w, d, top, pitch, roofTint, native, chapel, kind, detail } = m
  const finish = native ? thatch : chapel ? tile : metal
  const a = (chapel ? d + 1.75 : w + 1.04) * 0.5,
    b = (chapel ? w + 1.04 : d + 1.75) * 0.5
  const pattern = (m.seed >>> 3) % 3
  const hip = native
    ? a * (0.46 + 0.19 * pattern)
    : kind === "bungalow"
      ? a * (0.16 + 0.18 * pattern)
      : m.raised && pattern === 2
        ? a * 0.21
        : 0
  at(g, x, top, mid, chapel ? Math.PI / 2 : 0, (f) => {
    const p = (u: number, v: number, s: number): XYZ => [u * (a - hip * v), v * pitch, s * b * (1 - v)]
    for (const s of [-1, 1]) {
      f.face([p(-1, 0, s), p(1, 0, s), p(1, 1, s), p(-1, 1, s)], [0, 1, (s * pitch) / b], roofTint, finish)
      f.face(
        [p(s, 0, 1), p(s, 0, -1), p(s, 1, -1)],
        [s, hip / pitch, 0],
        hip ? roofTint : m.tint,
        hip ? finish : m.finish,
      )
      f.box(0, -0.127, b * s, 2 * a + 0.042, 0.171, 0.168, chapel ? shell : m.trim)
      if (!detail) continue
      const n = detail === 2 ? Math.ceil((2 * a) / (native ? 0.58 : 1.14)) : 3
      for (let j = 0; j <= n; j++) {
        const u = (j * 2) / n - 1
        f.beam(
          p(u, 0, s),
          p(u, 1, s),
          j === 0 || j === n ? 0.086 : 0.033,
          native ? rattan : chapel ? shell : m.trim,
        )
      }
      if (!hip && m.kind === "bodega") {
        const end = new Frame(f.g, s < 0 ? -1 : 1)
        end.box(0, 0.33, -a, 2.76, 0.87, 0.16, shadow, jalousie)
        end.box(0, 1.19, -a - 0.013, 3.06, 0.118, 0.311, m.trim)
      }
      if (detail === 2 && native) {
        for (let j = 0; j < n * 3; j++) {
          const u = ((j + 0.5) / (n * 3)) * 2 - 1
          const y = -0.174 - 0.129 * Math.sin(1.04 * j + m.seed)
          f.face(
            [p(u - 0.036, 0.07, s), p(u + 0.036, 0.07, s), [a * (u + 0.009), y, s * (b + 0.159)]],
            [0, 1, s * 0.72],
            j % 2 ? 0x98764d : 0xae8a57,
            thatch,
          )
        }
        for (let j = 1; j < 6; j++) f.beam(p(-1, j / 6, s), p(1, j / 6, s), 0.044, rattan)
      }
    }
    if (detail) f.box(0, pitch - 0.111, 0, 2 * (a - hip) + 0.23, 0.138, 0.315, native ? bark : roofTint, wood)
  })
  if (!detail) return
  const f = new Frame(g)
  // Ceiling and exposed ties read from below the roof overhang.
  f.box(x, top - 0.113, mid, w + 0.24, 0.125, d + 0.27, native ? rattan : m.trim, native ? sawali : planks)
  for (let i = 0; i < (detail === 2 ? 6 : 2); i++) {
    const u = x + w * (i / (detail === 2 ? 5 : 1) - 0.5)
    f.box(u, top - 0.223, mid, 0.184, 0.161, d + 1.56, bark)
  }
  if (!native && !chapel && detail === 2) {
    // A pieced zinc gutter along the back empties onto the service side.
    const z = m.rear + 0.82
    f.box(x, top - 0.166, z, w + 0.85, 0.12, 0.244, shadow, metal)
    for (let j = 0; j < 8; j++) f.box(x + ((j - 3.5) * w) / 8, top - 0.189, z, 0.062, 0.159, 0.263, brass)
    const u = x + m.sign * (w / 2 - 0.092)
    f.beam([u, top - 0.15, z], [u, top - 0.111, m.rear - 1.5], 0.071, shadow)
  }
}
