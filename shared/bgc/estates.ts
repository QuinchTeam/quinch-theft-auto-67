import type { Solid } from "../baguio/city.js"
import { localPoint, plot, worldPoint, type Rectangle } from "../plots.js"
import { skyline } from "./roads.js"
import { garden } from "./gardens.js"
import { villa, type Block } from "./villas.js"

export const estates = skyline.sites.map((p) => {
  const home = villa(p)
  return { ...home, ...garden(home) }
})
export type Estate = (typeof estates)[number]
export const estateShadows: (Rectangle & { height: number })[] = []
export const estateParking: { x: number; z: number; yaw: number }[] = []
export const estateSolids: Solid[] = []

for (const b of estates) {
  const { p, stair } = b
  function footprint(a: Block) {
    const { x, z } = worldPoint(p, a.x, a.z)
    return plot(x, z, a.w, a.d, p.angle)
  }
  function body(a: Block) {
    estateSolids.push({
      ...footprint(a),
      y: p.y + a.y + a.h,
      bottom: p.y + a.y - 0.03,
      climb: a === b.deck,
      climbBase: a === b.deck ? p.y : undefined,
    })
  }
  for (const a of [
    b.core,
    b.utility,
    b.floor,
    ...b.columns,
    ...b.porch,
    b.screen,
    b.deck,
    b.landing,
    ...b.roof,
    b.car,
    b.sitting,
    b.table,
    ...b.rails,
    b.marker,
    ...b.gate,
    ...b.walls,
    b.parasol,
    ...b.loungers,
  ])
    body(a)
  for (const a of [b.core, b.utility, ...b.roof, b.car])
    estateShadows.push({ ...footprint(a), height: a.y + a.h })
  for (const a of b.caps) {
    const low = p.y + a.y - (Math.abs(a.slope) * a.w) / 2
    estateSolids.push({
      ...footprint(a),
      y: p.y + a.y + a.h,
      bottom: low,
      slope: a.slope,
      slab: a.h,
      climb: true,
      climbBase: p.y + b.level,
    })
  }
  if (p.pool) {
    const pool = p.pool
    // The edge ring is low enough to step out without jumping. Leave the
    // centre unfilled so movement continues to follow the sloping basin bed.
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI) / 14
      const r = pool.rx + 0.21
      const edge = plot(pool.x + Math.sin(a) * r, pool.z + Math.cos(a) * r, r * 0.232, 0.48, -a)
      estateSolids.push({ ...edge, y: p.y + 0.318, bottom: p.y - 0.022, climb: false })
    }
  }
  for (const tree of b.trees) {
    body({ ...tree, h: tree.h * 0.77 })
    estateShadows.push({
      ...footprint(tree),
      width: tree.spread * 1.41,
      depth: tree.spread * 1.41,
      height: tree.h * 0.84,
    })
  }
  // Movement follows a smooth slope through the centres of the treads.
  // The slab underside rises with it, preserving the passage beneath.
  const stairCenter = worldPoint(p, stair.x, stair.z)
  estateSolids.push({
    ...plot(stairCenter.x, stairCenter.z, stair.d, stair.w, p.angle + Math.PI / 2),
    y: p.y + stair.h / 2,
    bottom: p.y - 0.22,
    slope: stair.h / stair.d,
    slab: 0.22,
    climb: false,
  })
  if (b.guest) {
    const bay = worldPoint(p, p.garage, -p.depth / 2 + 3.86)
    estateParking.push({ ...bay, yaw: Math.PI - p.angle })
  }
}

export function estateDriveway(x: number, z: number) {
  if (x < 900 || x > 1690 || z < 490 || z > 850) return false
  for (const p of skyline.nearby.near(x, z)) {
    const q = localPoint(p, x, z)
    const lane = estates[p.id].driveway
    if (Math.abs(q.x - lane.x) <= lane.w / 2 && Math.abs(q.z - lane.z) <= lane.d / 2) return true
  }
  return false
}

export function estatePaving(x: number, z: number) {
  if (x < 900 || x > 1690 || z < 490 || z > 850) return false
  if ((x - skyline.turning.x) ** 2 + (z - skyline.turning.z) ** 2 < 11.5 ** 2) return true
  for (const p of skyline.nearby.near(x, z)) {
    const q = localPoint(p, x, z)
    for (const a of estates[p.id].paving) {
      if (Math.abs(q.x - a.x) < a.w / 2 + 0.14 && Math.abs(q.z - a.z) < a.d / 2 + 0.14) return true
    }
  }
  return false
}
