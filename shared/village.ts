import { ARCH, bank, inland, trailDistance } from "./geography.js"
import { projection, type Segment } from "./paths.js"
import { randomSequence } from "./random.js"
import {
  harbor,
  hasSidewalk,
  northWest,
  roads,
  roadside,
  southEast,
  type Road,
  type Site,
} from "./streets.js"

import { court, places, publicGround } from "./places.js"
import { localPoint, lotDistance, overlaps, worldPoint, type Rectangle } from "./plots.js"
import { families, frontage, type Household, type Kind, type Form } from "./households.js"
import { addresses } from "./addresses.js"

export { court, northWest, southEast, localPoint, lotDistance, overlaps, worldPoint, type Rectangle }
export const walkWidth = 1.45

export type Lot = Rectangle & {
  household: Household
  form: Form
  veranda: boolean
  kind: Kind
  id: number
  angle: number
  door: Site
  entry: Site
  road: number
  seed: number
  river: boolean
  stilt: boolean
  yard: number
  fence: "wall" | "scrap" | "none"
  storeys: number
  floor: number
  rise: number
  eaves: number
  terrace: number
  recess: number
  wing: number
}
export const lots: Lot[] = []
type Block = { roads: Road[]; reservations: Rectangle[]; lots: Lot[]; bays: Rectangle[] }
const blocks = new Map<number, Block>()
const empty: Block = { roads: [], reservations: [], lots: [], bays: [] }
const cell = (v: number) => Math.floor(v / 28)
const key = (i: number, j: number) => i + j * 128
function index(a: Site, b: Site, margin: number, insert: (block: Block) => void) {
  for (let i = cell(Math.min(a.x, b.x) - margin); i <= cell(Math.max(a.x, b.x) + margin); i++) {
    for (let j = cell(Math.min(a.z, b.z) - margin); j <= cell(Math.max(a.z, b.z) + margin); j++) {
      const k = key(i, j)
      if (!blocks.has(k)) blocks.set(k, { roads: [], reservations: [], lots: [], bays: [] })
      insert(blocks.get(k)!)
    }
  }
}
function blockAt(x: number, z: number) {
  return blocks.get(key(cell(x), cell(z))) ?? empty
}
export function nearbyLots(x: number, z: number) {
  return blockAt(x, z).lots
}
export function parkedAt(x: number, z: number) {
  return blockAt(x, z).bays.some((b) => lotDistance(b, x, z) < 0.09)
}
for (const s of roads) index(s, { x: s.x + s.dx, z: s.z + s.dz }, 20, (b) => b.roads.push(s))

function edge(s: Segment, x: number, z: number) {
  const t = projection(s, x, z)
  return Math.hypot(x - s.x - t * s.dx, z - s.z - t * s.dz)
}
const strips = roads.map((s) => {
  const length = Math.sqrt(s.length2)
  return {
    x: s.x + s.dx / 2,
    z: s.z + s.dz / 2,
    width: length + s.width,
    depth: s.width,
    cos: s.dx / length,
    sin: s.dz / length,
  }
})
export function nearestRoad(x: number, z: number, within: number) {
  let best: Road | undefined
  for (const road of blockAt(x, z).roads) {
    const distance = edge(road, x, z)
    if (distance < within) {
      within = distance
      best = road
    }
  }
  return best
}

export function streetDistance(x: number, z: number) {
  let gap = Infinity
  for (const s of blockAt(x, z).roads) gap = Math.min(gap, edge(s, x, z) - s.width / 2)
  return gap
}

function available(plot: Rectangle, road: Road, river: boolean) {
  const { x, z } = plot,
    block = blockAt(x, z)
  if (
    Math.hypot(x - ARCH.x, z - ARCH.z) < 38 ||
    Math.hypot(x - harbor.x, z - harbor.z) < 22 ||
    overlaps(plot, court, 1)
  )
    return false
  if (block.roads.some((s) => s !== road && overlaps(plot, strips[s.id], s.sidewalk ? 1.24 : 0.47)))
    return false
  if (block.reservations.some((r) => overlaps(plot, r, river ? 0 : 0.26))) return false
  const radius = Math.hypot(plot.width, plot.depth) / 2
  if (trailDistance(x, z) < radius + 0.65) return false
  for (const u of [-0.5, 0.5])
    for (const v of [-0.5, 0.5]) {
      const p = worldPoint(plot, u * plot.width, v * plot.depth)
      if (inland(p.x, p.z) < 5.4 || bank(p.x, p.z) < (river ? -2.5 : 2.2)) return false
    }
  return true
}

const byStreet = new Map<string, Road[]>()
for (const road of roads) {
  if (!byStreet.has(road.name)) byStreet.set(road.name, [])
  byStreet.get(road.name)!.push(road)
}

type Parcel = { width: number; depth: number; yard: number }
function build(
  s: Road,
  side: number,
  at: number,
  household: Household,
  parcel: Parcel,
  surveyed = false,
  veranda = false,
) {
  const length = Math.sqrt(s.length2)
  const cos = (-side * s.dx) / length,
    sin = (-side * s.dz) / length
  const { width, depth, yard } = parcel
  const setback = s.width / 2 + (hasSidewalk(s, side) ? 1.55 : 0) + yard
  const center = roadside(s, at, side * (setback + depth / 2))
  const river = bank(center.x, center.z) < 32
  const plot = {
    ...roadside(s, at, side * (setback + (depth - yard) / 2)),
    cos,
    sin,
    width,
    depth: depth + yard,
  }
  if (!surveyed && (!available(plot, s, river) || plot.z > -564)) return false
  const plan = families[household]
  const form = veranda ? "stone" : plan.form
  const storeys = veranda ? 2 : river ? Math.min(plan.floors, 3) : plan.floors
  const floor = veranda ? 4 : form === "stone" ? 4.5 : form === "deco" ? 4.35 : river ? 3.85 : 4.08
  const terrace = form === "terraced" ? Math.min(depth * 0.34, 3.2) : 0
  const recess = terrace && width > 6.7 ? Math.min(width * 0.27, 2.3) : 0
  const rise =
    plan.kind === "chapel"
      ? 3.6
      : form === "gable"
        ? Math.min(width * 0.28, 2.8)
        : form === "stone"
          ? Math.min(depth * 0.22, 2.33)
          : form === "cottage"
            ? 1.74
            : form === "shed"
              ? 1.08
              : form === "bamboo"
                ? 1.53
                : 0
  // Wear, curtains and the things on the line stay with the address through edits elsewhere.
  const seed =
    (Math.imul(Math.round(center.x * 100), 49157) ^ Math.imul(Math.round(center.z * 100), 83492791)) >>> 0
  const lot: Lot = {
    ...center,
    width,
    depth,
    yard,
    cos,
    sin,
    angle: Math.atan2(sin, cos),
    id: lots.length,
    road: s.id,
    seed,
    form,
    household,
    veranda,
    kind: plan.kind,
    door: roadside(s, at, side * setback),
    entry: roadside(s, at, 0),
    river,
    stilt: bank(center.x, center.z) < 8,
    fence: veranda || river ? "none" : plan.gate,
    storeys,
    floor,
    terrace,
    recess,
    rise,
    wing: side,
    eaves: storeys * floor + 0.32,
  }
  lots.push(lot)
  index(center, center, 25, (b) => {
    b.reservations.push(plot)
    b.lots.push(lot)
  })
  return true
}

// The two ends of the processional axis and the last cinema are fixed, not
// interchangeable lots. The gaps between the two veranda blocks stay open below.
function landmark(name: string, segment: number, side: number, distance: number, family: Household) {
  build(byStreet.get(name)![segment], side, distance, family, families[family], true)
}
landmark("Kampana", 1, 1, 31, "chapel")
landmark("Rizal", 4, -1, 11, "cinema")
landmark("Sampaguita", 0, -1, 10, "florist")
landmark("Hilot", 1, 1, 15, "hilot")
landmark("Pantalan", 5, -1, 18, "inn")
const arcade: Household[] = ["choir", "tailor", "retiree", "cafe", "captain", "glaze", "portrait", "class"]
for (const [i, family] of arcade.entries()) {
  const s = byStreet.get("Azotea")![i < 4 ? 2 : 3]
  const x = places.veranda.x + (i < 4 ? -33.4 : 7.6) + (i % 4) * 8.6
  build(s, -1, x - s.x, family, { width: 8.6, depth: 10, yard: 7.7 }, true, true)
}

for (const r of publicGround) {
  index(r, r, Math.max(r.width, r.depth) / 2 + 22, (b) => b.reservations.push(r))
}
// Leave the curb, the carriageway and the approach to each gate clear.
export const parking: (Rectangle & { road: number })[] = []
for (const s of roads) {
  if (s.type !== "avenue") continue
  const length = Math.sqrt(s.length2)
  for (const side of [-1, 1]) {
    const offset = side * (s.width / 2 + (hasSidewalk(s, side) ? 1.55 : 0) + 1.72)
    for (let d = 6; d < length - 6; d += 2.8) {
      const p = roadside(s, d, offset)
      if (parking.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 109)) continue
      const bay = {
        ...p,
        width: 6.68,
        depth: 2.44,
        cos: (side * s.dx) / length,
        sin: (side * s.dz) / length,
        road: s.id,
      }
      if (!available(bay, s, false)) continue
      parking.push(bay)
      index(p, p, 18, (b) => {
        b.reservations.push(bay)
        b.bays.push(bay)
      })
      break
    }
  }
}

// Read each curb in order, stopping at each bend to keep the front walks straight.
for (const [name, line] of [...byStreet].sort((a, b) => b[1][0].width - a[1][0].width)) {
  const people = addresses[name]
  if (!people) continue
  for (const [i, side] of [1, -1].entries()) {
    const curb = people[i]
    let next = 0
    const rhythm = frontage[line[0].area]
    for (const road of line) {
      const length = Math.sqrt(road.length2)
      let cursor = 0.4
      while (next < curb.length) {
        const family = curb[next]
        const plan = families[family]
        const width = plan.width * rhythm.width
        if (cursor + width > length) break
        const parcel = { width, depth: plan.depth * rhythm.depth, yard: plan.yard }
        if (build(road, side, cursor + width / 2, family, parcel)) {
          next++
          cursor += width + rhythm.gap
        } else cursor += 0.6
      }
    }
  }
}
// Connect the centre of each front door to the nearest lane on that side.
export const walks = [
  ...lots.map((lot) => [lot.door, lot.entry]),
  [court, { x: -64, z: -858 }],
  [
    { x: -155, z: -775 },
    { x: -133, z: -770 },
    { x: -121, z: -766 },
    { x: -112, z: -770 },
    { x: -95, z: -774 },
  ],
]

// The upper floor can step back on two sides, leaving a walkable L-shaped terrace.
export function upperFloor(lot: Lot) {
  return {
    x: (lot.wing * lot.recess) / 2,
    z: lot.terrace / 2,
    width: lot.width - lot.recess,
    depth: lot.depth - lot.terrace,
  }
}

export function landing(lot: Lot) {
  const depth = 2.16 + (lot.seed % 10) * 0.113
  const width = lot.width * (0.69 + (lot.seed % 5) * 0.054)
  return { ...worldPoint(lot, 0, (lot.depth + depth) / 2), depth, width, cos: lot.cos, sin: lot.sin }
}

export const leanTo = (lot: Lot) => lot.form === "shed"
export function hipRun(lot: Lot, zone = upperFloor(lot)) {
  if (lot.river || lot.kind === "chapel" || (lot.form !== "stone" && lot.form !== "cottage")) return 0
  return Math.min(zone.width * 0.32, zone.depth * 0.41)
}

// Climbing and the renderer use identical balcony edges, independent of mesh detail.
export function gallery(lot: Lot, level: number) {
  if (
    !level ||
    lot.kind === "chapel" ||
    lot.kind === "cinema" ||
    lot.form === "stone" ||
    lot.form === "gable" ||
    lot.form === "deco" ||
    (lot.terrace && level === lot.storeys - 1)
  )
    return
  if (lot.form === "tenement") return { center: 0, span: lot.width, depth: 1.29 }
  if (lot.river ? (lot.seed + level) % 3 !== 0 : (lot.seed + level) % 4 === 0) return
  const r = randomSequence(lot.seed + 313 * level)
  const span = lot.width * (0.48 + 0.33 * r())
  return { center: (r() - 0.5) * (lot.width - span) * 0.94, span, depth: 1.13 + r() * 0.39 }
}

// Roof height above the centre of the foundation, shared by shots and camera.
export function roofHeight(lot: Lot, x: number, z: number) {
  const p = localPoint(lot, x, z),
    upper = upperFloor(lot)
  if (lot.terrace && (p.z < upper.z - upper.depth / 2 || Math.abs(p.x - upper.x) > upper.width / 2))
    return lot.eaves - lot.floor
  if (lot.form === "gable") return lot.eaves + lot.rise * Math.max(0, 1 - (2 * Math.abs(p.x)) / lot.width)
  const t = (p.z - upper.z) / upper.depth
  const hip = hipRun(lot, upper)
  const end = hip ? (upper.width / 2 - Math.abs(p.x - upper.x)) / hip : 1
  const slope = leanTo(lot) ? Math.min(1, 0.5 + t) : Math.min(end, 1 - 2 * Math.abs(t))
  return lot.eaves + lot.rise * Math.max(0, slope)
}

export function villageClearance(x: number, z: number) {
  const block = blockAt(x, z)
  if (block === empty) return Infinity
  let clearance = Math.min(streetDistance(x, z) - 1.65, lotDistance(court, x, z) - 1)
  for (const r of block.reservations) clearance = Math.min(clearance, lotDistance(r, x, z))
  return clearance
}
