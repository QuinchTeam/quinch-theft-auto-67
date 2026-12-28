import { region, type Point } from "./plan.js"
import { levelY } from "./site.js"

export const roofY = levelY(4)
export const ballRadius = 0.18
export const pitch = { halfWidth: 37, halfLength: 57.5, goal: 3.66, height: 2.44, net: 2.1 }
export const stadium = { stand: 39.1, run: 0.91, rise: 0.3, rows: 6, length: 47 }
export const sanctuary = { u: -100, v: 41, rx: 21, rz: 16 }
export const amphitheatre = { u: -100, v: -51 }
export const pawPark = { u: 89, v: 0, w: 64, d: 70 }
export const directions = [-1, 1] as const
const { box, span, slope, solids } = region()
export const skySolids = solids
export const stands: { side: number; v: number }[] = []
export const seatBanks = [-17, -5.66, 5.66, 17]
export const bankLength = 9.25
export const skyGardens: { u: number; v: number; index: number }[] = []
export const lightTowers: Point[] = []

for (const end of directions) {
  const z = end * pitch.halfLength,
    back = z + end * pitch.net
  box(0, roofY + pitch.height, z, 2 * pitch.goal, 0.13, 0.13)
  box(0, roofY, back, 2 * pitch.goal, pitch.height, 0.08)
  for (const side of directions) {
    box(side * pitch.goal, roofY, (z + back) / 2, 0.13, pitch.height, pitch.net)
    box(side * pitch.halfWidth, roofY, z, 0.11, 1.61, 0.11)
    const u = side * 42.45,
      v = end * 57.4
    lightTowers.push({ u, v })
    box(u, roofY, v, 0.87, 18, 0.87)
    box(u, roofY + 17, v, 5.6, 2.9, 0.42)
    const centre = end * 27.3
    stands.push({ side, v: centre })
    for (let j = 0; j < stadium.rows; j++) {
      const at = side * (stadium.stand + (j + 0.5) * stadium.run)
      const h = (j + 1) * stadium.rise
      box(at, roofY, centre, stadium.run, h, stadium.length)
      for (const k of seatBanks) box(at, roofY + h, centre + k, 0.59, 0.74, bankLength)
    }
    for (const k of [-22.9, -11.33, 0, 11.33, 22.9]) box(side * 44.85, roofY, centre + k, 0.31, 6.3, 0.31)
    box(side * 44.66, roofY, centre, 0.14, 2.98, stadium.length)
    box(side * 41.7, roofY + 6.18, centre, 7.2, 0.44, stadium.length + 0.4, 0, true)
  }
  for (const u of [-5.4, 5.4]) box(u, roofY, 63.8 * end, 0.43, 6.2, 0.43)
  box(0, roofY + 3.1, 63.8 * end, 13.5, 4.1, 0.61)

  for (const u of [-103, 0, 103]) {
    const v = 97 * end
    skyGardens.push({ u, v, index: skyGardens.length * 2 })
    for (const side of directions) {
      box(u + side * 11.6, roofY, v, 4.6, 4.9, 4.6)
      for (const z of [-11.6, 11.6]) {
        box(u + side * 18.6, roofY, v + z, 1.85, 1.03, 1.85)
        box(u + side * 18.6, roofY + 1, v + z, 0.57, 4.6, 0.57)
      }
      box(u + side * 11.6, roofY, v + end * 10.7, 5.53, 1, 1.24)
    }
  }
}

export type Arc = { a: Point; b: Point; row: number; column: number }
function point(u: number, v: number, x: number, z: number, angle: number) {
  return { u: u + x * Math.sin(angle), v: v + z * Math.cos(angle) }
}

// The concentric benches leave three aisles between the audience and stage.
export const audience: Arc[] = []
for (let row = 0; row < 6; row++) {
  const r = 12 + 3.36 * row
  for (let column = -7; column <= 7; column++) {
    if (column % 5 === 0) continue
    const { u, v } = amphitheatre
    const a = point(u, v, r, r, (column - 0.471) * 0.14)
    const b = point(u, v, r, r, (column + 0.471) * 0.14)
    audience.push({ a, b, row, column })
    span(a, b, roofY, 0.66 + 0.035 * row, 0.88)
  }
}
{
  const { u, v } = amphitheatre
  box(u, roofY, v - 4, 24, 0.9, 11, 0, true)
  for (let j = 0; j < 2; j++) box(u, roofY, v + 2.4 - 0.6 * j, 15, 0.3 + j * 0.3, 0.6)
  box(u, roofY + 0.9, v - 8.15, 20, 6.4, 0.66)
  for (const s of directions) {
    box(u + 10.95 * s, roofY, v - 3.9, 1.11, 8.48, 1.28)
    box(u + 9 * s, roofY + 0.9, v - 0.95, 1.8, 3.5, 1.81)
  }
}

// The open oval has four doors. A low garden ring surrounds the central tree.
export const cloister: Arc[] = []
export function ovalPoint(a: number, inset = 0) {
  const { u, v, rx, rz } = sanctuary
  return point(u, v, rx - inset, rz - inset, a)
}
for (let i = 0; i < 40; i++) {
  const a = ovalPoint(((i - 0.5) * Math.PI) / 20),
    b = ovalPoint(((i + 0.5) * Math.PI) / 20)
  if (i % 10 !== 0 && i % 10 !== 9 && i % 10 !== 1) {
    cloister.push({ a, b, row: 0, column: i })
    span(a, b, roofY, 6.6, 0.24)
  }
  const p = ovalPoint(((i - 0.5) * Math.PI) / 20, 1.93)
  const q = ovalPoint(((i + 0.5) * Math.PI) / 20, 1.93)
  span(p, q, roofY + 6.4, 0.32, 4.4, true)
}
box(sanctuary.u, roofY, sanctuary.v, 5.8, 1.05, 5.8)
box(sanctuary.u, roofY + 1, sanctuary.v, 1.06, 7.35, 1.06)

export const dogFence: { a: Point; b: Point }[] = []
export const slalom = [-21, -17, -13, -9, -5, -1, 3, 7, 11, 15, 19].map((v, i) => ({
  u: 88 + (i % 2 === 0 ? 0.48 : -0.48),
  v,
}))
export const hoops = [-14, -8, -2, 4, 10, 16]
function fence(a: Point, b: Point) {
  dogFence.push({ a, b })
  span(a, b, roofY, 1.25, 0.16)
}
for (const s of directions) {
  const side = pawPark.u + (s * pawPark.w) / 2,
    end = (s * pawPark.d) / 2
  for (const k of directions) {
    fence({ u: side, v: k * 3.75 }, { u: side, v: (k * pawPark.d) / 2 })
    fence({ u: pawPark.u + k * 3.75, v: end }, { u: pawPark.u + (k * pawPark.w) / 2, v: end })
  }
  // The A-frame has closed side panels all the way to the turf.
  const ramp = slope({ u: 76, v: s * 12 }, { u: 76, v: 0 }, roofY + 0.11, roofY + 3.41, 3.9, 0)
  ramp.bottom = roofY
  for (const v of [-21, 21]) {
    box(pawPark.u + s * 23, roofY, v, 1.81, 1.08, 1.81)
    box(pawPark.u + s * 23, roofY + 1, v, 0.5, 4.6, 0.5)
  }
  for (const v of hoops) box(102 + 1.83 * s, roofY, v, 0.24, 2.4, 0.34)
}
for (const { u, v } of slalom) box(u, roofY, v, 0.19, 1.49, 0.19)
for (const v of hoops) box(102, roofY + 3.06, v, 3.22, 0.72, 0.34)
for (const side of directions) {
  box(89 + 4 * side, roofY, -35, 0.48, 4, 0.48)
  box(111, roofY, side * 9, 2.4, 2.6, 4)
}
box(89, roofY + 3.61, -35, 8.8, 1.5, 0.51)

export const groves: Point[] = []
export const canopy = Array.from({ length: 17 }, (_, i) => ({
  u: amphitheatre.u + (i - 8) * 1.75,
  v: amphitheatre.v - 4,
  h: roofY + 7.7 + 3.82 * Math.sin((i * Math.PI) / 16),
}))
for (let i = 1; i < canopy.length; i++) {
  const a = canopy[i - 1],
    b = canopy[i]
  if (a.h < b.h) slope(a, b, a.h, b.h, 14, 0.22)
  else slope(b, a, b.h, a.h, 14, 0.22)
}
for (const sign of directions) {
  for (const x of [64, 79, 95, 110, 125]) {
    const v = sign * (55 + 2.41 * Math.cos(x))
    groves.push({ u: x, v })
    box(x, roofY, v, 2.12, 1.16, 2.12)
    box(x, roofY + 1, v, 0.54, 5.1, 0.54)
    box(x, roofY, v - sign * 4.22, 4.42, 1, 1.24)
  }
}
