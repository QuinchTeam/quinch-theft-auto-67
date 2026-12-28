import type { Solid } from "../baguio/city.js"
import { grid } from "../baguio/roads.js"
import { lotDistance, plot, worldPoint, type Rectangle } from "../plots.js"
import { elevation, nearby } from "../terrain.js"
import { adornmentClearance } from "./adornments.js"
import { isRice, paddies, type Paddy } from "./crops.js"
import { terraceAt } from "./terraces.js"
import { farmClearance } from "./villages.js"
import { lines } from "./wayside.js"

type Pole = (typeof lines)[number][number]
type Sluice = Rectangle & { angle: number; y: number }
export const sluices: Sluice[] = []
export const serviceLines: { source: Pole; pole: Pole }[] = []
export const utilitySolids: Solid[] = []
const reservations = grid<Rectangle>()
const distribution = lines.flat()

export function utilityClearance(x: number, z: number) {
  let gap = Infinity
  for (const r of reservations.near(x, z)) gap = Math.min(gap, lotDistance(r, x, z))
  return gap
}

function inlet(f: Paddy, i: number) {
  const a = f.loop[i], b = f.loop[(i + 1) % f.loop.length]
  const dx = b.x - a.x, dz = b.z - a.z
  if (dx * dx + dz * dz < 6.4 ** 2) return
  const inward = (f.z - a.z) * dx > (f.x - a.x) * dz
  const angle = Math.atan2(dz, dx) + (inward ? 0 : Math.PI)
  const x = (a.x + b.x) / 2 - 3.27 * Math.sin(angle)
  const z = (a.z + b.z) / 2 + 3.27 * Math.cos(angle)
  const cut = terraceAt(x, z)
  if (!cut || cut.field !== f || cut.furrow < 0.9 || cut.level - cut.mud < 0.23) return
  if (adornmentClearance(x, z) < 5 || sluices.some((p) => Math.hypot(x - p.x, z - p.z) < 36)) return
  const slot = { ...plot(x, z, 5.32, 1.71, angle), angle, y: cut.level }
  // The concrete sidewalls run along the perimeter channel. Neither end
  // may cross a riser, spill onto a trail, or sit above a dry corner.
  for (const end of [-2.6, 2.6]) {
    const q = worldPoint(slot, end, 0)
    const other = terraceAt(q.x, q.z)
    if (!other || other.field !== f || other.level !== slot.y || other.level - other.mud < 0.19) return
  }
  return slot
}

function connect(gate: Sluice) {
  const { x, z } = worldPoint(gate, 2.18, -1.68)
  const y = elevation(x, z)
  if (Math.abs(y - gate.y - 0.34) > 0.16 || adornmentClearance(x, z) < 3) return
  const distance = (p: Pole) => Math.hypot(p.x - x, p.z - z)
  let best = 78
  let source: Pole | undefined
  for (const p of distribution) {
    const span = distance(p)
    if (span > 13 && span < best) {
      best = span
      source = p
    }
  }
  if (!source) return
  // A branch needs a clear run from the road across the fields.
  for (let i = 1; i < 12; i++) {
    const t = i / 12, u = x + (source.x - x) * t, v = z + (source.z - z) * t
    if (elevation(u, v) > y + (source.y - y) * t + 2.38 || farmClearance(u, v) < 2) return
    if (nearby(u, v).trees.some(([a, b]) => Math.hypot(a - u, b - v) < 3)) return
  }
  // Keep the pair of conductors on matching ends of both crossarms,
  // even when the spur doubles back from the road.
  const bearing = Math.atan2(z - source.z, x - source.x)
  const angle = Math.cos(bearing - source.angle) < 0 ? bearing + Math.PI : bearing
  const pole = { ...plot(x, z, 0.33, 0.33, angle), y, angle, lamp: false, n: source.n + 1 }
  serviceLines.push({ source, pole })
  reservations.add(x, z, 2, 2, pole)
  utilitySolids.push({ ...pole, bottom: y - 0.8, y: y + 9.83 })
}

for (const field of paddies) {
  if (!isRice(field.crop) || (!field.fallow && field.seed % 3 !== 0)) continue
  for (let i = 0; i < field.loop.length; i++) {
    const gate = inlet(field, (field.seed + i) % field.loop.length)
    if (!gate) continue
    sluices.push(gate)
    reservations.add(gate.x, gate.z, 4, 4, gate)
    for (const side of [-1, 1]) {
      const p = worldPoint(gate, 0, 0.74 * side)
      utilitySolids.push({
        ...plot(p.x, p.z, gate.width, 0.23, gate.angle), bottom: gate.y - 0.46, y: gate.y + 0.18,
      })
    }
    utilitySolids.push({
      ...plot(gate.x, gate.z, 0.32, gate.depth, gate.angle), bottom: gate.y - 0.35, y: gate.y + 1.04,
    })
    connect(gate)
    break
  }
}

// The long spans cross the alluvial plain and the southern rice valley.
// Fit all four footings to the bed and keep the space between them open.
const routes = [
  [[-994, -271], [-859, -245], [-726, -249], [-625, -215], [-505, -168], [-371, -187], [-229, -215], [-114, -241]],
  [[-409, 379], [-303, 414], [-185, 446], [-79, 446]],
]
export const powerLines = routes.map((route) => route.map(([x, z], i) => {
  const [ax, az] = route[Math.max(0, i - 1)]
  const [bx, bz] = route[Math.min(route.length - 1, i + 1)]
  const angle = Math.atan2(bz - az, bx - ax)
  const base = plot(x, z, 6.1, 6.1, angle)
  const feet = [-2.54, 2.54].flatMap((u) => [-2.54, 2.54].map((v) => {
    const q = worldPoint(base, u, v)
    const ground = elevation(q.x, q.z)
    const leg = plot(q.x, q.z, 1.02, 1.02, angle)
    reservations.add(q.x, q.z, 2, 2, leg)
    utilitySolids.push({ ...leg, bottom: ground - 0.56, y: ground + 4.38 })
    return { u, v, ground }
  }))
  return { ...base, angle, feet, y: Math.max(...feet.map((p) => p.ground)) + 0.52 }
}))
export type TransmissionTower = (typeof powerLines)[number][number]
