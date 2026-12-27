import { grid, type Lane, type Route } from "../baguio/roads.js"
import { projection, type Segment } from "../paths.js"
import { worldPoint } from "../plots.js"
import { manilaLots } from "./blocks.js"
import { crossingAt } from "./crossings.js"
import { streetHeight } from "./estero.js"
import { manilaLanes, manilaRoad } from "./roads.js"
import { spans } from "./transit.js"

// Each end of a slab has its own width and miter. The triangle split here
// also drives the curb mesh. A rounded verge and a cut ramp therefore give
// a wheel and a walking player the same height at every point.
type End = { width: number; skew: number; height: number }
export type WalkSite = {
  x: number
  z: number
  reach: number
  cos: number
  sin: number
  length: number
  chainage: number
  direction: number
  a: End
  b: End
  route: Route
  seed: number
}
export const walkSites: WalkSite[] = []
const index = grid<WalkSite>(16)
const bounds = { west: Infinity, east: -Infinity, south: Infinity, north: -Infinity }
export const curbHeight = 0.074
export const gutter = 0.17
const pavement = (r: Route) => r.walk - gutter

// Finish the first and last offset at the intersection of the adjoining
// tangents. This works through a full circle as well as the waterfront.
function miter(l: Lane, other: Lane | undefined) {
  if (!other || l.route !== other.route) return 0
  const dot = l.dx * other.dx + l.dz * other.dz
  return (l.dz * other.dx - l.dx * other.dz) / (l.length * other.length + dot)
}

function pave() {
  type Margin = Segment & {
    route: Route
    reach: number
    walk: number
    length: number
    first: boolean
    last: boolean
  }
  const lanes = grid<Margin>(16)
  const landings = grid<{ x: number; z: number; radius: number }>(14)
  // Open-fronted shops can meet a walk directly on narrow lots. Keep
  // those thresholds level along a full step outside the door.
  for (const b of manilaLots) {
    if (!b.open && b.use !== "condo") continue
    const p = worldPoint(b, 0, -b.depth / 2 - 1.04)
    const road = manilaRoad(p.x, p.z)
    if (road.route && road.gap < road.route.walk + 0.05)
      landings.add(p.x, p.z, 12, 12, { ...p, radius: 1.65 })
  }
  for (const s of spans) {
    if (s.kind !== "stairs") continue
    for (const sign of [-1, 1]) {
      const u = (sign * s.width) / 2
      if (Math.abs(s.y + u * (s.slope ?? 0) - streetHeight) > 0.01) continue
      const p = worldPoint(s, u, 0)
      landings.add(p.x, p.z, 12, 12, { ...p, radius: s.depth / 2 + 0.32 })
    }
  }
  for (const { x, z, dx, dz, length, length2, route, index } of manilaLanes) {
    const reach = route.width / 2 + gutter
    const walk = pavement(route)
    const r = reach + walk + 12
    lanes.add(x + dx / 2, z + dz / 2, Math.abs(dx) / 2 + r, Math.abs(dz) / 2 + r, {
      x,
      z,
      dx,
      dz,
      length,
      length2,
      route,
      reach,
      walk,
      first: index === 0,
      last: index === route.points.length - 2,
    })
  }
  const curves = manilaLanes.map((l, i) => {
    const points = l.route.points
    const ring = Math.hypot(points[0].x - points.at(-1)!.x, points[0].z - points.at(-1)!.z) < 0.001
    const prev = ring && !l.index ? i + points.length - 2 : i - 1
    const next = ring && l.index === points.length - 2 ? i - points.length + 2 : i + 1
    return { l, prev, next, left: miter(l, manilaLanes[prev]), right: miter(l, manilaLanes[next]) }
  })
  for (const { l, prev, next, left, right } of curves) {
    const route = l.route
    const radius = route.width * 0.5 + gutter
    const depth = pavement(route)

    for (const direction of [-1, 1]) {
      // Always face along the curb with traffic at local -Z.
      const cos = (direction * l.dx) / l.length,
        sin = (direction * l.dz) / l.length
      const k0 = direction === 1 ? left : right,
        k1 = direction === 1 ? right : left
      const length = l.length + (k1 - k0) * radius
      if (length < 0.03) continue
      // On the inside of a hairpin the offset lines can meet before
      // the back edge. Match both neighbors at the narrower dimension.
      function limit(i: number) {
        const other = curves[i]
        if (!other || other.l.route !== route) return depth
        const turn = direction * (other.left - other.right)
        return turn <= 0 ? depth : Math.max(0, 0.97 * (other.l.length / turn - radius))
      }
      const safe = k1 >= k0 ? depth : Math.min(depth, (0.97 * length) / (k0 - k1))
      const first = Math.min(safe, limit(direction > 0 ? prev : next))
      const last = Math.min(safe, limit(direction > 0 ? next : prev))
      const ox = l.x + (direction < 0 ? l.dx : 0) + radius * (cos * k0 - sin)
      const oz = l.z + (direction < 0 ? l.dz : 0) + radius * (sin * k0 + cos)

      // A corner belongs to the nearer pavement. Taper the two sidewalks
      // together instead of projecting either curb across a side street.
      function sample(u: number, probe = false) {
        const skew = k0 + ((k1 - k0) * u) / length
        const x = ox + cos * u,
          z = oz + sin * u
        const neighbors = lanes.near(x, z)
        function room(v: number) {
          const px = x + v * (cos * skew - sin),
            pz = z + v * (sin * skew + cos)
          // The three river links have their own sloped pavements.
          if (crossingAt(px, pz, 0.18)) return -1
          let remaining = 1.42
          for (const other of neighbors) {
            if (other.route === route) continue
            const t = projection(other, px, pz)
            const a = px - other.x - t * other.dx,
              b = pz - other.z - t * other.dz
            const clearance = other.reach + (other.walk * v) / depth
            const d2 = a * a + b * b
            if (d2 < clearance * clearance) return -1
            if (v === 0) {
              if (d2 < (clearance + remaining) ** 2) remaining = Math.sqrt(d2) - clearance
              // Continue a crossing across the inner walk of a T or
              // the central island at the end of a roundabout spoke.
              if (
                ((t === 0 && other.first) || (t === 1 && other.last)) &&
                d2 < (clearance + route.width + depth) ** 2 &&
                Math.abs(other.dx * b - other.dz * a) < other.length * 1.45
              )
                remaining = 0
            }
          }
          return remaining
        }
        let free = room(0)
        let width = first + ((last - first) * u) / length
        if (free < 0) width = 0
        else if (probe) width = room(0.06) < 0 ? 0 : 0.06
        else if (room(width) < 0) {
          let hi = width
          width = 0
          for (let n = 0; n < 8; n++) {
            const mid = (width + hi) / 2
            if (room(mid) >= 0) width = mid
            else hi = mid
          }
        }
        for (const p of landings.near(x, z)) {
          const distance = Math.abs((x - p.x) * cos + (z - p.z) * sin)
          if (Math.abs((z - p.z) * cos - (x - p.x) * sin) < depth + p.radius)
            free = Math.min(free, distance - p.radius)
        }
        return { u, skew, width, height: curbHeight * Math.min(1, Math.max(0, free) / 1.42) }
      }

      const count = Math.ceil(length / 0.87)
      const points: ReturnType<typeof sample>[] = []
      function push(c: ReturnType<typeof sample>) {
        const a = points.at(-2),
          b = points.at(-1)
        if (a && b && c.u - a.u < 24 && a.width > 0 === c.width > 0 && a.width > 0 === b.width > 0) {
          const t = (b.u - a.u) / (c.u - a.u)
          if (
            Math.abs(a.width + (c.width - a.width) * t - b.width) < 0.027 &&
            Math.abs(a.height + (c.height - a.height) * t - b.height) < 0.001
          )
            points.pop()
        }
        points.push(c)
      }
      for (let j = 0; j <= count; j++) {
        const c = sample((length * j) / count),
          prev = points.at(-1)
        if (prev && prev.width >= 0.06 !== c.width >= 0.06) {
          // Locate the corner on the correct side of the carriageway.
          // A coarse final sample alone can intrude into a turning lane.
          let inside = prev.width >= 0.06 ? prev : c
          let outside = prev.width >= 0.06 ? c : prev
          for (let n = 0; n < 9; n++) {
            const mid = sample((inside.u + outside.u) / 2, true)
            if (mid.width >= 0.06) inside = mid
            else outside = mid
          }
          if (inside.u > prev.u + 0.003 && inside.u < c.u - 0.003) push(sample(inside.u))
        }
        push(c)
      }
      for (let j = 1; j < points.length; j++) {
        const a = points[j - 1],
          b = points[j],
          length = b.u - a.u
        if (a.width < 0.06 || b.width < 0.06) continue
        const mid = (a.u + b.u) / 2
        const x = ox + cos * mid,
          z = oz + sin * mid
        const reach = Math.hypot(
          length / 2 + Math.max(Math.abs(a.skew * a.width), Math.abs(b.skew * b.width)),
          Math.max(depth, radius),
        )
        const chainage = direction * l.start - (direction < 0 ? l.length : 0) + radius * k0 + mid
        const site = {
          x,
          z,
          cos,
          sin,
          length,
          reach,
          route,
          a,
          b,
          direction,
          chainage,
          seed: Math.abs(Math.round(x * 93 + z * 233)),
        }
        walkSites.push(site)
        index.add(x, z, reach, reach, site)
        bounds.west = Math.min(bounds.west, x - reach)
        bounds.east = Math.max(bounds.east, x + reach)
        bounds.south = Math.min(bounds.south, z - reach)
        bounds.north = Math.max(bounds.north, z + reach)
      }
    }
  }
}
pave()

// Barycentric coordinates of the two triangles meeting at the diagonal
// from the street-side start to the back corner at the end of the slab.
export function sidewalkHeight(x: number, z: number, feet = streetHeight) {
  if (x < bounds.west || x > bounds.east || z < bounds.south || z > bounds.north || feet < streetHeight - 0.3)
    return -Infinity
  let height = -Infinity
  for (const p of index.near(x, z)) {
    const dx = x - p.x,
      dz = z - p.z
    const v = dz * p.cos - dx * p.sin
    const { a, b, length } = p
    if (v < -1e-5 || v > Math.max(a.width, b.width) + 1e-5) continue
    const u = dx * p.cos + dz * p.sin + length / 2
    const t = (u - v * b.skew) / length
    if (t > 1.00001 || u + 1e-5 < v * a.skew) continue
    let weight = t
    if (v > b.width * t) {
      const outer = length + (b.skew - a.skew) * b.width
      if (outer <= 0) continue
      weight = (u - a.skew * v) / outer
      if (v > a.width + (b.width - a.width) * weight + 1e-5) continue
    }
    height = Math.max(height, streetHeight + a.height + (b.height - a.height) * weight)
  }
  return height
}
