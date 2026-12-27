import { dryingRacks } from "../../../../../shared/passages.js"
import {
  Frame,
  concrete,
  glass,
  jalousie,
  light,
  masonry,
  metal,
  plaster,
  sawali,
  wood,
} from "../../../rendering/frame.js"
import { basket, fish, hoop, jar, net, paintTin } from "../../props/crafts.js"
import { cane, gold, lagoon, scarlet } from "../../palettes/pantalan.js"
import { type Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import { charcoal, ivory, timber } from "../../props/household.js"
import { sign } from "../../props/signs/panel.js"

const clay = 0xa64c34

export function hurno(g: Geometry) {
  const f = new Frame(g)
  f.box(5, -0.28, 7, 21, 1.93, 6.6, 0x813d2c, masonry)
  // A long vault with a low firebox at the west end and a stack at the east.
  const arch = (x: number, i: number): XYZ => [
    x,
    1.654 + 2.417 * Math.sin((Math.PI * i) / 16),
    7 - 3.3 * Math.cos((Math.PI * i) / 16),
  ]
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) * Math.PI) / 16
    f.face(
      [arch(-5.5, i), arch(-5.5, i + 1), arch(15.5, i + 1), arch(15.5, i)],
      [0, Math.sin(a), -Math.cos(a)],
      i % 3 ? clay : 0xaf5538,
      masonry,
    )
    for (const x of [-5.5, 15.5])
      f.face([arch(x, i), arch(x, i + 1), [x, 1.65, 7]], [Math.sign(x), 0, 0], clay, masonry)
    for (const x of [-5.56, -1.54, 2.37, 6.5, 9.64, 15.49])
      f.beam(arch(x, i), arch(x, i + 1), 0.093, 0x622f25)
  }
  for (const x of [-3.52, 0.57, 4.43, 8.28, 12.94]) {
    f.box(x, 0.388, 3.588, 1.467, 1.59, 0.354, 0x572e25, masonry)
    f.panel(x, 0.446, 3.39, 1.251, 1.286, 0x31272b)
    for (let j = 0; j < 5; j++)
      f.box(x, 0.467 + j * 0.238, 3.315, 1.044, 0.214, 0.171, j % 2 ? 0x984630 : 0x873323, masonry)
    f.box(x, 1.845, 3.392, 1.718, 0.238, 0.651, 0xbd6841, masonry)
  }
  const front = new Frame(g, 3)
  front.box(-7, 0.12, -5.578, 3.01, 1.98, 0.443, 0x743c25, masonry)
  front.panel(-7, 0.174, -5.813, 2.383, 1.466, 0x322426)
  front.oval([-7, 1.542, -5.824], [1.18, 1.015, 0.155], 0x322426, 12)
  for (let i = -5; i <= 5; i++) {
    const h = 0.37 + 0.29 * (1 + Math.sin(i * 4.187))
    front.oval([-7 + i * 0.196, h, -5.871], [0.167, h, 0.146], 0xdf562a, 6, light)
    front.oval([-7 + i * 0.191, 0.31, -6.052], [0.128, 0.326, 0.129], 0xffba4c, 5, light)
  }
  g.loft(
    [
      [3, 2.4, 2.4, 12, 7],
      [4.58, 2.4, 2.4, 12, 7],
      [4.91, 1.873, 1.873, 12, 7],
      [12.37, 1.243, 1.243, 12, 7],
      [12.53, 1.431, 1.431, 12, 7],
      [13.2, 1.43, 1.43, 12, 7],
      [13.2, 1.179, 1.179, 12, 7],
      [12.2, 1.179, 1.179, 12, 7],
    ],
    0x9b4230,
    12,
    masonry,
  )
  for (const y of [5, 8, 11.3]) {
    const r = 1.934 - (y - 5) * 0.081
    g.loft(
      [
        [y, r, r, 12, 7],
        [y + 0.22, r, r, 12, 7],
      ],
      charcoal,
      12,
      plaster,
    )
  }
  for (const x of [-16.63, -7.37]) {
    f.box(x, 0, -11, 0.293, 4.315, 0.336, timber)
    f.beam([x, 0.16, -12.391], [x, 4.15, -10.884], 0.083, cane)
  }
  f.box(-12, 0, -11, 9.98, 1.14, 3.44, 0xac784d, wood)
  f.box(-12, 4, -11, 10.921, 0.148, 4.129, 0x785543, sawali)
  f.box(-12, 3.489, -8.791, 5.808, 1.327, 0.09, cane)
  sign(new Frame(g, 2), 53, 12, 3.553, 8.703, 5.615, 1.2)
  for (let i = -4; i <= 4; i++) {
    jar(f, -12 + i * 1.03, 1.136, -10.113, 1.494 - 0.264 * (i % 2), i % 2 === 0 ? 0xb96643 : 0xcc8558)
    jar(f, -12 + i * 0.964, 1.136, -11.42, 1.65, 0x80432c)
  }
  for (const [x, z, h, c] of [
    [-16, 5, 1.84, clay],
    [-14, 9, 2.37, 0x804234],
    [-16, 8, 1.16, 0xa2512c],
    [14, -7, 1.91, 0xb36a39],
    [16, -7, 2.51, 0x84412f],
    [16, -4, 1.41, clay],
    [-9, -7, 1.15, 0xe59769],
  ]) {
    jar(f, x, 0, z, h, c)
    jar(f, x + 1.1, 0, z - 0.83, h * 0.717, clay)
  }
  for (let i = 0; i < 23; i++) {
    const y = 0.211 + Math.floor(i / 6) * 0.347,
      z = 12.44 + (i % 6) * 0.438
    f.beam([-5.767, y, z], [-1.8 + 0.37 * (i % 3), y, z], 0.215, i % 2 ? timber : 0x995b36)
  }
}

export function gawaan(g: Geometry) {
  const f = new Frame(g)
  for (const s of [-1, 1]) {
    f.box(1 + s * 1.14, 0.08, 0, 0.371, 0.27, 29.21, 0x643e2c)
  }
  for (let i = -6; i <= 6; i++) f.box(1, 0.19, i * 2.35, 4.043, 0.193, 0.355, 0x925330)
  f.box(1, 0.393, 0, 0.34, 0.38, 17.97, 0x633b2d)
  const rib = (i: number, side: number, t: number): XYZ => {
    const r = 1 - (i / 9.39) ** 2
    return [1 + side * r * 2.65 * Math.pow(t, 0.598), 0.607 + t * 2.43 + 0.64 * (1 - r), i]
  }
  for (let i = -9; i <= 9; i++) {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        f.beam(rib(i, s, j / 4), rib(i, s, (j + 1) / 4), 0.108, cane)
        if (i === 9 || (s === -1 && j >= 1 && i < 7) || (s === 1 && j === 2 && i > -3 && i < 6)) continue
        f.face(
          [rib(i, s, j / 4), rib(i + 1, s, j / 4), rib(i + 1, s, (j + 1) / 4), rib(i, s, (j + 1) / 4)],
          [s, -0.39, i / 10],
          [0x87372c, 0xca703c, lagoon, ivory][j],
          wood,
        )
      }
      if (i !== 9) f.beam(rib(i, s, 1), rib(i + 1, s, 1), 0.142, 0x96542e)
    }
    if (i % 3 === 0) f.beam(rib(i, -1, 0.9), rib(i, 1, 0.9), 0.091, 0x794630)
  }
  for (const x of [-4.32, 6.32]) {
    for (const z of [-5.428, 5.428]) {
      f.box(x, -0.151, z, 0.323, 7.451, 0.363, timber)
      f.beam([x, 0.27, z - 1.31], [x, 3.46, z], 0.143, cane)
      f.beam([x, 0.27, z + 1.31], [x, 3.46, z], 0.143, cane)
    }
    f.box(x, 6.84, 0, 0.338, 0.32, 13.282, 0x925a34)
  }
  for (const z of [-5.428, 5.428]) {
    f.box(1, 7.089, z, 11.955, 0.456, 0.526, 0x9f6c41)
    for (const s of [-1, 1]) f.beam([1 + s * 5.3, 5.405, z], [1 + s * 3.51, 7.168, z], 0.139, timber)
    hoop(f, 1, 6.53, z, 0.431, 0.101, charcoal)
    for (const s of [-1, 1])
      f.beam([1 + s * 0.314, 6.313, z], rib(Math.sign(z) * 5, s, 0.962), 0.061, 0x775034)
  }
  for (const x of [-1.58, 3.58]) f.beam([x, 7.18, 5.578], [x, 5.94, 5.768], 0.051, charcoal)
  f.box(1, 4.397, 5.768, 6.19, 1.621, 0.196, ivory)
  sign(new Frame(g, 2), 63, -1, 4.459, -5.909, 6.07, 1.489)
  for (let j = 0; j < 13; j++) {
    const x = -9.754 + (j % 4) * 0.5
    f.box(x, Math.floor(j / 4) * 0.164, -3, 0.463, 0.158, 9.46 + (j % 3) * 0.456, j % 2 ? 0xb87748 : 0xae663d)
  }
  for (let i = -2; i <= 2; i++)
    paintTin(f, -7.992 + i * 0.4, 0.021, 2.69, [scarlet, ivory, 0x2b6987, lagoon, gold][i + 2])
  net(f, 8.47, 0.595, 2.3, 4.76, 2.114)
  for (const x of [6.09, 10.85]) f.box(x, 0, 2.3, 0.114, 2.88, 0.122, cane)
}

export function daingan(g: Geometry) {
  const f = new Frame(g)
  for (const [i, [x, z]] of dryingRacks.entries()) {
    for (const u of [-3.739, 0, 3.739]) {
      for (const side of [-1, 1]) f.box(x + u, -0.03, z + side * 0.98, 0.128, 1.264, 0.143, timber)
    }
    f.box(x, 0.911, z, 7.78, 0.095, 2.24, cane, sawali)
    for (const side of [-1, 1]) f.box(x, 0.839, z + side * 1.087, 7.86, 0.25, 0.106, timber)
    for (let j = -12; j <= 12; j++) {
      const u = x + j * 0.286
      if (i === 3 && j > 0) continue
      for (const row of [-1, 0, 1]) {
        if ((i === 1 && row === 0) || (i === 4 && j < -6)) continue
        fish(
          f,
          u,
          1.074,
          z + row * 0.695 + 0.065 * Math.sin(j * 4),
          0.993 + 0.113 * Math.cos(j + row),
          [0xb47243, 0xdec28c, 0xe3ab6f, 0xc8b284][(i + row + 1) % 4],
        )
      }
    }
    if (i === 3 || i === 4) {
      basket(f, x + (i === 3 ? 1.91 : -2.91), 1.014, z, 0.739)
      basket(f, x + (i === 3 ? 3.18 : -1.73), 1.014, z, 0.572, true)
    }
  }
  for (const x of [-7.441, -0.665]) {
    f.beam([x, 0, 5.04], [x, 4.613, 5.04], 0.104, cane)
    f.beam([x, 0, 7.61], [x, 4.347, 7.61], 0.104, cane)
    f.beam([x, 3.721, 5.04], [x, 3.947, 7.61], 0.093, timber)
  }
  f.box(-4.09, 3.77, 6.33, 7.81, 0.213, 3.931, 0xbe8b4a, sawali)
  f.box(-4.09, 2.845, 4.443, 3.931, 1.258, 0.177, 0x955034)
  sign(f, 61, -4.09, 2.887, 4.301, 3.817, 1.145)
  for (let j = 0; j < 4; j++) {
    basket(f, -6.3 + j * 1.49, 0.04, 6.224, 0.733, true)
    for (let i = -2; i <= 2; i++) fish(f, -6.3 + j * 1.49 + i * 0.202, 1.128, 6.224, 0.947, 0xc68648)
  }
  for (const x of [2, 18]) f.beam([x, 0, 10], [x, 3.41, 10], 0.072, cane)
  f.beam([2, 2.821, 10], [18, 2.821, 10], 0.038, timber)
  for (let i = 0; i < 6; i++) net(f, 3.43 + 2.57 * i, 1.09, 10, 2.32, 1.73)
}

function fan(f: Frame, x: number, y: number, z: number) {
  f.box(x, y - 1.473, z, 2.94, 2.941, 0.392, 0x8c9998, concrete)
  f.oval([x, y, z - 0.231], [1.36, 1.365, 0.09], 0x20343d, 14)
  hoop(f, x, y, z - 0.331, 1.351, 0.073, ivory)
  const blade = (i: number, r: number): XYZ => [
    x + Math.sin((i * TAU) / 6) * r,
    y + Math.cos((i * TAU) / 6) * r,
    z - 0.354,
  ]
  for (let i = 0; i < 6; i++)
    f.face(
      [blade(i, 0.212), blade(i + 0.054, 1.158), blade(i + 0.518, 1.181), blade(i + 0.342, 0.218)],
      [0, 0, -1],
      0x9cabad,
      plaster,
    )
  f.oval([x, y, z - 0.395], [0.281, 0.281, 0.148], charcoal, 8)
  for (let i = -4; i <= 4; i++) f.box(x + i * 0.294, y - 1.399, z - 0.465, 0.034, 2.784, 0.048, charcoal)
}

export function yeluhan(g: Geometry) {
  const f = new Frame(g)
  const blue = 0x24669a
  f.box(0, -0.131, 0, 22, 0.209, 26, 0xb2ada3, concrete)
  f.box(0, -0.11, 1.8, 16.99, 9.162, 15.79, 0xa7d5db, metal)
  f.box(0, -0.097, 1.8, 17.137, 2.176, 15.866, blue, concrete)
  for (const h of [2.07, 7.73, 8.833]) f.box(0, h, 1.8, 17.284, 0.277, 16.1, ivory, concrete)
  f.box(0, 8.714, 1.8, 18, 0.338, 16.31, blue, metal)
  for (const s of [-1, 1]) {
    const wall = new Frame(g, s)
    wall.box(1.8 * s, 4.152, -8.513, 13.61, 2.287, 0.173, 0x305360, jalousie)
    for (let i = -4; i <= 4; i++)
      wall.box(1.8 * s + i * 1.655, 4.086, -8.663, 0.172, 2.456, 0.281, ivory, concrete)
    for (let i = 0; i < 3; i++) fan(new Frame(g, 2), s * (1.7 + i * 3.08), 5.671, -9.795)
  }
  for (const x of [-4.93, 1.101]) {
    f.box(x, 0.011, -6.243, 5.019, 4.46, 0.251, 0x366478, jalousie)
    f.box(x, 0.08, -6.328, 0.121, 4.48, 0.124, charcoal)
    for (const s of [-1, 1]) {
      f.box(x + s * 0.234, 1.545, -6.477, 0.092, 0.589, 0.135, gold)
      f.box(x + s * 2.528, 0, -6.349, 0.18, 4.58, 0.228, ivory, concrete)
      f.box(x + s * 2.052, 0.011, -7.331, 0.251, 1.17, 0.257, gold)
      for (let i = 0; i < 3; i++)
        f.box(x + s * 2.052, 0.21 + i * 0.335, -7.331, 0.262, 0.156, 0.271, charcoal)
    }
  }
  f.box(-1.967, 4.524, -7.321, 12.06, 0.318, 2.842, blue, metal)
  f.box(-1.967, 5.24, -6.359, 9.696, 2.88, 0.285, ivory)
  sign(f, 52, -1.967, 5.329, -6.547, 9.47, 2.691)
  for (const x of [5.34, 7.55]) {
    const z = -7.29
    g.loft(
      [
        [0.049, 0.929, 0.929, x, z],
        [6.49, 0.929, 0.929, x, z],
        [7.1, 0.61, 0.61, x, z],
        [7.32, 0, 0, x, z],
      ],
      0xf1eee2,
      12,
      concrete,
    )
    for (const y of [0.53, 0.946, 5.18, 5.56])
      g.loft(
        [
          [y, 0.964, 0.964, x, z],
          [y + 0.241, 0.964, 0.964, x, z],
        ],
        blue,
        12,
      )
    f.beam([x, 7.13, z], [x, 9.66, z], 0.174, 0x758084)
    f.beam([x, 9.66, z], [x, 9.66, -3.497], 0.176, 0x758084)
    f.beam([x, 9.66, -3.497], [x, 9, -3.497], 0.176, 0x758084)
  }
  fan(f, 6.04, 7.07, -6.16)
  for (let j = 0; j < 3; j++) {
    const x = -5.726 + j * 1.266
    f.box(x, 0.114, -8.777, 1.231, 0.23, 2.328, timber)
    for (let k = 0; k < 4 - j; k++) {
      f.box(x, 0.345 + k * 0.457, -8.777, 1.177, 0.424, 2.112, 0xa3e8ef, glass)
      f.panel(x - 0.389, 0.391 + k * 0.457, -9.861, 0.089, 0.318, ivory)
    }
  }
  f.beam([0.632, 3.482, -8.454], [0.632, 4.641, -8.454], 0.058, charcoal)
  hoop(f, 0.632, 3.092, -8.455, 0.385, 0.089, 0xffbd4a)
  f.box(0.632, 4.146, -8.394, 1.21, 0.348, 0.481, gold)
  f.box(-1.97, 4.369, -7.745, 3.218, 0.167, 0.251, 0xd6f3fa, light)
}
