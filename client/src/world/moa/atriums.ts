import { ends, musicHall, wells } from "../../../../shared/moa/galleries.js"
import type { Hole } from "../../../../shared/moa/plan.js"
import { plaza, levelY } from "../../../../shared/moa/site.js"
import { Frame, foliage, light, metal, plaster, wood } from "../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import {
  aquarium,
  bright,
  gold,
  ink,
  navy,
  pearl,
  porcelain,
  rod,
  sign,
  type Detail,
  type Exhibit,
} from "./kit.js"

const amber = 0xffd48a,
  brass = 0xbd8b4a,
  oak = 0xa7673f

// Soft curves below the slab make the rectangular openings read as deep,
// sculpted skylights. Keep every ledge below the actual walking surface.
function cove(g: Geometry, h: Hole, floor: number, detail: Detail, cap = false) {
  const y = levelY(floor),
    f = new Frame(g)
  const { u, v, w, d } = h
  const n = detail === 2 ? 64 : 32
  function p(i: number, r: number, lift: number): XYZ {
    const a = (TAU * i) / n
    const power = cap ? 1 : 0.5
    const corner = (t: number) => Math.sign(t) * Math.pow(Math.abs(t), power)
    return [u + (w * 0.5 + r) * corner(Math.cos(a)), y + lift, v + (d * 0.5 + r) * corner(Math.sin(a))]
  }
  for (let i = 0; i < n; i++) {
    const a = (TAU * (i + 0.5)) / n
    const normal: XYZ = [-Math.cos(a), 0, -Math.sin(a)]
    function reveal(base: number, top: number, r: number, paint: number, kind: number) {
      f.face([p(i, r, base), p(i + 1, r, base), p(i + 1, r, top), p(i, r, top)], normal, paint, kind)
    }
    function band(r: number, end: number, lift: number, paint: number, kind: number, up: number) {
      f.face(
        [p(i, r, lift), p(i + 1, r, lift), p(i + 1, end, lift), p(i, end, lift)],
        [0, up, 0],
        paint,
        kind,
      )
    }
    const edge = cap ? -0.68 : -0.27
    reveal(-1.16, -0.038, edge, pearl, plaster)
    band(edge, 0.88, -0.041, 0x476357, plaster, 1)
    band(edge, 1.55, -1.16, bright, plaster, -1)
    reveal(-1.17, -0.39, 1.55, 0xfbebd3, plaster)
    reveal(-0.212, -0.126, edge - 0.018, brass, metal)
    reveal(-1.012, -0.898, edge - 0.018, amber, light)
    band(0.27, 0.57, -1.175, amber, light, -1)
    if (detail === 2) band(0.69, 0.79, -1.18, oak, wood, -1)
  }
  if (cap) {
    const long = w > d,
      count = Math.floor(Math.max(w, d) / 3.5)
    for (let j = -count + 1; j < count; j += 2) {
      const t = j / count,
        chord = Math.sqrt(1 - t * t)
      const x = long ? u + (w * t) / 2 : u,
        z = long ? v : v + (d * t) / 2
      f.box(x, y - 0.43, z, long ? 0.19 : chord * w, 0.19, long ? chord * d : 0.19, ink, metal)
      if (detail === 2)
        f.box(x, y - 0.46, z, long ? 0.086 : chord * w, 0.034, long ? chord * d : 0.086, bright, light)
    }
    for (let j = -1; j <= 1; j++) {
      const t = j * 0.46,
        chord = Math.sqrt(1 - t * t)
      f.box(
        long ? u : u + t * w * 0.5,
        y - 0.61,
        long ? v + t * d * 0.5 : v,
        long ? chord * w : 0.125,
        0.15,
        long ? 0.125 : chord * d,
        0x9cabb2,
        metal,
      )
    }
  }
}

// Troughs and hanging vines turn the corners of upper-level galleries.
// The flowers and leaves use the same nearest-pixel paint as the landscaping.
function trellis(g: Geometry, h: Hole, floor: number, detail: Detail) {
  const { u, v, w, d } = h,
    y = levelY(floor),
    f = new Frame(g)
  for (const s of ends)
    for (const t of ends) {
      const x = u + s * (w * 0.5 - 1.69),
        z = v + t * (d * 0.5 - 1.44)
      f.box(x, y - 0.18, z, 3.17, 0.81, 2.72, oak, wood)
      f.box(x, y + 0.56, z, 3.26, 0.09, 2.79, 0xf1cc90, metal)
      f.box(x, y + 0.64, z, 3.13, 0.085, 2.7, 0x273c2c, plaster)
      for (let j = 0; j < (detail === 2 ? 55 : 15); j++) {
        const a = j * 2.399
        const r = 0.35 + (0.64 * ((j * 7) % 17)) / 17,
          dx = Math.sin(a),
          dz = Math.cos(a)
        const xx = x + dx * r * 1.67,
          zz = z + dz * r * 1.57
        const high = y + 1.1 + 0.32 * Math.sin(j),
          low = high - (j % 7 === 1 ? 1.64 : 0.55)
        const tint = [0x3c793c, 0x62aa4d, 0x21744e, 0x88c946, 0x346743, 0xcbda43][j % 6]
        f.face(
          [
            [x, y + 0.68, z],
            [xx - dz * 0.36, high, zz + dx * 0.31],
            [xx + 0.51 * dx, low, zz + 0.57 * dz],
            [xx + dz * 0.36, high - 0.12, zz - dx * 0.31],
          ],
          [dx, 0.61, dz],
          tint,
          foliage,
        )
        if (detail === 2 && j % 5 === 1)
          f.oval([xx, high, zz], [0.147, 0.108, 0.14], j % 2 ? bright : 0xff787e, 4, plaster)
      }
    }
}

function tide(g: Geometry, v: number, detail: Detail) {
  const x = -59,
    n = detail === 2 ? 48 : 32
  g.loft(
    [
      [plaza + 0.035, 7.6, 7.6, x, v],
      [plaza + 0.04, 4.62, 4.62, x, v],
    ],
    0x30576e,
    n,
    porcelain,
  )
  g.loft(
    [
      [plaza + 0.04, 5.02, 5.02, x, v],
      [plaza + 0.08, 0.2, 0.2, x, v],
    ],
    0x152939,
    n,
    porcelain,
  )
  g.loft(
    [
      [plaza + 0.053, 7.47, 7.47, x, v],
      [plaza + 0.06, 7.35, 7.35, x, v],
    ],
    gold,
    n,
    metal,
  )
  g.loft(
    [
      [plaza, 3.96, 3.96, x, v],
      [plaza + 1.28, 3.89, 3.89, x, v],
      [plaza + 1.42, 3.73, 3.73, x, v],
    ],
    0x143448,
    n,
    metal,
  )
  g.loft(
    [
      [plaza + 1.4, 3.73, 3.73, x, v],
      [plaza + 22.64, 3.73, 3.73, x, v],
    ],
    0x70d1dc,
    n,
    aquarium,
  )
  g.loft(
    [
      [plaza + 22.64, 3.79, 3.79, x, v],
      [plaza + 23.68, 4.49, 4.49, x, v],
    ],
    bright,
    n,
    plaster,
  )
  for (const h of [0.34, 1.32, 22.6])
    g.loft(
      [
        [plaza + h, 3.99, 3.99, x, v],
        [plaza + h + 0.077, 3.99, 3.99, x, v],
      ],
      amber,
      n,
      light,
    )
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3
    sign(
      g,
      "SM   ·   MALL OF ASIA",
      x + 4 * Math.sin(a),
      plaza + 0.48,
      v - 4 * Math.cos(a),
      3.54,
      0.66,
      a,
      0x143448,
      pearl,
      "serif",
    )
  }
}

// A shoal of suspended, folded brass fish under the rotunda skylight.
function pendant(g: Geometry, detail: Detail) {
  const f = new Frame(g)
  for (let j = 0; j < (detail === 2 ? 43 : 26); j++) {
    const a = j * 2.4,
      r = 0.25 + (0.73 * ((j * 7) % 13)) / 13
    const x = -106 + 16 * Math.cos(a) * r,
      z = 8 * Math.sin(a) * r
    const y = plaza + 9.56 + ((j * 3.39) % 10.7),
      len = 0.95 + ((j * 47) % 17) * 0.068
    const dx = Math.sin(a),
      dz = -Math.cos(a)
    const p = (u: number, h: number, v: number): XYZ => [
      x + len * (u * dx - v * dz),
      y + h * len,
      z + len * (u * dz + v * dx),
    ]
    const top = p(0.15, 0.47, 0),
      low = p(0, -0.33, 0),
      nose = p(1, 0, 0),
      tail = p(-0.75, 0.09, 0)
    rod(g, top, [top[0], plaza + 23.63, top[2]], 0.018, brass)
    for (const side of ends) {
      const wing = p(-0.14, 0, 0.26 * side)
      const axis: XYZ = [-dz * side, 0.62, dx * side]
      f.face([nose, top, tail, wing], axis, j % 3 ? gold : 0x78bec9, metal)
      f.face([nose, low, tail, wing], [axis[0], -0.5, axis[2]], j % 4 ? pearl : amber, light)
      f.face([tail, p(-1.22, 0.42, 0.15 * side), p(-1.16, -0.24, 0.15 * side)], axis, brass, metal)
    }
  }
  // Porcelain compass inlay remains level with the rotunda pavement.
  for (let j = 0; j < 48; j++) {
    const a = (j * TAU) / 48,
      b = ((j + 1) * TAU) / 48
    const p = (r: number, t: number): XYZ => [-106 + r * Math.sin(t), plaza + 0.047, r * Math.cos(t)]
    f.face([p(3.58, a), p(3.58, b), p(10, b), p(10, a)], [0, 1, 0], j % 2 ? 0xc69758 : 0xd5b26c, porcelain)
    f.face([p(10, a), p(10, b), p(10.56, b), p(10.56, a)], [0, 1, 0], ink, porcelain)
    f.face([p(3.6, a), p(3.6, b), p(0.001, a)], [0, 1, 0], j % 6 ? 0x4d96ac : pearl, porcelain)
  }
}

export const atriumExhibits: Exhibit[] = []
for (const h of [...wells, musicHall]) {
  const screen = h.u === -59
  atriumExhibits.push({
    name: "Skylight " + h.u + "," + h.v,
    u: h.u,
    v: h.v,
    y: plaza + 11.52,
    radius: Math.hypot(h.w, h.d) / 2 + 3,
    zone: "inside",
    draw(g, detail) {
      if (!detail) return
      for (const floor of [2, 3]) {
        cove(g, h, floor, detail)
        trellis(g, h, floor, detail)
      }
      if (h.u !== 42) cove(g, h, 4, detail, true)
      if (screen) tide(g, h.v, detail)
      if (h.u === -106) pendant(g, detail)
    },
  })
}

// The main crossings have double-sided directories, suspended high enough
// for the orbit camera and oriented towards each approach to the junction.
function directory(u: number, v: number, floor: number, turn: number, a: string, b: string) {
  const y = levelY(floor)
  atriumExhibits.push({
    name: "Directory " + a,
    u,
    v,
    y: y + 5.34,
    radius: 7,
    zone: "inside",
    draw(g, detail) {
      const local = new Geometry(),
        f = new Frame(local)
      f.box(0, 4.87, 0, 11.6, 1.97, 0.25, ink, metal)
      for (const s of ends) {
        rod(local, [s * 4.03, 6.71, 0], [s * 4.03, 7.72, 0], 0.041, ink)
        sign(
          local,
          s === 1 ? a : b,
          0,
          4.95,
          -s * 0.143,
          11.35,
          1.8,
          s === 1 ? 0 : Math.PI,
          navy,
          bright,
          "directory",
        )
      }
      if (detail === 2) f.box(0, 4.82, 0, 11.46, 0.065, 0.23, amber, light)
      g.append(local, u, y, v, turn)
    },
  })
}
for (const floor of [1, 2, 3]) {
  for (const s of ends) {
    const to = s === 1 ? ["", "Hypermarket", "Cyberzone", "North Commons"][floor] : "The SM Store"
    directory(-1, s * 72, floor, s > 0 ? 0 : Math.PI, to + "   ↑", "↑   Central Atrium")
    directory(123, s * 70, floor, -Math.PI / 2, "↑   Entertainment Mall", "Main Mall   ↑")
    directory(
      213,
      s * 128,
      floor,
      s > 0 ? 0 : Math.PI,
      s > 0
        ? ["", "↑   SM Cinema", "↑   IMAX", "↑   Director’s Club"][floor]
        : ["", "↑   SM Cinema", "↑   Game Zone", "↑   SM Game Park"][floor],
      "Music Hall   ↑",
    )
  }
}
directory(-39, 0, 1, -Math.PI / 2, "↑   Music Hall   ·   SM by the Bay", "MOA Globe   ↑")
directory(102, 0, 1, -Math.PI / 2, "↑   Seaside Boulevard", "Main Mall   ↑")
directory(198, 0, 1, -Math.PI / 2, "↑   Music Hall", "MOA Globe   ↑")
directory(0, 36, 0, 0, "↑   North Parking", "Lower concourse   ↑")
directory(0, -36, 0, Math.PI, "↑   South Parking", "Lower concourse   ↑")
