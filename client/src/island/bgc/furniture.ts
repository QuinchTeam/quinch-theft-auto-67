import { Frame, light, planks, wood, plaster } from "../architecture.js"
import { Geometry, TAU } from "../geometry.js"
import { at, column, disc, ring, flower } from "../baguio/details.js"
import { ink, brass, marble, zinc, video } from "./towers.js"
import { board } from "./signs.js"
import type { Item } from "../../../../shared/bgc/interiors.js"
import type { Venue } from "../../../../shared/bgc/blocks.js"

const paper = 0xfff0cd,
  oak = 0xac734b,
  walnut = 0x593a30,
  jade = 0x447562,
  copper = 0xd2633b
export const colours = [0xe64c3d, 0xea9753, 0xf5c64c, 0x398875, 0x4aaab4, 0x4771ae, 0x735195, 0xefa08f]
export const textiles: Record<Venue, number> = {
  gallery: 0x924337,
  lift: 0x2b4c60,
  brew: 0x14513b,
  light: 0x6d66ae,
  sneakers: 0xea552a,
  books: 0xe4a333,
  garden: 0x38794a,
  noodle: 0x8b3027,
  sound: 0x5e387c,
}
export function potted(f: Frame, x: number, z: number, short = false, accent = marble) {
  const h = short ? 0.66 : 1.06,
    r = short ? 0.46 : 1.16
  f.g.tube(f.at(x, 0, z), f.at(x, h, z), 0.76 * r, r, accent, 9)
  column(f, x, h - 0.13, z, 0.11, r + 0.024, brass)
  column(f, x, h, z, 0.05, r * 0.9, walnut)
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 7,
      c = Math.cos(a) * r,
      s = Math.sin(a) * r
    const v = h + (short ? 0.85 : 2.91) - (i % 3) * r * 0.51
    f.beam([x, h, z], [x + c * 0.78, v - 0.36, z + s * 0.78], short ? 0.043 : 0.09, 0x486237)
    f.oval(
      [x + c, v, z + s],
      [r * 0.56, r * (i % 2 ? 0.72 : 1.05), r * 0.68],
      [0x407343, 0x648d3a, 0x2a6142][i % 3],
      5,
    )
  }
}

function seat(f: Frame, sofa: boolean, w: number, tint: number) {
  f.box(0, 0.13, 0, w - 0.15, 0.26, sofa ? 1.7 : 1, ink, plaster)
  if (sofa) {
    f.box(0, 0.51, 0.74, w, 0.95, 0.38, tint)
    for (let i = -1; i <= 1; i++) {
      f.box(i * 1.48, 0.36, -0.2, 1.44, 0.41, 1.48, tint, plaster)
      f.box(i * 1.48, 0.78, 0.43, 1.44, 0.61, 0.41, tint, plaster)
    }
    for (const s of [-1, 1]) {
      f.box(s * 2.41, 0.38, 0, 0.31, 0.62, 1.94, tint)
      f.oval([s * 1.77, 1.026, -0.05], [0.44, 0.39, 0.244], s > 0 ? paper : brass, 7)
    }
  } else {
    for (let i = -2; i <= 2; i++) f.box(0, 0.46, i * 0.25, w, 0.13, 0.21, oak)
    f.box(0, 0.72, 0.49, w, 0.46, 0.2, tint)
    for (const x of [-2.3, 2.3]) f.box(x, 0.27, 0.51, 0.14, 0.65, 0.13, ink)
  }
}

export function espresso(f: Frame, x: number, y: number, z: number, full: boolean, tint = marble, size = 1) {
  const r = size * 0.143
  column(f, x, y, z, size * 0.035, r * 1.58, tint)
  f.g.tube(f.at(x, y + 0.03, z), f.at(x, y + size * 0.27, z), 0.69 * r, r, tint, 10)
  column(f, x, y + 0.27 * size, z, 0.016, 0.86 * r, full ? 0x58301c : 0xaeaba1)
  if (full) disc(f, x + 0.017 * size, y + 0.291 * size, z, r * 0.52, paper)
  f.oval([x + r, y + size * 0.167, z], [r * 0.6, r * 0.52, r * 0.29], tint, 5)
}

function cafeTable(f: Frame, noodles: boolean) {
  f.box(0, 0.82, 0, 2.72, 0.13, 2.65, noodles ? walnut : oak, planks)
  for (const s of [-1, 1]) {
    f.box(s * 1.03, 0.08, 0, 0.12, 0.78, 2.03, ink)
    for (const k of [-1, 1]) {
      const x = s * 1.85,
        z = k * 0.66
      f.box(x, 0.44, z, 0.66, 0.13, 0.79, noodles ? copper : jade)
      f.box(x + s * 0.31, 0.53, z, 0.1, 0.64, 0.79, oak)
      for (const a of [-1, 1]) f.box(x + a * 0.28, 0.06, z, 0.08, 0.39, 0.62, walnut)
    }
    if (noodles) {
      f.g.tube([s * 0.76, 0.96, s * 0.56], [s * 0.76, 1.24, s * 0.56], 0.16, 0.36, marble)
      disc(f, s * 0.76, 1.25, s * 0.56, 0.324, 0xc87732, plaster, 9)
      for (const e of [-1, 1])
        f.beam([s * 0.59, 1.26, s * 0.58 + e * 0.045], [s * 1.23, 1.45, s * 0.58 + e * 0.045], 0.024, oak)
    } else espresso(f, s * 0.83, 0.96, s * 0.73, true, s > 0 ? paper : jade)
  }
  column(f, 0, 0.96, 0, 0.29, 0.15, noodles ? ink : 0x547461)
  if (!noodles) flower(f, 0, 1.34, 0, 0.24, 0xff8060)
}

function desk(f: Frame, w: number, d: number, tint: number, bar: boolean) {
  f.box(0, 0.13, 0, w - 0.35, 1.05, d - 0.43, tint, plaster)
  f.box(0, 1.14, 0, w, 0.185, d, marble, plaster)
  for (let x = -w / 2 + 0.47; x < w / 2 - 0.24; x += 0.49)
    f.box(x, 0.18, -d / 2 + 0.177, 0.115, 0.89, 0.153, oak)
  f.box(0, 1.065, -d / 2 + 0.12, w - 0.32, 0.049, 0.15, 0xffd27a, light)
  for (const x of bar ? [w * 0.34] : [-2.65, 2.65]) {
    f.box(x, 1.31, 0, 1.2, 0.08, 0.59, zinc, plaster)
    f.box(x, 1.39, 0, 0.14, 0.3, 0.12, ink)
    f.box(x, 1.5, 0.07, 1.22, 0.71, 0.133, ink)
    f.panel(x, 1.55, -0.003, 1.09, 0.6, 0x469aaf, video)
  }
}

function service(f: Frame, noodle: boolean, bar: boolean) {
  if (bar) {
    desk(f, 14, 3.2, noodle ? 0x90251f : 0x21473c, true)
    for (let j = -2; j <= 1; j++) {
      const x = j * 1.98 - 0.62
      if (noodle) {
        column(f, x, 1.33, 0.23, 0.52, 0.39, marble)
        for (let k = 0; k < 4; k++) column(f, x, 1.47 + k * 0.111, 0.23, 0.035, 0.414, copper)
        column(f, x + 0.64, 1.33, -0.5, 0.45, 0.141, ink)
        column(f, x + 0.64, 1.78, -0.5, 0.11, 0.089, copper)
      } else espresso(f, x, 1.33, -0.27, true, j % 2 ? jade : paper, 1.63)
    }
    if (!noodle) {
      f.box(0, 1.33, 0.81, 3.28, 0.27, 1.37, zinc)
      f.box(0, 1.6, 1.22, 3.28, 0.92, 0.28, ink)
      f.box(0, 2.48, 0.81, 3.28, 0.59, 1.37, copper)
      for (const x of [-1, 0, 1]) {
        column(f, x, 2.24, 0.46, 0.26, 0.236, ink)
        f.box(x + 0.26, 2.28, 0.46, 0.52, 0.09, 0.08, walnut)
        f.oval([x, 2.77, 0.11], [0.14, 0.14, 0.06], paper, 8)
      }
    }
    return
  }
  f.box(0, 0.1, 0, 8.93, 1.1, 2.08, noodle ? zinc : walnut)
  f.box(0, 1.19, 0, 9, 0.14, 2.2, marble, plaster)
  for (const x of [-3, 0, 3]) {
    f.box(x, 0.24, -1.08, 2.73, 0.86, 0.09, ink, plaster)
    f.box(x, 0.91, -1.15, 2, 0.065, 0.092, brass)
    if (noodle) {
      column(f, x, 1.33, 0, 0.84, 0.87, zinc)
      column(f, x, 2.18, 0, 0.12, 0.93, ink)
      column(f, x, 2.3, 0, 0.13, 0.169, brass)
      for (const s of [-1, 1]) f.box(x + s * 0.93, 1.94, 0, 0.24, 0.078, 0.58, ink)
    } else {
      column(f, x, 1.33, 0, 1.05, 0.51, ink)
      column(f, x, 2.38, 0, 0.11, 0.57, brass)
      f.oval([x, 1.89, -0.51], [0.225, 0.225, 0.036], paper, 7)
    }
  }
}

function pastryCase(f: Frame) {
  f.box(0, 0.11, 0, 6, 0.56, 2, walnut)
  for (let i = 0; i < 3; i++) {
    const y = 0.64 + i * 0.43
    f.box(0, y, 0, 6, 0.05, 2, marble, plaster)
    for (const s of [-1, 1]) f.box(s * 2.94, y, 0, 0.062, 0.44, 2, brass)
    for (let j = 0; j < 9; j++) {
      const u = (j - 4) * 0.624
      if (i === 2) {
        f.box(u, y + 0.05, 0, 0.5, 0.26, 0.62, j % 2 ? 0x52291f : 0xe09465)
        f.box(u, y + 0.31, 0, 0.5, 0.064, 0.62, paper)
        f.oval([u, y + 0.41, 0], [0.074, 0.08, 0.074], 0xb1341e, 4)
      } else {
        for (const z of [-0.39, 0.39]) f.oval([u, y + 0.19, z], [0.282, 0.144, 0.31], i ? oak : 0xd59f49, 6)
      }
    }
  }
  f.box(0, 1.93, 0, 6.04, 0.086, 2.03, brass)
}

function stacks(f: Frame, aisle: boolean, key: number) {
  if (!aisle) {
    desk(f, 7, 2.8, 0x4d5358, false)
    for (let i = -3; i <= 3; i++)
      for (let j = 0; j < 3 + Math.abs(i); j++)
        f.box(i * 0.84, 1.34 + j * 0.083, -0.7, 0.61, 0.075, 0.81, colours[(key + i + j + 4) % 8])
    return
  }
  f.box(0, 0.04, 0, 0.18, 3.22, 10, walnut)
  for (const z of [-4.93, 0, 4.93]) f.box(0, 0.1, z, 2, 3.27, 0.148, walnut)
  for (let i = 0; i <= 4; i++) {
    const y = 0.136 + i * 0.79
    f.box(0, y, 0, 2, 0.11, 10, oak)
    if (i === 4) continue
    for (let j = 0; j < 28; j++) {
      const z = (j - 13.5) * 0.34
      if ((j + key * 4 + i) % 11 === 0) continue
      const h = 0.36 + ((j * 7 + i * 17 + key) % 12) * 0.024
      f.box(0, y + 0.11, z, 1.7, h, 0.326, colours[(i + j * 5 + key) % 8], plaster)
      if ((i + j) % 4 === 0) f.box(0, y + 0.11 + h * 0.66, z, 1.74, 0.053, 0.31, paper)
    }
  }
}

export function trainer(f: Frame, x: number, y: number, z: number, s: number, tint: number) {
  f.box(x, y, z, s * 1.6, s * 0.16, s * 0.63, marble, plaster)
  f.box(x - s * 0.244, y + s * 0.15, z, s * 1.076, s * 0.36, s * 0.592, tint, plaster)
  f.oval([x + s * 0.349, y + s * 0.24, z], [s * 0.481, s * 0.18, s * 0.296], tint, 7)
  f.box(x - s * 0.479, y + s * 0.498, z, s * 0.572, s * 0.138, s * 0.58, tint, plaster)
  f.box(x - s * 0.469, y + s * 0.637, z, s * 0.52, s * 0.022, s * 0.4, ink)
  for (let i = 0; i < 4; i++) {
    const u = x + (i * 0.117 - 0.116) * s
    f.beam(
      [u, y + s * 0.53 - i * 0.036 * s, z + s * 0.265],
      [u, y + s * 0.53 - i * 0.036 * s, z - s * 0.265],
      0.025 * s,
      paper,
    )
  }
  for (const k of [-1, 1])
    f.beam(
      [x - s * 0.564, y + s * 0.25, z + k * 0.3 * s],
      [x + s * 0.09, y + s * 0.46, z + k * 0.3 * s],
      0.049 * s,
      paper,
    )
}

function sneakerShelf(f: Frame, key: number) {
  f.box(0, 0.04, 0.54, 9, 3.43, 0.29, ink, plaster)
  for (let i = 0; i < 3; i++) {
    const y = 0.26 + i * 1.083
    f.box(0, y, 0, 9, 0.12, 1.44, marble, plaster)
    for (let j = -2; j <= 2; j++) trainer(f, j * 1.76, y + 0.12, -0.18, 0.91, colours[(i + j + key + 2) % 8])
  }
}

function jacketRack(f: Frame) {
  f.box(0, 0.12, 0, 5.47, 0.17, 1.67, ink)
  for (const x of [-2.57, 2.57]) f.box(x, 0.17, 0, 0.074, 1.97, 0.084, zinc)
  f.box(0, 2.12, 0, 5.27, 0.09, 0.121, brass)
  for (let j = 0; j < 9; j++) {
    const x = (j - 4) * 0.56
    f.beam([x, 2.21, 0], [x, 1.85, 0], 0.046, zinc)
    f.box(x, 0.56, 0, 0.36, 1.25, 1.072, colours[j % 8], plaster)
    f.box(x, 1.29, 0, 0.36, 0.51, 1.62, colours[j % 8], plaster)
    f.box(x, 1.73, 0, 0.37, 0.066, 1.27, paper)
  }
}

function botanicals(f: Frame, bonsai: boolean, key: number) {
  if (bonsai) {
    f.box(0, 0.05, 0, 5.98, 0.48, 4.88, ink)
    f.box(0, 0.53, 0, 5.98, 0.58, 4.88, oak, planks)
    f.oval([0, 1.18, 0], [1.71, 0.32, 1.31], zinc, 9)
    f.beam([0.21, 1.28, 0], [-0.56, 2.12, 0], 0.24, walnut)
    f.beam([-0.56, 2.12, 0], [0, 3.07, 0], 0.2, walnut)
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.55) * 0.86,
        v = 2.52 + (j % 3) * 0.56
      f.beam([-0.27, 2.29, 0], [x, v, 0.21], 0.156, walnut)
      f.oval([x, v, 0.21], [1.04, 0.43, 0.78], j % 2 ? 0x548447 : 0x285b43, 7)
    }
  } else {
    f.box(0, 0.03, 0, 3.84, 0.82, 8.94, jade, planks)
    f.box(0, 0.82, 0, 3.95, 0.156, 9, marble)
    f.box(0, 0.98, 0, 3.63, 0.07, 8.69, 0x553628)
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 1.16,
          z = (j - 2.5) * 1.4,
          y = 1.04 + ((i + j) % 3) * 0.23
        f.oval([x, 1.19, z], [0.77, y * 0.38, 0.95], i % 2 ? 0x48875c : 0x74a147, 5)
        flower(f, x, y + 0.49, z, 0.42, colours[(j + i + key) % 3])
      }
  }
}

export function mobile(f: Frame, tint: number) {
  f.beam([0, 0, 0], [0, 2, 0], 0.13, ink)
  for (let j = 0; j < 3; j++)
    at(f.g, 0, 1.42 + j * 0.57, 0, (j * TAU) / 3, (t) => {
      t.beam([-1.54, 0, 0], [1.62, 0.56, 0], 0.066, brass)
      t.oval([-1.38, 0.04, 0], [0.57, 0.47, 0.46], j === 2 ? tint : brass, 8)
      t.oval([1.31, 0.49, 0], [0.44, 0.7, 0.16], j === 0 ? tint : 0x399692, 7)
    })
}

function consoleDesk(f: Frame) {
  f.box(0, 0.12, 0, 5.9, 0.91, 2.34, ink, plaster)
  f.box(0, 1.04, 0, 6, 0.12, 2.4, zinc)
  for (const x of [-1.87, 1.87]) {
    column(f, x, 1.18, 0, 0.14, 0.97, ink)
    disc(f, x, 1.33, 0, 0.83, 0x333139)
    disc(f, x, 1.34, 0, 0.37, x < 0 ? 0xff7e47 : 0x53e4e7, light)
    f.beam([x + 0.48, 1.38, 0.59], [x + 0.17, 1.36, -0.57], 0.06, marble)
  }
  for (let j = 0; j < 6; j++) {
    const x = -0.66 + 0.25 * j
    f.box(x, 1.18, 0.07, 0.08, 0.038, 1.83, ink)
    f.box(x, 1.24, 0.36 * Math.sin(j * 2), 0.21, 0.16, 0.19, j % 2 ? paper : 0xf0875a, light)
  }
}

function speaker(f: Frame) {
  f.box(0, 0.03, 0, 2.68, 3.95, 2.52, ink, plaster)
  for (const k of [1.19, 2.98]) {
    f.oval([0, k, -1.19], [0.83, 0.83, 0.176], 0x0c1420, 12)
    ring(f, 0, k, -1.29, 0.81, 0.05, k > 2 ? 0xf8a941 : 0xc467ad, true, 18)
    f.oval([0, k, -1.34], [0.32, 0.32, 0.073], zinc, 8)
  }
}

function displayCase(f: Frame, venue: Venue, key: number) {
  f.box(0, 0.15, 0, 5.86, 0.62, 2.62, ink)
  f.box(0, 0.77, 0, 6, 0.16, 2.8, marble)
  for (const x of [-2.94, 2.94]) for (const z of [-1.34, 1.34]) f.box(x, 0.81, z, 0.054, 1.26, 0.054, brass)
  f.box(0, 2.06, 0, 6, 0.12, 2.8, brass)
  for (const x of [-1.93, 0, 1.93]) {
    const tint = colours[(Math.round(x) + key + 2) % 8]
    if (venue === "sneakers") trainer(f, x, 0.94, 0, 1.07, tint)
    else if (venue === "sound") {
      column(f, x, 0.95, 0, 0.67, 0.096, zinc)
      ring(f, x, 1.42, -0.09, 0.464, 0.065, tint, true, 14)
      for (const s of [-1, 1]) f.oval([x + s * 0.435, 1.32, -0.096], [0.17, 0.29, 0.27], ink, 6)
    } else {
      column(f, x, 0.96, 0, 0.19, 0.59, zinc)
      f.oval([x, 1.58, 0], [0.55, 0.48, 0.43], tint, 5)
      ring(f, x, 1.56, 0, 0.47, 0.042, goldTrim, false, 10)
    }
  }
}

const goldTrim = 0xe0b477

function painting(f: Frame, key: number) {
  // Four individually composed relief panels. An island sunrise, an evening
  // skyline, an abstract colour study and a botanical print.
  const t = key % 4
  f.box(0, 0.16, 0.19, 4.56, 3.5, 0.47, walnut)
  f.box(0, 0.3, -0.082, 4.28, 3.18, 0.11, [0x3a8992, 0x303553, 0xf5d9af, 0x326051][t], plaster)
  if (t < 2) {
    f.oval([t ? -1.2 : 0.81, 2.46, -0.17], [0.68, 0.69, 0.04], t ? paper : 0xffb848, 14, light)
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.45,
        y = 0.43 + 0.41 * Math.sin(i + key)
      if (t) f.box(x, 0.37, -0.19, 0.45, 0.6 + y, 0.08, colours[(i + 3) % 8])
      else
        f.face(
          [
            [x - 0.38, 0.37, -0.26],
            [x, y + 1.47, -0.23],
            [x + 0.38, 0.37, -0.27],
          ],
          [0, 0, -1],
          i % 2 ? jade : 0x1b4951,
        )
    }
  } else if (t === 2) {
    for (let j = -2; j <= 2; j++)
      f.oval([j * 0.69, 1.9 + 0.41 * Math.sin(j), -0.17], [0.55, 1.04, 0.06 + j * 0.01], colours[j + 3], 7)
  } else {
    for (let j = 0; j < 7; j++) {
      const x = (j - 3) * 0.52
      f.beam([0, 0.43, -0.186], [x, 2.53 - 0.22 * Math.abs(x), -0.196], 0.033, paper)
      f.oval([x, 2.53 - 0.22 * Math.abs(x), -0.22], [0.32, 0.58, 0.072], j % 2 ? 0x91c04d : brass, 6)
    }
  }
}

function maquette(f: Frame) {
  f.box(0, 0.1, 0, 9.84, 1.01, 5.87, ink)
  f.box(0, 1.11, 0, 10, 0.145, 6, brass)
  f.box(0, 1.255, 0, 9.76, 0.07, 5.76, 0x427971)
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 4; j++) {
      const x = (i - 3.5) * 1.16,
        z = (j - 1.5) * 1.38
      const h = 0.34 + ((i * 3 + j * 13) % 17) * 0.034
      f.box(x, 1.32, z, 0.92, 0.044, 1.04, marble)
      f.box(
        x,
        1.37,
        z,
        0.68,
        i === 3 && j === 3 ? 1.59 : h,
        0.82,
        i === 3 && j === 3 ? brass : 0x90a6b4,
        plaster,
      )
    }
}

export function furnishings(g: Geometry, item: Item, v: Venue, key: number) {
  const { kind, x, z, width, depth } = item,
    tint = textiles[v]
  at(g, x, 0.077, z, 0, (f) => {
    // Small shadow under each object keeps it grounded in the indirect light.
    f.box(0, 0.002, 0, width + 0.16, 0.018, depth + 0.16, v === "sound" ? 0x151627 : 0x918273, plaster)
    switch (kind) {
      case "bench":
      case "sofa":
        seat(f, kind === "sofa", width, tint)
        break
      case "tree":
        potted(f, 0, 0)
        break
      case "reception":
        desk(f, width, depth, tint, false)
        break
      case "vitrine":
        displayCase(f, v, key)
        break
      case "bar":
      case "kitchen":
        service(f, v === "noodle", kind === "bar")
        break
      case "pastry":
        pastryCase(f)
        break
      case "dining":
        cafeTable(f, v === "noodle")
        break
      case "stacks":
      case "bookcase":
        stacks(f, kind === "bookcase", key)
        break
      case "rack":
        jacketRack(f)
        break
      case "shoeWall":
        sneakerShelf(f, key)
        break
      case "bonsai":
      case "planter":
        botanicals(f, kind === "bonsai", key)
        break
      case "console":
        consoleDesk(f)
        break
      case "screen":
        f.box(0, 0.06, 0, width, 4.74, depth, ink)
        if (v === "lift") board(f, "Roof", 0, 1.09, -0.43, 6.65, 3.46)
        else if (v === "sneakers") board(f, "Stride", 0, 1.09, -0.43, 6.65, 3.46)
        else if (v === "light" && x === 0) board(f, "Wall", 0, 0.96, -0.43, 6.64, 3.48)
        else f.panel(0, 1.03, -0.425, 6.6, 3.62, paper, video)
        break
      case "speaker":
        speaker(f)
        break
      case "easel":
        painting(f, key)
        break
      case "sculpture":
        f.box(0, 0.06, 0, 4.3, 0.38, 4.3, ink)
        column(f, 0, 0.44, 0, 0.26, 1.95, marble)
        at(f.g, 0, 0.7, 0, key * 0.33, (s) => mobile(s, colours[key % 8]))
        break
      case "map":
        maquette(f)
        break
      case "exhibit":
        if (v === "garden" || v === "sneakers" || v === "gallery") {
          column(f, 0, 0.02, 0, 0.23, 2.51, ink)
          column(f, 0, 0.25, 0, 0.63, 2.26, tint)
          column(f, 0, 0.88, 0, 0.24, 2.51, marble)
        } else {
          f.box(0, 0.04, 0, 6, 0.24, 5, ink, plaster)
          f.box(0, 0.27, 0, 5.69, 0.64, 4.74, tint, v === "light" ? plaster : wood)
          f.box(0, 0.9, 0, 6, 0.12, 5, marble, plaster)
          f.box(0, 1, 0, 5.94, 0.063, 4.94, 0x74f3da, light)
          f.box(0, 1.05, 0, 6, 0.053, 5, ink, plaster)
        }
        f.box(0, 0.21, -2.49, 2.52, 0.93, 0.14, ink, plaster)
        board(f, "Play", 0, 0.25, -2.58, 2.46, 0.85)
        break
    }
  })
}
