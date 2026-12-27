import type { Solid } from "../baguio/city.js"
import { localPoint, lotDistance, overlaps, plot, worldPoint } from "../plots.js"
import { manilaLots } from "./blocks.js"
import { canalZ, manilaWaterEdge, quaySetback, streetHeight } from "./estero.js"
import { avenueX, inRightOfWay, manilaAvenues, manilaStreets, streetZ } from "./roads.js"
import { skyways, type Skyway } from "./skyways.js"
import type { ManilaDeck } from "./transit.js"

// Only the portions of this edge covered by a road at the same level
// can lose their crash barrier. A midpoint test can leave a 20 m gap on
// the outside of a curve, or seal a turn with an invisible wall.
export function exposedEdges(s: ManilaDeck, side: number, neighbors: ManilaDeck[]) {
  const start = worldPoint(s, 0, side * s.depth * 0.5)
  let runs: [number, number][] = [[-s.width * 0.5, s.width * 0.5]]
  for (const o of neighbors) {
    const p = localPoint(o, start.x, start.z)
    const dx = s.cos * o.cos + s.sin * o.sin
    const dz = s.sin * o.cos - s.cos * o.sin
    let left = -s.width * 0.5
    let right = s.width * 0.5
    // Clip the edge in the adjacent slab's length, breadth and slope.
    function inside(center: number, rate: number, half: number) {
      if (Math.abs(rate) < 1e-8) return Math.abs(center) <= half
      const a = (-half - center) / rate
      const b = (half - center) / rate
      left = Math.max(left, Math.min(a, b))
      right = Math.min(right, Math.max(a, b))
      return right > left
    }
    if (!inside(p.x, dx, o.width * 0.5) || !inside(p.z, dz, o.depth * 0.5)) continue
    if (!inside(s.y - o.y - p.x * (o.slope ?? 0), (s.slope ?? 0) - dx * (o.slope ?? 0), 0.29)) continue
    const remaining: [number, number][] = []
    for (const [a, b] of runs) {
      if (a < left) remaining.push([a, Math.min(left, b)])
      if (b > right) remaining.push([Math.max(a, right), b])
    }
    runs = remaining
    if (!runs.length) break
  }
  return runs.filter(([a, b]) => b - a > 0.03)
}

export type ViaductMember = Solid & { stripe?: number }
type Site = { deck: ManilaDeck; road: Skyway }
type Portal = {
  x: number
  z: number
  y: number
  angle: number
  stripe: number
  width: number
  members: ViaductMember[]
}

// A portal bridges the full road at street level. Curving connectors can
// instead sit on a single flared pier in a gap between the lots below.
function support(s: ManilaDeck, u: number, feet: number[], traffic: Site[]): Portal | undefined {
  const { x, z } = worldPoint(s, u, 0)
  const y = s.y + (s.slope ?? 0) * u - s.slab + 0.025
  const angle = s.angle + Math.PI * 0.5
  const stripe = s.stripe
  const single = feet.length === 1
  const h = single ? 1.18 : 1.33
  if (y - h < streetHeight + 2.68 || Math.abs(z - canalZ) < 29 || Math.abs(z - 1558) < 22) return
  const lo = Math.min(-s.depth * 0.44, ...feet) - 0.74
  const hi = Math.max(s.depth * 0.44, ...feet) + 0.74
  const center = worldPoint(s, u, (hi + lo) * 0.5)
  const cap = { ...plot(center.x, center.z, hi - lo, 1.9, angle), y, bottom: y - h, stripe }
  const members: ViaductMember[] = [cap]
  for (const v of feet) {
    const p = worldPoint(s, u, v)
    const leg = {
      ...plot(p.x, p.z, single ? 1.86 : 1.32, single ? 2.08 : 1.72, angle),
      y: cap.bottom,
      bottom: -Infinity,
      stripe,
    }
    if (manilaWaterEdge(p.x, p.z) < quaySetback + 1.5 || inRightOfWay(leg, 0.31)) return
    // Leave headroom above the roofs and clear entrances along the bend.
    if (single && manilaLots.some((b) => lotDistance(b, p.x, p.z) < 2.1)) return
    members.push(leg)
  }
  for (const { deck: other } of traffic) {
    if (other.name === s.name || other.y > s.y + 2) continue
    if (Math.abs(other.x - x) > 40 || Math.abs(other.z - z) > 40) continue
    if (members.some((m) => m !== cap && overlaps(m, other, 0.69))) return
    if (other.y < s.y - 0.1 && other.y > cap.bottom - 2.6 && overlaps(cap, other, 0.55)) return
  }
  return { x, z, y, angle, stripe, width: hi - lo, members }
}

export function buildPortals(traffic: Site[]) {
  const portals: Portal[] = []
  for (const road of skyways) {
    const decks = traffic.filter((p) => p.road === road).map((p) => p.deck)
    if (road.fork) {
      // Keep both merge aprons clear. Search the arc for a foot at street
      // level, including the short cross-head offsets over the side alleys.
      let last = -Infinity
      for (let i = 5; i < decks.length - 5; i++) {
        if (i - last < 4) continue
        for (const v of [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5]) {
          const found = support(decks[i], 0, [v], traffic)
          if (!found) continue
          portals.push(found)
          last = i
          break
        }
      }
      continue
    }
    const start = road.points[0]
    const end = road.points.at(-1)!
    const ns = start.x === end.x
    const street = ns ? manilaAvenues[avenueX.indexOf(start.x)] : manilaStreets[streetZ.indexOf(start.z)]
    const half = street.width * 0.5 + 1.39
    const run = Math.hypot(end.x - start.x, end.z - start.z)
    // Look forward from each preferred station rather than deleting an
    // entire portal when a crossing street would pass through one leg.
    let last = -Infinity
    let deck = 0
    for (let t = 18; t < run - 18; t += 2) {
      if (t - last < 35) continue
      while (
        deck < decks.length - 1 &&
        t > (ns ? road.points[deck + 1].z - start.z : road.points[deck + 1].x - start.x)
      )
        deck++
      const slab = decks[deck]
      const u = t - (ns ? slab.z - start.z : slab.x - start.x)
      const portal = support(slab, u, [-half, half], traffic)
      if (!portal) continue
      portals.push(portal)
      last = t
    }
  }
  return portals
}
