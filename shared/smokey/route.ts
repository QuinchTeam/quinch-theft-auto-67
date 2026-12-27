import { projection, segments } from "../paths.js"

export const summit = { x: 577, z: 596, height: 316 }
export const fenceRadius = 182
export const summitGate = { x: summit.x, z: summit.z - fenceRadius }
export const lookout = { x: summit.x, z: summit.z + 6, height: 360 }
export const summitScope = { x: lookout.x + 3.97, z: lookout.z + 3.9, y: lookout.height }
export const gateWidth = 11.6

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
  return p
}
export const haulRoad = survey()
let station = 0
const lanes = segments([haulRoad]).map((s, i) => {
  const length = Math.sqrt(s.length2)
  const segment = { ...s, length, station, y: haulRoad[i].y, dy: haulRoad[i + 1].y - haulRoad[i].y }
  station += length
  return segment
})
export const haulLength = station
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
