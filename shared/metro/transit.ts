import { grid } from "../baguio/roads.js"
import type { Solid } from "../baguio/city.js"
import { localPoint, lotDistance, plot, worldPoint, type Rectangle } from "../plots.js"
import {
  canalZ,
  canalWidth,
  culvert,
  floodway,
  manilaWaterEdge,
  quayHeight,
  quaySetback,
  streetHeight,
} from "./estero.js"
import { avenueX, manilaAvenues, manilaRoad, manilaStreets, streetZ } from "./roads.js"
import { skyways, type RoutePoint, type Skyway } from "./skyways.js"

type Kind = "flyover" | "quay" | "drain" | "bridge" | "stairs" | "concourse" | "rail" | "platform" | "walk"
export type ManilaDeck = Solid & {
  kind: Kind
  name: string
  angle: number
  slab: number
  stripe: number
}
export type Barrier = Solid & { angle: number; stripe: number }
export const spans: ManilaDeck[] = []
export const barriers: Barrier[] = []
export const columns: Solid[] = []
const gridiron = grid<ManilaDeck>(32)
const deckSet = new Set<Solid>()
export function isManilaDeck(s: Solid): s is ManilaDeck {
  return deckSet.has(s)
}

export function manilaDeck(x: number, z: number, feet = streetHeight) {
  let top = -Infinity
  for (const s of gridiron.near(x, z)) {
    if (lotDistance(s, x, z) > 0.002) continue
    const h = s.y + (s.slope ?? 0) * localPoint(s, x, z).x
    if (h <= feet + 0.54 && h > top) top = h
  }
  return top
}

function rect(
  name: string,
  kind: Kind,
  x: number,
  y: number,
  z: number,
  length: number,
  width: number,
  angle = 0,
  slope = 0,
  slab = 0.72,
  stripe = 0x65fbf4,
) {
  const section: ManilaDeck = {
    ...plot(x, z, length, width, angle),
    name,
    kind,
    y,
    angle,
    slope,
    bottom: y - slab - Math.abs(slope) * length * 0.5,
    slab,
    stripe,
  }
  spans.push(section)
  deckSet.add(section)
  const dx = 0.5 * (Math.abs(section.cos) * length + Math.abs(section.sin) * width) + 1
  const dz = 0.5 * (Math.abs(section.sin) * length + Math.abs(section.cos) * width) + 1
  gridiron.add(x, z, dx, dz, section)
  return section
}

function guard(s: ManilaDeck, side: number) {
  const p = worldPoint(s, 0, side * (s.depth * 0.5 - 0.15))
  barriers.push({
    ...plot(p.x, p.z, s.width, 0.3, s.angle),
    angle: s.angle,
    y: s.y + 0.94,
    bottom: s.y - Math.abs(s.slope ?? 0) * s.width * 0.5 - 0.08,
    slope: s.slope,
    stripe: s.stripe,
  })
}
function leg(x: number, z: number, top: number, width = 1.2, depth = 1.2) {
  if (top <= streetHeight) return
  columns.push({ ...plot(x, z, width, depth), bottom: -Infinity, y: top })
}
function segment(
  name: string,
  kind: Kind,
  a: RoutePoint,
  b: RoutePoint,
  width: number,
  slab: number,
  stripe: number,
  overlap = 0,
) {
  const len = Math.hypot(a.x - b.x, a.z - b.z)
  return rect(
    name,
    kind,
    (a.x + b.x) / 2,
    (a.y + b.y) / 2,
    (a.z + b.z) / 2,
    len + overlap,
    width,
    Math.atan2(b.z - a.z, b.x - a.x),
    (b.y - a.y) / len,
    slab,
    stripe,
  )
}

const traffic: { deck: ManilaDeck; road: Skyway }[] = []
for (const road of skyways) {
  for (let i = 1; i < road.points.length; i++) {
    const deck = segment(
      road.name,
      "flyover",
      road.points[i - 1],
      road.points[i],
      road.width,
      1.05,
      road.color,
      road.fork ? 0.25 : 0.006,
    )
    traffic.push({ deck, road })
  }
}
for (const { deck: s, road } of traffic) {
  for (const side of [-1, 1]) {
    const p = worldPoint(s, 0, side * s.depth * 0.5)
    const merge = traffic.some(
      ({ deck: o, road: r }) =>
        r !== road &&
        (r.fork ? r.fork.includes(road) : road.fork && road.fork.includes(r)) &&
        Math.abs(s.y - o.y) < 1.6 &&
        Math.abs(s.x - o.x) < 40 &&
        Math.abs(s.z - o.z) < 40 &&
        lotDistance(o, p.x, p.z) < 1.8,
    )
    if (!merge && s.y > streetHeight + 0.18) guard(s, side)
  }
}
// Build pairs of roadside columns and a portal beam instead of putting solid
// pylons in the traffic lane below the expressway.
export const gantries: { x: number; z: number; angle: number; width: number; y: number; stripe: number }[] =
  []
for (const road of skyways) {
  if (road.fork) continue
  const first = road.points[0],
    last = road.points.at(-1)!
  const ns = first.x === last.x
  const arterial = ns ? manilaAvenues[avenueX.indexOf(first.x)] : manilaStreets[streetZ.indexOf(first.z)]
  const half = arterial.width * 0.5 + 0.85
  const axis = (p: RoutePoint) => (ns ? p.z : p.x)
  for (let s = axis(first) + 54; s < axis(last) - 39; s += 49) {
    const j = road.points.findIndex((p) => axis(p) >= s)
    const a = road.points[j - 1],
      b = road.points[j]
    const x = ns ? a.x : s,
      z = ns ? s : a.z
    const y = a.y + ((b.y - a.y) * (s - axis(a))) / (axis(b) - axis(a)) - 1.02
    if (y < 13 || Math.abs(z - canalZ) < 35 || Math.abs(z - 1558) < 26) continue
    if ((ns ? streetZ : avenueX).some((v) => Math.abs(s - v) < 22)) continue
    const ends = [-1, 1].map((side) => ({ x: x + (ns ? side * half : 0), z: z + (ns ? 0 : side * half) }))
    if (ends.some((p) => manilaRoad(p.x, p.z).gap < 0.63)) continue
    if (traffic.some(({ deck, road }) => road.fork && ends.some((p) => lotDistance(deck, p.x, p.z) < 2)))
      continue
    for (const p of ends) leg(p.x, p.z, y - 1)
    const angle = ns ? 0 : Math.PI / 2
    gantries.push({ x, z, angle, width: half * 2 + 1.2, y, stripe: road.color })
    columns.push({ ...plot(x, z, half * 2 + 1.2, 1.45, angle), y, bottom: y - 1 })
  }
}

export type RoadSign = Rectangle & {
  name: string
  angle: number
  y: number
  stripe: number
  gateway: boolean
}
export const roadSigns: RoadSign[] = []
export const roadSignSolids: Solid[] = []
function overhead(
  name: string,
  x: number,
  y: number,
  z: number,
  angle: number,
  width: number,
  stripe: number,
  gateway = false,
) {
  const panel = { ...plot(x, z, width, gateway ? 1.7 : 0.59, angle), name, angle, y, stripe, gateway }
  const h = gateway ? 9.2 : 5.8
  for (const s of [-1, 1]) {
    const p = worldPoint(panel, s * width * 0.5, 0)
    const w = gateway ? 1.18 : 0.27
    roadSignSolids.push({ ...plot(p.x, p.z, w, w), y: y + h, bottom: y - 0.18 })
  }
  roadSignSolids.push({ ...panel, bottom: y + h - 0.59, y: y + h + (gateway ? 5.61 : 2.28) })
  roadSigns.push(panel)
}
overhead("METRO MANILA", -74, streetHeight, 1320, Math.PI / 2, 38.64, 0x68ffdc, true)
for (const road of skyways) {
  if (road.fork) continue
  const ns = road.points[0].x === road.points[1].x
  for (const end of [false, true]) {
    const approach = end ? road.points.slice().reverse() : road.points
    const p = approach.find(
      (p) =>
        p.y >= streetHeight + 4.5 &&
        !traffic.some(
          ({ deck, road: other }) =>
            other !== road &&
            Math.abs(deck.y - p.y) < 10 &&
            lotDistance(deck, p.x, p.z) < road.width * 0.5 + 1,
        ),
    )
    if (p) overhead(road.name, p.x, p.y, p.z, ns ? 0 : Math.PI / 2, road.width - 0.28, road.color)
  }
}

export const crossings: ManilaDeck[] = []
function cover(name: string, kind: "drain" | "bridge", x: number, z: number, w: number, d: number) {
  const count = Math.ceil(w / 34)
  for (let i = 0; i < count; i++) {
    // A millimetre of lap on each edge keeps the exact center seam solid
    // even where the roof was divided into nonintegral lengths.
    const s = rect(
      name,
      kind,
      x - w * 0.5 + (w * (i + 0.5)) / count,
      streetHeight,
      z,
      w / count + 0.002,
      d + 0.002,
    )
    if (kind === "bridge") crossings.push(s)
  }
}
for (const [i, x] of avenueX.entries()) {
  if (x >= culvert.west && x <= culvert.east) continue
  const r = manilaAvenues[i],
    length = 2 * (canalWidth(x) + 11)
  const s = rect(
    "Tulay " + r.name,
    "bridge",
    x,
    streetHeight,
    canalZ,
    length,
    r.width + 2 * r.walk,
    Math.PI / 2,
    0,
    0.93,
  )
  crossings.push(s)
  for (const side of [-1, 1]) guard(side === -1 && (x === -598 || x === -178) ? { ...s, width: 26 } : s, side)
}
cover(
  "Lumang Alkantarilya",
  "drain",
  (culvert.east + culvert.west) / 2,
  canalZ,
  culvert.east - culvert.west,
  42,
)
cover(
  "Lagusan ng Pag-asa",
  "drain",
  (floodway.east + floodway.west) / 2,
  floodway.z,
  floodway.east - floodway.west + 28,
  28,
)
for (const x of [floodway.west, floodway.east]) {
  // A maintenance footbridge joins the two lips of each relief channel.
  rect("Tulay sa Alkantarilya", "quay", x, quayHeight, canalZ + 16.1, 15.49, 3.31, 0, 0, 0.24, 0xffb852)
  const lo = canalZ + 21,
    hi = floodway.z - 14
  const step = (hi - lo) / 5
  for (let i = 0; i < 5; i++) cover("Lagusan ng Pag-asa", "drain", x, lo + step * (i + 0.5), 28, step)
}

export function stairs(
  name: string,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  bottom: number,
  top: number,
  width: number,
) {
  const n = Math.ceil((top - bottom) / 1.8)
  function point(i: number) {
    return { x: ax + ((bx - ax) * i) / n, z: az + ((bz - az) * i) / n, y: bottom + ((top - bottom) * i) / n }
  }
  for (let i = 0; i < n; i++) {
    const s = segment(name, "stairs", point(i), point(i + 1), width, 0.31, 0xfada5e, 0.006)
    for (const side of [-1, 1]) guard(s, side)
  }
}

// Against the outer wall, leaving a dry return aisle beside the stair.
export const quayStair = 17.04
export const sewerEntries = [
  { name: "Estero West", x: culvert.west, z: canalZ - quayStair, y: streetHeight },
  { name: "Estero East", x: culvert.east, z: canalZ + quayStair, y: streetHeight },
]
// The hard face of each quay has openings where the relief branch joins
// the main estero. The renderer and collision map share the same corners.
export type Quay = Solid & { angle: number; covered: boolean; index: number; landward: number }
export const retainingWalls: Quay[] = []
function retaining(ax: number, az: number, bx: number, bz: number, covered: boolean) {
  const length = Math.hypot(bx - ax, bz - az)
  const n = Math.ceil(length / 18),
    angle = Math.atan2(bz - az, bx - ax)
  for (let i = 0; i < n; i++) {
    const x = ax + ((bx - ax) * (i + 0.5)) / n,
      z = az + ((bz - az) * (i + 0.5)) / n
    const wall = plot(x, z, length / n + 0.03, 0.42, angle)
    const landward = manilaWaterEdge(x - wall.sin, z + wall.cos) > quaySetback ? 1 : -1
    retainingWalls.push({
      ...wall,
      angle,
      bottom: -Infinity,
      y: streetHeight,
      covered,
      index: retainingWalls.length,
      landward,
    })
  }
}
const shore = [
  -1572,
  -1535,
  -1535 + 6 / 0.28,
  -1355 - 6 / 0.28,
  -1355,
  -1240,
  -1162.75,
  -1141.25,
  -888.75,
  -867.25,
  -796,
  -455,
  -455 + 8 / 0.27,
  -275 - 8 / 0.27,
  -275,
  -24,
]
for (let i = 1; i < shore.length; i++) {
  const left = shore[i - 1],
    right = shore[i]
  for (const s of [-1, 1]) {
    if (s > 0 && (left === -1162.75 || left === -888.75)) continue
    retaining(
      left,
      canalZ + s * (canalWidth(left) + quaySetback),
      right,
      canalZ + s * (canalWidth(right) + quaySetback),
      left >= culvert.west && right <= culvert.east,
    )
  }
}
for (const side of [-1, 1]) {
  const x = side < 0 ? floodway.west : floodway.east
  const outer = x + side * 10.75,
    inner = x - side * 10.75
  retaining(outer, canalZ + 18.75, outer, floodway.z + 10.75, true)
  retaining(inner, canalZ + 18.75, inner, floodway.z - 10.75, true)
}
retaining(floodway.west - 10.75, floodway.z + 10.75, floodway.east + 10.75, floodway.z + 10.75, true)
retaining(floodway.west + 10.75, floodway.z - 10.75, floodway.east - 10.75, floodway.z - 10.75, true)
for (const [i, p] of sewerEntries.entries())
  for (const side of [-1, 1]) {
    const z = canalZ + side * quayStair
    stairs(p.name, p.x + (i ? 39 : -23), z, p.x, z, quayHeight, p.y, 2.44)
  }
for (const x of [-598, -178]) {
  for (const side of [-1, 1]) {
    const z = canalZ + side * quayStair
    const start = x + manilaAvenues[avenueX.indexOf(x)].width / 2 + manilaAvenues[avenueX.indexOf(x)].walk
    stairs("Baba sa Estero", start + 30, z, start, z, quayHeight, streetHeight, 2.44)
  }
}

export const lineZ = 1558
export const trackY = 18.6
export const stations = [
  { x: -1356, name: "Pier Siyete" },
  { x: -950, name: "Bagong Bayan" },
  { x: -662, name: "Quiapo Norte" },
  { x: -390, name: "Distrito Uno" },
  { x: -117, name: "Baybay" },
].map((s) => ({ ...s, z: lineZ + 8.5, y: trackY + 1.08 }))
export const stationFixtures: Solid[] = []
for (let i = 0; i < 49; i++) {
  const x = -1491 + (i + 0.5) * 29
  rect("Linya Dos", "rail", x, trackY, lineZ, 29, 9.3, 0, 0, 0.86, 0xffb832)
  if (avenueX.every((v) => Math.abs(x - v) > 21)) {
    for (const side of [-1, 1]) leg(x, lineZ + side * 12.9, trackY - 1.34, 0.87, 0.87)
    columns.push({ ...plot(x, lineZ, 26.68, 0.94), y: trackY - 0.85, bottom: trackY - 1.36 })
  }
}
for (const stop of stations) {
  for (const side of [-1, 1]) {
    const s = rect(stop.name, "platform", stop.x, stop.y, lineZ + side * 8.7, 68, 8.5)
    guard(s, -side)
    const fixture = (u: number, v: number, w: number, d: number, bottom: number, top: number) => {
      stationFixtures.push({
        ...plot(stop.x + u, lineZ + side * v, w, d),
        bottom: stop.y + bottom,
        y: stop.y + top,
      })
    }
    fixture(0, 8.95, 69, 9.4, 4.81, 5.22)
    for (let i = -3; i <= 3; i++) if (i) fixture(i * 10.13, 10.4, 0.39, 0.4, 0, 4.95)
    for (let i = -2; i <= 2; i++) if (i) fixture(i * 12.5, 11.12, 4.41, 0.82, 0, 0.51)
    for (const direction of [-1, 1]) {
      const edge = stop.x + direction * 32
      // Climb from either sidewalk without having to cross the tracks.
      stairs(
        stop.name,
        edge,
        lineZ + side * 15.6,
        stop.x + direction * 3,
        lineZ + side * 15.6,
        streetHeight,
        stop.y,
        4,
      )
    }
    rect(stop.name, "walk", stop.x, stop.y, lineZ + side * 15.4, 6, 5.25)
  }
}

// In Hagdan the roof of the produce market is also the street outside two
// much taller towers. Two separate staircases approach from opposite ends.
export const upperSquare = { name: "Hagdan Plaza", x: -804.5, z: 1381, y: 26.4 }
const sq = upperSquare
for (let i = -1; i <= 1; i++) rect(sq.name, "concourse", sq.x + 29 * i, sq.y, sq.z, 29, 60, 0, 0, 1.15)
for (const sign of [-1, 1]) {
  const z = sq.z + sign * 33
  stairs("Hagdan", sq.x - sign * 44, z, sq.x + sign * 35, z, streetHeight, sq.y, 6.2)
  rect(sq.name, "walk", sq.x + sign * 39.25, sq.y, z, 8.5, 6.3)
  for (let i = -2; i <= 2; i++) leg(sq.x + i * 19, sq.z + sign * 22, sq.y - 1.15, 1.85, 1.85)
  const to = sign < 0 ? -905 : -706
  const a = sq.x + sign * 43.5
  const s = rect("Lakad Langit", "walk", (a + to) / 2, sq.y, sq.z, Math.abs(to - a), 9)
  for (const side of [-1, 1]) guard(s, side)
}

// A second pedestrian layer crosses smaller roads well below the expressway.
export const footbridges = [
  { x: -1356, z: 852, width: 17 },
  { x: -955, z: 1434, width: 16 },
  { x: -238, z: 1434, width: 16 },
  { x: -532, z: 1088, width: 16 },
  { x: -1079, z: 852, width: 17 },
  { x: -392, z: 1732, width: 14 },
]
for (const { x, z, width } of footbridges) {
  const y = streetHeight + 6.1,
    reach = width * 0.5 + 3
  const walk = rect("Tawiran", "walk", x, y, z, 2 * reach + 3.81, 4.6, Math.PI / 2)
  for (const s of [-1, 1]) {
    stairs("Tawiran", x + s * 22, z + s * reach, x + s * 2.3, z + s * reach, streetHeight, y, 3.8)
    leg(x, z + s * reach, y - 0.72, 0.78, 0.78)
    // The rail stops short of the stair landing.
    guard({ ...walk, width: walk.width - 7.8 }, s)
  }
}
