import { ends } from "../../../../shared/moa/galleries.js"
import { rink } from "../../../../shared/moa/retail.js"
import {
  bowl,
  cube,
  diningPods,
  diningRows,
  glassBoards,
  iceY,
  landingX,
  landingY,
  lockerX,
  net,
  rental,
  rowPlan,
  stand,
  third,
} from "../../../../shared/moa/rink.js"
import { Frame, concrete, fabric, glass, light, metal, planks, plaster, wood } from "../../rendering/frame.js"
import { Geometry, type XYZ } from "../../rendering/geometry.js"
import { flat } from "./boulevard.js"
import {
  aqua,
  bright,
  gold,
  ink,
  navy,
  pearl,
  planter,
  porcelain,
  rod,
  screen,
  sign,
  terrazzo,
  type Detail,
  type Exhibit,
} from "./kit.js"

const red = 0xe2374c,
  cyan = 0x3cbdd6,
  frost = 0xbde9ff,
  steel = 0x638198
const walnut = 0x79513d,
  oak = 0xd6995f,
  sage = 0x34665d,
  coral = 0xda5b37

function goal(f: Frame, side: number, close: boolean) {
  const { half, h, line, depth } = net
  const point = (x: number, y: number, z: number): XYZ => [rink.u + x, iceY + y, side * (line + z)]
  for (const s of ends) {
    rod(f.g, point(s * half, 0, 0), point(s * half, h, 0), 0.05, red)
    rod(f.g, point(s * half, 0, 0), point(s * half, 0.04, depth), 0.04, red)
    rod(f.g, point(s * half, 0.04, depth), point(s * half, h, 0.45), 0.035, bright)
    rod(f.g, point(s * half, h, 0), point(s * half, h, 0.45), 0.033, bright)
  }
  rod(f.g, point(-half, h, 0), point(half, h, 0), 0.05, red)
  rod(f.g, point(-half, h, 0.45), point(half, h, 0.45), 0.035, bright)
  rod(f.g, point(-half, 0.04, depth), point(half, 0.04, depth), 0.035, red)
  const n = close ? 14 : 6
  for (let j = 1; j < n; j++) {
    const x = half * ((2 * j) / n - 1)
    rod(f.g, point(x, 0.04, depth), point(x, h, 0.45), 0.011, bright, fabric, 3)
    if (close) rod(f.g, point(x, h, 0.45), point(x, h, 0), 0.012, bright, fabric, 3)
  }
  for (let j = 1; j < n; j++) {
    const y = 0.04 + ((h - 0.04) * j) / n,
      z = depth + ((0.45 - depth) * j) / n
    rod(f.g, point(-half, y, z), point(half, y, z), 0.011, bright, fabric, 3)
    for (const s of ends) rod(f.g, point(s * half, y, z), point(s * half, y, 0), 0.011, bright, fabric, 3)
  }
}

// Four separate LED faces stay legible from the stands and both end gates.
function scoreboard(g: Geometry, close: boolean) {
  const f = new Frame(g)
  const { half, h, bottom } = cube
  f.box(rink.u, bottom, 0, 2 * half, h, 2 * half, ink, metal)
  for (const s of ends) {
    const w = 2 * half + 0.22
    f.box(rink.u, bottom + (s < 0 ? 0 : h - 0.11), 0, w, 0.11, w, s < 0 ? cyan : navy, light)
    for (const t of ends) {
      const x = rink.u + s * (half - 0.46),
        z = t * (half - 0.46)
      rod(g, [x, bottom + h, z], [x, third + 7.61, z], 0.064, steel)
    }
  }
  const board = new Geometry(),
    face = new Frame(board)
  face.panel(0, 0.18, -0.012, half * 2 - 0.28, h - 0.34, 0x0a182a, screen)
  sign(board, "SM SKATING", 0, 1.81, -0.034, 5.57, 0.61, 0, navy, bright, "sport")
  sign(board, "PERIOD 2", 0, 0.31, -0.034, 1.89, 0.64, 0, ink, gold, "directory")
  for (const s of ends) {
    const u = s * 2.08
    sign(board, s < 0 ? "HOME" : "AWAY", u, 1.22, -0.038, 1.76, 0.46, 0, s < 0 ? navy : red, bright, "sans")
    face.panel(u, s < 0 ? 0.65 : 0.29, -0.045, 0.096, s < 0 ? 0.45 : 0.81, bright, light)
  }
  for (const y of [0.29, 0.647, 1.004]) {
    face.panel(-2.27, y, -0.049, 0.42, 0.096, bright, light)
  }
  face.panel(-2.45, 0.29, -0.049, 0.099, 0.43, bright, light)
  if (close) {
    face.panel(2.01, 1.006, -0.049, 0.22, 0.094, bright, light)
    for (const y of [1.1, 1.37]) face.panel(0, y, -0.039, 0.12, 0.121, aqua, light)
  }
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI * i) / 2
    g.append(board, rink.u + Math.sin(a) * half, bottom, -Math.cos(a) * half, a)
  }
}

function arena(g: Geometry, detail: Detail) {
  if (!detail) return
  const f = new Frame(g),
    close = detail === 2
  for (const wall of glassBoards) {
    const { u, v, length, height, side } = wall
    const x = side ? 0 : length / 2,
      z = side ? length / 2 : 0
    const low = third + 1.08,
      top = low + height
    f.face(
      [
        [u - x, low, v - z],
        [u + x, low, v + z],
        [u + x, top, v + z],
        [u - x, top, v - z],
      ],
      side ? [1, 0, 0] : [0, 0, 1],
      frost,
      glass,
    )
    f.box(u, top - 0.047, v, side ? 0.11 : length, 0.066, side ? length : 0.11, steel, metal)
    const n = Math.ceil(length / (close ? 2.52 : 5.1))
    for (let j = 0; j <= n; j++) {
      const t = (j * 2) / n - 1
      const gate = side && Math.abs(Math.abs(v + z * t) - 17) === 2
      f.box(u + x * t, low, v + z * t, 0.065, height, 0.065, gate ? aqua : steel, gate ? light : metal)
    }
  }
  for (const s of ends) {
    goal(f, s, close)
    for (const end of ends) {
      const x = rink.u + 15.3 * s,
        v = end * 17
      flat(f, x + s * 1.72, third + 0.021, v, 3.12, 3.57, ink, fabric)
      for (const edge of ends) flat(f, x + s * 1.72, third + 0.024, v + edge * 1.62, 3.11, 0.073, gold)
      if (close) {
        flat(f, rink.u + 7 * s, iceY + 0.011, end * 19, 0.41, 0.42, red)
        for (const side of ends)
          flat(f, rink.u + 7 * s + side * 0.76, iceY + 0.011, end * 19, 0.063, 1.41, red)
      }
    }
    for (const v of [-23, -11, 11, 23]) {
      const x = rink.u + 10.48 * s
      f.box(x, third + 7.16, v, 0.72, 0.31, 10.26, steel, metal)
      f.box(x, third + 7.12, v, 0.55, 0.06, 9.94, 0xd8faff, light)
    }
  }
  // Six branching arms inside the existing blue centre circle.
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3
    const point = (x: number, r: number): XYZ => [
      rink.u + x * Math.cos(a) - r * Math.sin(a),
      iceY + 0.01,
      r * Math.cos(a) + x * Math.sin(a),
    ]
    f.face([point(-0.13, 0.2), point(0.13, 0.2), point(0.13, 3.49), point(-0.13, 3.49)], [0, 1, 0], navy)
    for (const s of ends) {
      f.face([point(0, 1.7), point(s * 0.97, 2.58), point(s * 0.97, 2.95), point(0, 2.09)], [0, 1, 0], cyan)
    }
  }
  scoreboard(g, close)
}

function seating(f: Frame, v: number, span: number, close: boolean) {
  const { tread, rise, aisle, rows, landing } = stand
  const colors = [navy, 0x2464b6, 0x3986c3, cyan, navy]
  for (let i = 0; i < rows; i++) {
    const { h, x, wing, halves, seat } = rowPlan(v, span, i)
    const y = third + h
    const color = colors[i]
    for (const z of halves) {
      f.box(x + tread / 2, third, z, tread, h, wing, 0xb4c4cd, concrete)
      f.box(seat, y, z, 0.43, 0.36, wing - 0.36, ink, metal)
      if (!close) {
        f.box(seat, y + 0.36, z, 0.58, 0.11, wing - 0.27, color, fabric)
        f.box(seat + 0.23, y + 0.47, z, 0.12, 0.36, wing - 0.27, color, fabric)
      } else {
        const n = Math.floor((wing - 0.27) / 0.61),
          pitch = (wing - 0.27) / n
        for (let j = 0; j < n; j++) {
          const u = z + (j + 0.5 - n / 2) * pitch
          const tint = i === 2 && !(j % 3) ? pearl : color
          f.box(seat, y + 0.36, u, 0.58, 0.11, pitch - 0.052, tint, fabric)
          f.box(seat + 0.23, y + 0.47, u, 0.12, 0.36, pitch - 0.07, tint, fabric)
          f.box(seat + 0.166, y + 0.737, u, 0.024, 0.044, 0.096, bright)
        }
      }
    }
    for (const k of [0, 1]) {
      const t = x + ((k + 0.5) * tread) / 2,
        step = h - ((1 - k) * rise) / 2
      f.box(t, third, v, tread / 2, step, aisle, 0x778da1, concrete)
      flat(f, x + (k * tread) / 2 + 0.061, third + step + 0.008, v, 0.09, aisle, gold)
      if (close) flat(f, x + (k * tread) / 2 + 0.162, third + step + 0.008, v, 0.023, aisle, ink)
    }
    for (const s of ends) {
      const z = v + s * (span / 2 - 0.052)
      const a = [x, y + 0.05, z] as XYZ
      f.face([a, [x + tread, y + 0.05, z], [x + tread, y + 1, z], [x, y + 1, z]], [0, 0, s], frost, glass)
      f.box(x, y - 0.24, z, 0.094, 1.28, 0.094, steel, metal)
      f.box(x + tread / 2, y + 0.975, z, tread, 0.066, 0.11, ink, metal)
    }
  }
  const x = landingX + landing,
    y = landingY
  f.box(landingX + landing / 2, third, v, landing, y - third, span, 0xc4ced7, concrete)
  f.box(x - 0.06, y + 1, v, 0.12, 0.07, span, navy, metal)
  f.box(x - 0.06, y + 0.13, v, 0.12, 0.071, span, ink, metal)
  for (let i = -4; i <= 4; i++) f.box(x - 0.06, y, v + (i * span) / 8, 0.09, 1.06, 0.09, steel, metal)
  for (const s of ends) {
    const z = v + s * (span / 2 - 0.052)
    f.box(x - landing / 2, y + 0.97, z, landing, 0.07, 0.11, navy, metal)
    f.box(x - landing / 2, y, z, landing, 0.96, 0.07, frost, glass)
  }
}

function lockers(f: Frame, v: number, span: number, close: boolean) {
  const x = lockerX,
    length = span - 0.5
  f.box(x, third, v, 0.78, 2.28, length, ink, metal)
  const n = Math.floor(length / (close ? 0.61 : 1.23))
  const pitch = length / n
  for (let i = 0; i < n; i++) {
    const z = v + (i + 0.5 - n / 2) * pitch
    for (const j of [0, 1]) {
      const y = third + 0.12 + j * 1.04
      f.box(x - 0.395, y, z, 0.038, 1.015, pitch - 0.031, [cyan, navy, 0x5e99cc][(i + j) % 3], metal)
      if (!close) continue
      f.box(x - 0.437, y + 0.42, z - pitch * 0.29, 0.056, 0.124, 0.056, gold, metal)
      for (const t of [0, 1, 2])
        f.box(x - 0.419, y + 0.77 + t * 0.054, z, 0.016, 0.017, pitch * 0.62, ink, metal)
    }
  }
  const bench = x - 2.76
  for (const s of ends) f.box(bench, third, v + s * (span / 2 - 1.53), 0.51, 0.42, 0.21, steel, metal)
  f.box(bench, third + 0.42, v, 0.61, 0.1, span - 2.14, oak, planks)
  sign(f.g, "LOCKERS", x - 0.418, third + 2.29, v, 4.32, 0.84, -Math.PI / 2, ink, bright, "sans")
  f.box(x, third + 2.28, v, 0.78, 0.86, 4.37, ink, metal)
}

function rentalShop(g: Geometry, s: number, close: boolean) {
  const local = new Geometry(),
    f = new Frame(local)
  const { w, d } = rental
  const front = -d / 2,
    back = d / 2
  f.box(0, 0, front + 0.48, w, 1.12, 0.96, navy, metal)
  f.box(0, 1.035, front + 0.42, w + 0.08, 0.096, 0.96, pearl, porcelain)
  f.panel(0, 0.14, front - 0.01, w - 0.32, 0.079, aqua, light)
  f.box(0, 0, back - 0.085, w, 3.42, 0.17, 0x26405b, metal)
  f.box(0, 3.42, 0, w + 0.38, 1.31, d + 0.32, navy, metal)
  f.box(0, 3.42, -0.61, w + 0.37, 0.072, d - 0.82, aqua, light)
  sign(
    local,
    s < 0 ? "SKATE RENTAL" : "SKATE RETURN",
    0,
    3.58,
    front - 0.17,
    w - 2.09,
    0.93,
    0,
    navy,
    bright,
    "sport",
  )
  for (const side of ends) {
    const x = side * (w / 2 - 0.14)
    f.box(x, 0, -1.12, 0.21, 3.42, 0.21, steel, metal)
    f.box(x, 0, back - 0.39, 0.17, 3.42, 0.78, ink, metal)
    f.box(side * w * 0.31, 1.13, front + 0.53, 0.52, 0.31, 0.46, ink, metal)
    f.panel(side * w * 0.31, 1.18, front + 0.291, 0.41, 0.23, cyan, screen)
  }
  for (let j = 0; j < 4; j++) {
    const y = 0.29 + j * 0.75
    f.box(0, y - 0.085, back - 0.39, w, 0.084, 0.78, oak, planks)
    if (!close) {
      for (const k of [-1, 0, 1]) f.box(k * 3.89, y, back - 0.44, 3.35, 0.42, 0.42, k ? frost : cyan)
      continue
    }
    for (let k = -6; k <= 6; k++) {
      const x = k * 0.89,
        z = back - 0.46
      const tint = (k + j) % 3 ? bright : 0x429bce
      f.box(x, y, z, 0.61, 0.037, 0.044, frost, metal)
      f.box(x, y + 0.038, z, 0.49, 0.078, 0.046, steel, metal)
      f.box(x, y + 0.12, z, 0.57, 0.205, 0.26, tint)
      f.box(x + 0.122, y + 0.321, z, 0.32, 0.23, 0.26, tint)
      f.panel(x + 0.115, y + 0.41, z - 0.137, 0.331, 0.076, navy)
    }
  }
  g.append(local, rental.u, third, s * rental.v, s < 0 ? 0 : Math.PI)
}

function gallery(g: Geometry, detail: Detail, s: number) {
  if (!detail) return
  const f = new Frame(g)
  for (const { v, span } of bowl) {
    if (v * s < 0) continue
    seating(f, v, span, detail === 2)
    lockers(f, v, span, detail === 2)
  }
  rentalShop(g, s, detail === 2)
}

function meal(f: Frame, x: number, z: number, index: number) {
  const y = third + 0.84
  const tray = index % 2 ? coral : sage
  flat(f, x, y, z, 0.51, 0.77, tray)
  f.g.tube([x, y, z - 0.073], [x, y + 0.061, z - 0.073], 0.13, 0.211, pearl, 8, porcelain, porcelain)
  f.g.tube(
    [x, y + 0.061, z - 0.073],
    [x, y + 0.069, z - 0.073],
    0.193,
    0.002,
    index % 3 ? 0x96492a : 0xe7aa48,
    9,
    plaster,
  )
  f.oval([x - 0.062, y + 0.073, z - 0.085], [0.094, 0.064, 0.113], 0xffefce, 5)
  for (let i = 0; i < 3; i++)
    f.box(x + 0.066, y + 0.074, z + 0.01 - 0.077 * i, 0.061, 0.041, 0.044, i ? 0x759148 : coral)
  const u = x + 0.13,
    v = z + 0.23
  f.g.tube([u, y, v], [u, y + 0.224, v], 0.069, 0.092, index % 2 ? gold : cyan, 7, plaster)
  f.g.tube([u, y + 0.225, v], [u, y + 0.233, v], 0.094, 0.002, bright, 7, porcelain, porcelain)
  rod(f.g, [u, y + 0.23, v], [u + 0.063, y + 0.351, v], 0.014, red, metal, 4)
}

function booth(f: Frame, x: number, v: number, index: number, close: boolean) {
  const color = index % 2 ? sage : coral
  flat(f, x, third + 0.013, v, 3.61, 4.65, 0xdac9a6, terrazzo)
  f.box(x, third, v, 0.41, 0.75, 3.35, walnut, planks)
  f.box(x, third + 0.74, v, 1.13, 0.09, 3.88, oak, planks)
  for (const s of ends) {
    const u = x + s * 1.01
    f.box(u, third, v, 0.56, 0.36, 3.43, walnut, planks)
    f.box(u, third + 0.36, v, 0.64, 0.13, 3.54, color, fabric)
    f.box(u + s * 0.24, third + 0.48, v, 0.16, 0.56, 3.54, color, fabric)
    if (close) {
      for (let i = -1; i <= 1; i++) {
        const z = v + 1.19 * i
        if ((index + i + s) % 3) meal(f, x + s * 0.266, z, index + i + 1)
        f.box(u + s * 0.151, third + 0.54, z, 0.033, 0.41, 1.13, color, fabric)
      }
    }
    const z = v + s * 1.13
    rod(f.g, [x, third + 4.12, z], [x, third + 7.61, z], 0.025, walnut)
    f.g.tube([x, third + 3.73, z], [x, third + 4.23, z], 0.5, 0.184, 0xedb273, 9, wood, wood)
    f.g.tube([x, third + 3.73, z], [x, third + 3.7, z], 0.48, 0.002, 0xffe8ab, 9, light, light)
  }
  f.box(x, third + 0.833, v + 0.57, 0.19, 0.14, 0.31, sage, metal)
  f.box(x, third + 0.94, v + 0.57, 0.042, 0.118, 0.22, bright)
}

function food(g: Geometry, detail: Detail, s: number) {
  if (!detail) return
  const f = new Frame(g)
  for (const [j, row] of diningRows.entries()) {
    const v = row * s
    for (const [i, x] of diningPods.entries()) booth(f, x, v, i + j, detail === 2)
    if (j === 0) {
      planter(g, 3.37, third, v, 0.61, detail, sage)
      continue
    }
    f.box(3.37, third, v, 1.22, 1.26, 2.14, walnut, planks)
    f.box(3.37, third + 1.18, v, 1.23, 0.08, 2.15, oak, planks)
    sign(g, "TRAY RETURN", 2.75, third + 0.54, v, 1.91, 0.55, -Math.PI / 2, sage, bright, "sans")
    for (let i = 0; i < 5; i++)
      f.box(3.36, third + 1.26 + 0.045 * i, v, 0.94, 0.043, 1.18, i % 2 ? coral : pearl)
  }
  const x = -6.54,
    z = 8.23 * s
  f.box(x, third + 4.39, z, 12.2, 1.83, 0.31, sage, metal)
  f.box(x, third + 4.35, z, 12.38, 0.063, 0.38, gold, light)
  for (const end of ends) {
    f.box(x + 4.86 * end, third + 6.22, z, 0.076, 1.39, 0.076, walnut)
    sign(
      g,
      "FOOD HALL",
      x,
      third + 4.54,
      z + end * 0.169,
      11.74,
      1.53,
      end < 0 ? 0 : Math.PI,
      sage,
      pearl,
      "serif",
    )
  }
}

export const rinkExhibits: Exhibit[] = [
  { name: "SM Skating", u: rink.u, v: 0, y: third, radius: 34.2, zone: "inside", draw: arena },
]
for (const s of ends) {
  const end = s < 0 ? "south" : "north"
  rinkExhibits.push(
    {
      name: "Rink grandstand " + end,
      u: 116.5,
      v: 20.6 * s,
      y: third,
      radius: 20.1,
      zone: "inside",
      draw: (g, detail) => gallery(g, detail, s),
    },
    {
      name: "Food hall " + end,
      u: -5.9,
      v: 23.9 * s,
      y: third,
      radius: 18.87,
      zone: "inside",
      draw: (g, detail) => food(g, detail, s),
    },
  )
}
