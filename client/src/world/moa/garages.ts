import { mallBays } from "../../../../shared/moa/boulevard.js"
import { ends } from "../../../../shared/moa/galleries.js"
import { parkingRows, parkedModel, type ParkingRow } from "../../../../shared/moa/parking.js"
import { basement, levelY, mallX, mallZ, plaza } from "../../../../shared/moa/site.js"
import { Frame, concrete, glass, light, metal, plaster } from "../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { flat } from "./boulevard.js"
import { parkedCar } from "./garage-cars.js"
import {
  aqua,
  bright,
  gold,
  ink,
  mirror,
  navy,
  pearl,
  rod,
  sign,
  solar,
  tarmac,
  terrazzo,
  type Detail,
  type Exhibit,
} from "./kit.js"

const smoke = 0x374451,
  asphalt = 0x63707b,
  mint = 0x169b75,
  yellow = 0xffca43
const red = 0xe34839,
  turquoise = 0x2d9dbc,
  silver = 0xadbdc8
const levels = ["B1", "GF", "L2", "L3", "L4", "L5", "L6", "L7"]
const colors = [0x127e9c, 0x096448, 0x0d5ca4, 0xa94329, 0xa22b69, 0x6e378e, 0x31568a, 0x1f6b51]
const sideName = (s: number) => (s > 0 ? "North" : "South")

export const garageExhibits: Exhibit[] = []
type Builder = (f: Frame, detail: Detail) => void
function section(
  name: string,
  zone: Exhibit["zone"],
  u: number,
  y: number,
  v: number,
  radius: number,
  build: Builder,
) {
  garageExhibits.push({
    name,
    u,
    y,
    v,
    radius,
    zone,
    draw(g, d) {
      build(new Frame(g), d)
    },
  })
}

function arrow(f: Frame, u: number, h: number, v: number, angle: number, c: number, length = 1) {
  const a = Math.cos(angle) * length,
    b = Math.sin(angle) * length
  const at = (x: number, z: number): XYZ => [u + x * a - z * b, h, v + x * b + z * a]
  f.face([at(-0.24, -0.52), at(0.24, -0.52), at(0.24, 2.16), at(-0.24, 2.16)], [0, 1, 0], c)
  f.face([at(-1.03, -0.52), at(0, -2.17), at(1.03, -0.52)], [0, 1, 0], c)
}

function accessSpace(f: Frame, u: number, y: number, v: number, side: number) {
  flat(f, u, y + 0.022, v, 3.04, 5.22, navy, tarmac)
  const at = (a: number, b: number): XYZ => [u + side * a, y + 0.037, v + side * b]
  const dot = (x: number, z: number, r: number, i: number): XYZ =>
    at(x + r * Math.cos((i * TAU) / 18), z + r * Math.sin((i * TAU) / 18))
  for (let i = 0; i < 18; i++) {
    f.face([at(-0.26, -1.27), dot(-0.26, -1.27, 0.22, i), dot(-0.26, -1.27, 0.22, i + 1)], [0, 1, 0], bright)
    if (i < 12 || i > 15)
      f.face(
        [
          dot(-0.24, 0.31, 0.82, i),
          dot(-0.24, 0.31, 0.82, i + 1),
          dot(-0.24, 0.31, 0.63, i + 1),
          dot(-0.24, 0.31, 0.63, i),
        ],
        [0, 1, 0],
        bright,
      )
  }
  for (const [x, z, w, d] of [
    [-0.24, -0.49, 0.19, 0.95],
    [0.06, -0.55, 0.54, 0.18],
    [0.14, -0.08, 0.79, 0.19],
    [0.56, 0.24, 0.19, 0.77],
    [0.78, 0.63, 0.64, 0.18],
  ])
    flat(f, u + side * x, y + 0.038, v + side * z, w, d, bright)
}

function stripedZone(f: Frame, u: number, y: number, v: number) {
  flat(f, u, y + 0.02, v, 3.01, 5.22, smoke, tarmac)
  for (let j = -2; j <= 2; j++) {
    const z = v + j * 0.93
    f.face(
      [
        [u - 1.48, y + 0.034, z - 0.42],
        [u - 1.48, y + 0.034, z - 0.13],
        [u + 1.48, y + 0.034, z + 0.42],
        [u + 1.48, y + 0.034, z + 0.13],
      ],
      [0, 1, 0],
      yellow,
    )
  }
}

function rowLights(f: Frame, row: ParkingRow, d: Detail) {
  const { u, v, floor, slots } = row
  if (!d || floor === 7) return
  const h = levelY(floor + 1) - 0.8
  const width = slots * 3.25
  f.box(u, h, v, width, 0.42, 0.43, silver, metal)
  if (d === 2) {
    f.box(u, h + 0.03, v - 0.54, width, 0.12, 0.12, red, metal)
    f.box(u, h + 0.14, v + 0.46, width, 0.17, 0.13, yellow, metal)
  }
  const lights = Math.ceil(width / 9)
  for (let i = 0; i < lights; i++) {
    const x = u + width * ((i + 0.5) / lights - 0.5)
    f.box(x, h - 0.082, v, 3.8, 0.08, 0.34, bright, light)
    if (d === 2) {
      for (const k of ends) {
        f.box(x + k * 1.88, h - 0.12, v, 0.079, 0.19, 0.43, smoke, metal)
        f.box(x, h - 0.092, v + k * 0.079, 3.58, 0.025, 0.06, 0xecfffd, light)
      }
    }
  }
}

function bayRow(f: Frame, row: ParkingRow, d: Detail) {
  const { u, v, slots, floor, side } = row
  const y = levelY(floor)
  const width = slots * 3.25
  flat(f, u, y + 0.013, v, width, 5.5, asphalt, tarmac)
  flat(f, u, y + 0.025, v - side * 2.71, width, 0.11, bright)
  for (let i = 0; i <= slots; i++) {
    const x = u + (i - slots * 0.5) * 3.25
    flat(f, x, y + 0.022, v, 0.109, 5.42, bright)
    if (d) flat(f, x, y + 0.025, v + 2.67 * side, 0.43, 0.14, bright)
  }
  rowLights(f, row, d)
  for (let i = 0; i < slots; i++) {
    const { u: x, occupied, model } = parkedModel(row, i)
    const column = floor === 7 && Math.abs(x) === 31 && [159, 217].includes(Math.abs(v))
    if (column) {
      stripedZone(f, x, y, v)
      continue
    }
    if (!occupied && d && i === (u > 0 ? 0 : slots - 1) && Math.abs(u) < 50) accessSpace(f, x, y, v, side)
    if (occupied) {
      if (d) flat(f, x, y + 0.033, v, 2.22, 4.69, 0x364754, tarmac)
      f.g.append(parkedCar(model, d), x, y, v, side < 0 ? 0 : Math.PI)
    }
    if (!d) continue
    const z = v - 2.46 * side
    if (d === 2) {
      f.box(x, y + 0.021, z, 1.69, 0.109, 0.19, smoke, concrete)
      for (const k of [-1, 0, 1]) flat(f, x + 0.59 * k, y + 0.137, z, 0.37, 0.17, yellow)
    } else flat(f, x, y + 0.04, z, 1.62, 0.18, yellow)
    if (floor < 7) {
      const lamp = levelY(floor + 1) - 0.87
      const color = occupied ? 0xf05141 : 0x71ed88
      f.box(x, lamp, v + 0.301 * side, 0.25, 0.12, 0.12, color, light)
      if (d === 2) f.box(x, lamp + 0.03, v + 0.244 * side, 0.28, 0.17, 0.076, ink, metal)
    }
  }
}

// Group adjacent rows on the same deck. The server plan decides every
// occupied slot, dimensions, paint variant and orientation.
const groups = new Map<string, ParkingRow[]>()
for (const row of parkingRows) {
  const v = Math.abs(row.v)
  const key = [
    row.floor,
    row.u,
    Math.sign(row.v),
    v < 80 ? 0 : v < 166 && !row.floor ? 1 : v < 222 ? 2 : 3,
  ].join("/")
  if (!groups.has(key)) groups.set(key, [])
  groups.get(key)!.push(row)
}
for (const [key, rows] of groups) {
  const { floor, u, slots } = rows[0]
  const positions = rows.map((r) => r.v)
  const a = Math.min(...positions),
    b = Math.max(...positions)
  const radius = Math.hypot(slots * 1.625 + 0.5, (b - a) / 2 + 3.21)
  section(
    "Parking bays " + key,
    floor === 7 ? "roof" : "inside",
    u,
    levelY(floor) + 2,
    (a + b) / 2,
    radius,
    (f, d) => {
      for (const row of rows) bayRow(f, row, d)
    },
  )
}

function column(f: Frame, u: number, v: number, floor: number, d: Detail) {
  const y = levelY(floor),
    r = floor === 7 ? 0.255 : floor ? 0.47 : 0.51,
    color = colors[floor]
  f.box(u, y + 0.23, v, 2 * r, 0.84, 2 * r, ink, metal)
  f.box(u, y + 1.32, v, 2 * r, 2.45, 2 * r, color, plaster)
  if (!d) return
  for (const s of ends) {
    sign(
      f.g,
      levels[floor],
      u,
      y + 2.16,
      v + s * (r + 0.01),
      2 * r - 0.03,
      0.82,
      s > 0 ? Math.PI : 0,
      color,
      bright,
      "directory",
    )
    if (d === 2) {
      for (let i = 0; i < 3; i++) {
        const h = y + 0.26 + i * 0.257
        const at = (x: number, b: number): XYZ => [u + x, h + b, v + s * (r + 0.016)]
        f.face([at(-r, 0), at(r, 0.131), at(r, 0.249), at(-r, 0.118)], [0, 0, s], yellow)
      }
      f.box(u, y + 3.39, v + s * (r + 0.043), 1.87 * r, 0.069, 0.081, bright, light)
    }
  }
}

function ticketMachine(f: Frame, x: number, s: number, k: number, d: Detail) {
  const v = s * 269.46
  const y = plaza
  f.box(x, y, v, 0.81, 1.59, 0.67, navy, metal)
  f.box(x, y + 1.34, v, 0.92, 0.58, 0.84, pearl, plaster)
  f.box(x, y + 1.93, v, 0.94, 0.12, 0.86, gold, metal)
  if (d) {
    const at = v + s * 0.427
    f.box(x, y + 1.51, at, 0.69, 0.31, 0.065, ink, metal)
    f.box(x - 0.13, y + 1.57, at + s * 0.037, 0.31, 0.19, 0.024, aqua, light)
    f.box(x + 0.196, y + 1.62, at + s * 0.039, 0.137, 0.068, 0.027, mint, light)
    f.box(x, y + 1.08, at - s * 0.05, 0.52, 0.09, 0.11, smoke, metal)
    if (d === 2) {
      f.box(x, y + 1.055, at + s * 0.053, 0.31, 0.03, 0.21, bright, plaster)
      for (let i = 0; i < 4; i++) f.box(x, y + 0.39 + i * 0.104, at - s * 0.09, 0.4, 0.051, 0.044, ink, metal)
      f.box(x, y + 1.99, v, 0.36, 0.16, 0.33, 0x6ee587, light)
    }
  }
  const arm = x + k * 0.65
  f.box(arm, y, s * 269.79, 0.34, 1.13, 0.49, yellow, metal)
  f.box(arm, y + 0.86, s * 269.79, 0.32, 0.41, 0.37, ink, metal)
  for (let i = 0; i < 8; i++)
    f.box(arm, y + 1.24 + i * 0.297, s * 269.79, 0.116, 0.301, 0.18, i % 2 ? bright : red, plaster)
}

for (const s of ends)
  for (const side of ends) {
    const u = side * 75,
      theta = s > 0 ? Math.PI : 0
    section(sideName(s) + " parking gate " + side, "outside", u, plaza + 2, 263 * s, 14, (f, d) => {
      for (const k of ends) ticketMachine(f, u + k * 9.13, s, -k, d)
      flat(f, u, plaza + 0.023, 262 * s, 16.42, 15.97, asphalt, tarmac)
      flat(f, u, plaza + 0.041, 261.95 * s, 0.17, 15.91, yellow)
      for (const k of ends) {
        const x = u + 4.06 * k * s
        const entry = k < 0
        flat(f, u + k * 8, plaza + 0.046, 262 * s, 0.16, 15.73, bright)
        arrow(f, x, plaza + 0.063, 265 * s, entry ? Math.PI - theta : theta, bright)
        if (d) {
          for (let i = 0; i < 5; i++)
            flat(f, x, plaza + 0.055, (257 + i * 0.72) * s, 6.64, 0.29, i % 2 ? yellow : smoke)
          const base = entry ? mint : navy
          f.box(x, plaza + 3.03, 268.67 * s, 5.47, 0.77, 0.19, base, metal)
          for (const q of ends) f.box(x + 1.86 * q, plaza + 3.8, 268.67 * s, 0.082, 0.21, 0.13, ink, metal)
          sign(
            f.g,
            entry ? "↑    IN" : "EXIT    ↓",
            x,
            plaza + 3.11,
            268.78 * s,
            5.14,
            0.61,
            theta,
            base,
            bright,
            "directory",
          )
          if (d === 2) {
            for (let j = 0; j < 6; j++)
              f.box(
                x + (j - 2.5) * 0.77,
                plaza + 2.98,
                268.66 * s,
                0.57,
                0.049,
                0.088,
                entry ? 0x8dea99 : yellow,
                light,
              )
            for (const a of ends)
              f.box(x + 2.86 * a, plaza + 3.04, 268.66 * s, 0.16, 0.71, 0.22, 0x61ed87, light)
          }
        }
      }
    })
  }

function rampApron(f: Frame, floor: number, s: number, q: number, d: Detail) {
  const y = levelY(floor),
    v = 239 * s
  const up = q < 0
  const open = up ? floor < 7 : floor > 0
  const x = q * 63
  for (const k of ends) {
    flat(f, x, y + 0.029, v + k * 6.11, 21.64, 0.145, bright)
    flat(f, x, y + 0.029, v + k * 0.22, 21.64, 0.15, yellow)
    if (open) arrow(f, q * 58, y + 0.041, v + k * 3.16, (-k * Math.PI) / 2, bright)
  }
  if (!open) {
    for (let i = 0; i < 5; i++) flat(f, q * (53 + i * 0.8), y + 0.043, v, 0.39, 11.8, i % 2 ? yellow : smoke)
  } else if (d) {
    for (let i = 0; i < 3; i++) flat(f, q * (66 + i * 0.75), y + 0.038, v, 0.28, 11.66, yellow)
    if (floor < 7) {
      const h = levelY(floor + 1) - 2.14
      const z = v + q * 3.26
      f.box(q * 56, h, z, 0.27, 1.31, 5.69, ink, metal)
      sign(
        f.g,
        up ? "↑  UP" : "↓  DOWN",
        q * 56.15,
        h + 0.097,
        z,
        5.47,
        1.09,
        (q * Math.PI) / 2,
        up ? navy : mint,
        bright,
        "directory",
      )
      for (const k of ends) f.box(q * 56, h + 1.31, z + k * 2.23, 0.085, 0.48, 0.079, silver, metal)
      if (d === 2) f.box(q * 56, h - 0.066, z, 0.17, 0.056, 5.1, 0xfff4cc, light)
    }
  }
  if (floor === 1) {
    for (const bay of mallBays) {
      const a = bay.x - mallX,
        b = bay.z - mallZ
      if (b * s !== 239 || Math.sign(a) !== q) continue
      flat(f, a, y + 0.024, b, 5.5, 9.77, navy, tarmac)
      for (const k of ends) {
        flat(f, a + 2.7 * k, y + 0.043, b, 0.13, 9.77, bright)
        flat(f, a, y + 0.043, b + k * 4.84, 5.51, 0.13, bright)
      }
      if (d) {
        for (const k of ends)
          for (let j = 0; j < 4; j++)
            flat(f, a + 2.36 * k, y + 0.061, b + (j - 1.5) * 2.46, 0.29, 1.15, yellow)
        const z = b + 3.88 * s
        flat(f, a, y + 0.059, z, 1.98, 0.64, aqua)
        for (const k of ends) flat(f, a + k * 1.32, y + 0.066, z, 0.16, 0.64, bright)
      }
    }
  }
}

for (const s of ends)
  for (const q of ends)
    for (let floor = 0; floor <= 7; floor++) {
      const roof = floor === 7,
        zone = roof ? "roof" : "inside"
      section(
        sideName(s) + " garage route " + levels[floor] + " " + q,
        zone,
        q * 66,
        levelY(floor) + 2,
        s * 245,
        72,
        (f, d) => {
          const y = levelY(floor)
          rampApron(f, floor, s, q, d)
          if (floor > 0 && !roof)
            for (const x of [7, 61]) for (const z of [227, 263]) column(f, q * x, s * z, floor, d)
          for (let j = 0; j < 20; j++) {
            const a = (j + 0.5) * 3
            flat(f, a * q, y + 0.033, 253 * s, 1.67, 0.16, bright)
            if (d) flat(f, a * q, y + 0.019, s * 248, 0.87, 0.16, colors[floor])
          }
          if (d) {
            for (const k of ends) {
              const heading = -s * k
              arrow(f, q * 32, y + 0.047, (253 + k * 2.7) * s, (heading * Math.PI) / 2, bright, 0.86)
            }
            if (floor < 7) {
              const h = levelY(floor + 1) - 1.86
              const route =
                floor === 0
                  ? "B1    •    MAIN MALL"
                  : floor < 4
                    ? "MAIN MALL"
                    : floor === 4
                      ? "SKY"
                      : "↓  L4    •    SKY"
              const a = 120 * q,
                z = 252 * s
              f.box(a, h, z, 12.52, 1.26, 0.26, navy, metal)
              for (const k of ends) {
                sign(
                  f.g,
                  route,
                  a,
                  h + 0.091,
                  z + k * 0.144,
                  12.28,
                  1.07,
                  k > 0 ? Math.PI : 0,
                  navy,
                  bright,
                  "directory",
                )
                f.box(a + k * 4.76, h + 1.25, z, 0.069, 0.27, 0.12, silver, metal)
              }
            }
          }
        },
      )

      if (floor < 4) continue
      section(
        sideName(s) + " upper aisle " + levels[floor] + " " + q,
        zone,
        q * 66,
        levelY(floor) + 2,
        s * 188,
        78,
        (f, d) => {
          const y = levelY(floor)
          if (!roof)
            for (const u of [7, 56, 96]) for (const v of [159, 187, 217]) column(f, u * q, v * s, floor, d)
          else for (const u of [31, 96]) for (const v of [159, 217]) column(f, u * q, v * s, floor, d)
          for (const z of [173, 207]) {
            for (let i = 0; i < 22; i++) flat(f, q * (i * 5 + 5), y + 0.033, z * s, 2.47, 0.128, bright)
            if (d)
              for (const a of [31, 76, 107])
                for (const k of ends)
                  arrow(f, q * a, y + 0.04, (z + s * k * 2.9) * s, (-k * Math.PI) / 2, bright, 0.81)
          }
        },
      )
    }

function exhaust(f: Frame, q: number, v: number, d: Detail) {
  const y = basement + 3.93,
    x = q * 128.64
  f.box(x, y - 1.44, v, 0.17, 2.89, 8.26, silver, metal)
  f.box(x - q * 0.102, y - 1.33, v, 0.12, 2.65, 8.04, smoke, metal)
  if (!d) return
  for (let j = 0; j < 7; j++) f.box(x - q * 0.16, y - 1.24 + j * 0.36, v, 0.19, 0.085, 7.96, ink, metal)
  if (d === 2)
    for (const z of [-2.61, 0, 2.61]) {
      const at = (a: number, r: number, t: number): XYZ => [
        x - q * t,
        y + r * Math.cos(a),
        v + z + r * Math.sin(a),
      ]
      for (let j = 0; j < 14; j++) {
        const a = (j * TAU) / 14,
          b = ((j + 1) * TAU) / 14
        f.face(
          [at(a, 1.23, 0.29), at(b, 1.23, 0.29), at(b, 1.13, 0.29), at(a, 1.13, 0.29)],
          [-q, 0, 0],
          silver,
          metal,
        )
        if (j % 2)
          f.face(
            [at(a, 0.13, 0.3), at(a + 0.1, 1.09, 0.3), at(b + 0.041, 0.91, 0.3), at(b, 0.18, 0.3)],
            [-q, 0.23, 0],
            0x60717e,
            metal,
          )
      }
      rod(f.g, at(0, 0, 0.28), at(0, 0, 0.39), 0.24, silver, metal, 8)
    }
}

// B1 has a fully protected walking spine, with crosswalks where it meets
// the two banks of escalators. Keep the four shop fronts clear at ±17.
for (const s of ends) {
  const y = basement
  for (let part = 0; part < 3; part++) {
    const mid = 37 + 74 * part
    section(sideName(s) + " B1 concourse " + part, "inside", 0, y + 2.8, mid * s, 64, (f, d) => {
      const v = mid * s
      flat(f, 0, y + 0.015, v, 9.13, 74, 0xacb8bd, terrazzo)
      flat(f, 0, y + 0.021, v, 6.6, 74, 0xd9e4e4, terrazzo)
      for (const k of ends) {
        flat(f, 4.23 * k, y + 0.027, v, 0.39, 74, colors[0])
        if (d)
          for (let i = 0; i < 12; i++)
            flat(f, k * 3.81, y + 0.036, (mid - 33 + i * 6) * s, 0.27, 3.97, bright)
      }
      const cross = part === 0 ? 0 : part === 1 ? 97 : 196
      if (cross) {
        for (const k of ends) {
          const reach = cross === 97 ? 49 : 57
          const centre = (k * (reach + 4.6)) / 2
          flat(f, centre, y + 0.021, cross * s, reach - 4.6, 6.99, colors[0])
          if (d) {
            for (let x = 5.42; x < reach; x += 1.38) flat(f, x * k, y + 0.033, cross * s, 0.69, 6.41, bright)
            arrow(f, k * 3.06, y + 0.049, cross * s, (k * Math.PI) / 2, colors[0], 0.56)
          }
        }
      }
      if (!d) return
      for (let j = -3; j <= 3; j++) {
        const z = v + j * 10
        f.box(0, y + 5.77, z, 8.61, 0.25, 0.66, smoke, metal)
        f.box(0, y + 5.69, z, 7.98, 0.08, 0.44, bright, light)
        if (d === 2)
          for (const k of ends) {
            f.box(3.95 * k, y + 5.75, z, 0.22, 0.26, 0.71, colors[0], metal)
            f.box(4.19 * k, y + 5.82, z, 0.089, 0.12, 10.03, colors[0], metal)
          }
      }
      const marker = s * (cross || 29)
      f.box(0, y + 3.91, marker, 8.7, 1.36, 0.23, navy, metal)
      for (const k of ends) {
        f.box(3.19 * k, y + 5.28, marker, 0.094, 0.72, 0.079, silver, metal)
        const label =
          part === 1
            ? "←  MAIN MALL  →"
            : part === 2
              ? s > 0
                ? "←  NORTH ARCADE  →"
                : "←  SOUTH ARCADE  →"
              : "B1    •    MAIN MALL"
        sign(
          f.g,
          label,
          0,
          y + 4.029,
          marker + 0.131 * k,
          8.48,
          1.14,
          k > 0 ? Math.PI : 0,
          navy,
          bright,
          "directory",
        )
      }
    })
    for (const q of ends) {
      const from = part === 0 ? 0 : part === 1 ? 85 : 168
      const to = part === 0 ? 85 : part === 1 ? 168 : 265.74
      const v = ((from + to) / 2) * s
      section(sideName(s) + " B1 bayside " + q + "/" + part, "inside", q * 94, y + 3, v, 66, (f, d) => {
        f.box(128.68 * q, y + 0.69, v, 0.11, 0.87, to - from, colors[0], plaster)
        f.box(128.68 * q, y + 1.59, v, 0.1, 0.1, to - from, yellow, metal)
        for (const z of [42, 65, 130, 153, 178, 213]) {
          if (z < from || z >= to) continue
          for (const x of [60, 120]) column(f, q * x, s * z, 0, d)
          exhaust(f, q, s * z, d)
        }
        if (!d) return
        for (let j = 0; j < 3; j++) {
          const z = s * (from + ((to - from) * (j + 0.5)) / 3)
          f.box(q * 128.66, y + 5.52, z, 0.12, 0.19, 10.2, bright, light)
          const x = part === 2 ? 114 : 120
          if (Math.abs(z) > 21 && Math.abs(z) < 221)
            arrow(f, q * x, y + 0.047, z, s > 0 ? Math.PI : 0, bright, 0.69)
        }
        if (part === 2) {
          f.box(q * 95, y + 0.69, s * 265.67, 67, 0.87, 0.11, colors[0], plaster)
          for (const x of [76, 115])
            sign(
              f.g,
              "B1    •    EXIT",
              q * x,
              y + 3.04,
              s * 265.71,
              12.53,
              2.67,
              s > 0 ? 0 : Math.PI,
              colors[0],
              bright,
              "directory",
            )
        }
      })
    }
  }
}

function canopy(f: Frame, u: number, v: number, d: Detail) {
  const top = levelY(7) + 4.5
  f.box(u, top - 0.16, v, 55, 0.16, 65, 0x919da5, metal)
  if (!d) {
    flat(f, u, top + 0.018, v, 54.8, 64.81, 0x20457e, solar)
    return
  }
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 9; j++) {
      const x = u + (i - 2.5) * 9.13,
        z = v + (j - 4) * 7.19
      flat(f, x, top + 0.019, z, 8.93, 7.03, (i + j) % 3 ? 0x183d77 : 0x1e507f, solar)
      if (d === 2) {
        for (const k of [-1, 0, 1]) flat(f, x + 2.23 * k, top + 0.033, z, 0.047, 7.03, 0x899eb7, metal)
        flat(f, x, top + 0.031, z, 8.95, 0.059, 0x8395a8, metal)
      }
    }
  for (const k of ends) {
    f.box(u + 27.48 * k, top - 0.28, v, 0.17, 0.4, 65.08, bright, metal)
    f.box(u, top - 0.28, v + 32.5 * k, 54.93, 0.4, 0.17, bright, metal)
    f.box(u, top - 0.52, v + 29 * k, 54.71, 0.36, 0.39, ink, metal)
    for (const q of ends) {
      rod(f.g, [u, top - 1.6, v + 29 * k], [u + q * 5.9, top - 0.34, v + 29 * k], 0.136, smoke, metal, 5)
      if (d === 2) {
        rod(f.g, [u, top - 1.8, v + 29 * k], [u, top - 0.265, v + 23 * k], 0.15, silver, metal, 6)
        f.box(u + q * 18.64, top - 0.63, v + 29 * k, 4.57, 0.13, 0.32, bright, light)
      }
    }
  }
  for (let j = -3; j <= 3; j++) {
    f.box(u + 8.36 * j, top - 0.34, v, 0.2, 0.18, 64.82, smoke, metal)
    if (d === 2) {
      for (let i = -4; i <= 4; i++)
        f.box(u + 8.36 * j, top - 0.46, v + i * 6.89, 0.134, 0.12, 1.82, 0xe3fbff, light)
    }
  }
}
for (const s of ends)
  for (const u of [-96, -31, 31, 96]) {
    const v = 188 * s
    section(sideName(s) + " solar roof " + u, "roof", u, levelY(7) + 4.5, v, 43, (f, d) => canopy(f, u, v, d))
  }

// Build each street elevation in its own facade coordinates. The negative Z
// face looks outwards. Broad spandrels wrap the existing deck edge and leave
// real slots between floors for daylight and views of the parked cars.
function elevation(
  name: string,
  u: number,
  v: number,
  angle: number,
  w: number,
  first: number,
  build: Builder,
) {
  section(name, "outside", u, (levelY(first) + levelY(7)) / 2, v, w / 2 + 2, (f, d) => {
    const face = new Geometry()
    build(new Frame(face), d)
    f.g.append(face, u, 0, v, angle)
  })
}

function fascia(f: Frame, d: Detail, width: number, first: number, open: number[][], columns: number[]) {
  const a = -width / 2,
    b = width / 2
  const top = levelY(7) + 1.45
  function band(left: number, right: number, floor: number) {
    const y = levelY(floor),
      span = right - left,
      x = (left + right) / 2
    if (span <= 0) return
    const edge = y - (first === floor ? 0 : 2.61)
    f.box(x, edge, -0.38, span, y + 1.6 - edge, 0.48, pearl, concrete)
    if (d) {
      f.box(x, y + 1.52, -0.55, span, 0.2, 0.45, bright, plaster)
      f.box(x, y + 0.09, -0.632, span, 0.14, 0.041, 0xd0c8bb, metal)
      if (first !== floor) {
        f.box(x, edge, -0.44, span, 0.24, 0.54, bright, plaster)
        f.box(x, edge - 0.11, -0.1, span, 0.16, 0.57, 0x495962, metal)
      }
      if (d === 2) {
        const n = Math.ceil(span / 4.16)
        for (let j = 1; j < n; j++)
          f.panel(left + (span * j) / n, edge + 0.3, -0.628, 0.033, y + 1.18 - edge, 0xb8b3ad, metal)
        f.box(x, y + 1.32, -0.65, span, 0.045, 0.046, 0xd6dfdf, metal)
      }
    }
  }
  let cursor = a
  for (const [x, w] of open) {
    band(cursor, x - w / 2, first)
    cursor = x + w / 2
  }
  band(cursor, b, first)
  for (let floor = first + 1; floor <= 7; floor++) band(a, b, floor)
  for (const x of columns) {
    f.box(x, levelY(first), -0.39, 1.22, top - levelY(first), 0.68, 0xe2dfd6, concrete)
    if (d) {
      for (let floor = first; floor < 7; floor++) {
        const y = levelY(floor)
        for (const k of ends) f.box(x + k * 0.61, y + 1.66, -0.37, 0.14, 3.7, 0.64, silver, metal)
        if (d === 2) {
          f.box(x, y + 1.7, -0.757, 0.98, 0.44, 0.08, 0xfbf5e7, plaster)
          for (let j = 0; j < 4; j++) f.box(x, y + 3.69 + j * 0.174, -0.759, 0.77, 0.09, 0.083, smoke, metal)
        }
      }
    }
  }
  if (d) {
    f.box(0, top, -0.51, width, 0.34, 0.54, 0xd8e5ec, metal)
    f.box(0, top + 0.28, -0.51, width, 0.098, 0.57, turquoise, metal)
  }
}

function lettering(f: Frame, d: Detail, s: number) {
  const y = levelY(6) - 2.52
  const label = s > 0 ? "NORTH  CAR  PARK" : "SOUTH  CAR  PARK"
  f.box(0, y, -0.86, 43.9, 4.31, 0.46, 0xdbd9d0, concrete)
  f.box(0, y + 0.16, -1.06, 43.26, 3.97, 0.21, navy, metal)
  sign(f.g, label, 2.1, y + 0.46, -1.181, 37.56, 3.36, 0, navy, bright, "sans")
  sign(f.g, "P", -19.2, y + 0.42, -1.181, 3.4, 3.4, 0, turquoise, bright, "monogram")
  if (d) {
    for (const k of ends) {
      f.box(0, y + (k < 0 ? 0.09 : 4.13), -1.146, 43.35, 0.125, 0.122, aqua, light)
      for (let j = 0; j < 4; j++)
        f.panel(k * (22.9 + 1.35 * j), y + 0.17, -0.68, 0.72, 3.92, j % 2 ? turquoise : navy, metal)
    }
  }
}

function serviceTower(f: Frame, d: Detail, first: number, span: number, badge: boolean) {
  const w = span - 1,
    low = levelY(first) + 3.78,
    top = levelY(7) + 2.76
  f.box(0, low, -0.846, w, top - low, 0.35, 0x377a94, mirror)
  for (const k of ends) f.box(k * (w / 2 - 0.39), low, -1.05, 0.97, top - low, 0.68, turquoise, metal)
  f.box(0, low - 0.25, -0.7, w, 0.45, 1.46, turquoise, metal)
  if (d) f.box(0, low - 0.34, -1.23, w - 0.6, 0.09, 0.11, bright, light)
  for (let floor = first; floor <= 7; floor++) {
    const y = levelY(floor)
    const base = Math.max(low, y + 1.1)
    if (floor > first) f.box(0, y + 0.07, -1.118, w, 1.01, 0.62, 0x56b2cc, metal)
    if (floor === 7) continue
    const side = floor % 2 === 0 ? 1 : -1
    f.face(
      [
        [-side * (w / 2 - 0.88), base, -1.071],
        [side * (w / 2 - 0.88), y + 6.91, -1.071],
        [side * (w / 2 - 0.88), y + 7.89, -1.071],
        [-side * (w / 2 - 0.88), base + 0.98, -1.071],
      ],
      [0, 0, -1],
      0x94c6d3,
      metal,
    )
    if (d) {
      for (let j = -2; j <= 2; j++)
        f.box((j * w) / 6, base, -1.15, 0.19, y + 8.17 - base, 0.27, turquoise, metal)
      f.box(0, y + 4.15, -1.16, w, 0.34, 0.39, 0x5cabbd, metal)
      f.box(0, base, -1.153, w, 0.119, 0.225, 0x83d0dd, light)
      if (d === 2) {
        for (let j = -2; j < 4; j++) {
          const x = ((j - 0.5) * w) / 6
          f.panel(x, base + 0.08, -1.091, w / 6 - 0.16, y + 7.87 - base, 0x70d7df, glass)
          f.panel(x - 0.76, base + 0.14, -1.107, 0.052, y + 7.65 - base, 0xb8dce7, metal)
        }
        if (floor > first)
          for (let j = 0; j < 3; j++) f.box(0, y + 0.25 + j * 0.21, -1.444, w, 0.043, 0.075, 0x287d98, metal)
      }
    }
  }
  f.box(0, top - 0.91, -1.03, w + 0.42, 1.16, 0.89, 0x5bb5cb, metal)
  if (!badge) return
  const h = levelY(6) + 0.66
  f.box(0, h, -1.54, 5.7, 5.7, 0.45, bright, plaster)
  sign(f.g, "SM", 0, h + 0.17, -1.78, 5.36, 5.36, 0, navy, bright, "monogram")
}

for (const s of ends) {
  const name = sideName(s)
  for (const front of [true, false]) {
    const z = front ? 154 : 270
    const out = front ? -s : s
    const first = front ? 4 : 1,
      angle = out > 0 ? Math.PI : 0
    for (const u of [-88, 0, 88]) {
      const toLocal = (x: number) => (x - u) * -out
      const open = (front ? [-98, 0, 98] : [-75, 75])
        .map(toLocal)
        .filter((x) => Math.abs(x) < 44)
        .map((x) => [x, front ? 12.43 : 17.44])
      const columns = [-131, -111, -91, -58, -35, -12, 12, 35, 58, 91, 111, 131]
        .map(toLocal)
        .filter((x) => Math.abs(x) < 44)
      elevation(name + " car park " + z + " " + u, u, s * z, angle, 88, first, (f, d) => {
        fascia(f, d, 88, first, open, columns)
        if (!u) lettering(f, d, s)
      })
    }
    for (const q of ends) {
      elevation(name + " service tower " + z + " " + q, q * 124, s * z, angle, 16, first, (f, d) => {
        serviceTower(f, d, first, 16, !front)
        const x = -out * q * 8
        const low = levelY(first) + 3.75
        f.box(x, low, -0.5, 1.79, levelY(7) + 3 - low, 1.82, turquoise, metal)
        if (d) f.box(x, low - 0.18, -1.46, 1.83, levelY(7) + 3.18 - low, 0.095, 0x5cbacf, metal)
      })
      const v = s * (front ? 162 : 262)
      elevation(name + " corner return " + z + " " + q, q * 132, v, (q * Math.PI) / 2, 16, 1, (f, d) =>
        serviceTower(f, d, 1, 16, front),
      )
    }
  }
  for (const q of ends)
    for (const first of [1, 4]) {
      const v = first === 1 ? 246 : 188,
        w = first === 1 ? 48 : 68
      const columns = (first === 1 ? [225, 244, 260] : [164, 181, 199, 216]).map((z) => q * s * (z - v))
      elevation(
        name + " opening bands " + q + " " + first,
        q * 132,
        v * s,
        (q * Math.PI) / 2,
        w,
        first,
        (f, d) => fascia(f, d, w, first, [], columns),
      )
    }
}
