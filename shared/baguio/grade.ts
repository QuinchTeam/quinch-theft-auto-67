import { smooth } from "../geography.js"
import { lotDistance, plot } from "../plots.js"
import { deeds } from "./blocks.js"
import { cut, grid, station } from "./roads.js"
import { lake, lakeBed, parkLevel } from "./water.js"

export const steps = { x: 1252, z: -52, run: 0.46, rise: 0.18, flight: 26, landing: 2.2, width: 11 }
export type Stop = "welcome" | "lion" | "snacks" | "gazebo" | "cliff" | "checkpoint" | "gate"
function stop(id: Stop, name: string, distance: number, side: number, w: number, d: number) {
  const { x, z, angle } = station(distance, side)
  const rotation = angle + (side <= 0 ? 0 : Math.PI)
  return { id, name, ...plot(x, z, w, d, rotation), angle: rotation, y: cut(x, z).level, distance }
}
export const stops = [
  stop("welcome", "Ernesto Global City", 88, 0, 30, 3),
  stop("lion", "Lion’s Head", 194, -22, 16, 14),
  stop("snacks", "Strawberry Stop", 146, -20, 16, 9),
  stop("gazebo", "Kennon View Deck", 470, -20, 22, 12),
  stop("cliff", "Rockfall Gallery", 763, 0, 30, 27),
  stop("checkpoint", "Camp Seven", 1181, -20, 20, 10),
  stop("gate", "Baguio", 1392, 0, 30, 3),
]
export const flightLength = steps.run * steps.flight
export const stairEnd = steps.x + flightLength * 4 + steps.landing * 3
export const sessionLevel = (z: number) => parkLevel + 3.5 + 29.6 * smooth(-225, 353, -z)
export const churchBase = sessionLevel(steps.z)
export const churchLevel = churchBase + 4 * steps.rise * steps.flight
export const ridgeStairs = { x: 1031, z: [389, 432], width: 8.2, run: 0.55, rise: 0.2, count: 48 }
export const ridgeBase = parkLevel + 14
const ridgeRun = ridgeStairs.run * ridgeStairs.count
export const ridgeFlights = ridgeStairs.z.map((z, i) => ({
  ...plot(ridgeStairs.x, z + ridgeRun / 2, ridgeStairs.width, ridgeRun),
  name: i ? "Sunrise Flight" : "Pine Flight",
  y: ridgeBase + i * ridgeStairs.count * ridgeStairs.rise,
}))
export const skyBell = {
  ...plot(ridgeStairs.x, 486, 10, 8),
  name: "Sky Bell",
  y: ridgeBase + ridgeFlights.length * ridgeStairs.count * ridgeStairs.rise,
}

export function ridgeStep(x: number, z: number) {
  const flight = ridgeStairs
  if (Math.abs(x - flight.x) > flight.width / 2 || z < flight.z[0]) return -Infinity
  for (const p of ridgeFlights) {
    const distance = z - p.z + p.depth / 2
    if (distance < 0 || distance > p.depth) continue
    return p.y + Math.ceil(distance / flight.run - 1e-7) * flight.rise
  }
  return -Infinity
}

export function stairHeight(x: number, treads: boolean) {
  const d = x - steps.x,
    span = flightLength + steps.landing
  const flight = Math.min(3, Math.floor(d / span))
  const n = Math.min(steps.flight, (d - flight * span) / steps.run)
  return churchBase + (flight * steps.flight + (treads ? Math.ceil(n - 1e-7) : n)) * steps.rise
}

export function cathedralStep(x: number, z: number) {
  if (x < steps.x || x > stairEnd || Math.abs(z - steps.z) > steps.width / 2) return -Infinity
  return stairHeight(x, true)
}

function plateau(x: number, z: number) {
  const west = 22 * (1 - smooth(449, 672, x)) * (0.6 + 0.4 * smooth(-140, 122, z))
  const north = smooth(194, 381, z) * (x < 1100 ? 14 : 14 + 19 * smooth(1100, 1380, x))
  const south = smooth(286, 458, -z) * 16
  let y = parkLevel + west + north + south
  if (z >= 385) {
    const { run, count, rise } = ridgeStairs
    const spread = smooth(750, 854, x) * (1 - smooth(1195, 1310, x))
    for (const start of ridgeStairs.z) {
      const t = Math.max(0, Math.min(1, (z - start) / (run * count)))
      y += t * count * rise * spread
    }
  }
  const startOfHill = 1094 - 49 * smooth(123, 284, -z)
  y += (sessionLevel(z) - parkLevel - south) * smooth(startOfHill, 1200, x)
  y += 12 * smooth(1320, 1510, x) * (1 - smooth(200, 371, z))
  // Hold the cathedral forecourt above Session Road. The hill follows the four
  // flights at the centre and rounds off on the sides toward Cathedral Loop.
  const approach = Math.abs(z - steps.z)
  if (x > 1231 && x < 1460 && approach < 122) {
    const stairs = x < steps.x ? churchBase : x > stairEnd ? churchLevel : stairHeight(x, false)
    const rounded = churchBase + (churchLevel - churchBase) * smooth(1244, 1332, x)
    const rise = stairs + (rounded - stairs) * smooth(9, 39, approach)
    const under = 0.24 * smooth(0, 2, x - steps.x) * (1 - smooth(stairEnd - 2, stairEnd, x))
    const mix =
      smooth(1231, 1250, x) *
      (1 - smooth(1388, 1460, x)) *
      (1 - smooth(14 + 36 * smooth(1252, 1323, x), 122, approach))
    y += (rise - under - y) * mix
  }
  return y
}

export const landmarks = {
  cathedral: { name: "Baguio Cathedral", ...plot(1359, -52, 46, 60, -Math.PI / 2), y: churchLevel },
  mansion: { name: "The Mansion", ...plot(1441, -252, 61, 45, -Math.PI / 2), y: plateau(1365, -252) },
  cityHall: { name: "Baguio City Hall", ...plot(914, 327, 84, 44), y: plateau(914, 301) },
  market: { name: "Public Market", ...plot(1061, 282, 66, 40), y: plateau(1061, 265) },
  bazaar: { name: "Maharlika Bazaar", ...plot(1161, 282, 65, 40), y: plateau(1161, 280) },
  terminal: { name: "Victory Terminal", ...plot(1081, -393, 82, 40), y: plateau(1081, -390) },
  view: { name: "Mines View", ...plot(1531, 132, 38, 26), y: plateau(1510, 132) },
  wright: { name: "Wright Park", ...plot(1350, -252, 82, 22), y: plateau(1365, -252) },
  orchids: { name: "Orchidarium", ...plot(742, -45, 48, 78), y: parkLevel },
  pavilion: { name: "Island Pavilion", ...plot(902, 8, 12, 12), y: lake.level + 0.47 },
  boats: { name: "Swan Landing", ...plot(836, -177, 34, 15), y: parkLevel },
  grandstand: { name: "Melvin Jones", ...plot(1091, -42, 84, 14, -Math.PI / 2), y: parkLevel },
  roses: { name: "Rose Garden", ...plot(884, 137, 98, 78), y: parkLevel },
  rink: { name: "Skating Rink", ...plot(972, -203, 63, 41), y: parkLevel },
  playground: { name: "Children’s Park", ...plot(744, 81, 59, 60), y: parkLevel },
  bowl: { name: "Athletic Bowl", ...plot(802, -246, 126, 50), y: parkLevel },
  botanical: { name: "Botanical Garden", ...plot(1384, 214, 55, 24), y: plateau(1384, 209) },
} as const
export type Landmark = keyof typeof landmarks
export const properties = deeds.map((b) => ({
  ...b,
  y: plateau(b.x + (b.sin * b.depth) / 2, b.z - (b.cos * b.depth) / 2),
}))
type Pad = (typeof properties)[number] | (typeof landmarks)[Landmark]
const pads = grid<Pad>()
for (const p of [
  ...properties,
  landmarks.mansion,
  landmarks.cityHall,
  landmarks.market,
  landmarks.bazaar,
  landmarks.terminal,
  landmarks.view,
  landmarks.wright,
  landmarks.botanical,
]) {
  const r = Math.hypot(p.width, p.depth) / 2 + 18
  pads.add(p.x, p.z, r, r, p)
}
export function inBaguio(x: number, z: number) {
  if (z > 397) return z <= 510 && x >= 787 && x < 1261
  return x >= 423 && x <= 1556 && z >= -452 && (x > 720 || z <= 188 + (x - 420) * 0.58)
}

export function urbanEdge(x: number, z: number) {
  if (x < 289 || x > 1596 || z < -575 || z > 519) return Infinity
  if (inBaguio(x, z)) return -1
  if (x > 1550 && x < 1595 && z > 118 && z < 150) return -1
  return z < -268 && x < 1276 ? cut(x, z).distance - 32 : Infinity
}

export function gradeBaguio(x: number, z: number, base: number) {
  if (x < 274 || x > 1750 || z < -558 || z > 756) return base
  if (Math.abs(x - lake.x) < lake.rx + 10 && Math.abs(z - lake.z) < lake.rz + 10) return lakeBed(x, z)
  const north = 195 + 190 * smooth(430, 810, x) + 126 * smooth(732, 821, x) * (1 - smooth(1231, 1335, x))
  const outside = Math.max(431 - x, x - 1553, -433 - z, z - north)
  let y = base
  const blend =
    127 +
    114 * smooth(384, 511, z) * smooth(747, 844, x) * (1 - smooth(1223, 1350, x)) +
    67 * smooth(1460, 1540, x)
  if (outside < blend) {
    const planned = plateau(x, z)
    const shoulder = 1 - smooth(0, blend, outside)
    const ridge = 33 * Math.exp(-(((x - 535) / 92) ** 2 + ((z + 375) / 38) ** 2))
    y += (planned + ridge - y) * shoulder * smooth(-552, -447, z) * smooth(334, 432, x)
  }
  if (z < -263 && x < 1276) {
    const { distance, level } = cut(x, z)
    const foot = smooth(-558, -553 + 22 * smooth(365, 411, x), z)
    y += (level - y) * (1 - smooth(15, 46, distance)) * foot
    if (z < -527 && Math.abs(x - 484) < 21) {
      const approach = 12.53 + (level - 12.53) * Math.min(1, (z + 558) / 25)
      y += (approach - y) * (1 - smooth(5, 21, Math.abs(x - 484))) * smooth(-558, -557.9, z)
    }
    for (const s of stops) {
      if (s.id === "welcome" || s.id === "gate" || s.id === "cliff") continue
      const edge = lotDistance(s, x, z)
      if (edge < 13) y += (s.y - y) * (1 - smooth(1, 13, edge)) * smooth(10, 14, distance)
    }
  }
  if (outside > 10 && z > -453) return y
  // Hold the centre stair clear of the adjacent cuts for the houses.
  if (z >= 385 && Math.abs(x - ridgeStairs.x) < 5.8) {
    for (const start of ridgeStairs.z) {
      const d = z - start
      if (d >= 0 && d <= ridgeRun) y -= 0.23 * smooth(0, 1.5, d) * smooth(0, 1.5, ridgeRun - d)
    }
    return y
  }
  let nearest = 1,
    height = 0,
    weight = 0
  for (const p of pads.near(x, z)) {
    const d = lotDistance(p, x, z)
    if (d <= 0.65) return p.y
    const skirt =
      p === landmarks.botanical || p === landmarks.mansion || p === landmarks.wright
        ? 18
        : p === landmarks.bazaar || p.z < -295
          ? 13
          : 7.5
    if (d >= skirt) continue
    const t = smooth(0.65, skirt, d)
    const influence = (1 - t) / (d - 0.65) ** 2
    nearest = Math.min(nearest, t)
    weight += influence
    height += p.y * influence
  }
  return weight ? y + (height / weight - y) * (1 - nearest) : y
}
