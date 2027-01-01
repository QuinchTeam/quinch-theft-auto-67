import { Frame, metal, light, glass, plaster, wood } from "../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { ends } from "../../../../shared/moa/galleries.js"
import { levelY, plaza, wallAt, topAt, baseAt, canopyPoint, canopyY } from "../../../../shared/moa/site.js"
import {
  aqua,
  bright,
  gold,
  ink,
  navy,
  pearl,
  glowStrip,
  rod,
  sign,
  screen,
  type Detail,
  type Exhibit,
} from "./kit.js"

const blue = 0x1249a8,
  lime = 0xa4f0cc

// Draw the portal lettering along the bowed skin, including the shadow return
// of each stroke. These dimensions also keep the name legible from High Street.
const strokes: Record<string, number[][]> = {
  M: [[0, 0, 0, 1, 0.5, 0.37, 1, 1, 1, 0]],
  A: [
    [0, 0, 0.5, 1, 1, 0],
    [0.23, 0.35, 0.77, 0.35],
  ],
  L: [[0, 1, 0, 0, 1, 0]],
  O: [[0.22, 0, 0.78, 0, 1, 0.22, 1, 0.78, 0.78, 1, 0.22, 1, 0, 0.78, 0, 0.22, 0.22, 0]],
  F: [
    [0, 0, 0, 1, 1, 1],
    [0, 0.51, 0.76, 0.51],
  ],
  S: [
    [
      1, 0.89, 0.78, 1, 0.21, 1, 0, 0.8, 0, 0.64, 0.22, 0.53, 0.8, 0.47, 1, 0.32, 1, 0.16, 0.8, 0, 0.2, 0, 0,
      0.13,
    ],
  ],
  I: [[0.5, 0, 0.5, 1]],
}

// Wide strokes on the horizon need only their front face. Keep the
// lettering in the same place as the rods on the street-level frontage.
function ribbon(f: Frame, a: XYZ, b: XYZ, tint: number) {
  const dy = b[1] - a[1], dz = b[2] - a[2]
  const width = 0.64 / Math.hypot(dy, dz)
  const edge = ([x, y, z]: XYZ, s: number): XYZ => [x, y + s * dz * width, z - s * dy * width]
  f.face([edge(a, -1), edge(a, 1), edge(b, 1), edge(b, -1)], [-1, 0, 0], tint, light)
}

function title(g: Geometry, flat?: Frame) {
  const word = "MALL OF ASIA"
  let station = 109
  for (let i = 0; i < word.length; i++) {
    const letter = word[i],
      italic = i >= 8
    const w = letter === "I" ? 1.8 : letter === "M" ? 5.1 : 4.23
    if (letter !== " ")
      for (const stroke of strokes[letter]) {
        function vertex(j: number, shadow: boolean): XYZ {
          const z = station - w * stroke[j] - (italic ? 1.38 * stroke[j + 1] : 0)
          return [
            wallAt(z) - (shadow ? 0.84 : 1.42),
            24.05 + 0.018 * z + stroke[j + 1] * 5.48 - (shadow ? 0.28 : 0),
            z,
          ]
        }
        for (let j = 0; j < stroke.length - 2; j += 2) {
          const tint = italic ? 0xed451e : 0x123b9a
          if (flat) ribbon(flat, vertex(j, false), vertex(j + 2, false), tint)
          else {
            rod(g, vertex(j, true), vertex(j + 2, true), 0.62, 0x68798b, metal)
            rod(g, vertex(j, false), vertex(j + 2, false), 0.55, tint, light, 8)
          }
        }
      }
    station -= letter === " " ? 4.3 : w + 1.95
  }
}

const badgeZ = -82

export function skylineTitle(f: Frame) {
  title(f.g, f)
  const x = wallAt(badgeZ) - 2.8
  const at = (i: number): XYZ => [x, 26 + 8 * Math.sin(i * TAU / 12), badgeZ + 8 * Math.cos(i * TAU / 12)]
  for (let i = 1; i < 11; i++) f.face([at(0), at(i), at(i + 1)], [-1, 0, 0], blue, light)
  for (const letter of ["S", "M"]) {
    const z = badgeZ + (letter === "S" ? 5.5 : -0.9)
    for (const stroke of strokes[letter]) {
      const point = (i: number): XYZ => [x - 1, 23 + stroke[i + 1] * 6, z - stroke[i] * 4.6]
      for (let i = 0; i < stroke.length - 2; i += 2) ribbon(f, point(i), point(i + 2), bright)
    }
  }
}

function badge(g: Geometry) {
  const f = new Frame(g)
  const z = badgeZ,
    x = wallAt(z) - 1
  for (const [u, r, c] of [
    [x, 8.4, 0xdcecff],
    [x - 0.45, 7.96, blue],
  ]) {
    const n = 48
    for (let i = 0; i < n; i++) {
      function at(t: number): XYZ {
        return [u, 26 + r * Math.sin(t), z + r * Math.cos(t)]
      }
      f.face([[u, 26, z], at((i * TAU) / n), at(((i + 1) * TAU) / n)], [-1, 0, 0], c, light)
    }
  }
  sign(g, "SM", x - 0.55, 21, z, 13, 10, -Math.PI / 2, blue, bright, "monogram")
}

function wings(g: Geometry, detail: Detail) {
  const f = new Frame(g)
  // The two white ribbon facades splay toward the pedestrian streets, with
  // a bevel along each top edge and a recessed LED strip below.
  for (const side of ends) {
    const n = detail ? 48 : 16
    for (let i = 0; i < n; i++) {
      const v = side * (13 + (109 * i) / n),
        z = side * (13 + (109 * (i + 1)) / n)
      const u = wallAt(v),
        x = wallAt(z)
      const lo = baseAt(v),
        hi = topAt(v),
        b = baseAt(z),
        t = topAt(z)
      const normal: XYZ = [-1, 0.018, (u - x) / (v - z)]
      function band(h1: number, h2: number, a: number, b: number, dx: number, tint: number, finish: number) {
        f.face(
          [
            [u + dx, h1, v],
            [x + dx, h2, z],
            [x + dx, b, z],
            [u + dx, a, v],
          ],
          normal,
          tint,
          finish,
        )
      }
      band(lo, b, hi, t, 0, i % 4 === 3 ? 0xf4f4f3 : 0xfffdf4, plaster)
      band(lo + 0.12, b + 0.12, lo + 0.62, b + 0.62, -0.16, side === 1 ? 0xf879c5 : 0x36c8ec, light)
      band(hi - 0.36, t - 0.36, hi + 0.12, t + 0.12, -0.11, bright, metal)
      f.face(
        [
          [u, hi, v],
          [x, t, z],
          [-132, 32.05, z],
          [-132, 32.05, v],
        ],
        [0, 1, 0],
        0xc1cdd0,
        metal,
      )
      f.face(
        [
          [u, lo, v],
          [x, b, z],
          [-131.91, b, z],
          [-131.91, lo, v],
        ],
        [0, -1, 0],
        0xb09c82,
        wood,
      )
      f.face(
        [
          [u + 0.3, lo, v],
          [x + 0.3, b, z],
          [x + 0.3, t, z],
          [u + 0.3, hi, v],
        ],
        [1, 0, 0],
        0xc3d7dc,
        metal,
      )
      if (detail) {
        glowStrip(
          g,
          [u - 0.17, lo + 0.74, v],
          [x - 0.17, b + 0.74, z],
          0.075,
          side === 1 ? 0xf888d5 : 0x3ccbee,
        )
        if (detail === 2) rod(g, [u - 0.035, lo + 0.55, v], [u - 0.035, hi - 0.18, v], 0.029, 0xbcc8ce)
        if (i % 3 === 0) {
          rod(g, [u + 0.39, lo + 0.02, v], [-132, lo + 0.72, v], 0.15, 0xeaecef)
          rod(g, [-141, plaza + 0.1, v], [-141, lo, v], 0.26, 0xe6e0d2)
        }
      }
      if (i === n - 1)
        f.face(
          [
            [x, b, z],
            [-132, b, z],
            [-132, 32, z],
            [x, t, z],
          ],
          [0, 0, side],
          0xd8e2ea,
          plaster,
        )
    }
  }
  title(g)
  badge(g)
}

function portal(g: Geometry, detail: Detail) {
  const f = new Frame(g)
  const roof = levelY(4)
  const cone = (j: number, y: number, r = 1): XYZ => [
    -132 - 19.26 * r * Math.cos((j * Math.PI) / 24),
    y,
    16.24 * r * Math.sin((j * Math.PI) / 24),
  ]
  for (let i = -12; i < 12; i++) {
    const a = cone(i, roof + 1.7),
      b = cone(i + 1, roof + 1.7)
    f.face([a, b, cone(i + 1, roof + 2.58, 1.04), cone(i, roof + 2.58, 1.04)], [-1, 0, 0], ink, metal)
    f.face(
      [cone(i, roof + 2.58, 1.04), cone(i + 1, roof + 2.58, 1.04), [-132, roof + 3, 0]],
      [0, 1, 0],
      0x7cb1cf,
      glass,
    )
    if (detail) {
      rod(g, a, [-132, roof + 3, 0], 0.11, bright)
      for (const y of [14.12, 20.1, 26.03, 31.5]) rod(g, cone(i, y), cone(i + 1, y), 0.145, 0x274364)
      if (i % 2 === 0) glowStrip(g, cone(i, 14.45), cone(i, roof + 1.75), 0.064, i % 4 ? 0x36bee9 : 0xef97da)
    }
  }
  for (const s of ends) {
    // Arc of thin LED panels on the glass drum.
    for (let n = 4; n <= 8; n++) {
      const a = cone(s * n, 16, 1.014),
        b = cone(s * (n + 1), 16, 1.014)
      const dx = b[0] - a[0],
        dz = b[2] - a[2]
      const cap = 26.8 + 1.16 * Math.cos(n * 0.7)
      f.face(
        [a, b, [b[0], cap, b[2]], [a[0], cap, a[2]]],
        [-1, 0, 1.3 * s],
        n % 2 ? 0x075dbf : 0x0189c4,
        screen,
      )
      if (detail)
        for (let j = 0; j < 4; j++) {
          const y = 17.3 + j * 1.93 + 0.52 * Math.sin(0.89 * n + j)
          glowStrip(
            g,
            [a[0] - 0.2, y, a[2]],
            [a[0] + dx - 0.2, y + 0.6, a[2] + dz],
            0.17,
            [aqua, lime, gold, bright][j],
          )
        }
    }
  }
  f.box(-151.3, 16.85, 0, 0.84, 2.7, 18.5, navy, metal)
  sign(g, "SM MALL OF ASIA", -151.775, 16.98, 0, 18.16, 2.45, -Math.PI / 2, navy, bright)
  f.box(-141, 12.65, 0, 0.26, 1.24, 14.25, navy, metal)
  sign(g, "WELCOME TO MOA", -141.15, 12.71, 0, 14, 1.12, -Math.PI / 2, navy, pearl, "directory")
  sign(g, "GLOBE   •   HIGH STREET", -140.85, 12.71, 0, 14, 1.12, Math.PI / 2, navy, pearl, "directory")
  for (const v of [-6, 6]) rod(g, [-141, 13.85, v], [-141, 14.46, v], 0.06, ink)
  // Curved porte-cochère over the drop lane. Steel rafters tie back to
  // branching columns around its edges instead of floating above the cars.
  const point = (j: number, y: number): XYZ => {
    const { u, v } = canopyPoint(j)
    return [u, y, v]
  }
  for (let i = -16; i < 16; i++) {
    const a = point(i, 14.1),
      b = point(i + 1, 14.1)
    f.face([a, b, [-148, 14.56, 0]], [0, 1, 0], i % 2 ? 0x98cedb : 0xc0e2eb, glass)
    f.face([a, b, point(i + 1, 13.69), point(i, 13.69)], [-1, 0, 0], bright, plaster)
    rod(g, a, b, 0.175, bright)
    if (detail) {
      if (i % 2 === 0) rod(g, a, [-148, 14.56, 0], 0.12, bright)
      glowStrip(g, point(i, 13.59), point(i + 1, 13.59), 0.06, 0xffefd1)
    }
  }
  for (const s of ends)
    for (const v of [24, 53, 106, 192, 228]) {
      for (const z of [-5, 5]) rod(g, [-155, 11.5, s * v], [-161, 14, s * v + z], 0.18, bright)
    }
  for (const s of ends) {
    f.box(-144.1, canopyY - 0.47, s * 143.9, 23.8, 0.47, 222.1, pearl, plaster)
    if (detail) {
      f.box(-155.94, 14.01, s * 143.9, 0.19, 0.22, 222.1, s > 0 ? aqua : 0xfde4ad, light)
      for (let i = 0; i < 27; i++) f.box(-145, 13.95, s * (36 + i * 8.2), 17, 0.075, 0.19, 0xffe5a6, light)
    }
  }
}
export const fronts: Exhibit[] = [
  { name: "Twin facade ribbons", u: -145, v: 0, y: 20, radius: 125, zone: "outside", draw: wings },
  { name: "Glass rotunda", u: -149, v: 0, y: 18, radius: 257, zone: "outside", draw: portal },
]
