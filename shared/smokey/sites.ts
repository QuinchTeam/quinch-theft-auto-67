import { elevation } from "../terrain.js"
import { lotDistance, plot, worldPoint, type Rectangle } from "../plots.js"
import type { Solid } from "../baguio/city.js"
import { randomSequence } from "../random.js"
import { yards, type Yard } from "./grade.js"
import { roadside } from "./shoulder.js"
import { matSolids } from "./river.js"
import {
  fenceRadius,
  gateWidth,
  lookout,
  nearestCut,
  onRoad,
  roadStation,
  slopePoint,
  slopeRadius,
  summit,
} from "./route.js"

const tau = 2 * Math.PI
export const barriers: (Rectangle & { angle: number; y: number; rise: number; index: number })[] = []
export const siteSolids: Solid[] = [...roadside, ...matSolids]
// The four grates extend inward from the ladder heads on the observation deck.
export const ladderLanding = { width: 2.06, depth: 1.7 }
export const lookDeck: Solid = {
  ...plot(lookout.x, lookout.z, 10, 10),
  y: lookout.height,
  bottom: -Infinity,
  climb: true,
}
siteSolids.push(lookDeck)
export const restSeat = { ...plot(summit.x - 9.7, summit.z - 2.4, 3.84, 0.87, -0.76), angle: -0.76 }
siteSolids.push({ ...restSeat, y: summit.height + 1.07, bottom: -Infinity })
// Leave a clear ladder opening at the centre of each side of the platform.
for (const side of [-1, 1])
  for (const end of [-1, 1]) {
    const rail = { bottom: lookout.height, y: lookout.height + 1.06 }
    siteSolids.push({ ...plot(lookout.x + 2.94 * end, lookout.z + 4.87 * side, 3.63, 0.13), ...rail })
    siteSolids.push({ ...plot(lookout.x + 4.87 * side, lookout.z + 2.94 * end, 0.13, 3.63), ...rail })
  }

export const fenceHeight = 5.6
const gapAngle = Math.asin((gateWidth * 0.5) / fenceRadius)
function rim(t: number) {
  const a = gapAngle + (tau - 2 * gapAngle) * t
  const { x, z } = slopePoint(fenceRadius, a)
  return { x, z, y: elevation(x, z) }
}
const panelCount = 256
for (let i = 0; i < panelCount; i++) {
  const a = rim(i / panelCount),
    b = rim((i + 1) / panelCount)
  const angle = Math.atan2(b.z - a.z, b.x - a.x)
  const body = plot((a.x + b.x) / 2, (a.z + b.z) / 2, Math.hypot(b.x - a.x, b.z - a.z), 0.42, angle)
  const y = Math.min(a.y, b.y)
  barriers.push({ ...body, angle, y, rise: Math.abs(a.y - b.y), index: i })
  siteSolids.push({ ...body, y: Math.max(a.y, b.y) + fenceHeight, bottom: y - 1.2 })
}

// The perimeter is a through barrier, not a roof surface or a handhold.
// Joining the collision volume across panel seams also stops fast rushes.
export function sealedRim(x: number, z: number, above: number) {
  if (above >= fenceHeight || Math.abs(x - summit.x) > 295 || Math.abs(z - summit.z) > 295) return false
  return (
    Math.abs(slopeRadius(x, z) - fenceRadius) < 0.63 &&
    (z >= summit.z || Math.abs(x - summit.x) > gateWidth / 2 - 0.36)
  )
}

const dimensions = {
  guard: [5.9, 5.5, 4.8],
  scale: [9, 5.6, 4.4],
  ruin: [7.8, 6.2, 4.9],
  shell: [6.7, 5.4, 3.2],
  hut: [7.5, 5.8, 4.45],
  tent: [5.7, 4.4, 3.12],
  stall: [6.4, 3.5, 3.3],
  press: [7.2, 5, 5.82],
  bin: [6, 2.86, 2.16],
  tipper: [10.8, 4.5, 4.4],
  car: [4.4, 2.1, 1.45],
  bus: [11.52, 3.5, 3.5],
  bales: [4.6, 3.7, 2.91],
  crane: [6.1, 5.5, 11.52],
  silo: [3.6, 3.6, 8.12],
  pipe: [5.5, 2.6, 2.45],
  truck: [7.2, 3.2, 3.6],
  drum: [1, 1, 1.2],
  stack: [2.75, 2.1, 1.7],
  fire: [1.44, 1.44, 1.07],
  dish: [3.4, 3.4, 4.4],
  pylon: [5, 4, 12],
  glass: [3.46, 2.84, 2],
  mast: [3.15, 3.15, 11.5],
} as const
export type Prop = keyof typeof dimensions
export type Part = Rectangle & { kind: Prop; site: Yard; angle: number; top: number; seed: number }
export const yardParts: Part[] = []
const partNoise = randomSequence(1306)
type Layout = [kind: Prop, x: number, z: number, degrees?: number][]
const layouts: Record<Yard["kind"], Layout> = {
  gate: [
    ["guard", 0.1, 1.1],
    ["fire", -4, -2],
    ["stack", 4.8, -2.7],
    ["drum", -4, 2],
  ],
  weighbridge: [
    ["scale", -6, 1.65],
    ["car", 6.4, 0.4, -12],
    ["stack", 1.5, 1.2],
    ["drum", 9.5, 3.3],
    ["drum", 9, 1.76],
    ["fire", -2, -3.3],
  ],
  salvage: [
    ["ruin", -9, 2.1],
    ["truck", 6.2, 2, -8],
    ["bales", -0.9, 3.4],
    ["car", 10.5, -3.9, 10],
    ["stack", -7, -3.5],
    ["fire", 1, -3.4],
  ],
  compressor: [
    ["press", -0.2, 1.1],
    ["silo", -7.8, 2.5],
    ["silo", 7, 3.1],
    ["pipe", -7.1, -3.1],
    ["stack", 7, -2.6],
  ],
  depot: [
    ["tipper", -7.9, 1.9, 5],
    ["bin", 4.3, 4.3],
    ["bin", 5.5, -2.8, 9],
    ["bales", 13, -3],
    ["bales", 12.8, 4.4],
    ["fire", -1, -3.4],
    ["stack", -12, -4.3],
  ],
  refuge: [
    ["hut", -11.6, 3],
    ["tent", -0.3, 3.5],
    ["hut", 10.2, 2],
    ["stall", -11.8, -4],
    ["fire", -1, -2.8],
    ["drum", 3.3, -3],
    ["stack", 11.9, -3.7],
  ],
  village: [
    ["shell", -12, 2, -9],
    ["ruin", -2.5, 2.8],
    ["shell", 8, 1.9, 14],
    ["car", -9.9, -4.2, -4],
    ["stack", -1.5, -3.5],
    ["fire", 3.1, -4.1],
    ["drum", 14, 0.3],
  ],
  tip: [
    ["bin", -10.5, 3.3, 9],
    ["bales", -3.5, -2.7, 9],
    ["tipper", 7.9, 2.5, -7],
    ["bales", -3, 4.4],
    ["fire", 8, -3.5],
    ["stack", 13, -4.2],
  ],
  crane: [
    ["crane", -0.7, 2.2],
    ["pipe", -9, -3.6, -7],
    ["truck", 8.86, 1.6, -3],
    ["car", -9.8, 2.3],
    ["drum", 1, -3.7],
    ["fire", 11, -3.6],
  ],
  bus: [
    ["bus", -2.5, 1.2, -6],
    ["car", 7.1, -1.3, 19],
    ["drum", 5.7, 2.7],
    ["stack", -1, -2.4],
  ],
  power: [
    ["pylon", -6.1, 1.5],
    ["silo", 1.5, 1.9],
    ["pipe", 7.3, -1.9],
    ["drum", -3, -2.7],
  ],
  glass: [
    ["glass", -7, -1.8, 15],
    ["shell", -0.9, 1.2, -6],
    ["glass", 6, 1.5, 8],
    ["glass", 6, -2.3],
  ],
  weather: [
    ["hut", -3.3, 1.5],
    ["dish", 4.8, 1],
    ["fire", 0.8, -3.3],
    ["stack", 6, -2.7],
  ],
  radio: [
    ["mast", 3.76, 1.5],
    ["tent", -2.62, 0.24, -3],
  ],
}
for (const site of yards)
  for (const [kind, x, z, degrees = 0] of layouts[site.kind]) {
    const p = worldPoint(site, x, z)
    const angle = site.angle + (degrees * Math.PI) / 180
    const [w, d, h] = dimensions[kind]
    const body = plot(p.x, p.z, w, d, angle)
    yardParts.push({ ...body, kind, site, angle, top: h, seed: Math.floor(partNoise() * 2147483647) })
    if (kind === "hut" || kind === "stall") {
      siteSolids.push({ ...body, y: site.y + h, bottom: site.y + 2.98, climb: true, climbBase: site.y })
      const support = (u: number, v: number, width: number, depth: number, height: number) => {
        const c = worldPoint(body, u, v)
        siteSolids.push({ ...plot(c.x, c.z, width, depth, angle), bottom: -Infinity, y: site.y + height })
      }
      support(0, d / 2 - 0.13, w, 0.26, 3.3)
      for (const s of [-1, 1]) {
        if (kind === "hut") support(s * (w / 2 - 0.13), 0, 0.26, d, 3.3)
        else support(s * (w / 2 - 0.15), -d / 2 + 0.15, 0.21, 0.21, 3.3)
      }
      if (kind === "hut") {
        support(-1.3, 1.3, 3.1, 1.55, 0.65)
        support(2.66, 1.98, 0.91, 0.8, 1.24)
      } else support(0, -0.6, w - 0.6, 1.1, 1.24)
    } else {
      const climb = ["guard", "scale", "ruin", "shell", "tent", "press", "silo"].includes(kind)
      siteSolids.push({ ...body, y: site.y + h, bottom: -Infinity, climb })
    }
  }
export const treesOnTip: {
  x: number
  z: number
  y: number
  angle: number
  h: number
  seed: number
  fallen: boolean
  leaf: boolean
}[] = []
export const mounds: {
  x: number
  z: number
  y: number
  angle: number
  r: number
  h: number
  seed: number
}[] = []
export const fires = yardParts
  .filter((p) => p.kind === "fire")
  .map((p) => ({ x: p.x, z: p.z, y: p.site.y + 1, size: 1.2 }))
const noise = randomSequence(65998)
function scatter() {
  const a = noise() * tau,
    r = Math.sqrt(noise()) * 175
  return { ...slopePoint(r, a), r }
}
function clearCut(x: number, z: number, r: number) {
  const road = nearestCut(x, z)
  const radius = slopeRadius(x, z)
  if (radius <= 25 + r || radius >= 177 - r || road.distance <= 4.9 + r) return false
  return yards.every(
    (p) =>
      lotDistance(p, x, z) > r + 0.6 && (road.distance > 8 + r || Math.abs(road.metres - p.metres) > r + 4),
  )
}
function addTree(tree: (typeof treesOnTip)[number]) {
  const { x, y, z, h, angle, fallen } = tree
  treesOnTip.push(tree)
  if (fallen) {
    for (let j = -3; j <= 3; j++) {
      const u = x + ((h * j) / 7) * Math.cos(angle),
        v = z + ((h * j) / 7) * Math.sin(angle)
      siteSolids.push({ ...plot(u, v, h / 7, 0.53, angle), bottom: -Infinity, y: elevation(u, v) + 0.66 })
    }
  } else siteSolids.push({ ...plot(x, z, 0.66, 0.66), bottom: -Infinity, y: y + h * 0.78 })
}
for (let i = 0; i < 890 && treesOnTip.length < 171; i++) {
  const { x, z, r } = scatter()
  if (!clearCut(x, z, 2.3) || treesOnTip.some((t) => Math.hypot(t.x - x, t.z - z) < 8)) continue
  const y = elevation(x, z)
  const angle = Math.atan2(z - summit.z, x - summit.x) + Math.PI / 2 + (noise() - 0.5) * 1.11
  const fallen = noise() < 0.23
  const h = 6.1 + 7.45 * noise() + (2.4 * r) / 180
  if (
    fallen &&
    [-1, 1].some((s) => !clearCut(x + s * h * 0.5 * Math.cos(angle), z + s * h * 0.5 * Math.sin(angle), 1.3))
  )
    continue
  const leaf = !fallen && y < 206 && noise() < 0.25
  addTree({ x, z, y, angle, h, fallen, leaf, seed: Math.floor(noise() * 2147483647) })
}
// Remnants of the original tree line, exposed between the tipping bays.
// Negative distances indicate the inside bank of the bend.
const charred = [
  -27, -68, -119, -156, -222, -250, -323, -328, -422, -517, -561, -571, -598, -647, -692, -741, -834, -874,
  -912, -960, -1057, -1155, 100, 129, 169, 232, 305, 328, 352, 405, 593, 663, 736, 793, 914,
]
for (const station of charred) {
  const { x, z, angle } = onRoad(roadStation(Math.abs(station)), Math.sign(station) * 6.4)
  const fallen = [-68, -250, -422, -598, -834, -960, 169, 405, 663].includes(station)
  const leaf = [-119, -323, -561, 129, 352].includes(station)
  const h = fallen ? 8.4 : 8.3 + (Math.abs(station) % 7)
  addTree({ x, z, angle, y: elevation(x, z), h, fallen, leaf, seed: 20261 + station })
}
for (let i = 0; i < 3800 && mounds.length < 610; i++) {
  const { x, z } = scatter()
  const r = 0.95 + noise() * 2.75
  if (!clearCut(x, z, r) || treesOnTip.some((p) => Math.hypot(p.x - x, p.z - z) < r + (p.fallen ? 6 : 1)))
    continue
  if (mounds.some((m) => (x - m.x) ** 2 + (z - m.z) ** 2 < (r + m.r - 0.32) ** 2)) continue
  const y = elevation(x, z)
  if (y > 235 && noise() > 0.52) continue
  const h = 0.8 + r * (0.58 + noise() * 0.55),
    angle = noise() * tau
  mounds.push({ x, z, y, r, h, angle, seed: Math.floor(noise() * 2147483647) })
  siteSolids.push({ ...plot(x, z, r * 1.74, r * 1.68, angle), bottom: -Infinity, y: y + h * 0.88 })
  if (y < 196 && noise() < 0.048) fires.push({ x, z, y: y + h * 0.75, size: 0.55 + noise() * 1.55 })
}
