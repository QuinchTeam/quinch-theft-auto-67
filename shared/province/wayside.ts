import type { Solid } from "../baguio/city.js"
import { grid } from "../baguio/roads.js"
import { inland, trailDistance } from "../geography.js"
import { plot, worldPoint, type Rectangle } from "../plots.js"
import { elevation } from "../terrain.js"
import { rampRun, rampWidth, viewpoints, waitingSheds, waysideClearance } from "./laybys.js"
import { highways, roadStation, ruralRoad, spans, type Highway } from "./roads.js"
import { farmClearance } from "./villages.js"

export const waysideSolids: Solid[] = []
type Origin = Rectangle & { y: number; angle: number }
function part(
  b: Origin,
  u: number,
  v: number,
  width: number,
  depth: number,
  top: number,
  low = -Infinity,
  a = 0,
) {
  const p = worldPoint(b, u, v)
  const s: Solid = { ...plot(p.x, p.z, width, depth, b.angle + a), bottom: b.y + low, y: b.y + top }
  waysideSolids.push(s)
  return s
}
function ground(lot: Rectangle, u: number, v: number) {
  const p = worldPoint(lot, u, v)
  return elevation(p.x, p.z)
}

export const bridges = spans.map((b, i) => {
  const arch = i === 0
  const pierX = arch ? 16.8 : 14.2
  part(b, 0, 0, b.width, b.depth, 0, -0.54)
  const legs = []
  for (const s of [-1, 1]) {
    const v = s * (b.depth / 2 - 0.16)
    part(b, 0, v, b.width, 0.31, 1.24, -0.11)
    // Keep the pylons outside the walkway and the waterway under the
    // middle span clear for swimming.
    if (!arch) part(b, -pierX, s * (b.depth / 2 + 0.27), 1.54, 1.35, 18.9, -0.64)
    for (const t of [-1, 1]) {
      const u = t * pierX,
        z = s * (b.depth / 2 - 1.74)
      const foot = ground(b, u, z) - b.y - 1.45
      part(b, u, z, 1.56, 1.62, -0.51)
      legs.push({ u, z, foot })
    }
  }
  return { ...b, arch, legs, pierX }
})

export const lookouts = viewpoints.map((p) => {
  const toe = elevation(p.edge.x, p.edge.z) + 0.072
  let rise = 1.08
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      rise = Math.max(rise, ground(p, (p.width * i) / 6, (p.depth * j) / 6) - toe + 0.26)
    }
  const b = { ...p, y: toe + rise }
  const u = p.width / 2,
    v = p.depth / 2
  const ramp = (x: number, offset: number, w: number, h: number) => {
    const s = part(
      b,
      x,
      -v - rampRun / 2,
      rampRun + 0.035,
      w,
      offset - rise / 2,
      offset - rise - h,
      Math.PI / 2,
    )
    s.slope = rise / rampRun
    s.slab = h
  }
  ramp(0, 0, rampWidth, 0.27)
  part(b, 0, 0, p.width, p.depth, 0, -0.34)
  part(b, 0, v - 0.09, p.width, 0.18, 1.12, -0.06)
  const legs = []
  for (const s of [-1, 1]) {
    ramp(s * (rampWidth / 2 - 0.08), 1.08, 0.16, 1.12)
    part(b, s * (u - 0.09), 0, 0.18, p.depth, 1.12, -0.06)
    part(b, (s * (u + rampWidth / 2)) / 2, 0.09 - v, u - rampWidth / 2, 0.18, 1.12, -0.06)
    part(b, s * 5.66, -0.98, 0.77, 3.56, 1.03, -0.07)
    part(b, s * 2.57, v - 1.22, 0.34, 0.34, 1.53, -0.03)
    for (const z of [-4.42, -0.17]) part(b, s * 3.74, z, 0.24, 0.24, 3.52, -0.2)
  }
  for (const x of [-5.85, 0, 5.85])
    for (const z of [-4.44, 4.44]) {
      const foot = ground(p, x, z) - b.y - 0.94
      legs.push({ x, z, foot })
      part(b, x, z, 0.46, 0.46, -0.31)
    }
  if (p.canopy === "sail") {
    // Slice the two raised corners of the fabric canopy into short,
    // inclined strips so jumps from the hillside land on the canopy.
    for (let i = 0; i < 8; i++) {
      const t = (i + 0.5) / 4 - 1
      const sail = part(b, 4.51 * t, -2.3, 5.6, 9.02 / 8, 4.18, 3.37, Math.PI / 2)
      sail.slope = (0.57 * t) / 2.8
      sail.slab = 0.18
      sail.climb = true
      sail.climbBase = b.y
    }
  } else {
    const roof = part(b, 0, -2.3, 8.94, 5.61, p.canopy === "nipa" ? 3.61 : 3.79, 3.38)
    roof.climb = true
    roof.climbBase = b.y
    if (p.canopy === "nipa") roof.ridge = 1.78
  }
  return { ...b, rise, legs }
})

export const shelters = waitingSheds.map((p, i) => {
  const b = { ...p, y: p.y + 0.135, variant: i % 3 }
  part(b, 0, 0, p.width, p.depth, 0, -0.27)
  part(b, 0, 1.29, 6.86, 0.24, 2.79, -0.06)
  part(b, 0, 0.69, 4.9, 0.72, 0.86, -0.03)
  const roof = part(b, 0, 0, p.width + 0.38, p.depth + 0.45, 3.12, 2.83)
  roof.climb = true
  roof.climbBase = p.y
  if (b.variant === 2) roof.ridge = 0.75
  for (const s of [-1, 1]) part(b, s * 3.32, -1.2, 0.18, 0.18, 2.91, -0.06)
  return b
})

// Reserve each fixture in the same local grid before placing the next
// family. Village driveways and the old hiking paths remain permeable.
const fixed = grid<{ x: number; z: number; r: number }>()
function available(x: number, z: number, r: number) {
  if (
    x > -185 ||
    z > 465 ||
    inland(x, z) < 6 ||
    trailDistance(x, z) < r + 1.4 ||
    waysideClearance(x, z) < r + 1 ||
    farmClearance(x, z) < r + 0.36
  )
    return false
  if (fixed.near(x, z).some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r) ** 2)) return false
  return true
}
function reserve(x: number, z: number, r: number) {
  fixed.add(x, z, r + 7, r + 7, { x, z, r })
}
function fixture(road: Highway, d: number, side: number, offset: number, r: number) {
  const p = roadStation(road, d, side * (road.width / 2 + road.walk + offset))
  if (!available(p.x, p.z, r)) return
  const { gap, lane } = ruralRoad(p.x, p.z)
  if (lane?.route !== road || gap < road.walk + offset - 0.78) return
  reserve(p.x, p.z, r)
  return { ...p, y: elevation(p.x, p.z) }
}

function direction(road: Highway, sign: number) {
  const t = sign === 1 ? road.length : 0
  const end = roadStation(road, t)
  const links = highways.flatMap((next) => {
    if (next === road) return []
    const other = next.points[0]
    const start = Math.hypot(other.x - end.x, other.z - end.z) < 1
    const branch = roadStation(next, start ? 0 : next.length)
    if (Math.hypot(branch.x - end.x, branch.z - end.z) >= 1) return []
    const cross = Math.sin(end.angle - branch.angle) * sign * (start ? 1 : -1)
    const turn = Math.abs(cross) < 0.42 ? 0 : Math.sign(cross)
    const target = start ? next.points.at(-1)! : other
    const bearing = Math.atan2(target.z - end.z, target.x - end.x)
    const cardinal = ["E", "NE", "N", "NW", "W", "SW", "S", "SE"][
      (Math.round((bearing * 4) / Math.PI) + 8) % 8
    ]
    return [{ label: next.name.replace(/ (Highway|Road|Scenic Drive)$/, "").toUpperCase(), turn, cardinal }]
  })
  if (links.length < 2) return
  const p = fixture(road, sign > 0 ? road.length - 28 : 28, sign, 3.19, 3.22)
  if (!p) return
  const angle = p.angle - (sign * Math.PI) / 2
  const board = plot(p.x, p.z, 5.48, 0.26, angle)
  const feet = [-1.96, 1.96].map((x) => ground(board, x, 0))
  const y = Math.max(p.y, ...feet)
  const names = links.slice(0, 3).map(({ label, turn, cardinal }) => ({
    label: links.filter((l) => l.label === label).length > 1 ? label + " " + cardinal : label,
    turn,
  }))
  const b = { ...board, angle, y, feet, links: names }
  for (const s of [-1, 1]) part(b, s * 1.96, 0, 0.145, 0.17, 3.6)
  part(b, 0, 0, b.width, b.depth, 2.2 + b.links.length * 0.87, 2.2)
  return b
}
export const signs = highways.flatMap((road) => {
  if (road.length < 118) return []
  return [1, -1].flatMap((sign) => direction(road, sign) ?? [])
})

const chainage = new Map<string, number>()
export const milestones = highways.flatMap((road, i) => {
  const offset = chainage.get(road.name) ?? 0
  chainage.set(road.name, offset + road.length)
  const markers = []
  for (let km = Math.ceil((offset + 16) / 200) * 0.2; km * 1000 < offset + road.length - 16; km += 0.2) {
    const side = i % 2 ? 1 : -1
    const p = fixture(road, km * 1000 - offset, side, 0.82, 0.85)
    if (!p) continue
    const angle = p.angle + (side > 0 ? Math.PI : 0)
    const b = { ...plot(p.x, p.z, 0.65, 0.39, angle), angle, y: p.y, km: km.toFixed(1) }
    part(b, 0, 0, b.width, b.depth, 1.3)
    markers.push(b)
  }
  return markers
})

export const lines = highways.flatMap((road, i) => {
  if (road.length < 170) return []
  const poles = []
  const side = i % 3 === 1 ? 1 : -1
  const count = Math.ceil(road.length / 49)
  for (let n = 0; n < count; n++) {
    const p = fixture(road, (road.length * (n + 0.5)) / count, side, 1.68, 1.24)
    if (!p) continue
    const angle = p.angle + (side > 0 ? Math.PI : 0)
    const b = { ...plot(p.x, p.z, 0.28, 0.28, angle), angle, y: p.y, lamp: n % 3 === 0 || road.width > 11, n }
    part(b, 0, 0, 0.29, 0.29, 9.8)
    poles.push(b)
  }
  return poles.length ? [poles] : []
})

export const barriers = highways.flatMap((road) => {
  const steps = Math.floor(road.length / 4.1)
  if (steps < 10) return []
  return [-1, 1].flatMap((side) => {
    const result = []
    for (let i = 4; i < steps - 3; i++) {
      const t = (road.length * (i + 0.5)) / steps
      const verge = side * (road.width / 2 + road.walk + 0.53)
      const p = roadStation(road, t, verge)
      if (!available(p.x, p.z, 2.1)) continue
      const q = roadStation(road, t, verge + side * 12)
      const y = elevation(p.x, p.z)
      if (y - elevation(q.x, q.z) < 2.06) continue
      const angle = p.angle + (side > 0 ? Math.PI : 0)
      const b = { ...plot(p.x, p.z, 3.36, 0.61, angle), angle, y }
      const left = worldPoint(b, -1.68, 0),
        right = worldPoint(b, 1.68, 0)
      if (
        ruralRoad(left.x, left.z).gap < road.walk + 0.19 ||
        ruralRoad(right.x, right.z).gap < road.walk + 0.19
      )
        continue
      const slope = (ground(b, 1.68, 0) - ground(b, -1.68, 0)) / 3.36
      if (Math.abs(slope) > 0.31) continue
      reserve(p.x, p.z, 1.55)
      const wall = part(b, 0, 0, b.width, b.depth, 0.89)
      wall.slope = slope
      result.push({ ...b, slope })
    }
    return result
  })
})
