import { grid } from "../baguio/roads.js"
import { inland, smooth, trailDistance } from "../geography.js"
import { localPoint, lotDistance, plot, worldPoint, type Rectangle } from "../plots.js"
import { highways, roadStation, ruralRoad, spans, type Highway } from "./roads.js"

const reserved = grid<Rectangle>()
function reserve(p: Rectangle) {
  const r = Math.hypot(p.width, p.depth) / 2 + 14
  reserved.add(p.x, p.z, r, r, p)
}
export function waysideClearance(x: number, z: number) {
  let gap = Infinity
  for (const b of reserved.near(x, z)) gap = Math.min(gap, lotDistance(b, x, z))
  return gap
}

export const rampRun = 4.6
export const rampWidth = 4.16
const width = 13.4,
  depth = 10.4

// Choose the side of the road at the actual turnout, in signed metres
// from the previous fork. The front of every platform faces the road.
function vista(
  name: string,
  label: string,
  x: number,
  z: number,
  distance: number,
  canopy: "nipa" | "slats" | "sail",
) {
  const road = ruralRoad(x, z).lane!.route
  const side = Math.sign(distance)
  const edge = roadStation(road, Math.abs(distance), side * (road.width / 2 + road.walk + 0.25))
  const angle = edge.angle + (side > 0 ? Math.PI : 0)
  const base = plot(edge.x, edge.z, width, depth, angle)
  const p = worldPoint(base, 0, rampRun + depth / 2)
  const lot = plot(p.x, p.z, width, depth, angle)
  reserve(lot)
  reserve(plot(edge.x, edge.z, rampWidth + 1, rampRun * 2, angle))
  // Reserve the view as well as the floor. A foreground tree should
  // frame the sightline instead of filling the lookout's entire view.
  const view = worldPoint(lot, 0, 22)
  reserve(plot(view.x, view.z, 12.6, 36, angle))
  return { ...lot, angle, name, label, canopy, edge, road }
}
export const viewpoints = [
  vista("Taal Overlook", "TAAL", -1188, 15, 166, "nipa"),
  vista("Talisay Point", "TALISAY", -1217, -180, -318, "slats"),
  vista("Parola Lookout", "PAROLA", -1585, 259, 194, "sail"),
  vista("Mayon View Deck", "MAYON", -1560, -449, -330, "slats"),
  vista("Habagat Cove", "HABAGAT", -1563, -573, 466, "nipa"),
  vista("Isla Vista", "ISLA", -818, -737, 34, "sail"),
  vista("Palayan Terrace", "PALAYAN", -705, -327, 166, "nipa"),
  vista("Pansol Ridge", "PANSOL", -1013, -482, 274, "sail"),
  vista("Lahar Rest", "LAHAR", -1134, -667, 113, "slats"),
]
for (const b of spans) reserve(plot(b.x, b.z, b.width + 15, b.depth + 4, b.angle))

function stop(road: Highway, d: number, side: number) {
  // A flat, nearly straight reach keeps the platform flush with the bus.
  const a = roadStation(road, d - 6),
    b = roadStation(road, d + 6)
  if (Math.abs(a.y - b.y) > 0.84 || Math.abs(Math.sin(a.angle - b.angle)) > 0.08) return
  const p = roadStation(road, d, side * (road.width / 2 + road.walk + 2.7))
  if (p.z > 465 || p.x > -215) return
  const angle = p.angle + (side > 0 ? Math.PI : 0)
  const lot = plot(p.x, p.z, 7.8, 3.76, angle)
  if (waysideClearance(p.x, p.z) < 12 || trailDistance(p.x, p.z) < 6 || inland(p.x, p.z) < 15) return
  for (const s of [-1, 1]) {
    const q = worldPoint(lot, s * 4, -2)
    if (ruralRoad(q.x, q.z).gap < road.walk + 0.46) return
  }
  return { ...lot, angle, road, d, side, y: p.y }
}
export const waitingSheds = highways.flatMap((road, i) => {
  if (road.length < 221 || road.width < 7.7) return []
  for (const f of [0.52, 0.35, 0.68, 0.19, 0.81]) {
    const lot = stop(road, road.length * f, i % 2 ? -1 : 1)
    if (!lot) continue
    reserve(lot)
    return [lot]
  }
  return []
})

const pads = grid<(typeof waitingSheds)[number]>()
for (const p of waitingSheds) pads.add(p.x, p.z, 10, 10, p)
const thresholds = grid<(typeof viewpoints)[number]>()
for (const p of viewpoints) thresholds.add(p.edge.x, p.edge.z, 5, 5, p)
export function laybyGrade(x: number, z: number, y: number) {
  // Take out crossfall at the joint between the road and a timber ramp.
  // The fill reaches just past its first plank and stops at the curb.
  for (const p of thresholds.near(x, z)) {
    const q = localPoint(p, x, z)
    const t = q.z + p.depth / 2 + rampRun
    const weight =
      smooth(-0.84, -0.06, t) * (1 - smooth(0.23, 1.56, t)) * (1 - smooth(rampWidth / 2, 3.13, Math.abs(q.x)))
    if (weight > 0) return y + (p.edge.y - y) * weight
  }
  for (const p of pads.near(x, z)) {
    const d = lotDistance(p, x, z)
    if (d >= 4.4) continue
    const verge = ruralRoad(x, z).gap - p.road.walk
    return y + (p.y - y) * (1 - smooth(0.3, 4.4, d)) * smooth(0, 0.46, verge)
  }
  return y
}
