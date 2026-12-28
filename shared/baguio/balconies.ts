import { worldPoint, plot } from "../plots.js"
import { elevation } from "../terrain.js"
import type { Property, Solid } from "./city.js"
import type { HillsideHome } from "./homes.js"

type House = Property | HillsideHome
type Section = { x: number; z: number; w: number; d: number; y: number; h: number }
export const railHeight = 1.04
export const deckThickness = 0.21

// Relative to the front door, positive x runs along the facade. A flight
// climbs beside the balcony to a full landing. At the opposite end the deck
// widens into a sitting terrace. The middle stays open from street to door.
function survey(b: House) {
  const cottage = "seed" in b
  const seed = cottage ? b.seed : b.name.charCodeAt(0) + b.name.length
  // Canopy has an old pine immediately beside the right-hand landing.
  const side = seed % 2 && b.name !== "Canopy" ? 1 : -1
  const level = cottage ? 3.58 : 5.34
  const half = b.width / 2 - (cottage ? 0.39 : 0.87)
  const depth = (cottage ? 1.98 : 2.28) + (seed % 3) * 0.09
  const lane = cottage ? 1.32 : 1.56
  const landing = cottage ? 1.42 : 1.74
  const terrace = Math.min(half - 1.02, cottage ? 4.32 : 7.5)
  const start = 0.76
  const end = Math.min(half - landing, cottage ? 5.78 : 8.72)
  const run = end - start
  const stairZ = -depth - lane / 2
  const foot = worldPoint(b, side * start, stairZ - b.depth / 2)
  const bottom = elevation(foot.x, foot.z) - b.y + 0.02
  const rise = level - bottom
  const stair = { x: side * (start + run / 2), z: stairZ, run, bottom, rise, count: Math.ceil(rise / 0.193) }
  const slabs: Section[] = []
  const rails: Section[] = []
  function deck(x: number, z: number, w: number, d: number) {
    slabs.push({ x: side * x, z, w, d, y: level - deckThickness, h: deckThickness })
  }
  function rail(x: number, z: number, w: number, d: number) {
    rails.push({ x: side * x, z, w, d, y: level, h: railHeight })
  }
  deck(0, -depth / 2, half * 2, depth)
  deck(-half + terrace / 2, stairZ, terrace, lane)
  deck(end + landing / 2, stairZ, landing, lane)
  const edge = -depth - lane + 0.06
  rail(-half + 0.06, -(depth + lane) / 2, 0.12, depth + lane)
  rail(-half + terrace / 2, edge, terrace, 0.12)
  rail(-half + terrace - 0.06, stairZ, 0.12, lane)
  rail((-half + terrace + end) / 2, -depth + 0.06, half - terrace + end, 0.12)
  rail(end + landing / 2, edge, landing, 0.12)
  rail(end + landing - 0.06, stairZ, 0.12, lane)
  if (end + landing < half - 0.01) {
    const width = half - end - landing
    rail(half - width / 2, -depth + 0.06, width, 0.12)
  }
  rail(half - 0.06, -depth / 2, 0.12, depth)
  return { seed, side, level, half, depth, lane, landing, terrace, start, end, stair, slabs, rails }
}

export type Balcony = ReturnType<typeof survey>
const plans = new WeakMap<House, Balcony>()
export function balcony(b: House) {
  let plan = plans.get(b)
  if (!plan) {
    plan = survey(b)
    plans.set(b, plan)
  }
  return plan
}

export function balconySolids(b: House, solids: Solid[]) {
  const { stair, slabs, rails, side, lane } = balcony(b)
  const point = (x: number, z: number) => worldPoint(b, x, z - b.depth / 2)
  for (const s of [...slabs, ...rails]) {
    const p = point(s.x, s.z)
    const deck = slabs.includes(s)
    solids.push({
      ...plot(p.x, p.z, s.w + 0.002, s.d + 0.002, b.angle),
      bottom: b.y + s.y,
      y: b.y + s.y + s.h,
      climb: deck,
      climbBase: deck ? -Infinity : undefined,
    })
  }
  // A continuous slope tracks the tread noses while leaving a passable
  // space beneath the upper flight. The two handrails follow that same slope.
  for (const s of [-1, 0, 1]) {
    const p = point(stair.x, stair.z + s * (lane / 2 - 0.055))
    const h = s ? railHeight : 0
    solids.push({
      ...plot(p.x, p.z, stair.run + 0.002, s ? 0.11 : lane, b.angle),
      bottom: b.y + stair.bottom - deckThickness,
      y: b.y + stair.bottom + stair.rise / 2 + h,
      slope: (side * stair.rise) / stair.run,
      slab: deckThickness + h,
    })
  }
}
