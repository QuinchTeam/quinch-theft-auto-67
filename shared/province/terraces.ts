import { fieldEdge, smooth, TOWER, trailDistance } from "../geography.js"
import { dryFieldHeight, fieldAt, fieldRoadMargin, isRice, paddies, type Paddy } from "./crops.js"
import { waysideClearance } from "./laybys.js"
import { ruralRoad } from "./roads.js"
import { farmClearance } from "./villages.js"
import { watercourse } from "./water.js"

// Survey the original contours only once. Sharing the same datum across
// adjoining holdings keeps the terraces aligned on either side of a bund.
const spacing = 12
export const terraceRise = 1.9
const west = -1608, south = -924, stride = 144
let levels: Float32Array | undefined
const levelBeds = new Map<Paddy, number>()

// Levels in a stepped holding are multiples of terraceRise. A single
// flat basin instead has its own surveyed waterline.
export function paddyDatum(field: Paddy) {
  return levelBeds.get(field) ?? 0
}

export function surveyPaddies(ground: (x: number, z: number) => number) {
  const table = new Float32Array(stride * 138).fill(NaN)
  levelBeds.clear()
  for (const f of paddies) {
    if (!isRice(f.crop)) continue
    const firstX = Math.floor((f.x - f.radius - west) / spacing) - 1
    const firstZ = Math.floor((f.z - f.radius - south) / spacing) - 1
    const lastX = Math.ceil((f.x + f.radius - west) / spacing) + 1
    const lastZ = Math.ceil((f.z + f.radius - south) / spacing) + 1
    for (let j = firstZ; j <= lastZ; j++)
      for (let i = firstX; i <= lastX; i++) {
        const k = i + j * stride
        if (Number.isNaN(table[k])) table[k] = ground(west + i * spacing, south + j * spacing)
      }
    // On the plain a single cut can level the entire holding. Across
    // steeper contours several independent pools share its perimeter.
    const samples = f.loop.map((p) => contour(table, p.x, p.z).land)
    samples.push(contour(table, f.x, f.z).land)
    const min = Math.min(...samples), max = Math.max(...samples)
    if (max - min <= 3.85) levelBeds.set(f, Math.round((min + max) * 2) / 4)
  }
  levels = table
}

// A quadratic spline filters small bumps before the cut. Its horizontal
// derivatives convert height above a contour to metres across its riser.
function contour(table: Float32Array, x: number, z: number) {
  const u = (x - west) / spacing, v = (z - south) / spacing
  const i = Math.round(u), j = Math.round(v)
  const dx = u - i, dz = v - j
  const left = 0.5 * (0.5 - dx) ** 2, right = 0.5 * (0.5 + dx) ** 2
  const southWeight = 0.5 * (0.5 - dz) ** 2, north = 0.5 * (0.5 + dz) ** 2
  let land = 0, gx = 0, gz = 0
  for (let row = -1; row <= 1; row++) {
    const k = i + (j + row) * stride
    const a = table[k - 1], b = table[k], c = table[k + 1]
    const weight = row < 0 ? southWeight : row > 0 ? north : 1 - north - southWeight
    const h = left * a + (1 - left - right) * b + right * c
    land += weight * h
    gx += weight * ((dx - 0.5) * a - 2 * dx * b + (dx + 0.5) * c)
    gz += (row < 0 ? dz - 0.5 : row > 0 ? dz + 0.5 : -2 * dz) * h
  }
  const low = Math.floor(land / terraceRise) * terraceRise
  const slope = Math.min(0.38, Math.max(0.025, Math.hypot(gx, gz) / spacing))
  return { land, low, across: (land - low - terraceRise / 2) / slope }
}

// Keep roads, drives, foot trails and rest stops on their engineered grades.
// Each intrusion has its own small embankment sealing off the flooded bed.
function margin(x: number, z: number, gap: number) {
  return Math.min(
    gap,
    ruralRoad(x, z).gap - fieldRoadMargin,
    farmClearance(x, z) - 1.2,
    waysideClearance(x, z) - 1.2,
    (watercourse(x, z)?.edge ?? Infinity) - 8,
    trailDistance(x, z) - 1.8,
    Math.hypot(x - TOWER.x, z - TOWER.z) - 9,
    fieldEdge(x, z) - 1,
  )
}

type Plot = { field: Paddy; gap: number }

export function terraceAt(x: number, z: number, plot: Plot | undefined = fieldAt(x, z)) {
  if (!levels || !plot || !isRice(plot.field.crop)) return
  const gap = margin(x, z, plot.gap)
  if (gap <= 0) return
  const plain = levelBeds.get(plot.field)
  const { low, across } = plain === undefined ? contour(levels, x, z) : { low: plain, across: -4 }
  // Water stops inside the earthen lip. A deeper irrigation furrow follows
  // the foot of each riser and turns around the perimeter of the parcel.
  const level = across > 0.66 ? low + terraceRise : low
  const wall = smooth(-1.04, 0.77, across)
  const bank = Math.max(
    1 - smooth(1.56, 2.77, gap),
    smooth(-0.7, 0.58, across) * (1 - smooth(0.83, 1.86, across)),
  )
  const ditch = Math.min(Math.abs(gap - 3.27), Math.abs(across + 1.57))
  const furrow = 1 - smooth(0.25, 0.76, ditch)
  const mud = low + terraceRise * wall + 0.46 * bank - 0.12 - furrow * 0.135
  return { gap, across, level, mud, furrow, field: plot.field }
}

export function paddyGrade(x: number, z: number, ground: number) {
  if (!levels) return ground
  const plot = fieldAt(x, z)
  if (!plot) return ground
  if (!isRice(plot.field.crop)) return ground + dryFieldHeight(margin(x, z, plot.gap))
  const cut = terraceAt(x, z, plot)
  return cut ? ground + (cut.mud - ground) * smooth(0, 1.53, cut.gap) : ground
}

export function paddyLevel(x: number, z: number) {
  const cut = terraceAt(x, z)
  return cut && cut.gap >= 1.53 ? cut.level : undefined
}
