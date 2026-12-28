import { rideStations } from "../../../../../shared/by-the-bay/layout.js"
import { flyerDeck } from "../../../../../shared/by-the-bay/midway.js"
import {
  benches,
  circles,
  directions,
  fences,
  gardens,
  lightRows,
  stalls,
  tables,
} from "../../../../../shared/by-the-bay/sites.js"
import { Frame, concrete, light, plaster, planks, wood, woven } from "../../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { at, canopy, column, disc, ring } from "../../props/fixtures.js"
import { text } from "../../props/pixel-letters.js"
import { fan, leaf } from "../../vegetation/foliage.js"
import {
  bar,
  bulb,
  candy,
  coral,
  gold,
  ivory,
  navy,
  ocean,
  plaque,
  rope,
  sky,
  turquoise,
  white,
  type Show,
} from "./kit.js"

function stall(f: Frame, name: string, i: number, d: Detail) {
  const tickets = name === "TICKETS"
  const tint = tickets ? ocean : candy[i % candy.length]
  f.box(0, 0, 0, 5, 1.06, 3.35, tint, planks)
  f.box(0, 1.06, 1.54, 5, 1.99, 0.25, ivory, planks)
  f.box(0, 2.83, 0, 5.25, 0.33, 3.56, tint, plaster)
  for (const s of [-1, 1]) f.box(s * 2.36, 1, -1.49, 0.19, 1.9, 0.19, white, plaster)
  if (!d) return
  f.box(0, 1.061, -1.49, 5.19, 0.113, 0.77, ivory, plaster)
  canopy(f, 0, 2.51, -1.33, 5.61, 1.096, tint, ivory, 11)
  plaque(f, name, 3.23, -1.64, 4.57, tickets ? coral : navy)
  for (const s of [-1, 1]) {
    f.box(s * 1.58, 1.53, 1.362, 1.41, 0.91, 0.048, navy, plaster)
    f.box(s * 2.406, 0.083, -1.69, 0.15, 0.884, 0.03, gold, plaster)
    if (d === 2) {
      for (let k = 0; k < 6; k++) {
        const width = k % 2 ? 0.64 : 0.82
        f.panel(s * 1.58 - 0.55 + width / 2, 1.65 + 0.121 * k, 1.326, width, 0.036, ivory, light)
        f.panel(s * 1.58 + 0.38, 1.65 + 0.121 * k, 1.326, 0.19, 0.036, gold, light)
      }
    }
  }
  if (tickets) {
    f.box(0, 1.14, -1.36, 0.151, 1.69, 0.171, ivory, plaster)
    for (const s of [-1, 1]) {
      f.box(1.19 * s, 1.16, -1.52, 0.75, 0.09, 0.52, navy, plaster)
      if (d === 2) {
        f.box(s * 1.166, 2.098, -1.38, 0.493, 0.54, 0.139, coral, plaster)
        text(f, s === -1 ? "1" : "2", s * 1.166, 2.17, -1.504, 0.077)
        for (let j = 0; j < 4; j++)
          f.box(s * 1.21, 1.25 + 0.026 * j, -1.47, 0.308, 0.023, 0.218, j % 2 ? ivory : gold, plaster)
      }
    }
  } else if (d === 2) {
    const drink = ["BUKO", "MANGO", "CALAMANSI", "HALO HALO"].includes(name)
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.337
      f.g.tube([x, 1.169, -1.573], [x, 1.414, -1.573], 0.059, 0.097, j % 2 ? ivory : tint, 7)
      f.oval([x, 1.411, -1.573], [0.099, 0.081, 0.099], drink ? gold : ivory)
      bar(f, [x, 1.446, -1.573], [x + 0.048, 1.642, -1.554], 0.014, coral, 4)
    }
    for (const s of [-1, 1]) {
      f.box(s * 1.52, 1.17, -1.5, 0.91, 0.141, 0.44, navy, plaster)
      for (let j = 0; j < 4; j++)
        f.oval(
          [s * 1.52 + (j - 1.5) * 0.203, 1.328, -1.461],
          [0.104, 0.124, 0.143],
          drink ? 0x80b049 : 0xe89636,
        )
    }
  }
  if (d === 2) for (let j = -8; j <= 8; j++) bulb(f, [j * 0.308, 0.603, -1.702], 0.053, ivory)
}

function palm(f: Frame, i: number, d: Detail) {
  const h = 5.8 + 1.34 * Math.sin(i)
  const crown: XYZ = [0.41 * Math.sin(i), h, -0.32 * Math.cos(i)]
  f.box(0, 0, 0, 2.55, 0.64, 2.55, ivory, concrete)
  f.box(0, 0.37, 0, 2.606, 0.087, 2.606, i % 2 ? turquoise : coral, plaster)
  f.box(0, 0.64, 0, 2.24, 0.03, 2.24, 0x49794c, plaster)
  f.g.tube([0, 0.52, 0], crown, 0.225, 0.115, 0x905831, 7, wood, wood)
  const leaves = [6, 9, 13][d]
  for (let j = 0; j < leaves; j++) {
    const a = j * 2.4 + i,
      r = j % 3 === 0 ? 2.51 : 3.52
    const green = [0x1c8463, 0x328846, 0x74a644][j % 3]
    const node: XYZ = [crown[0] + r * 0.54 * Math.cos(a), h + 0.41, crown[2] + r * 0.54 * Math.sin(a)]
    leaf(f, crown, a, r * 0.598, 0.619, 0.468, green, d)
    leaf(f, node, a, r * 0.538, 0.533, -1.1 + 0.35 * Math.sin(j), green, d)
  }
  if (d === 2)
    for (const x of [-0.657, 0.657])
      for (const z of [-0.658, 0.658]) {
        fan(f, [x, 0.662, z], [0.773, 0.563, 0.791], 0x54a458, d, x + z)
        bulb(f, [x, 1.078, z], 0.119, i % 2 ? gold : coral)
      }
}

function table(f: Frame, i: number, d: Detail) {
  const tint = candy[(i + 1) % 6]
  column(f, 0, 0, 0, 3.02, 0.067, navy)
  column(f, 0, 0.804, 0, 0.081, 0.804, turquoise)
  disc(f, 0, 0.886, 0, 0.81, ivory, wood, 12)
  for (let j = 0; j < 12; j++) {
    const edge = (k: number): XYZ => [
      1.916 * Math.cos((TAU * k) / 12),
      2.398,
      1.916 * Math.sin((TAU * k) / 12),
    ]
    const a = edge(j),
      b = edge(j + 1)
    f.face([[0, 3.08, 0], a, b], [a[0] * 0.22, 1, a[2] * 0.22], j % 2 ? tint : ivory, woven)
    if (d === 2) bar(f, a, [0, 3.05, 0], 0.022, ivory, 3)
    if (j % 3 === 0) {
      const x = a[0] * 0.55,
        z = a[2] * 0.55
      column(f, x, 0, z, 0.44, 0.082, navy)
      column(f, x, 0.44, z, 0.105, 0.287, tint)
      disc(f, x, 0.546, z, 0.287, tint, plaster, 8)
    }
  }
}

function bench(f: Frame, d: Detail) {
  for (const x of [-1.46, 1.46]) {
    f.box(x, 0, 0, 0.255, 0.46, 0.749, ocean, plaster)
    f.box(x, 0.45, 0.336, 0.138, 0.61, 0.107, turquoise, plaster)
  }
  if (d === 2) {
    for (let j = 0; j < 4; j++) f.box(0, 0.46, j * 0.2 - 0.315, 3.661, 0.089, 0.181, 0xd78d4e)
    for (let j = 0; j < 2; j++) f.box(0, 0.643 + j * 0.219, 0.24, 3.661, 0.185, 0.09, 0xd78d4e)
  } else {
    f.box(0, 0.46, 0, 3.661, 0.089, 0.739, 0xd78d4e)
    f.box(0, 0.64, 0.24, 3.661, 0.404, 0.09, 0xd78d4e)
  }
}

function guide(f: Frame, name: string, side: number) {
  column(f, 0, 0, 0, 4.47, 0.114, navy)
  column(f, 0, 0, 0, 0.65, 0.25, turquoise)
  bulb(f, [0, 4.61, 0], 0.28, gold)
  plaque(f, name, 3.28, -0.163, 4.96, ocean)
  bar(f, [-0.86 * side, 2.82, -0.22], [0.86 * side, 2.82, -0.22], 0.076, coral, 6, light)
  for (const s of [-1, 1])
    bar(f, [0.43 * side, 2.82 + s * 0.27, -0.22], [0.86 * side, 2.82, -0.22], 0.086, coral, 6, light)
}

function lights(f: Frame, length: number, d: Detail) {
  for (const z of [0, length]) {
    column(f, 0, 0, z, 5.54, 0.081, navy)
    column(f, 0, 0, z, 0.65, 0.141, turquoise)
    bulb(f, [0, 5.59, z], 0.162, gold)
  }
  const point = (j: number): XYZ => [0, 5.33 - 0.823 * Math.sin((j * Math.PI) / 14), (j * length) / 14]
  for (let j = 0; j < 14; j++) {
    const p = point(j)
    bar(f, p, point(j + 1), 0.023, navy, 3)
    const end: XYZ = [0, p[1] - (j % 2 ? 0.24 : 0.126), p[2]]
    if (d === 2) bar(f, p, end, 0.019, navy, 3)
    bulb(f, end, j % 3 ? 0.125 : 0.19, j % 2 ? ivory : candy[j % candy.length])
  }
}

function fence(f: Frame, width: number, d: Detail) {
  for (const y of [0.251, 1.754]) f.box(0, y, 0, width + 0.04, 0.089, 0.135, turquoise, plaster)
  const bays = Math.ceil(width / 2.83)
  for (let j = 0; j <= bays; j++) {
    const x = width * (j / bays - 0.5)
    f.box(x, 0, 0, 0.139, 1.879, 0.138, navy, plaster)
    if (d === 2 && j < bays) {
      const w = width / bays
      for (let k = 1; k < 6; k++) f.box(x + (w * k) / 6, 0.29, 0, 0.033, 1.47, 0.041, sky, plaster)
      bulb(f, [x, 1.89, 0], 0.099, gold)
    }
  }
}

function marquee(f: Frame, title: string, size: number, d: Detail) {
  const main = size > 6
  const h = main ? 6.41 : 4.03
  const r = main ? 0.598 : 0.231
  for (const s of [-1, 1]) {
    const x = s * size
    f.box(x, 0, 0, r * 2, h + 1.1, r * 2, ocean, plaster)
    f.box(x, 0, 0, r * 2.16, 0.836, r * 2.16, gold, plaster)
    for (const y of [1.018, h - 0.46, h + 0.684]) f.box(x, y, 0, r * 2.09, 0.151, r * 2.09, ivory, light)
    f.oval([x, h + 1.428, 0], [r, r, r], coral, 9, light)
  }
  f.box(0, h - 0.359, 0, 2 * size + 0.151, main ? 2.32 : 1.322, 0.412, navy, plaster)
  if (d) {
    for (const side of [0, 2]) {
      const face = new Frame(f.g, side)
      const step = (size * 1.71) / (title.length * 4)
      text(face, title, 0, h + (main ? 0.128 : 0.035), -0.346, step, ivory)
      for (let i = -12; i <= 12; i++)
        bulb(face, [(i * size) / 13, h - 0.242, -0.25], main ? 0.107 : 0.069, i % 2 ? gold : coral)
    }
    if (!main) {
      f.box(0, 0.016, -1.64, 4.02, 0.016, 2.62, turquoise, plaster)
      for (const s of [-1, 1]) {
        bar(f, [s * 1.184, 0.054, -2.127], [0, 0.054, -1.087], 0.066, ivory, 4, light)
        f.box(s * 1.83, 1.33, -0.044, 0.791, 0.959, 0.178, navy, plaster)
        text(f, "E", s * 1.83, 1.446, -0.185, 0.146, gold)
      }
    }
  }
  if (main) {
    const y = h + 3.394
    f.oval([0, y, 0], [1.624, 1.623, 0.419], gold, 12, light)
    for (let j = 0; j <= 10; j++) {
      const a = (j * Math.PI) / 10
      const p = (r: number): XYZ => [r * Math.cos(a), y + r * Math.sin(a), 0]
      bar(f, p(1.849), p(j % 2 ? 3.374 : 2.73), 0.156, j % 2 ? coral : gold, 6, light)
    }
  }
}

function compass(f: Frame) {
  disc(f, 0, 0.018, 0, 7.326, ocean, plaster, 48)
  disc(f, 0, 0.021, 0, 6.792, turquoise, plaster, 48)
  ring(f, 0, 0.045, 0, 7.065, 0.062, ivory, false, 48)
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16
    const p = (angle: number, r: number): XYZ => [Math.cos(angle) * r, 0.04, Math.sin(angle) * r]
    for (const side of [-1, 1]) {
      f.face(
        [[0, 0.04, 0], p(a + side * 0.193, 2.286), p(a, i % 2 ? 4.71 : 6.46)],
        [0, 1, 0],
        side > 0 ? ivory : gold,
      )
    }
  }
  disc(f, 0, 0.054, 0, 1.47, coral, plaster, 28)
}

export const promenades: Show[] = Array.from({ length: 10 }, (_, i) => {
  const x = 2356,
    z = 1096 + 50 * i
  return {
    x,
    z,
    radius: 50,
    draw(d) {
      const g = new Geometry()
      const place = (a: number, b: number, angle: number, draw: (f: Frame) => void) => {
        if (b >= z - 25 && b < z + 25) at(g, a - x, 0, b - z, angle, draw)
      }
      place(2327, 1320, -Math.PI / 2, (f) => marquee(f, "SM BY THE BAY", 8.2, d))
      for (const gate of rideStations)
        place(gate.x + 1.76, gate.z, -Math.PI / 2, (f) => {
          marquee(f, gate.key === "carousel" ? "CAROUSEL" : gate.name.toUpperCase(), 2.85, d)
          if (!d || gate.key === "eye" || gate.key === "coaster") return
          const boat = gate.key === "ship"
          const chairs = gate.key === "flyers"
          const steps = boat ? 7 : chairs ? 4 : 2
          const h = boat ? 1.81 : chairs ? flyerDeck - 0.066 : 0.53
          const depth = boat ? 2.51 : chairs ? 3.36 : 1.42
          const width = boat ? 4.85 : 4.3
          const start = boat ? 1.87 : chairs ? 2.19 : 2.047
          for (let i = 0; i < steps; i++) {
            f.box(
              0,
              0,
              start + i * 0.31,
              width,
              ((i + 1) * h) / (steps + 1),
              0.311,
              i % 2 ? rope : 0xca8449,
              wood,
            )
          }
          const end = start + steps * 0.31 - 0.155 + depth
          f.box(0, 0, end - depth / 2, width + 0.14, h, depth, ocean, planks)
          f.box(0, h, end - depth / 2, width + 0.14, 0.066, depth, ivory, plaster)
          for (const s of [-1, 1]) {
            const x = s * width * 0.474
            bar(f, [x, 0, start], [x, 1.18, start], 0.064, turquoise)
            bar(f, [x, 1.18, start], [x, h + 1, end - depth], 0.064, gold)
            bar(f, [x, h + 1, end - depth], [x, h + 1, end], 0.064, gold)
            bar(f, [x, h, end], [x, h + 1, end], 0.064, turquoise)
          }
        })
      for (const [j, [a, b, name, side]] of stalls.entries())
        place(a, b, (side * Math.PI) / 2, (f) => stall(f, name, j, d))
      for (const [j, [a, b]] of gardens.entries()) place(a, b, 0, (f) => palm(f, j, d))
      if (d) {
        place(2356, 1320, 0, compass)
        for (const [a, b, name, side] of directions) place(a, b, -Math.PI / 2, (f) => guide(f, name, side))
        for (const [a, b] of benches) place(a, b, b < 1320 ? Math.PI : 0, (f) => bench(f, d))
        for (const [j, [a, b]] of tables.entries()) place(a, b, 0, (f) => table(f, j, d))
        for (const [a, b, len] of lightRows) place(a, b, 0, (f) => lights(f, len, d))
        for (const site of fences) {
          const n = Math.ceil(site.depth / 25)
          for (const s of [-1, 1]) {
            place(site.x, site.z + (s * site.depth) / 2, 0, (f) => fence(f, site.width, d))
            for (let k = 0; k < n; k++)
              place(
                site.x + (s * site.width) / 2,
                site.z + site.depth * ((k + 0.5) / n - 0.5),
                Math.PI / 2,
                (f) => fence(f, site.depth / n, d),
              )
          }
        }
        for (const site of circles)
          for (let j = 0; j < 24; j++) {
            const a = ((j + 0.5) * TAU) / 24,
              r = site.radius * Math.cos(Math.PI / 24)
            place(site.x + r * Math.cos(a), site.z + r * Math.sin(a), a + Math.PI / 2, (f) =>
              fence(f, 2 * site.radius * Math.sin(Math.PI / 24), d),
            )
          }
      }
      return [{ name: "SM by the Bay • promenade " + (i + 1), g }]
    },
  }
})
