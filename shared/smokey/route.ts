import { projection, segments } from "../paths.js"

export const summit = { x: 577, z: 596, height: 316 }
export const fenceRadius = 182
export const summitGate = { x: summit.x, z: summit.z - fenceRadius }
export const lookout = { x: summit.x, z: summit.z + 6, height: 360 }
export const summitScope = { x: lookout.x + 3.97, z: lookout.z + 3.9, y: lookout.height }
export const gateWidth = 11.6

// Surveyed from the breach clockwise in 15 degree intervals. The south
// saddle keeps the original gate. The long east spur points up the valley.
const ridge = [
  182, 187, 212, 209, 226, 274, 282, 260, 322, 305, 239, 199, 214, 229, 211, 252, 268, 223, 241, 233, 272,
  296, 244, 192,
]
export function rimRadius(angle: number) {
  const u = ((((angle / (2 * Math.PI)) % 1) + 1) % 1) * ridge.length
  const i = Math.floor(u),
    t = u - i
  const a = ridge[(i + ridge.length - 1) % ridge.length],
    b = ridge[i]
  const c = ridge[(i + 1) % ridge.length],
    d = ridge[(i + 2) % ridge.length]
  return Math.max(
    fenceRadius,
    b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))),
  )
}

// Stretch the original switchbacks and planting survey with the new
// perimeter, leaving the flat lookout and its ladder landings untouched.
export function slopePoint(r: number, angle: number) {
  const distance = r + (Math.max(0, r - 24) * (rimRadius(angle) - fenceRadius)) / (fenceRadius - 24)
  return { x: summit.x + distance * Math.sin(angle), z: summit.z - distance * Math.cos(angle) }
}
export function slopeRadius(x: number, z: number) {
  const r = Math.hypot(x - summit.x, z - summit.z)
  if (r <= 24 || r >= 480) return r
  const rim = rimRadius(Math.atan2(x - summit.x, summit.z - z))
  return 24 + ((r - 24) * (fenceRadius - 24)) / (rim - 24)
}

// Radius and clockwise heading from the breach, in metres and degrees.
// East side has a long gentle bend for the old sorting yard. The last turn
// tightens just before the snowfield to give the lookout a level approach.
const markers: [number, number][] = [
  [182, 0],
  [166, 0],
  [154, 0],
  [150, 6],
  [149, 22],
  [144, 40],
  [145, 57],
  [134, 78],
  [133, 92],
  [130, 108],
  [122, 130],
  [128, 157],
  [120, 178],
  [117, 196],
  [116, 220],
  [116, 237],
  [108, 251],
  [111, 270],
  [105, 295],
  [96, 320],
  [99, 341],
  [91, 360],
  [92, 380],
  [86, 399],
  [82, 417],
  [79, 433],
  [73, 456],
  [70, 479],
  [67, 503],
  [63, 522],
  [59, 543],
  [56, 560],
  [52, 584],
  [53, 602],
  [45, 620],
  [42, 641],
  [40, 668],
  [35, 692],
  [32, 714],
  [27, 741],
  [24, 764],
  [21, 791],
  [15, 799],
  [7, 773],
  [6, 720],
]
function survey() {
  let p = markers.map(([r, degrees]) => {
    const a = (degrees * Math.PI) / 180
    return { x: summit.x + r * Math.sin(a), z: summit.z - r * Math.cos(a), y: 0 }
  })
  for (let i = 0; i < 3; i++) {
    const rounded = [p[0]]
    for (let n = 1; n < p.length; n++) {
      const a = p[n - 1],
        b = p[n]
      for (const t of [0.25, 0.75]) rounded.push({ x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z), y: 0 })
    }
    rounded.push(p.at(-1)!)
    p = rounded
  }
  // Grade by distance, so a tight bend never inherits the gradient of a longer span.
  let length = 0
  const chain = p.map((a, i) => {
    if (i) length += Math.hypot(a.x - p[i - 1].x, a.z - p[i - 1].z)
    return length
  })
  for (const [i, d] of chain.entries()) {
    const t = Math.min(1, d / (length - 28))
    p[i].y = 98 + (summit.height - 98) * (0.61 * t + 0.39 * t * t)
  }
  const road = p.map(({ x, z, y }) => ({
    ...slopePoint(Math.hypot(x - summit.x, z - summit.z), Math.atan2(x - summit.x, summit.z - z)),
    y,
  }))
  return { road, chain }
}
const { road: haulRoad, chain } = survey()
export { haulRoad }
let station = 0
const lanes = segments([haulRoad]).map((s, i) => {
  const length = Math.sqrt(s.length2)
  const segment = { ...s, length, station, y: haulRoad[i].y, dy: haulRoad[i + 1].y - haulRoad[i].y }
  station += length
  return segment
})
export const haulLength = station
// Keep hand-placed machinery, safety rails and yards at their surveyed
// bends. All physics and rendering distances are actual metres on the road.
export function roadStation(original: number) {
  const i = chain.findIndex((s) => s > original)
  if (i <= 0) return original <= 0 ? 0 : haulLength
  const span = lanes[i - 1]
  return span.station + (span.length * (original - chain[i - 1])) / (chain[i] - chain[i - 1])
}
type Cut = (typeof lanes)[number]
const cells = new Map<number, Cut[]>()
const at = (x: number) => Math.floor(x / 16)
const key = (i: number, j: number) => i + j * 256
for (const l of lanes) {
  const band = 16
  const left = at(Math.min(l.x, l.x + l.dx) - band),
    right = at(Math.max(l.x, l.x + l.dx) + band)
  const back = at(Math.min(l.z, l.z + l.dz) - band),
    front = at(Math.max(l.z, l.z + l.dz) + band)
  for (let i = left; i <= right; i++)
    for (let j = back; j <= front; j++) {
      const k = key(i, j)
      if (!cells.has(k)) cells.set(k, [])
      cells.get(k)!.push(l)
    }
}

export function onRoad(metres: number, side = 0) {
  const lane = lanes.find((l) => l.station + l.length > metres) ?? lanes.at(-1)!
  const f = Math.min(1, Math.max(0, (metres - lane.station) / lane.length))
  return {
    x: lane.x + f * lane.dx + (side * lane.dz) / lane.length,
    z: lane.z + f * lane.dz - (side * lane.dx) / lane.length,
    y: lane.y + f * lane.dy,
    angle: Math.atan2(lane.dz, lane.dx),
  }
}

export function nearestCut(x: number, z: number) {
  let best = 16 * 16,
    y = 0,
    metres = 0
  const cuts = cells.get(key(at(x), at(z)))
  if (cuts)
    for (const l of cuts) {
      const t = projection(l, x, z)
      const d = (x - l.x - t * l.dx) ** 2 + (z - l.z - t * l.dz) ** 2
      if (d >= best) continue
      best = d
      y = l.y + t * l.dy
      metres = l.station + t * l.length
    }
  return { distance: Math.sqrt(best), y, metres }
}

export const summitDistance = (x: number, z: number) => Math.hypot(x - summit.x, z - summit.z)
