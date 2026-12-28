import type { Solid } from "../baguio/city.js"
import { grid } from "../baguio/roads.js"
import { trailDistance } from "../geography.js"
import { lotDistance, plot, worldPoint, type Rectangle } from "../plots.js"
import { randomSequence } from "../random.js"
import { elevation, nearby, siteClearance } from "../terrain.js"
import { villageClearance } from "../village.js"
import { fieldAt, isRice, paddies, type Paddy } from "./crops.js"
import { paddyLevel } from "./terraces.js"
import { waysideClearance } from "./laybys.js"
import { ruralRoad } from "./roads.js"
import { farmClearance } from "./villages.js"

export type FarmObject = Rectangle & {
  kind: "salakot" | "shelter" | "rice stack"
  seed: number
  y: number
  angle: number
  steps: number[]
}
export const fieldCorners: FarmObject[] = []
export const adornmentSolids: Solid[] = []
const reserved = grid<FarmObject>(32)

export function adornmentClearance(x: number, z: number) {
  let edge = Infinity
  for (const patch of reserved.near(x, z)) edge = Math.min(edge, lotDistance(patch, x, z))
  return edge
}

function corner(field: Paddy, at: number, kind: FarmObject["kind"], seed: number) {
  const p = field.loop[at]
  const ac = field.loop[at % 6 === 0 ? at + 1 : at - 1]
  const down = field.loop[11 - at]
  const a = Math.atan2(ac.z - p.z, ac.x - p.x)
  const v = Math.atan2(down.z - p.z, down.x - p.x)
  const angle = a + (Math.sin(v - a) > 0 ? 0 : Math.PI)
  const shed = kind === "shelter",
    straw = kind === "rice stack"
  const w = shed ? 5.46 : straw ? 4.22 : 2.37
  const d = shed ? 5.86 : straw ? 3.3 : 1.76
  const pad = w * 0.5 + 1.41 + (seed % 23) * 0.138
  const x = p.x + pad * Math.cos(a) + (pad + 0.65) * Math.cos(v)
  const z = p.z + pad * Math.sin(a) + (pad + 0.65) * Math.sin(v)
  const land = fieldAt(x, z)
  if (land?.field !== field || land.gap < Math.hypot(w, d) / 2 + 0.31) return
  if (ruralRoad(x, z).gap < w / 2 + 7.4 || trailDistance(x, z) < w + 1) return
  if (
    siteClearance(x, z) < w ||
    villageClearance(x, z) < w ||
    farmClearance(x, z) < w + 3 ||
    waysideClearance(x, z) < w + 1
  )
    return
  if (fieldCorners.some((b) => (b.x - x) ** 2 + (b.z - z) ** 2 < 24 ** 2)) return
  const items = nearby(x, z)
  if (items.trees.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < (w + 2.5) ** 2)) return
  if (items.boulders.some((b) => Math.hypot(x - b.x, z - b.z) < b.radius + w * 0.77)) return
  const y = elevation(x, z)
  const water = paddyLevel(x, z)
  if (straw && water !== undefined && water > y - 0.08) return
  const patch: FarmObject = { ...plot(x, z, w, d, angle), kind, y, angle, seed, steps: [] }
  let high = shed && water !== undefined ? Math.max(water, y) : y
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const q = worldPoint(patch, sx * w * 0.49, sz * d * 0.49)
      const h = elevation(q.x, q.z)
      if (Math.abs(h - y) > (shed ? 0.439 : straw ? 0.284 : 0.49)) return
      high = Math.max(high, h)
    }
  if (shed) {
    // Split the approach rise between the three bamboo treads. The hut
    // itself is level on stilts, even where the field follows a contour.
    const q = worldPoint(patch, 0, -2.92)
    const first = elevation(q.x, q.z)
    const rise = (high + 0.217 - first) / 4
    if (rise < 0.012 || rise > 0.241) return
    patch.y = high
    for (let i = 0; i < 3; i++) patch.steps.push(0.217 - (i + 1) * rise)
  }
  return patch
}

// Corner indices correspond to the two ends of the surveyed bunds. Keep
// the middle clear for crop rows, and leave long uninterrupted fields too.
for (const field of paddies) {
  const choose = randomSequence(field.seed ^ 0x41554)
  const rice = isRice(field.crop)
  if (choose() > (field.fallow ? 0.24 : 0.54)) continue
  const value = choose()
  const kind =
    field.crop === "cane" || field.fallow || value < 0.227
      ? "shelter"
      : !rice && value < 0.82
        ? "rice stack"
        : "salakot"
  const order = [0, 5, 6, 11]
  while (order.length) {
    const i = order.splice(Math.floor(choose() * order.length), 1)[0]
    const p = corner(field, i, kind, field.seed)
    if (!p) continue
    fieldCorners.push(p)
    reserved.add(p.x, p.z, 8, 8, p)
    break
  }
}

export const shadeDeck = 0.217,
  shadeEave = 2.73,
  shadeRidge = 1.096
export const shadePosts = [-1, 1].flatMap((s) => [-1, 1].map((v) => ({ x: s * 1.936, z: v * 1.51 })))

export function riceStacks(p: FarmObject) {
  return [
    { x: -0.603, z: -0.148, r: 0.992, h: 2.16 + (p.seed % 7) * 0.086 },
    { x: 0.98, z: 0.37, r: 0.639, h: 1.46 + (p.seed % 5) * 0.079 },
  ]
}

for (const p of fieldCorners) {
  function solid(x: number, z: number, w: number, d: number, bottom: number, top: number, ridge?: number) {
    const c = worldPoint(p, x, z)
    adornmentSolids.push({
      ...plot(c.x, c.z, w, d, p.angle),
      bottom: p.y + bottom,
      y: p.y + top,
      ridge,
      climb: p.kind === "shelter" && !!ridge,
      climbBase: p.y - 0.5,
    })
  }
  if (p.kind === "salakot") {
    solid(0, 0, 0.37, 0.35, -0.31, 2.18)
  } else if (p.kind === "rice stack") {
    for (const pile of riceStacks(p))
      solid(pile.x, pile.z, pile.r * 1.61, pile.r * 1.61, -0.39, pile.h * 0.86)
  } else {
    solid(0, 0, 4.31, 3.47, -0.19, shadeDeck)
    for (const [j, y] of p.steps.entries()) solid(0, -1.92 - j * 0.37, 1.89, 0.37, y - 0.17, y)
    for (const post of shadePosts) solid(post.x, post.z, 0.216, 0.216, -0.19, shadeEave)
    solid(0, 1.067, 3.47, 0.602, shadeDeck, shadeDeck + 0.47)
    solid(0, 0, 5.17, 4.36, shadeEave - 0.146, shadeEave, shadeRidge)
  }
}
