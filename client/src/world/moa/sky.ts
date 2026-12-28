import {
  amphitheatre,
  audience,
  bankLength,
  canopy,
  cloister,
  directions,
  dogFence,
  groves,
  hoops,
  lightTowers,
  ovalPoint,
  pawPark,
  pitch,
  roofY as y,
  sanctuary,
  seatBanks,
  skyGardens,
  slalom,
  stadium,
  stands,
} from "../../../../shared/moa/sky.js"
import type { Point } from "../../../../shared/moa/plan.js"
import { Frame, foliage, glass, light, metal, planks, plaster, wood } from "../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import {
  bright,
  gold,
  ink,
  navy,
  pearl,
  porcelain,
  rod,
  screen,
  sign,
  terrazzo,
  turf,
  type Detail,
  type Exhibit,
} from "./kit.js"

const pine = 0x186344,
  lagoon = 0x078792,
  jade = 0x459448,
  leaf = 0x8fb934
const clay = 0xb96246,
  sand = 0xe7cf99,
  oak = 0x975d37,
  scarlet = 0xe94a40,
  lemon = 0xffdd47
const paint = y + 0.066

export const skyExhibits: Exhibit[] = []
function roof(name: string, u: number, v: number, radius: number, build: (f: Frame, d: Detail) => void) {
  skyExhibits.push({ name, u, v, radius, y, zone: "roof", draw: (g, d) => build(new Frame(g), d) })
}
function quad(
  f: Frame,
  u: number,
  v: number,
  w: number,
  d: number,
  tint: number,
  h = paint,
  finish = plaster,
) {
  f.face(
    [
      [u - w / 2, h, v - d / 2],
      [u + w / 2, h, v - d / 2],
      [u + w / 2, h, v + d / 2],
      [u - w / 2, h, v + d / 2],
    ],
    [0, 1, 0],
    tint,
    finish,
  )
}
function circle(
  f: Frame,
  x: number,
  z: number,
  rx: number,
  rz: number,
  tint: number,
  h: number,
  n: number,
  finish = plaster,
) {
  const center = f.g.point(x, h, z, tint, 0, 1, 0, finish)
  for (let i = 0; i <= n; i++) {
    const a = (TAU * i) / n
    const k = f.g.point(x + rx * Math.sin(a), h, z + rz * Math.cos(a), tint, 0, 1, 0, finish)
    if (i) f.g.indices.push(center, k - 1, k)
  }
}
function ring(
  f: Frame,
  u: number,
  v: number,
  r: number,
  thickness: number,
  tint: number,
  n: number,
  start = 0,
  end = TAU,
  h = paint,
) {
  const at = (a: number, radius: number): XYZ => [u + Math.sin(a) * radius, h, v + Math.cos(a) * radius]
  for (let i = 0; i < n; i++) {
    const a = start + (i * (end - start)) / n,
      b = a + (end - start) / n
    f.face([at(a, r), at(b, r), at(b, r - thickness), at(a, r - thickness)], [0, 1, 0], tint)
  }
}
function crossbar(
  g: Geometry,
  a: Point,
  b: Point,
  bottom: number,
  height: number,
  width: number,
  tint: number,
  finish = plaster,
) {
  const length = Math.hypot(b.u - a.u, b.v - a.v)
  const part = new Geometry()
  new Frame(part).box(0, 0, 0, length, height, width, tint, finish)
  g.append(part, (a.u + b.u) / 2, bottom, (a.v + b.v) / 2, Math.atan2(b.v - a.v, b.u - a.u))
}
function palm(f: Frame, u: number, v: number, d: Detail) {
  const top = y + 5.3 + 0.45 * Math.sin(u)
  f.box(u, y, v, 1.92, 1.06, 1.92, pearl, terrazzo)
  rod(f.g, [u, y + 1, v], [u + 0.18, top, v], 0.23, oak, wood, d ? 7 : 4)
  for (let j = 0; j < (d === 2 ? 16 : d ? 10 : 5); j++) {
    const a = j * 2.4 + u,
      c = Math.cos(a),
      s = Math.sin(a),
      r = 2.75 + 0.51 * Math.sin(j + v)
    const drop = j % 2 ? 0.66 : -1.04
    const tint = [pine, jade, leaf, 0x62ac48][j % 4]
    const point = (t: number, width: number): XYZ => [
      u + 0.18 + c * t * r - s * width,
      top + 3.8 * t * (1 - t) + t * drop,
      v + s * t * r + c * width,
    ]
    const a1 = point(0, 0),
      a2 = point(0.54, -0.46),
      a3 = point(1, 0),
      a4 = point(0.54, 0.46)
    f.face([a1, a2, a3, a4], [c, 1, s], tint, foliage)
    if (d === 2) {
      for (let k = 1; k <= 5; k++) {
        const t = k / 6
        f.face(
          [point(t, 0), point(t + 0.11, -0.53), point(t + 0.19, 0), point(t + 0.11, 0.53)],
          [c, 1, s],
          j % 2 ? 0x54a449 : 0x8dbd42,
          foliage,
        )
      }
    }
  }
  if (d === 2) {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      f.oval(
        [u + 0.61 * Math.cos(a), y + 1.07, v + 0.61 * Math.sin(a)],
        [0.34, 0.28, 0.35],
        i % 2 ? jade : leaf,
        4,
        foliage,
      )
    }
  }
}
function bench(f: Frame, u: number, v: number, s: number, d: Detail, w = 5.53) {
  f.box(u, y + 0.48, v, w, 0.16, 1.23, oak, planks)
  f.box(u, y + 0.61, v + s * 0.51, w, 0.41, 0.16, oak, planks)
  for (const k of directions) f.box(u + k * (w / 2 - 0.42), y, v, 0.36, 0.5, 0.99, ink, metal)
  if (d === 2) for (let j = -2; j <= 2; j++) f.box(u, y + 0.64, v + 0.19 * j, w, 0.017, 0.022, ink, metal)
}

roof("MOA Football Pitch", 0, 0, 72, (f, d) => {
  const { halfWidth: w, halfLength: l, goal, height, net } = pitch
  const steps = 16
  for (let i = 0; i < steps; i++)
    quad(
      f,
      0,
      ((i + 0.5 - steps / 2) * 119) / steps,
      76.8,
      119 / steps,
      i % 2 ? 0x3c9a44 : 0x4caa4a,
      y + 0.04,
      turf,
    )
  quad(f, 0, 0, 2 * w, 0.139, bright)
  ring(f, 0, 0, 9.22, 0.14, bright, d === 2 ? 84 : 38)
  circle(f, 0, 0, 0.18, 0.18, bright, paint + 0.008, 12)
  for (const s of directions) {
    quad(f, w * s, 0, 0.14, 2 * l, bright)
    quad(f, 0, l * s, 2 * w, 0.14, bright)
    const z = s * l
    for (const box of [5.5, 16.5]) {
      quad(f, 0, z - box * s, 2 * (goal + box), 0.14, bright)
      for (const side of directions) quad(f, side * (goal + box), z - (s * box) / 2, 0.14, box, bright)
    }
    circle(f, 0, z - 11 * s, 0.19, 0.19, bright, paint, 10)
    const start = s > 0 ? Math.PI : 0
    ring(f, 0, z - 11 * s, 9.22, 0.14, bright, d === 2 ? 30 : 14, start - 0.924, start + 0.924)
    f.box(0, y + height, z, 2 * goal + 0.15, 0.13, 0.13, bright, plaster)
    f.box(0, y + height, z + net * s, 2 * goal, 0.081, 0.081, pearl, plaster)
    for (const k of directions) {
      const angle = Math.atan2(-k, -s)
      ring(f, k * w, z, 1.04, 0.11, bright, 8, angle - Math.PI / 4, angle + Math.PI / 4)
      f.box(k * w, y, z, 0.055, 1.61, 0.055, bright, plaster)
      f.face(
        [
          [k * w, y + 1.61, z],
          [k * w + 0.54, y + 1.44, z + 0.14],
          [k * w, y + 1.27, z],
        ],
        [0, 0, -1],
        k > 0 ? lemon : scarlet,
      )
      f.box(k * goal, y, z, 0.13, height, 0.13, bright, plaster)
      f.box(k * goal, y, z + s * net, 0.079, height, 0.079, pearl, plaster)
      f.box(k * goal, y + height, z + (s * net) / 2, 0.091, 0.088, net, bright, plaster)
    }
    if (d) {
      const rows = d === 2 ? 12 : 5,
        cols = d === 2 ? 36 : 13
      for (let i = 1; i < rows; i++) {
        const h = y + (i * height) / rows
        f.panel(0, h, z + s * net, 2 * goal, 0.019, pearl)
        for (const k of directions)
          new Frame(f.g, 1).panel(z + (s * net) / 2, h, -k * goal, net, 0.019, pearl)
      }
      for (let i = 1; i < cols; i++) {
        const x = goal * ((i * 2) / cols - 1)
        f.panel(x, y, z + s * net, 0.019, height, pearl)
        quad(f, x, z + (s * net) / 2, 0.017, net, pearl, y + height)
      }
      for (let i = 1; i < rows; i++) {
        const at = z + (s * net * i) / rows
        for (const k of directions) new Frame(f.g, 1).panel(at, y, -k * goal, 0.018, height, pearl)
        quad(f, 0, at, 2 * goal, 0.018, pearl, y + height)
      }
    }
    f.box(0, y + 3.1, s * 63.8, 13.5, 4.1, 0.61, ink, plaster)
    for (const k of directions) f.box(k * 5.4, y, s * 63.8, 0.43, 6.2, 0.43, navy, plaster)
    for (const k of directions)
      sign(
        f.g,
        k === s ? "MOA FOOTBALL PITCH" : "SKY • LEVEL 4",
        0,
        y + 3.37,
        s * 63.8 - k * 0.32,
        12.92,
        3.55,
        k > 0 ? 0 : Math.PI,
        navy,
        bright,
        "sport",
      )
  }
})

for (const { side: s, v } of stands)
  roof("Grandstand " + (s > 0 ? "East " : "West ") + (v > 0 ? "North" : "South"), s * 42, v, 25, (f, d) => {
    const { rows, stand, run, rise, length } = stadium
    for (let j = 0; j < rows; j++) {
      const x = s * (stand + (j + 0.5) * run),
        h = (j + 1) * rise
      f.box(x, y, v, run, h, length, 0xb6c4cc, terrazzo)
      if (d) f.box(x - s * 0.41, y + h, v, 0.08, 0.015, length, pearl, plaster)
      for (const k of seatBanks) {
        const tint = j === 0 || j === 3 ? bright : k > 0 ? 0x195fc3 : navy
        if (d < 2) {
          f.box(x, y + h, v + k, 0.59, 0.58, bankLength, tint, plaster)
          continue
        }
        for (let i = 0; i < 15; i++) {
          const z = v + k + ((i - 7) * bankLength) / 15
          const seat = (a: number, b: number, c: number): XYZ => [x + a * s, y + h + b, z + c]
          const colour = (j * 3 + i + (k > 0 ? 5 : 0)) % 13 === 0 ? gold : tint
          f.face(
            [
              seat(-0.28, 0.37, -0.286),
              seat(-0.28, 0.37, 0.286),
              seat(0.19, 0.34, 0.286),
              seat(0.19, 0.34, -0.286),
            ],
            [0, 1, 0],
            colour,
          )
          f.face(
            [
              seat(0.19, 0.34, -0.286),
              seat(0.19, 0.34, 0.286),
              seat(0.29, 0.74, 0.259),
              seat(0.29, 0.74, -0.259),
            ],
            [-s, 0.25, 0],
            colour,
          )
          f.face(
            [
              seat(-0.28, 0.37, -0.286),
              seat(-0.28, 0.37, 0.286),
              seat(-0.21, 0.26, 0.27),
              seat(-0.21, 0.26, -0.27),
            ],
            [-s, -0.52, 0],
            colour,
          )
          f.face(
            [seat(0.09, 0.36, -0.17), seat(0.09, 0.36, 0.17), seat(0.09, 0, 0.17), seat(0.09, 0, -0.17)],
            [-s, 0, 0],
            ink,
          )
        }
      }
    }
    const edge = s * 44.85
    f.box(s * 44.66, y, v, 0.14, 2.98, length, navy, plaster)
    f.box(s * 41.7, y + 6.18, v, 7.2, 0.44, length + 0.4, pearl, plaster)
    f.box(s * 38.08, y + 6.08, v, 0.23, 0.68, length + 0.5, gold, plaster)
    sign(f.g, "SM • SKY", s * 44.74, y + 0.45, v, 8.84, 1.87, (s * Math.PI) / 2, navy, bright, "sport")
    for (const k of [-22.9, -11.33, 0, 11.33, 22.9]) {
      f.box(edge, y, v + k, 0.31, 6.3, 0.31, ink, metal)
      if (d) {
        rod(f.g, [edge, y + 4.65, v + k], [s * 39.17, y + 6.21, v + k], 0.096, navy, plaster)
        f.box(s * 41.88, y + 6.01, v + k, 6.49, 0.17, 0.18, ink, plaster)
      }
    }
    if (d) {
      for (let j = 0; j < 14; j++)
        f.box(s * 41.69, y + 6.64, v + (j - 6.5) * 3.27, 6.55, 0.06, 0.063, 0x93abb8, metal)
      f.box(s * 38.37, y + 6.03, v, 0.16, 0.081, length, 0xfff0bc, light)
    }
  })

for (const { u, v } of lightTowers)
  roof("Stadium floodlights " + (v > 0 ? "N" : "S") + (u > 0 ? "E" : "W"), u, v, 4, (f, d) => {
    rod(f.g, [u, y, v], [u, y + 18.1, v], 0.37, 0x9daec1, metal, 8)
    const s = Math.sign(v)
    f.box(u, y + 17, v, 5.6, 2.9, 0.42, ink, plaster)
    if (!d) f.box(u, y + 17.14, v - s * 0.22, 5.31, 2.64, 0.09, bright, light)
    else {
      for (let i = -3; i <= 3; i++)
        for (let j = 0; j < 3; j++) {
          const x = u + i * 0.764,
            h = y + 17.19 + j * 0.872
          f.box(x, h, v - s * 0.31, 0.67, 0.69, 0.29, 0x82949f, metal)
          f.box(x, h + 0.051, v - s * 0.47, 0.57, 0.57, 0.048, bright, light)
        }
      if (d === 2)
        for (let j = 0; j < 34; j++)
          f.box(u, y + 0.49 + j * 0.47, v + s * 0.39, 0.72, 0.054, 0.17, ink, metal)
    }
  })

roof("SKY Amphitheatre", amphitheatre.u, -40, 39, (f, d) => {
  const { u, v } = amphitheatre
  circle(f, u, v + 8, 26.7, 21.3, jade, y + 0.024, 38, turf)
  f.box(u, y, v - 4, 24, 0.9, 11, oak, planks)
  for (let j = 0; j < 2; j++) f.box(u, y, v + 2.4 - 0.6 * j, 15, 0.3 + j * 0.3, 0.6, pearl, terrazzo)
  f.box(u, y + 0.9, v - 8.15, 20, 6.4, 0.66, ink, plaster)
  f.box(u, y + 1.2, v - 7.74, 19.28, 5.72, 0.11, 0x192959, screen)
  sign(f.g, "MOA AMPHITHEATRE", u, y + 2.71, v - 7.67, 16.2, 2.79, Math.PI, 0x274eb5, bright, "sport")
  for (const s of directions) {
    f.box(u + 10.95 * s, y, v - 3.9, 1.11, 8.48, 1.28, pearl, plaster)
    f.box(u + 9 * s, y + 0.9, v - 0.95, 1.8, 3.5, 1.81, ink, plaster)
    if (d === 2)
      for (const h of [1.79, 3.48]) {
        rod(f.g, [u + 9 * s, y + h, v - 0.05], [u + 9 * s, y + h, v + 0.026], 0.71, 0x2b3b4f, plaster, 12)
        f.oval([u + 9 * s, y + h, v + 0.026], [0.68, 0.68, 0.071], 0x18263b, 8)
        f.oval([u + 9 * s, y + h, v + 0.088], [0.27, 0.27, 0.081], 0x4c5f70, 6)
      }
  }
  for (let i = 1; i < canopy.length; i++) {
    const a = canopy[i - 1],
      b = canopy[i]
    const at = (p: typeof a, k: number): XYZ => [p.u, p.h, p.v + 7 * k]
    f.face([at(a, -1), at(b, -1), at(b, 1), at(a, 1)], [(a.h - b.h) / 1.75, 1, 0], i % 2 ? pearl : bright)
    for (const k of directions) rod(f.g, at(a, k), at(b, k), 0.17, k > 0 ? gold : pearl, plaster, d ? 6 : 3)
    if (d) {
      rod(f.g, at(a, -1), at(a, 1), 0.092, pearl, plaster, 4)
      f.box(a.u, a.h - 0.3, v + 2.2, 0.43, 0.29, 0.45, ink, metal)
      f.box(a.u, a.h - 0.37, v + 2.2, 0.33, 0.09, 0.35, i % 2 ? 0xffd784 : 0x96eeff, light)
    }
  }
  for (const { a, b, row, column } of audience) {
    if (!d && row % 2) continue
    const top = 0.66 + 0.035 * row
    crossbar(f.g, a, b, y, top - 0.14, 0.87, row % 2 ? 0xd6c498 : pearl, terrazzo)
    if (d) crossbar(f.g, a, b, y + top - 0.14, 0.14, 0.89, column % 2 ? oak : 0xb47447, planks)
    if (d === 2) crossbar(f.g, a, b, y + top - 0.22, 0.05, 0.9, gold, light)
  }
})

roof("SKY Sanctuary", sanctuary.u, sanctuary.v, 25, (f, d) => {
  const { u, v, rx, rz } = sanctuary
  circle(f, u, v, rx + 1.95, rz + 1.96, 0x649e54, y + 0.018, 48, turf)
  circle(f, u, v, rx, rz, 0xf5deb9, y + 0.029, 48, terrazzo)
  for (let i = 0; i < 40; i++) {
    const a = ((i - 0.5) * Math.PI) / 20,
      b = ((i + 0.5) * Math.PI) / 20
    const at = (theta: number, inset: number, h: number): XYZ => {
      const p = ovalPoint(theta, inset)
      return [p.u, y + h, p.v]
    }
    f.face([at(a, -0.26, 6.72), at(b, -0.26, 6.72), at(b, 4.13, 6.72), at(a, 4.13, 6.72)], [0, 1, 0], pearl)
    for (const edge of [-0.26, 4.13]) {
      const n = edge < 0 ? 1 : -1
      f.face(
        [at(a, edge, 6.44), at(b, edge, 6.44), at(b, edge, 6.72), at(a, edge, 6.72)],
        [Math.sin(a) * n, 0, Math.cos(a) * n],
        gold,
      )
    }
    if (d) {
      f.face(
        [at(a, -0.26, 6.44), at(b, -0.26, 6.44), at(b, 4.13, 6.44), at(a, 4.13, 6.44)],
        [0, -1, 0],
        oak,
        planks,
      )
      rod(f.g, at(a, -0.26, 6.41), at(a, 4.13, 6.41), 0.089, pearl, plaster)
    }
  }
  for (const { a, b, column } of cloister) {
    crossbar(f.g, a, b, y, 6.5, 0.18, 0x8fbfbd, glass)
    if (!d) continue
    crossbar(f.g, a, b, y, 0.42, 0.46, pearl, porcelain)
    f.box(a.u, y, a.v, 0.31, 6.48, 0.32, pearl, plaster)
    const count = d === 2 ? 5 : 2
    for (let j = 1; j <= count; j++) {
      const k = j / (count + 1)
      f.box(
        a.u + (b.u - a.u) * k,
        y + 0.45,
        a.v + (b.v - a.v) * k,
        0.105,
        5.96,
        0.14,
        column % 2 ? gold : oak,
        wood,
      )
    }
  }
  for (const s of directions)
    sign(
      f.g,
      "THE SANCTUARY",
      u,
      y + 4.35,
      v + s * rz,
      8.48,
      1.64,
      s === 1 ? Math.PI : 0,
      pine,
      pearl,
      "serif",
    )
  for (let i = 0; i < 3; i++)
    ring(f, u, v, 4.12 + i * 2.85, 0.17, i % 2 ? gold : 0xb98f5c, d ? 40 : 14, 0, TAU, y + 0.048)
  f.g.loft(
    [
      [y, 3.35, 3.35, u, v],
      [y + 1.05, 3.47, 3.47, u, v],
      [y + 1.05, 0, 0, u, v],
    ],
    pearl,
    20,
    porcelain,
  )
  circle(f, u, v, 3.21, 3.21, pine, y + 1.07, 28, turf)
  rod(f.g, [u, y + 1, v], [u, y + 6.3, v], 0.49, oak, wood, 8)
  for (let i = 0; i < (d === 2 ? 16 : d ? 11 : 4); i++) {
    const a = i * 2.4,
      c = Math.cos(a),
      s = Math.sin(a),
      h = y + 6.1 + 1.58 * Math.sin(i * 0.88)
    const r = i % 3 === 0 ? 1.71 : 3.76
    rod(f.g, [u, y + 3.5, v], [u + r * c, h, v + r * s], 0.18, oak, wood, 5)
    f.oval(
      [u + r * c, h, v + r * s],
      [2.35, 1.91, 2.42],
      [pine, jade, leaf, 0x5b993d][i % 4],
      d === 2 ? 8 : d ? 5 : 4,
      foliage,
    )
    if (d === 2) {
      f.oval([u + r * c, h - 1.62, v + r * s], [0.22, 0.29, 0.21], 0xffd168, 5, light)
      f.oval([u + 2.58 * c, y + 1.23, v + 2.58 * s], [0.77, 0.52, 0.65], i % 3 ? leaf : 0xed815b, 6, foliage)
    }
  }
})

roof("Paw Park agility course", pawPark.u, 0, 49, (f, d) => {
  const { u, v, w, d: depth } = pawPark
  quad(f, u, v, w, depth, 0x62a64c, y + 0.03, turf)
  for (const { a, b } of dogFence) {
    crossbar(f.g, a, b, y + 1.14, 0.11, 0.16, lagoon)
    crossbar(f.g, a, b, y + 0.12, 0.11, 0.16, lagoon)
    if (d) {
      const count = Math.ceil(Math.hypot(a.u - b.u, a.v - b.v) / (d === 2 ? 0.48 : 2.91))
      for (let i = 0; i <= count; i++) {
        const t = i / count
        f.box(
          a.u + t * (b.u - a.u),
          y,
          a.v + t * (b.v - a.v),
          0.083,
          1.24,
          0.083,
          i % 5 ? pearl : lagoon,
          plaster,
        )
      }
    }
  }
  for (const s of directions) {
    f.box(u + s * 4, y, -35, 0.48, 4, 0.48, lagoon, plaster)
    f.box(111, y, s * 9, 2.4, 0.28, 4, lemon, porcelain)
    if (d) dog(f, 111, y + 0.28, s * 9, 0xd79444, d)
    const tint = s > 0 ? 0xf0b830 : lagoon
    const at = (k: number, t: number): XYZ => [76 + k * 1.95, y + 0.11 + 3.3 * t, s * 12 * (1 - t)]
    f.face([at(-1, 0), at(1, 0), at(1, 1), at(-1, 1)], [0, 1, s * 0.275], tint)
    for (const k of directions) {
      rod(f.g, at(k, 0), at(k, 1), 0.1, bright, plaster, 4)
      f.face([at(k, 0), at(k, 1), [76 + k * 1.95, y, 0]], [k, 0, 0], 0x1d758e)
    }
    if (d) for (let i = 0; i < 15; i++) rod(f.g, at(-1, i / 15), at(1, i / 15), 0.063, pearl, plaster, 4)
    for (const z of [-21, 21]) palm(f, u + s * 23, z, d)
  }
  f.box(u, y + 3.61, -35, 8.8, 1.5, 0.51, lagoon, plaster)
  sign(f.g, "MOA PAW PARK", u, y + 3.65, -35.27, 8.59, 1.43, 0, lagoon, lemon, "sport")
  sign(f.g, "MOA PAW PARK", u, y + 3.65, -34.73, 8.59, 1.43, Math.PI, lagoon, lemon, "sport")
  for (const { u, v } of slalom) {
    f.box(u, y, v, 0.19, 1.49, 0.19, bright, plaster)
    if (d) for (let i = 0; i < 3; i++) f.box(u, y + 0.28 + i * 0.44, v, 0.205, 0.19, 0.205, scarlet, plaster)
  }
  for (const z of hoops) {
    const n = d === 2 ? 20 : d ? 12 : 4
    const at = (a: number): XYZ => [102 + 1.83 * Math.cos(a), y + 1.91 + 1.83 * Math.sin(a), z]
    for (let i = 0; i < n; i++)
      rod(
        f.g,
        at((i * Math.PI) / n),
        at(((i + 1) * Math.PI) / n),
        0.132,
        i % 2 ? lemon : lagoon,
        plaster,
        d ? 6 : 4,
      )
    for (const k of directions) f.box(102 + k * 1.83, y, z, 0.24, 1.91, 0.34, lagoon, plaster)
  }
  for (const s of directions) {
    const z = s * 27
    circle(f, u, z, 2.17, 1.61, pearl, y + 0.055, 16)
    for (let j = 0; j < 4; j++) {
      const a = (j - 1.5) * 0.68
      circle(f, u + 3.14 * Math.sin(a), z + 3.1 * Math.cos(a), 0.68, 0.86, pearl, y + 0.054, 10)
    }
  }
})

function dog(f: Frame, x: number, h: number, z: number, c: number, d: Detail) {
  const n = d === 2 ? 8 : 5
  f.oval([x, h + 0.95, z], [0.65, 0.65, 1.19], c, n)
  f.oval([x, h + 1.69, z - 0.89], [0.76, 0.74, 0.71], c, n)
  for (const s of directions) {
    for (const q of directions) f.oval([x + s * 0.4, h + 0.43, z + q * 0.65], [0.22, 0.47, 0.24], c, n)
    f.oval([x + s * 0.68, h + 1.62, z - 0.97], [0.24, 0.56, 0.31], oak, n)
  }
  if (d) {
    f.oval([x, h + 1.41, z - 1.47], [0.41, 0.34, 0.28], pearl, n)
    f.oval([x, h + 1.53, z - 1.68], [0.19, 0.13, 0.11], ink, n)
    for (const s of directions) f.oval([x + s * 0.31, h + 1.83, z - 1.53], [0.082, 0.11, 0.062], ink, n)
    rod(f.g, [x, h + 1.14, z + 0.96], [x + 0.39, h + 1.93, z + 1.51], 0.13, c, plaster)
    f.oval([x, h + 1.2, z - 0.79], [0.64, 0.12, 0.63], scarlet, n)
  }
}

const years = [
  "RAT",
  "OX",
  "TIGER",
  "RABBIT",
  "DRAGON",
  "SNAKE",
  "HORSE",
  "GOAT",
  "MONKEY",
  "ROOSTER",
  "DOG",
  "PIG",
]
const tones = [
  0x1bb1cd, 0xe89f23, 0xfa7328, 0xf5f5f0, 0xb8a071, 0x19824f, 0x995937, 0xbea276, 0x1467bd, 0xda333a,
  0x963fab, 0xf18ba3,
]

// Small faceted zodiac sculptures in pairs along each sky plaza. Repeated
// stone plinths and inset lettering tie the six gardens together.
function sculpture(f: Frame, u: number, v: number, i: number, d: Detail) {
  const tint = tones[i],
    n = d === 2 ? 8 : d ? 6 : 4
  f.g.loft(
    [
      [y, 2.61, 2.61, u, v],
      [y + 0.84, 2.33, 2.33, u, v],
      [y + 0.89, 0, 0, u, v],
    ],
    pearl,
    d ? 14 : 8,
    terrazzo,
  )
  f.g.loft(
    [
      [y + 0.65, 2.46, 2.46, u, v],
      [y + 0.79, 2.43, 2.43, u, v],
    ],
    gold,
    d ? 14 : 8,
    plaster,
  )
  if (d) sign(f.g, years[i], u, y + 0.12, v - 2.52, 2.56, 0.54, 0, ink, pearl, "serif")
  const at = (a: number, h: number, b: number): XYZ => [u + a, y + 0.88 + h, v + b]
  if (i === 10) {
    dog(f, u, y + 0.88, v, tint, d)
    return
  }
  if (i === 5 || i === 4) {
    const curl = (j: number): XYZ => {
      const a = j * 0.74,
        r = 1.47 - 0.043 * j
      return at(r * Math.sin(a), 0.36 + 0.137 * j, r * Math.cos(a))
    }
    const step = d === 2 ? 1 : 2
    for (let j = 0; j < 16; j += step) {
      rod(f.g, curl(j), curl(j + step), 0.43, tint, plaster, d ? 7 : 4)
      if (d === 2 && i === 4) f.oval(curl(j), [0.53, 0.59, 0.5], j % 2 ? gold : tint, 5)
    }
    rod(f.g, curl(16), at(0, 2.76, -0.64), 0.39, tint, plaster)
  } else {
    f.oval(at(0, 1.31, 0.23), [1.13, 1.34, 1.19], tint, n)
    for (const s of directions) f.oval(at(s * 0.79, 0.41, -0.49), [0.61, 0.45, 0.7], tint, n)
    if (i === 9)
      for (let j = -1; j <= 1; j++) f.oval(at(j * 0.48, 1.9, 1.35), [0.41, 1.08, 0.56], j ? lagoon : gold, n)
    if (i === 8 || i === 0) rod(f.g, at(0.61, 1.12, 0.87), at(1.42, 2.14, 1.18), 0.16, tint, plaster)
  }
  f.oval(at(0, 2.61, -0.43), [1.18, 1.01, 0.98], tint, n)
  for (const s of directions) {
    if ([1, 4, 7].includes(i)) {
      f.g.tube(at(s * 0.71, 3.03, -0.33), at(s * 1.31, 3.93, -0.31), 0.36, 0.045, gold, d ? 7 : 4)
    } else if (i !== 5 && i !== 9) {
      f.oval(at(s * 0.79, 3.25, -0.35), [i === 0 ? 0.66 : 0.37, i === 3 ? 1.03 : 0.49, 0.33], tint, n)
    }
    if (!d) continue
    f.oval(at(s * 0.47, 2.69, -1.34), [0.14, 0.19, 0.092], ink, 6)
    if (i === 2)
      for (let j = 0; j < 3; j++)
        f.oval(at(s * (0.66 + j * 0.133), 3.09 - j * 0.21, -1.12 + j * 0.083), [0.11, 0.067, 0.23], ink, 5)
    if (i === 6) f.oval(at(s * 0.23, 2.29, -1.71), [0.097, 0.076, 0.052], ink, 5)
  }
  if (d) {
    if (i === 9) {
      for (let j = -1; j <= 1; j++) f.oval(at(j * 0.31, 3.61, -0.42), [0.23, 0.39, 0.21], scarlet, n)
      f.g.tube(at(0, 2.41, -1.15), at(0, 2.36, -1.91), 0.42, 0.019, gold, 6)
    } else {
      f.oval(at(0, 2.29, -1.26), [i === 6 ? 0.72 : 0.46, 0.36, 0.42], i === 11 ? 0xdc6583 : pearl, n)
      if (i === 11) for (const s of directions) f.oval(at(s * 0.18, 2.29, -1.65), [0.08, 0.11, 0.032], ink, 5)
      else f.oval(at(0, 2.41, -1.61), [0.19, 0.14, 0.16], ink, 5)
    }
  }
}

for (const { u, v, index } of skyGardens)
  roof("Zodiac garden " + (index / 2 + 1), u, v, 29, (f, d) => {
    const side = Math.sign(v)
    for (const s of directions) {
      const x = u + s * 11.6
      quad(f, x, v, 18.5, 34.1, 0x99be5b, y + 0.019, turf)
      circle(f, x, v, 7.83, 7.83, 0xf0d89e, y + 0.034, d ? 32 : 14, terrazzo)
      ring(f, x, v, 6.99, 0.24, pearl, d ? 32 : 14, 0, TAU, y + 0.041)
      ring(f, x, v, 4.62, 0.16, lagoon, d ? 32 : 14, 0, TAU, y + 0.041)
      if (d) {
        for (let j = 0; j < 10; j++) {
          const a = (j * TAU) / 10
          circle(
            f,
            x + 5.51 * Math.cos(a),
            v + 5.51 * Math.sin(a),
            0.28,
            0.28,
            j % 2 ? clay : lagoon,
            y + 0.055,
            6,
          )
        }
        for (let j = 0; j < 7; j++)
          quad(f, x, v - side * (8.51 + j * 1.26), 4.2, 1.15, j % 2 ? sand : pearl, y + 0.041, terrazzo)
      }
      for (const z of [-11.6, 11.6]) palm(f, u + s * 18.6, v + z, d)
      bench(f, x, v + side * 10.7, side, d)
      sculpture(f, x, v, index + (s > 0 ? 1 : 0), d)
    }
  })
for (const v of [-55, 55])
  roof(v > 0 ? "North Sky Plaza" : "South Sky Plaza", 95, v, 36, (f, d) => {
    quad(f, 95, v, 68, 17.1, jade, y + 0.021, turf)
    quad(f, 95, v + Math.sign(v) * 5.91, 68, 4.41, sand, y + 0.034, terrazzo)
    for (const p of groves) {
      if (Math.sign(p.v) !== Math.sign(v)) continue
      const side = Math.sign(v)
      circle(f, p.u, p.v, 3.86, 3.86, pine, y + 0.033, d ? 18 : 8, turf)
      palm(f, p.u, p.v, d)
      bench(f, p.u, p.v - side * 4.22, side, d, 4.42)
      if (d) {
        for (let j = 0; j < 12; j++) {
          const a = (j * TAU) / 12
          const x = p.u + 1.39 * Math.cos(a),
            z = p.v + 1.39 * Math.sin(a)
          f.oval([x, y + 0.49, z], [0.48, 0.49, 0.47], j % 3 ? leaf : jade, d === 2 ? 6 : 4, foliage)
          if (d === 2) f.oval([x, y + 0.78, z], [0.14, 0.16, 0.15], j % 2 ? scarlet : lemon, 4)
        }
      }
    }
  })
