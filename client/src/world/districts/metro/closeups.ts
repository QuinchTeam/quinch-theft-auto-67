import { lotDistance } from "../../../../../shared/plots.js"
import type { Lot } from "../../../../../shared/metro/blocks.js"
import { branchAt } from "../../../../../shared/metro/chains.js"
import { Geometry } from "../../../rendering/geometry.js"
import { shopCloseup } from "./branches.js"
import { galleryCloseup } from "./galleries.js"
import { towerCloseup } from "./towers.js"
import { place } from "./transport.js"

// Extra geometry moves up with the visitor. The base tile still carries the
// entire silhouette, slabs and all traversable structures at street distance.
export function closeGeometry(b: Lot, center: number) {
  const g = new Geometry()
  const low = center - 12
  const high = center + 14
  if (high < 0 || low > b.height + 7) return g
  place(g, b.x, b.y, b.z, b.angle, (f) => {
    if (b.use === "condo") galleryCloseup(f.g, b, low, high)
    else {
      towerCloseup(f.g, b, low, high)
      const site = branchAt(b)
      if (site && low < 5 && high > 0) shopCloseup(f.g, site)
    }
  })
  return g
}

type Closeup = {
  lot: Lot
  center: number
  distance: number
  mesh?: { dispose(): void }
}

// The 8 m bands overlap vertically. Retain a little beyond the nearest
// band so a player on a landing does not rebuild a floor every step.
export function closeups(software: boolean) {
  const active = new Map<Lot, Closeup>()
  const radius = software ? 16 : 32
  let pending: Closeup[] = []
  return {
    survey(x: number, z: number, y: number, lots: Lot[][]) {
      const keep = new Set<Lot>()
      pending = []
      for (const group of lots)
        for (const b of group) {
          const old = active.get(b)
          const height = y - b.y
          const distance = Math.hypot(
            Math.max(0, lotDistance(b, x, z)),
            Math.max(0, -height, height - b.height - 4),
          )
          if (distance > radius + (old ? 6 : 0)) continue
          keep.add(b)
          if (old && Math.abs(old.center - height) < 7) continue
          pending.push({ lot: b, center: Math.round(height / 8) * 8, distance })
        }
      for (const [b, item] of active) {
        if (keep.has(b)) continue
        item.mesh?.dispose()
        active.delete(b)
      }
      pending.sort((a, b) => b.distance - a.distance)
    },
    draw(end: number, jump: boolean, build: (b: Lot, center: number) => Closeup["mesh"]) {
      while (pending.length) {
        const item = pending[pending.length - 1]
        if (performance.now() > end && (!jump || item.distance > 7)) break
        pending.pop()
        const old = active.get(item.lot)
        item.mesh = build(item.lot, item.center)
        old?.mesh?.dispose()
        active.set(item.lot, item)
      }
    },
  }
}
