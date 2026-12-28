import { fishingSites, type FishingSite } from "../../../../../shared/province/fishing.js"
import { Frame, metal, planks, thatch, wood, woven } from "../../../rendering/frame.js"
import { Geometry, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { text } from "../../props/pixel-letters.js"
import type { ProvinceSite } from "./sites.js"

const bamboo = 0xc69850,
  cut = 0xe2bf72,
  dark = 0x593d30,
  ivory = 0xf7ecd0,
  cord = 0x3c6660
const names = ["TALA", "SINTA", "ALON", "AMIHAN", "PERLAS", "ISLA", "LIRA", "HIRAYA"]
const colors = [
  [0x196297, 0xf0b438],
  [0x1d936e, 0xdf4d31],
  [0xa43832, 0x2e79a1],
  [0x038791, 0xeaca40],
  [0xcf4b2a, 0x267996],
  [0x2071ae, 0xea5a34],
  [0xd58f24, 0x008983],
  [0x942f43, 0xfdaf46],
]

function flag(f: Frame, x: number, z: number, y: number, coat: number) {
  f.beam([x, 0.24, z], [x, y + 0.06, z], 0.042, bamboo)
  f.face(
    [
      [x, y - 0.56, z],
      [x + 0.86, y - 0.35, z + 0.25],
      [x, y, z],
    ],
    [0.16, 0, -1],
    coat,
    woven,
  )
}

function basket(f: Frame, x: number, y: number, z: number, d: Detail) {
  f.g.loft(
    [
      [y, 0.21, 0.21, x, z],
      [y + 0.39, 0.34, 0.34, x, z],
      [y + 0.43, 0.29, 0.29, x, z],
      [y + 0.19, 0.23, 0.23, x, z],
    ],
    bamboo,
    10,
    woven,
  )
  f.oval([x, y + 0.24, z], [0.28, 0.08, 0.28], cord, 6, woven)
  if (d === 2)
    for (let j = -1; j <= 1; j++) {
      f.oval(
        [x - 0.07 * j, y + 0.33 + 0.044 * j, z + 0.126 * j],
        [0.23, 0.062, 0.069],
        j === 1 ? ivory : 0x92abb4,
        5,
        metal,
      )
      f.beam(
        [x + 0.13 - 0.07 * j, y + 0.32 + 0.044 * j, z + 0.126 * j],
        [x + 0.29 - 0.07 * j, y + 0.34 + 0.044 * j, z + 0.126 * j],
        0.028,
        0x658991,
      )
    }
}

function hull(f: Frame, coat: number, trim: number, d: Detail) {
  // Sections from the stern to the high bow. The last two coordinates
  // bring the keel up and in at the ends, where the stems rake out.
  const stations = [
    [-3.72, 0.112, 0.873, -3.39, 0.258],
    [-2.54, 0.49, 0.627, -2.42, -0.184],
    [-1.68, 0.583, 0.576, -1.68, -0.312],
    [1.68, 0.583, 0.576, 1.68, -0.312],
    [2.61, 0.418, 0.677, 2.46, -0.142],
    [3.85, 0.031, 1.05, 3.32, 0.449],
  ]
  for (let i = 1; i < stations.length; i++) {
    const [x, w, y, k, l] = stations[i - 1],
      [u, b, h, r, t] = stations[i]
    for (const a of [-1, 1]) {
      const top: XYZ = [x, y, a * w],
        end: XYZ = [u, h, a * b]
      const low: XYZ = [k, l, a * 0.285 * w],
        toe: XYZ = [r, t, a * 0.285 * b]
      const slope = (w - b) / (u - x)
      if (!d) {
        f.face([top, end, toe, low], [slope, -0.23, a], coat, planks)
        continue
      }
      const stripe: XYZ = [x + (k - x) * 0.18, y - 0.164, a * 0.94 * w],
        tip: XYZ = [u + (r - u) * 0.18, h - 0.164, a * 0.94 * b]
      f.face([top, end, tip, stripe], [slope, -0.21, a], trim, planks)
      f.face([stripe, tip, toe, low], [slope, -0.37, a], coat, planks)
      f.beam(top, end, 0.05, ivory)
      f.beam(stripe, tip, 0.018, ivory)
      if (d === 2 && i !== 1 && i !== 5)
        f.face(
          [top, end, [r, 0.013, a * 0.32 * b], [k, 0.013, a * 0.32 * w]],
          [-slope, 0.39, -a],
          bamboo,
          planks,
        )
    }
    if (d === 0 || i === 1 || i === 5) {
      f.face(
        [
          [x, y, -w],
          [x, y, w],
          [u, h, b],
          [u, h, -b],
        ],
        [0, 1, 0],
        ivory,
        planks,
      )
    }
    if (d)
      f.face(
        [
          [k, l, -0.285 * w],
          [k, l, 0.285 * w],
          [r, t, 0.285 * b],
          [r, t, -0.285 * b],
        ],
        [0, -1, 0],
        dark,
      )
  }
  if (!d) return
  for (const [x, w, y, k, l] of [stations[0], stations[5]]) {
    f.face(
      [
        [x, y, -w],
        [x, y, w],
        [k, l, 0.285 * w],
        [k, l, -0.285 * w],
      ],
      [Math.sign(x), -0.22, 0],
      coat,
      planks,
    )
    f.beam([x, y, 0], [k, l, 0], 0.051, trim)
  }
  f.box(0, -0.065, 0, 5.16, 0.084, 0.404, dark, planks)
  for (const x of [-1.982, -0.81, 0.84, 1.981])
    f.box(x, 0.43, 0, 0.323, 0.088, Math.abs(x) > 1 ? 0.92 : 1.036, bamboo, planks)
  if (d === 2)
    for (let j = -4; j <= 4; j++)
      for (const a of [-1, 1]) {
        f.beam(
          [j * 0.55, 0.02, a * 0.172],
          [j * 0.55, 0.556, a * (Math.abs(j) < 4 ? 0.554 : 0.502)],
          0.033,
          cut,
        )
      }
}

function outriggers(f: Frame, s: FishingSite, coat: number, d: Detail) {
  for (const a of [-1, 1]) {
    const z = 2.12 * a
    if (d) {
      f.beam([-2.52, 0.02, z], [2.52, 0.02, z], 0.113, cut)
      for (const j of [-1, 1]) {
        f.g.tube([2.51 * j, 0.02, z], [3.06 * j, 0.21, z], 0.114, 0.051, coat, 6, wood, wood)
        if (d === 2)
          for (let i = -2; i < 3; i++) {
            const x = j * (1.61 + 0.049 * i)
            f.beam([x - 0.019, 0.021, z], [x + 0.019, 0.021, z], 0.127, i % 2 === 0 ? cord : ivory)
          }
      }
    } else f.box(0, -0.091, z, 5.63, 0.209, 0.201, cut)
    for (const j of [-1, 1]) {
      const x = 1.61 * j
      f.g.tube([x, 0.643, 0], [x, 0.664, a * 1.46], 0.065, 0.05, bamboo, d ? 6 : 4, wood, wood)
      f.g.tube([x, 0.663, a * 1.44], [x, 0.039, z], 0.063, 0.048, bamboo, d ? 6 : 4, wood, wood)
      if (d) f.beam([x, 0.224, a * 0.437], [x, 0.661, a * 1.32], 0.038, coat)
      if (s.beached && d) f.box(x, -0.98, z, 0.113, 0.94, 0.142, dark)
    }
  }
  if (s.beached && d)
    for (const a of [-1, 1]) f.beam([1.61 * a, -0.428, -0.594], [1.61 * a, -0.428, 0.594], 0.126, dark)
}

function banca(f: Frame, s: FishingSite, d: Detail) {
  const [coat, trim] = colors[s.variant]
  hull(f, coat, trim, d)
  outriggers(f, s, coat, d)
  if (s.variant % 3 === 0) {
    for (const a of [-1, 1]) {
      f.face(
        [
          [-1.29, 2.02, a * 0.946],
          [1.16, 2.02, a * 0.946],
          [1.16, 2.32, 0],
          [-1.29, 2.32, 0],
        ],
        [0, 1, a * 0.31],
        coat,
        woven,
      )
      if (d) {
        for (const x of [-1.12, 1]) f.beam([x, 0.554, a * 0.526], [x, 2.068, a * 0.83], 0.044, ivory)
        f.box(-0.065, 1.923, a * 0.951, 2.48, 0.12, 0.043, trim, woven)
      }
      if (d === 2)
        for (const x of [-0.83, -0.48, 0.53, 0.88]) {
          f.face(
            [
              [x - 0.079, 2.031, a * 0.946],
              [x + 0.079, 2.031, a * 0.946],
              [x + 0.079, 2.331, 0],
              [x - 0.079, 2.331, 0],
            ],
            [0, 1, a * 0.31],
            ivory,
            woven,
          )
        }
    }
  }
  if (!d) return
  if (!s.beached) {
    flag(f, -2.68, 0, 2.93, trim)
    // A line to the pen or a mooring post on the open water.
    if (s.variant === 2) f.beam([3.96, -9.26, 0.22], [3.96, 1.32, 0.22], 0.088, bamboo)
    if (s.variant === 2) f.beam([3.85, 1.05, 0], [3.96, 0.82, 0.22], 0.028, dark)
    else f.beam([1.61, 0.66, 1.44], [s.variant === 0 ? 2.25 : 1.6, 0.75, 2.8], 0.028, dark)
  }
  f.box(-1.99, 0.518, 0, 0.549, 0.282, 0.488, 0x334954, metal)
  f.box(-1.99, 0.8, 0, 0.575, 0.104, 0.51, trim, metal)
  f.box(0.81, 0.519, 0, 0.552, 0.316, 0.497, 0x1b7988, woven)
  f.box(0.81, 0.835, 0, 0.586, 0.086, 0.519, ivory, woven)
  if (d !== 2) return
  basket(f, -0.79, 0.523, 0, d)
  for (const a of [-1, 1]) {
    const side = new Frame(f.g, a < 0 ? 0 : 2)
    side.box(0, 0.149, -0.563, 1.68, 0.268, 0.068, coat)
    text(side, names[s.variant], 0, 0.176, -0.604, 0.043)
    f.beam([a * 1.5, 0.76, -0.587], [a * 2.48, 0.631, 0.316], 0.034, ivory)
    f.oval([a * 2.44, 0.654, 0.287], [0.195, 0.04, 0.144], trim, 5, wood)
  }
}

function drying(f: Frame, s: FishingSite, d: Detail) {
  const net = s.variant % 2 === 0 ? 0x247177 : 0x33517a
  for (const a of [-1, 1]) {
    const x = 2.46 * a
    f.beam([x, -0.51, 0], [x, 2.31, 0], 0.081, bamboo)
    if (d) for (const k of [-1, 1]) f.beam([x - 0.04 * a, -0.5, 0.83 * k], [x, 1.51, 0], 0.048, cut)
  }
  f.beam([-2.71, 2.032, 0], [2.71, 2.032, 0], 0.068, bamboo)
  if (!d) {
    f.panel(-0.76, 0.583, 0, 3.18, 1.43, net, woven)
    return
  }
  // Two bights of hanging net with cork floats and a weighted selvage.
  const cols = d === 2 ? 26 : 14,
    rows = d === 2 ? 8 : 4
  function knot(i: number, j: number): XYZ {
    const t = i / cols,
      fall = j / rows
    const sag = Math.abs(Math.sin(t * Math.PI * 2))
    return [-2.346 + 3.36 * t, 1.98 - fall * (0.898 + 0.642 * sag), -0.09 + 0.081 * Math.sin(t * 21) * fall]
  }
  for (let i = 0; i < cols; i++) {
    f.beam(knot(i, rows), knot(i + 1, rows), 0.026, net)
    if (!(i % 2)) f.oval(knot(i, 0), [0.077, 0.097, 0.092], i % 4 ? 0xe67033 : ivory, 5, woven)
    for (let j = 0; j < rows; j++) {
      const k = (i + j) % 2
      f.g.tube(knot(i, j + k), knot(i + 1, j + 1 - k), 0.014, 0.014, net, 4, woven, woven)
    }
  }
  f.beam([1.08, 1.687, 0], [2.46, 1.687, 0], 0.029, dark)
  f.beam([1.08, 1.687, 0], [1.08, 2.03, 0], 0.023, dark)
  for (let i = 0; i < 6; i++) {
    const x = 1.18 + i * 0.215
    f.beam([x, 1.692, 0], [x, 1.493, 0], 0.021, dark)
    f.oval([x, 1.347, 0], [0.083, 0.217, 0.056], i % 3 === 0 ? ivory : 0xb8ada0, 6, metal)
    f.face(
      [
        [x - 0.077, 1.602, 0],
        [x + 0.077, 1.602, 0],
        [x, 1.471, 0],
      ],
      [0, 0, -1],
      0x75796a,
    )
    if (d === 2) f.oval([x, 1.23, -0.049], [0.018, 0.018, 0.016], dark, 4)
  }
  basket(f, 1.26, -0.06, -0.54, d)
  f.box(1.971, -0.16, -0.661, 0.58, 0.638, 0.59, net, woven)
  f.box(1.971, 0.47, -0.661, 0.63, 0.137, 0.66, ivory)
  if (d === 2)
    for (const a of [-1, 1])
      for (let j = 0; j < 4; j++)
        f.beam([2.46 * a, 1.701 + j * 0.063, 0], [2.46 * a, 1.747 + j * 0.063, 0], 0.097, cord)
}

function shelter(f: Frame, d: Detail) {
  f.box(-6.3, 0.481, 0, 4.36, 0.239, 3.08, bamboo, planks)
  for (const x of [-8.25, -4.35])
    for (const z of [-1.33, 1.33]) f.beam([x, -9.28, z], [x, 3.1, z], 0.095, dark)
  for (const a of [-1, 1]) {
    f.face(
      [
        [-8.95, 3, a * 2],
        [-3.65, 3, a * 2],
        [-3.65, 4.05, 0],
        [-8.95, 4.05, 0],
      ],
      [0, 1, 0.53 * a],
      bamboo,
      thatch,
    )
    if (!d) continue
    const z = 1.4 * a
    f.box(-6.3, 2.922, 2 * a, 5.34, 0.152, 0.147, dark)
    f.box(-6.3, 0.724, z, 2.844, 0.812, 0.055, 0xb0854c, woven)
    f.box(-6.3, 1.532, z, 3.11, 0.073, 0.098, cut)
    for (const x of [-8.25, -4.35]) f.beam([x, 1.88, z], [x + (x < -6 ? 0.73 : -0.73), 3, z], 0.061, bamboo)
    if (d === 2)
      for (let j = 0; j <= 22; j++) {
        const x = -8.85 + j * 0.23
        f.beam([x, 3.02, 2 * a], [x, 2.78 + (j % 5) * 0.043, 2.116 * a], 0.069, j % 3 ? bamboo : cut)
      }
  }
  if (d) {
    f.box(-6.3, 4.01, 0, 5.42, 0.108, 0.122, dark)
    basket(f, -5.02, 0.72, -0.72, d)
    f.box(-7.32, 0.72, 0.26, 1.06, 0.646, 0.994, 0x226b89, planks)
    f.box(-7.32, 1.366, 0.26, 1.108, 0.117, 1.04, ivory)
  }
}

// The mesh drapes from the top line down past the waterline. Lay the
// crossing cords in the net plane so the open diamonds show both ways.
function net(f: Frame, d: Detail, x: number, z: number, width: number, depth: number) {
  const length = Math.hypot(width, depth)
  const dx = width / length,
    dz = depth / length
  const sections = Math.round(length / (d === 2 ? 0.225 : 0.9))
  const point = (t: number, y: number): XYZ => [x + dx * t, y, z + dz * t]
  for (let j = 0; j < sections; j++) {
    const a = (j * length) / sections
    const b = Math.min(length, ((j + 3) * length) / sections)
    for (const side of [-1, 1]) {
      const high = side === 1 ? 0.752 : -0.313,
        low = 0.439 - high
      f.face(
        [point(a, high), point(a + 0.033, high), point(b, low), point(b - 0.033, low)],
        [dz, 0.06, -dx],
        cord,
        woven,
      )
    }
  }
}

function pen(f: Frame, d: Detail) {
  // Four netted ponds. Leave a clear water corridor between the
  // two rows, with checkered marker floats at its mouths.
  for (const side of [-1, 1]) {
    for (const z of [-7.2, 0, 7.2]) {
      const x = 6.3 * side
      f.box(x, 0.045, z, 9.2, 0.195, 0.245, bamboo)
      if (d) {
        f.box(x, 0.72, z, 9.1, 0.081, 0.066, cord)
        net(f, d, x - 4.5, z, 9, 0)
      }
    }
    for (const x of [1.8 * side, 10.8 * side]) {
      f.box(x, 0.066, 0, 0.265, 0.212, 14.55, cut)
      if (d) f.box(x, 0.735, 0, 0.076, 0.074, 14.42, cord)
      for (let j = -2; j <= 2; j++) {
        const z = j * 3.6
        if (!d && Math.abs(j) !== 2) continue
        f.beam([x, -9.31, z], [x, 1.23 + 0.13 * Math.sin(x + z), z], 0.101, bamboo)
        if (!d) continue
        f.beam([x, 0.722, z], [x, 0.851, z], 0.127, dark)
        f.oval([x, 0.15, z], [0.29, 0.211, 0.252], j % 2 ? ivory : 0xe66e39, 6, woven)
        if (d === 2)
          for (let i = 1; i < 5; i++) f.beam([x, i * 0.222, z], [x, i * 0.222 + 0.036, z], 0.111, cut)
      }
      if (d) net(f, d, x, -7.2, 0, 14.4)
    }
    if (d) flag(f, 10.8 * side, side * 7.2, 2.86, side < 0 ? 0xf3b526 : 0xd23e35)
  }
  shelter(f, d)
}

export const fishing: ProvinceSite[] = fishingSites.map((s) => ({
  ...s,
  name:
    s.kind === "pen"
      ? "Taal fish pens"
      : s.kind === "rack"
        ? "Drying nets " + s.variant
        : "Bangka " + names[s.variant],
  radius: Math.hypot(s.width, s.depth) * 0.5 + 1,
  model(d) {
    const f = new Frame(new Geometry())
    if (s.kind === "pen") pen(f, d)
    else if (s.kind === "rack") drying(f, s, d)
    else banca(f, s, d)
    return f.g
  },
}))
