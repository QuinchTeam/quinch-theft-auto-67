import { worldPoint } from "../plots.js"
import { manilaLots } from "./blocks.js"
import { streetHeight } from "./estero.js"
import { manilaLanes, manilaRoad } from "./roads.js"
import { spans } from "./transit.js"
import { pavementHeight, surveyWalks, type Landing, type WalkSite, type Heights } from "../sidewalks.js"

export { curbHeight, gutter, type WalkSite } from "../sidewalks.js"

function landings() {
  const doors: Landing[] = []
  // Open-fronted shops can meet a walk directly on narrow lots. Keep
  // those thresholds level along a full step outside the door.
  for (const b of manilaLots) {
    if (!b.open && b.use !== "condo") continue
    const p = worldPoint(b, 0, -b.depth / 2 - 1.04)
    const road = manilaRoad(p.x, p.z)
    if (road.route && road.gap < road.route.walk + 0.05)
      doors.push({ ...p, radius: 1.65 })
  }
  for (const s of spans) {
    if (s.kind !== "stairs") continue
    for (const sign of [-1, 1]) {
      const u = (sign * s.width) / 2
      if (Math.abs(s.y + u * (s.slope ?? 0) - streetHeight) > 0.01) continue
      const p = worldPoint(s, u, 0)
      doors.push({ ...p, radius: s.depth / 2 + 0.32 })
    }
  }
  return doors
}
const { sites: walkSites, near } = surveyWalks(manilaLanes, landings())
export { walkSites }

function profile({ a, b }: WalkSite) {
  const levels: Heights = [a.height, b.height, b.height, a.height]
  return { a, b, levels }
}

export function sidewalkHeight(x: number, z: number, feet = streetHeight) {
  if (x >= 0 || z < 500 || feet < streetHeight - 0.3) return -Infinity
  return streetHeight + pavementHeight(x, z, near(x, z), profile)
}
