import { smooth } from "../geography.js"
import { projection } from "../paths.js"
import { grid, scenicLanes, type Lane } from "./roads.js"
import type { ScenicRoute } from "./scenic.js"

type Cut = Lane & { y: number; rise: number; shoulder: number }
const cuts = grid<Cut>(24)
for (const l of scenicLanes) {
  const road = l.route as ScenicRoute
  const y = road.points[l.index].y
  const rise = road.points[l.index + 1].y - y
  const shoulder = road.width / 2 + road.walk + 0.56
  cuts.add(l.x + l.dx / 2, l.z + l.dz / 2, Math.abs(l.dx) / 2 + 35, Math.abs(l.dz) / 2 + 35, {
    ...l,
    y,
    rise,
    shoulder,
  })
}

// Cut the road into the mountain only along its own cross section. The
// first few metres are a level verge. Beyond that, a weighted blend of
// the adjacent cuts leaves a continuous saddle between passing lanes.
export function scenicGrade(x: number, z: number, base: number) {
  let sum = 0,
    height = 0,
    amount = 0
  for (const s of cuts.near(x, z)) {
    const t = projection(s, x, z)
    const d2 = (x - s.x - t * s.dx) ** 2 + (z - s.z - t * s.dz) ** 2
    if (d2 >= 35 ** 2) continue
    const y = s.y + t * s.rise
    if (d2 < 0.0001) return y
    const blend = 1 - smooth(s.shoulder, 35, Math.sqrt(d2))
    const w = (blend * s.length) / (d2 * d2)
    height += y * w
    sum += w
    amount = Math.max(amount, blend)
  }
  return sum ? base + (height / sum - base) * amount : base
}

export function scenicClearance(x: number, z: number) {
  let gap = Infinity
  for (const s of cuts.near(x, z)) {
    const t = projection(s, x, z)
    const d = Math.hypot(x - s.x - t * s.dx, z - s.z - t * s.dz) - s.shoulder
    gap = Math.min(d, gap)
  }
  return gap
}
