import { grid } from "../baguio/roads.js"
import { avenues, cityY } from "../bgc/roads.js"
import { inland, riverHalfWidth, riverX, smooth } from "../geography.js"
import { eastEnd, riverLinks, sideWidth, westEnd } from "../metro/crossings.js"
import { manilaWaterEdge } from "../metro/estero.js"
import { surveyPoint } from "../metro/survey.js"
import { projection, segments, type Segment } from "../paths.js"

export type Point = { x: number; z: number }
export type Bank = -1 | 1
export const beachWest = 420
export const beachEast = 1660
export const promenadeHeight = cityY + 0.064
export const beachWidth = 11
export const beachCourts = [603, 1056, 1283, 1510]
export const foodStops = [507, 751, 995, 1209, 1472, 1622]
export const bankWidth = (side: Bank) => (side < 0 ? 7.4 : 10.6)
export const waterline = (side: Bank, z: number) => riverX(z) + side * riverHalfWidth(z)

// A band of public gardens between 32nd Street and the sand. These same
// harmonics drive the beach paint and the planted side of the walk.
export function paseoZ(x: number) {
  return 1809 + 8 * Math.sin(0.011 * x + 2.67) + 5 * Math.sin(0.024 * x) + 24 * (1 - smooth(420, 680, x))
}
export function sandEdge(x: number) {
  return paseoZ(x) + 11 + 2.5 * Math.sin(x * 0.051)
}

// Use the island survey for the high tide line. A four metre lookup table
// keeps the slope shallow even at the ends of the wider coves.
const shore = Float64Array.from({ length: 330 }, (_, i) => {
  const x = 360 + i * 4
  let a = 1800,
    b = 2020
  for (let j = 0; j < 17; j++) {
    const z = (a + b) / 2
    if (inland(x, z) > 0) a = z
    else b = z
  }
  return (a + b) / 2
})
export function beachShore(x: number) {
  const u = Math.max(0, Math.min(shore.length - 1.001, (x - 360) / 4))
  const i = Math.floor(u)
  return shore[i] + (u - i) * (shore[i + 1] - shore[i])
}
export function beachGrade(x: number, z: number) {
  const edge = beachShore(x)
  const t = Math.max(0, Math.min(1, (edge - z) / (edge - sandEdge(x) - 6)))
  return cityY * (0.43 * t + 0.57 * smooth(0, 1, t))
}

// Taper the revetments into the existing hillside. Keep the canal mouth
// open, the first few wet metres of sand intact and the eastern strip wild.
export function waterfrontGrade(x: number, z: number, base: number, coast: number) {
  if (z <= 850 || x <= -91 || x >= 1670 || (x > 438 && z < 1775)) return base
  let y = base
  if (x < 438 && x > -91 && z < 1926) {
    const east = x > 203
    const setback = east ? x - waterline(1, z) : waterline(-1, z) - x
    const canal = manilaWaterEdge(x, z)
    const reach = east ? 1 - smooth(418, 438, x) : smooth(-91, -58, x)
    const extent = smooth(850, 866, z) * (1 - smooth(east ? 1845 : 1860, 1926, z))
    const blend = reach * extent * smooth(6, 11, canal) * smooth(0, 3, setback) * smooth(0, 25, coast)
    const revetment = cityY * smooth(0, 19, setback)
    y += (revetment - y) * blend
  }
  if (z > 1775 && x > 372) {
    const mask = smooth(372, 405, x) * (1 - smooth(1664, 1670, x)) * smooth(1775, 1791, z)
    // Limit the shallows by the true radial shoreline. Blending back to
    // the steeper original slope would leave a low ridge in the swash.
    const shallows = 0.128 * coast + 0.12 * Math.max(0, coast - 3)
    y += (Math.min(beachGrade(x, z), shallows) - y) * mask
  }
  return y
}

export function waterfrontClearance(x: number, z: number) {
  if (z < 842 || x > 1678 || x < -91 || (x > 450 && z < 1764)) return Infinity
  const beach = Math.max(377 - x, x - 1668, 1770 - z)
  if (x > 450) return beach
  const river = Math.max(-81 - x, x - 438, 850 - z, z - 1880)
  return Math.min(beach, river)
}

export function bridgeMargin(z: number) {
  let d = Infinity
  for (const link of riverLinks) d = Math.min(d, Math.abs(z - link.z) - sideWidth(link))
  return d
}

// Weave back towards the city before each bridge. Crossing on the apron
// inside the ends of the guardrails leaves an unbroken bank-to-bank route.
export function bankWalkX(side: Bank, z: number) {
  const d = bridgeMargin(z)
  const apron = side < 0 ? westEnd + 18 : eastEnd - 19
  const bank = waterline(side, z) + (side < 0 ? -28 : 29)
  let x = apron + (bank - apron) * smooth(10, 82, d)
  if (side < 0) {
    x += (5 - x) * (1 - smooth(32, 54, Math.abs(z - 1154)))
    x += (-15 - x) * (1 - smooth(866, 918, z))
  } else {
    x += (425 - x) * (1 - smooth(870, 932, z))
    x += (373 - x) * smooth(1735, 1780, z)
  }
  return x
}

export type Walk = {
  style: "west" | "east" | "beach" | "entry"
  points: Point[]
  width: number
  y: number
}
export const walks: Walk[] = []
const paths = grid<Segment & { radius: number }>(24)
function walk(style: Walk["style"], width: number, points: Point[]) {
  walks.push({ style, width, points, y: style === "entry" ? cityY + 0.033 : promenadeHeight })
  for (const s of segments([points])) {
    const radius = width / 2 + 0.54
    paths.add(
      s.x + s.dx / 2,
      s.z + s.dz / 2,
      Math.abs(s.dx) / 2 + radius + 6,
      Math.abs(s.dz) / 2 + radius + 6,
      { ...s, radius },
    )
  }
  return points
}
function sample(lo: number, hi: number, step: number, at: (n: number) => Point) {
  const count = Math.ceil((hi - lo) / step)
  return Array.from({ length: count + 1 }, (_, i) => at(lo + ((hi - lo) * i) / count))
}

// Do not paint over the bridge carriageways. Both banks resume on the
// opposite verge, and ramps and stairs never enter a traffic lane.
for (const side of [-1, 1] as const) {
  let start = side < 0 ? 866 : 868
  const run = (end: number) =>
    walk(
      side < 0 ? "west" : "east",
      bankWidth(side),
      sample(start, end, 5, (z) => ({ x: bankWalkX(side, z), z })),
    )
  for (const link of riverLinks) {
    run(link.z - sideWidth(link))
    start = link.z + sideWidth(link)
  }
  run(side < 0 ? 1832 : 1780)
}
const turn = sample(0, 1, 0.08, (t) => {
  const u = 1 - t
  return { x: 373 + (beachWest - 373) * t * t, z: paseoZ(beachWest) + (1780 - paseoZ(beachWest)) * u * u }
})
walk("beach", beachWidth, [
  ...turn.slice(0, -1),
  ...sample(beachWest, beachEast, 6, (x) => ({ x, z: paseoZ(x) })),
])
for (const x of avenues)
  walk("entry", x === 956 ? 13 : 6.5, [
    { x, z: 1774.6 },
    { x, z: paseoZ(x) },
  ])
for (const z of [880, 1100, 1210, 1430, 1540, 1760])
  walk("entry", 6.2, [
    { x: 429.9, z },
    { x: bankWalkX(1, z), z },
  ])
for (const z of [1088, 1212, 1434, 1558, 1732, 1822]) {
  const p = surveyPoint(-52, z)
  walk("entry", 5.2, [
    { x: p.x + 15.7, z: p.z },
    { x: bankWalkX(-1, p.z), z: p.z },
  ])
}

export function onWalk(x: number, z: number, margin = 0) {
  for (const l of paths.near(x, z)) {
    const t = projection(l, x, z)
    if ((x - l.x - l.dx * t) ** 2 + (z - l.z - l.dz * t) ** 2 <= (l.radius + margin) ** 2) return true
  }
  return false
}

// The industrial hardstand, footpaths and open sand are free from grass.
// Allow the lawns between paths to use the city's short planted blades.
export function waterfrontTurf(x: number, z: number): "lawn" | false | undefined {
  if (waterfrontClearance(x, z) > 0) return
  if (onWalk(x, z)) return false
  if (x < 205) return x > -16 || z > 1800 ? false : undefined
  if (x > 428 && z < 1777) return
  if (x > 383 && z > sandEdge(x) - 2) return false
  if (z > 1775 && beachCourts.some((u) => Math.abs(x - u) < 9.3 && Math.abs(z - paseoZ(u) + 16) < 5.4))
    return false
  if (
    z > 1775 &&
    foodStops.some((u) => Math.abs(x - u + 4.8) < 18.6 && Math.abs(z - paseoZ(u) + 13.27) < 7.6)
  )
    return false
  if (x < waterline(1, z) + 14) return false
  return "lawn"
}
