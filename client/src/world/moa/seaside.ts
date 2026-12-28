import {
  eaveRise,
  eaveRoot,
  seasideDirectory,
  seasideEave,
  seasidePortals,
  seasideWall as wall,
  transom,
} from "../../../../shared/moa/seaside.js"
import { levelY, plaza } from "../../../../shared/moa/site.js"
import { Frame, glass, light, metal, plaster, wood } from "../../rendering/frame.js"
import { TAU, type XYZ } from "../../rendering/geometry.js"
import {
  aqua,
  bright,
  gold,
  ink,
  navy,
  pearl,
  screen,
  sign,
  terrazzo,
  type Detail,
  type Exhibit,
} from "./kit.js"

// Along this elevation a Frame's +X follows the shore north, and -Z
// faces the bay. Only the seven open portals have projecting eaves.
const sky = levelY(4),
  east = Math.PI / 2
const brass = 0xd9af6b,
  steel = 0x48708a,
  teal = 0x078da2,
  lagoon = 0x07669c
const blue = 0x123888,
  night = 0x0a214d,
  flame = 0xf14e31,
  pink = 0xf259a8
const sides = [-1, 1] as const

const portals = seasidePortals.map((p) => ({
  ...p,
  tint: p.v === -176 ? pink : !p.v || Math.abs(p.v) === 138 ? gold : aqua,
}))
type Portal = (typeof portals)[number]

function strip(f: Frame, a: XYZ, b: XYZ, r: number, tint: number, finish = metal, n = 5) {
  f.g.tube(f.at(...a), f.at(...b), r, r, tint, n, finish, finish)
}
function band(
  f: Frame,
  v: number,
  z: number,
  y: number,
  h: number,
  nextY: number,
  nextH: number,
  out: number,
  tint: number,
  finish = plaster,
) {
  f.face(
    [
      [v, y, -out],
      [z, nextY, -out],
      [z, nextY + nextH, -out],
      [v, y + h, -out],
    ],
    [0, 0, -1],
    tint,
    finish,
  )
}
function disc(f: Frame, v: number, y: number, out: number, r: number, color: number, n: number) {
  const point = (i: number): XYZ => [v + r * Math.cos((i * TAU) / n), y + r * Math.sin((i * TAU) / n), -out]
  for (let i = 0; i < n; i++) f.face([[v, y, -out], point(i), point(i + 1)], [0, 0, -1], color, light)
}

function canopy(f: Frame, p: Portal, d: Detail) {
  const { v, w, tint } = p
  const kind = Math.abs(v)
  const panels = d === 2 ? 32 : d ? 16 : 8
  function profile(t: number) {
    const edge = seasideEave(p, t)
    return (s: number, dy = 0): XYZ => [
      edge.v,
      edge.y - eaveRise * (1 - s) + dy,
      -(eaveRoot + s * (edge.out - eaveRoot)),
    ]
  }

  for (let i = 0; i < panels; i++) {
    const a = profile((2 * i) / panels - 1),
      b = profile((2 * (i + 1)) / panels - 1)
    const A = a(1),
      B = b(1)
    const normal: XYZ = [(B[2] - A[2]) / (B[0] - A[0]), 0, -1]
    const shell = (start: number, end: number, y: number, tone: number, finish: number) => {
      f.face([a(start, y), b(start, y), b(end, y), a(end, y)], [0, 1, 0.13], tone, finish)
    }
    if (!d) {
      shell(0, 1, 0, pearl, plaster)
    } else {
      shell(0, 0.23, 0, pearl, plaster)
      shell(0.23, 0.79, -0.071, 0x72c5da, glass)
      shell(0.79, 1, 0, bright, plaster)
      shell(0, 0.23, -0.19, 0xb68b62, wood)
      shell(0.79, 1, -0.21, 0xdcaf77, wood)
      strip(f, a(0, -0.1), a(1, -0.063), 0.058, bright)
      if (d === 2) {
        strip(f, a(0.23, -0.095), b(0.23, -0.095), 0.066, brass)
        strip(f, a(0.793, -0.1), b(0.793, -0.1), 0.073, brass)
        if (i % 4 === 0) strip(f, a(0.04, 0.87), a(0.86, 0.02), 0.044, steel)
        if (i % 2 === 0) strip(f, a(0.88, -0.224), b(0.88, -0.224), 0.039, 0xffecd2, light)
      }
    }
    f.face([a(1, -0.48), b(1, -0.48), b(1, 0.083), a(1, 0.083)], normal, pearl)
    function rim(p: XYZ): XYZ {
      return [p[0], p[1], p[2] - 0.026]
    }
    f.face([rim(a(1, -0.488)), rim(b(1, -0.488)), rim(b(1, -0.347)), rim(a(1, -0.347))], normal, tint, light)
    if (i === 0 || i === panels - 1) {
      const edge = i === 0 ? a : b
      f.face([edge(0), edge(1), edge(1, -0.49), edge(0, -0.22)], [i ? -1 : 1, 0, 0], pearl)
    }
  }
  const { bottom: h, length, out, height, depth } = seasideDirectory(p)
  f.box(v, h, -out, length, height, depth, navy, metal)
  const front = wall + out + depth / 2
  const back = wall + out - depth / 2
  sign(f.g, p.name, front + 0.016, h + 0.081, v, length - 0.19, 0.99, east, navy, bright, "directory")
  sign(f.g, "SM BY THE BAY", back - 0.016, h + 0.071, v, length - 0.19, 1, -east, teal, bright, "directory")
  f.panel(v, transom.bottom + 0.04, -0.057, w - 0.19, transom.height - 0.04, 0x82c6d6, glass)
  f.box(v, transom.bottom, -transom.out, w - 0.12, 0.11, transom.depth, ink, metal)
  if (d) {
    const n = kind === 0 ? 14 : 6
    for (let j = 1; j < n; j++)
      f.box(v + w * (j / n - 0.5), plaza + 5.77, -0.105, 0.083, 2.19, 0.16, steel, metal)
    f.box(v, h - 0.047, -out, length + 0.095, 0.058, depth + 0.05, tint, light)
    for (const k of sides) {
      strip(
        f,
        [v + k * length * 0.43, h + 1.1, -0.44],
        [v + k * length * 0.43, h + 1.73, -0.41],
        0.058,
        steel,
      )
      if (d === 2) {
        const x = v + k * (w / 2 - 1.02)
        f.box(x, plaza + 5.6, -0.215, 0.376, 0.151, 0.29, ink, metal)
        f.box(x, plaza + 5.55, -0.277, 0.143, 0.089, 0.105, aqua, light)
      }
    }
  }
}

function threshold(f: Frame, p: Portal, d: Detail) {
  const { w, v } = p
  const h = plaza + 0.036
  const x = w / 2 - 0.48
  f.face(
    [
      [v - x, h, -0.02],
      [v + x, h, -0.02],
      [v + x, h, -3.79],
      [v - x, h, -3.79],
    ],
    [0, 1, 0],
    0xd0c9ac,
    terrazzo,
  )
  if (!d) return
  const n = Math.floor(w / 1.65)
  for (let i = 0; i < n; i++) {
    const u = v + x * (-1 + ((i + 0.5) * 2) / n),
      r = (0.83 * x) / n
    f.face(
      [
        [u - r, h + 0.009, -1.875],
        [u, h + 0.009, -0.47],
        [u + r, h + 0.009, -1.875],
        [u, h + 0.009, -3.28],
      ],
      [0, 1, 0],
      i % 2 ? teal : navy,
      terrazzo,
    )
    if (d === 2)
      f.face(
        [
          [u - r * 0.65, h + 0.023, -1.875],
          [u, h + 0.023, -1.1],
          [u + r * 0.65, h + 0.023, -1.875],
          [u, h + 0.023, -2.65],
        ],
        [0, 1, 0],
        i % 2 ? pearl : gold,
        terrazzo,
      )
  }
  for (const k of sides) {
    // Both sliding leaves are parked over the fixed glass. All the way
    // through the surveyed opening the only surface underfoot is tile.
    const jamb = v + k * (w * 0.5 + 0.26),
      leaf = jamb + 1.84 * k
    f.box(jamb, plaza, -0.155, 0.41, 7.97, 0.27, pearl, metal)
    f.panel(jamb, plaza + 0.34, -0.297, 0.13, 5.23, p.tint, light)
    f.panel(leaf, plaza + 0.154, -0.21, 3.16, 4.12, 0x86bbc4, glass)
    f.box(leaf, plaza + 4.29, -0.19, 3.23, 0.13, 0.18, brass, metal)
    for (const a of sides) f.box(leaf + a * 1.55, plaza + 0.1, -0.216, 0.066, 4.21, 0.12, steel, metal)
    if (d === 2) {
      f.panel(leaf, plaza + 0.192, -0.282, 3.14, 0.113, brass, metal)
      f.box(jamb + k * 0.553, plaza + 0.95, -0.313, 0.067, 1.16, 0.068, brass, metal)
      for (let i = 0; i < 8; i++)
        f.panel(leaf + (i - 3.5) * 0.375, plaza + 1.648, -0.275, 0.193, 0.095, bright)
    }
  }
}

// The wall plane at +.21 m is the shared grip line. The wave bands and
// capiz-inspired fins stay shallow, including where the wall changes floor.
function glazing(f: Frame, p: Portal, d: Detail) {
  const { start, end, w, v } = p
  const n = Math.ceil((end - start) / (d === 2 ? 1.64 : d ? 3.28 : 6.56))
  function line(z: number, level: number) {
    const drift = Math.cos(z * 0.089 + level * 0.73)
    return plaza + level * 8 - (level === 3 ? 1.75 : 1.09) + drift * 0.39 + 0.19 * Math.sin(z * 0.175)
  }
  for (let k = 1; k <= 3; k++)
    for (let j = 0; j < n; j++) {
      const a = start + ((end - start) * j) / n,
        b = start + ((end - start) * (j + 1)) / n
      const x = line(a, k),
        y = line(b, k)
      const A = k === 3 ? sky - 0.09 : x + 1.01,
        B = k === 3 ? sky - 0.09 : y + 1.01
      band(f, a, b, x, A - x, y, B - y, 0.228, k === 2 ? 0xe5e4d8 : pearl)
      if (d) {
        band(
          f,
          a,
          b,
          x - 0.112,
          0.136,
          y - 0.112,
          0.136,
          0.242,
          k === 1 ? brass : k === 2 ? teal : steel,
          metal,
        )
        band(f, a, b, A - 0.087, 0.075, B - 0.087, 0.075, 0.246, bright, light)
        if (d === 2) band(f, a, b, x + 0.25, 0.034, y + 0.25, 0.034, 0.235, 0xccc9bd, metal)
      }
    }
  for (const s of sides) {
    const a = s < 0 ? start : v + w / 2,
      b = s < 0 ? v - w / 2 : end
    const span = b - a
    f.panel((a + b) / 2, plaza + 0.031, -0.207, span, 0.32, ink, metal)
    if (d) f.panel((a + b) / 2, plaza + 0.36, -0.217, span, 0.09, brass, metal)
  }

  const count = Math.ceil((end - start) / 4.35)
  for (let i = 0; i < count; i++) {
    const at = start + ((i + 0.5) * (end - start)) / count
    if (Math.abs(at - v) < w / 2 + 3.69 || Math.abs(Math.abs(at) - 85) < 2.25) continue
    const h = sky - plaza - 0.28
    if (!d) {
      f.panel(at, plaza + 0.08, -0.242, 0.52, h, bright)
      continue
    }
    const rhythm = 0.5 + 0.37 * Math.cos(at * 0.22)
    const left = at - rhythm / 2,
      right = at + rhythm / 2
    for (const k of sides) {
      const x = k < 0 ? left : right
      f.face(
        [
          [x, plaza + 0.37, -0.18],
          [at, plaza + 0.37, -0.287],
          [at, sky - 0.19, -0.287],
          [x, sky - 0.19, -0.18],
        ],
        [k * 0.72, 0, -1],
        k < 0 ? bright : 0xc4c2ad,
        metal,
      )
    }
    if (d === 2) {
      for (const floor of [plaza + 0.46, plaza + 8.46, plaza + 16.46])
        f.panel(at, floor, -0.291, 0.059, 5.39, brass, metal)
      f.panel(at, plaza + 0.61, -0.301, 0.175, 1.2, 0x98d2d0, light)
    }
  }
}

// Square-ended metal channel letters. The face, shadow and folded sides
// occupy separate planes so the relief stays readable at grazing angles.
function stroke(f: Frame, d: Detail, x: number, y: number, z: number, h: number, w: number, tint: number) {
  const length = Math.hypot(z - x, h - y)
  const c = (z - x) / length,
    s = (h - y) / length,
    r = w / 2
  const section = (a: number, b: number, t: number, out: number): XYZ => [a - r * t * s, b + r * t * c, -out]
  const a = (t: number, out: number) => section(x, y, t, out)
  const b = (t: number, out: number) => section(z, h, t, out)
  if (d) {
    const a0 = a(-1, 0.328),
      b0 = b(-1, 0.328),
      a1 = a(1, 0.328),
      b1 = b(1, 0.328)
    f.face([a0, a1, a(1, 0.369), a(-1, 0.369)], [-c, -s, 0], steel, metal)
    f.face([b0, b1, b(1, 0.369), b(-1, 0.369)], [c, s, 0], steel, metal)
    for (const k of sides)
      f.face(
        [a(k, 0.328), b(k, 0.328), b(k, 0.369), a(k, 0.369)],
        [-k * s, k * c, 0],
        k > 0 ? silverBlue : ink,
        metal,
      )
  }
  f.face([a(-1, 0.37), b(-1, 0.37), b(1, 0.37), a(1, 0.37)], [0, 0, -1], tint, light)
  if (d === 2) {
    const edge = tint === blue ? 0x4780bd : tint === flame ? 0xff8b68 : 0x95efff
    f.face([a(0.95, 0.375), b(0.95, 0.375), b(1, 0.375), a(1, 0.375)], [0, 0, -1], edge, metal)
  }
}

const silverBlue = 0xb4d8e6
function letter(
  f: Frame,
  d: Detail,
  glyph: "M" | "A" | "I" | "X",
  v: number,
  y: number,
  w: number,
  h: number,
  t: number,
  tint: number,
) {
  const line = (a: number, b: number, c: number, e: number) =>
    stroke(f, d, v + w * a, y + h * b, v + w * c, y + h * e, t, tint)
  if (glyph === "M") {
    line(0, 0, 0, 1)
    line(0, 0.94, 0.55, 0.38)
    line(0.45, 0.38, 1, 0.94)
    line(1, 0, 1, 1)
  } else if (glyph === "A") {
    line(0, 0.018, 0.55, 0.984)
    line(0.45, 0.984, 1, 0.018)
    line(0.2, 0.334, 0.8, 0.334)
  } else if (glyph === "I") line(0.5, 0, 0.5, 1)
  else {
    line(0, 0.042, 1, 0.958)
    line(1, 0.042, 0, 0.958)
  }
}

function ring(
  f: Frame,
  v: number,
  y: number,
  out: number,
  r: number,
  width: number,
  tint: number,
  n: number,
) {
  function at(j: number, radius: number): XYZ {
    return [v + radius * Math.cos((j * TAU) / n), y + radius * Math.sin((j * TAU) / n), -out]
  }
  for (let j = 0; j < n; j++)
    f.face([at(j, r), at(j + 1, r), at(j + 1, r - width), at(j, r - width)], [0, 0, -1], tint, light)
}

function sailboat(f: Frame, v: number, y: number, r: number, out: number) {
  const at = (x: number, h: number): XYZ => [v + x * r, y + h * r, -out]
  const normal: XYZ = [0, 0, -1]
  f.face([at(-0.71, -0.4), at(0.78, -0.4), at(0.46, -0.675), at(-0.52, -0.675)], normal, navy)
  f.face([at(-0.064, 0.848), at(-0.064, -0.307), at(-0.718, -0.307)], normal, bright, light)
  f.face([at(0.018, 0.608), at(0.018, -0.307), at(0.746, -0.307)], normal, flame, light)
}

// Large ivory lens over the central opening. Its O frames a banca at
// sunset and the other two letters follow the mall's blue and red colours.
function monogram(f: Frame, d: Detail) {
  const n = d === 2 ? 64 : d ? 36 : 20
  const curve = (x: number) => {
    const t = x / 26
    return [plaza + 8.06 + 4.61 * t * t, plaza + 21.88 - 3.05 * t * t]
  }
  for (let i = 0; i < n; i++) {
    const a = (52 * i) / n - 26,
      b = (52 * (i + 1)) / n - 26
    const [lo, hi] = curve(a),
      [l, h] = curve(b)
    band(f, a, b, lo, hi - lo, l, h - l, 0.306, i % 3 === 1 ? bright : pearl)
    band(f, a, b, lo - 0.174, 0.204, l - 0.174, 0.204, 0.313, brass, metal)
    band(f, a, b, hi - 0.163, 0.21, h - 0.163, 0.21, 0.313, teal, metal)
    if (d === 2) {
      f.panel(a, lo, -0.31, 0.031, hi - lo, 0xcbbfb0, metal)
      band(f, a, b, lo + 0.08, 0.09, l + 0.08, 0.09, 0.315, 0xffdfa6, light)
    }
  }
  const low = plaza + 10.17,
    mid = low + 4.62
  letter(f, d, "M", -15.82, low, 8.73, 9.24, 1.91, blue)
  letter(f, d, "A", 6.65, low, 9.62, 9.24, 1.97, flame)
  ring(f, 0, mid, 0.364, 5.49, 1.91, blue, n)
  disc(f, 0, mid, 0.319, 3.18, gold, n)
  sailboat(f, 0, mid, 3.22, 0.333)
  if (d) {
    ring(f, 0, mid, 0.376, 5.54, 0.108, lagoon, n)
    ring(f, 0, mid, 0.376, 3.61, 0.105, teal, n)
    for (const k of sides)
      for (let j = 0; j < 3; j++) {
        const v = k * (19.59 + 1.64 * j)
        f.panel(v, mid - 1.43 + j * 0.261, -0.32, 0.53, 2.86 - j * 0.522, j === 1 ? brass : lagoon, metal)
      }
  }
}

// A low-relief capiz lattice in the long glass wings keeps light passing
// through the centre of each diamond, leaving views into the galleries.
function lattice(f: Frame, p: Portal, d: Detail) {
  const s = Math.sign(p.v)
  const center = 63 * s
  const n = d === 2 ? 9 : d ? 6 : 4
  const w = 32 / n
  for (let j = 0; j < n; j++)
    for (let k = 0; k < 2; k++) {
      const v = center + (j + 0.5 - n / 2) * w
      const y = plaza + 11.68 + 6.42 * k + 0.57 * Math.sin(0.17 * v)
      const at = (i: number, r = 1): XYZ => [
        v + (Math.cos((i * Math.PI) / 2) * r * w) / 2,
        y + 3.21 * Math.sin((i * Math.PI) / 2) * r,
        -0.316,
      ]
      for (let i = 0; i < 4; i++) {
        const tone = (j + k + i) % 3 === 0 ? brass : pearl
        f.face([at(i), at(i + 1), at(i + 1, 0.77), at(i, 0.77)], [0, 0, -1], tone, metal)
        if (d === 2)
          f.face([at(i, 0.74), at(i + 1, 0.74), at(i + 1, 0.62), at(i, 0.62)], [0, 0, -1], teal, metal)
      }
      if (d && (j + k) % 3 === 0)
        f.face([at(0, 0.58), at(1, 0.58), at(2, 0.58), at(3, 0.58)], [0, 0, -1], 0x65bac5, glass)
    }
  const v = s * 94.8,
    y = plaza + 15.36
  disc(f, v, y, 0.317, 5.82, bright, n * 5)
  disc(f, v, y, 0.333, 5.51, blue, n * 5)
  sign(f.g, "SM", wall + 0.352, y - 3.08, v, 8.48, 6.1, east, blue, bright, "monogram")
}

function seascape(f: Frame, p: Portal, d: Detail) {
  const s = Math.sign(p.v),
    v = 131 * s
  const n = d === 2 ? 55 : d ? 32 : 16
  const mid = plaza + 15.6
  const point = (t: number) => {
    const size = Math.sin(t * Math.PI)
    const tide = Math.sin(t * TAU + 1.83) * 0.78
    const hi = mid + size * 5.36 + tide
    const low = mid - size * 6.32 + tide
    return { x: v - 22 + 44 * t, hi, low }
  }
  const ocean = s === 1 ? [0x32c2cf, 0x0785a8, 0x064f86] : [0xef8c52, 0xb2547e, 0x4e4086]
  for (let i = 0; i < n; i++) {
    const a = point(i / n),
      b = point((i + 1) / n)
    band(f, a.x, b.x, a.low, a.hi - a.low, b.low, b.hi - b.low, 0.31, s === 1 ? 0xb1edf4 : 0xffcd88, screen)
    band(f, a.x, b.x, a.hi, 0.29, b.hi, 0.29, 0.337, bright, metal)
    band(f, a.x, b.x, a.low - 0.42, 0.42, b.low - 0.42, 0.42, 0.337, pearl, metal)
    for (let j = 0; j < 3; j++) {
      const wave = (x: number) => 0.49 - 0.145 * j + 0.061 * Math.sin(x * 0.29 + j * 2.2)
      band(
        f,
        a.x,
        b.x,
        a.low,
        (a.hi - a.low) * wave(a.x),
        b.low,
        (b.hi - b.low) * wave(b.x),
        0.345 + j * 0.012,
        ocean[j],
        screen,
      )
      if (d === 2 && i % 3 === 0)
        band(
          f,
          a.x,
          b.x,
          a.low + (a.hi - a.low) * wave(a.x) - 0.11,
          0.085,
          b.low + (b.hi - b.low) * wave(b.x) - 0.11,
          0.085,
          0.371,
          pearl,
          light,
        )
    }
  }
  disc(f, v + 3.42 * s, mid + 1.11, 0.327, 2.78, s === 1 ? 0xffd351 : 0xfff3c9, n)
  sailboat(f, v - 5.3 * s, mid + 1.59, 3.72, 0.379)
  if (d) {
    for (let i = 0; i < 6; i++) {
      const z = v + s * (6.13 + i * 1.11)
      const h = mid + 2.59 - i * 0.187 + 0.4 * Math.sin(i * 1.68)
      for (const k of sides) band(f, z, z + 0.49 * k, h, 0.116, h + 0.33, 0.061, 0.339, ink)
    }
  }
}

function stars(f: Frame, v: number, y: number, size: number, tint: number) {
  for (let i = 0; i < 4; i++) {
    const ray = (a: number, l: number): XYZ => [
      v + l * size * Math.cos(a),
      y + l * size * Math.sin(a),
      -0.353,
    ]
    const a = (i * Math.PI) / 2
    f.face([ray(a, 1), ray(a + 0.77, 0.27), ray(a + Math.PI / 2, 1), [v, y, -0.353]], [0, 0, -1], tint, light)
  }
}

function theater(f: Frame, p: Portal, d: Detail) {
  const imax = p.v > 0,
    v = imax ? 203 : -203
  const n = d === 2 ? 76 : d ? 46 : 24
  const profile = (t: number) => {
    const wave = Math.sin(2.74 * t) * 0.48
    return {
      x: v + t * 42,
      high: plaza + 22.48 - 5.36 * t * t + wave,
      low: plaza + 8.62 + 4.66 * t * t + wave,
    }
  }
  const base = imax ? night : 0x342053
  const accent = imax ? 0x47d5ff : pink
  for (let j = 0; j < n; j++) {
    const a = profile((2 * j) / n - 1),
      b = profile((2 * (j + 1)) / n - 1)
    band(f, a.x, b.x, a.low, a.high - a.low, b.low, b.high - b.low, 0.306, base, screen)
    for (const k of sides) {
      const edge = k > 0 ? a.high : a.low,
        bEdge = k > 0 ? b.high : b.low
      band(f, a.x, b.x, edge - 0.23, 0.46, bEdge - 0.23, 0.46, 0.32, bright, metal)
      band(f, a.x, b.x, edge - k * 0.32 - 0.09, 0.18, bEdge - k * 0.32 - 0.09, 0.18, 0.33, accent, light)
    }
    const t = (j + 0.5) / n
    if (d && Math.abs(t - 0.5) > 0.21) {
      const count = d === 2 ? 5 : 2
      for (let k = 0; k < count; k++) {
        const wave = (v: number, y: number, h: number) =>
          y + (h - y) * (0.3 + 0.041 * k + 0.082 * Math.cos(v * 0.264 + k * 0.58))
        band(
          f,
          a.x,
          b.x,
          wave(a.x, a.low, a.high),
          0.11,
          wave(b.x, b.low, b.high),
          0.11,
          0.335,
          k % 2 ? accent : lagoon,
          screen,
        )
      }
    }
  }
  const y = plaza + 12.52
  if (imax) {
    letter(f, d, "I", v - 14.92, y, 1.4, 6.69, 1.96, accent)
    letter(f, d, "M", v - 11.53, y, 7.17, 6.69, 1.69, accent)
    letter(f, d, "A", v - 2.3, y, 7.74, 6.69, 1.54, accent)
    letter(f, d, "X", v + 7.21, y, 7.9, 6.69, 1.82, accent)
    for (const k of sides) {
      disc(f, v + 23.06 * k, y + 4.42, 0.333, 1.69, 0x0d5da6, d ? 18 : 10)
      ring(f, v + 23.06 * k, y + 4.42, 0.339, 1.84, 0.127, accent, d ? 22 : 11)
    }
  } else {
    sign(f.g, "SM GAME PARK", wall + 0.362, y - 0.18, v, 33, 7.13, east, base, bright, "arcade")
    for (const [w, h] of [
      [1.34, 4.6],
      [4.6, 1.34],
    ])
      f.panel(v - 22.66, y + 3.28 - h / 2, -0.358, w, h, aqua, light)
    for (const k of sides) {
      disc(f, v + 22.66 + k * 1.56, y + 3.28, 0.354, 0.84, k > 0 ? pink : gold, 12)
      disc(f, v + 22.66, y + 3.28 + k * 1.56, 0.354, 0.84, k > 0 ? teal : bright, 12)
    }
  }
  sign(f.g, "SM CINEMA", wall + 0.363, plaza + 9.62, v, 12.78, 1.85, east, base, bright, "film")
  if (!d) return
  for (const k of sides)
    for (let j = 0; j < (d === 2 ? 16 : 6); j++) {
      const z = v + k * (26.62 + j * 0.741)
      const h = plaza + 16.41 + 0.87 * Math.sin(j * 5.28) + Math.cos(j * 2.4)
      stars(f, z, h, j % 4 ? 0.19 : 0.33, j % 3 ? bright : accent)
    }
}

// Backing the poster cases is the unbroken wall of the cinema. Individual
// pierced aluminium frames give the street a human scale below the marquee.
function lightboxes(f: Frame, p: Portal, d: Detail) {
  const s = Math.sign(p.v)
  const y = plaza + 0.6
  for (let j = 0; j < 4; j++) {
    const v = s * (192.5 + j * 14.78)
    const accent = [0xff8961, 0x51ddd6, 0xc88ad7, 0xffd766][j]
    f.box(v, y, -0.234, 6.72, 5.92, 0.163, ink, metal)
    f.panel(v, y + 0.166, -0.323, 6.41, 5.59, night, screen)
    disc(f, v, y + 3.17, 0.331, 1.94, accent, d ? 20 : 10)
    if (j % 2) sailboat(f, v, y + 3.27, 1.78, 0.352)
    else {
      const n = d === 2 ? 27 : 13
      for (let i = 0; i < n; i++) {
        const x = ((i - (n - 1) / 2) * 5.64) / n,
          h = 1.37 + 0.94 * Math.sin(i * 13.96) + 0.67 * Math.cos(i * 7.02)
        f.panel(v + x, y + 0.52, -0.348, 5.7 / n, h, lagoon, screen)
        if (d === 2 && h > 1.1)
          for (let k = 0; k < 4; k++) f.panel(v + x, y + 0.71 + 0.22 * k, -0.354, 0.079, 0.089, bright, light)
      }
    }
    if (d) {
      for (const k of sides) {
        f.panel(v + 3.17 * k, y + 0.17, -0.347, 0.067, 5.58, accent, light)
        for (let i = 0; i < 8; i++)
          f.panel(v + 2.92 * k, y + 0.42 + i * 0.65, -0.351, 0.161, 0.249, silverBlue, metal)
      }
      f.panel(v, y + 0.26, -0.362, 5.6, 0.144, brass, metal)
      if (d === 2)
        for (let i = 0; i < 6; i++)
          stars(f, v + (i - 2.5) * 0.82, y + 5 + 0.247 * Math.sin(i * 1.49), 0.114, bright)
    }
  }
}

export const seasideExhibits: Exhibit[] = portals.map((p) => {
  const v = (p.start + p.end) / 2
  return {
    name: "Seaside • " + p.name + " " + p.v,
    zone: "outside",
    u: wall + 1.95,
    y: plaza + 12,
    v,
    radius: Math.hypot((p.end - p.start) / 2, 1.95) + 0.021,
    draw(g, d) {
      const f = new Frame(g, 1, wall)
      glazing(f, p, d)
      threshold(f, p, d)
      canopy(f, p, d)
      switch (Math.abs(p.v)) {
        case 0:
          monogram(f, d)
          break
        case 70:
          lattice(f, p, d)
          break
        case 138:
          seascape(f, p, d)
          break
        case 176:
          theater(f, p, d)
          lightboxes(f, p, d)
      }
    },
  }
})
