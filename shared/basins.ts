import { landmarks } from "./baguio/grade.js"
import { baleteRootHeight } from "./balete.js"
import { cityY, highStreet, skyline } from "./bgc/roads.js"
import { grandPool } from "./bgc/condo.js"
import { smooth } from "./geography.js"
import { places } from "./places.js"
import { resortPools } from "./palawan/survey.js"

// Use the same surveyed ground and interior dimensions for drawing, wading,
// impact effects, buoyancy and collision. A fountain's raised bowls sit above
// its playable basin and must never lift someone standing under a spillway.
export interface Basin {
  x: number
  z: number
  rx: number
  rz: number
  level: number
  bed: number
  shape: "ellipse" | "rectangle"
}

function basin(
  origin: { x: number; y: number; z: number },
  dx: number,
  dz: number,
  rx: number,
  rz: number,
  level: number,
  bed: number,
  shape: Basin["shape"] = "ellipse",
): Basin {
  return { x: origin.x + dx, z: origin.z + dz, rx, rz, level: origin.y + level, bed: origin.y + bed, shape }
}

export const basins = {
  amihan: resortPools[0],
  habagat: resortPools[1],
  roses: basin(landmarks.roses, 0, 0, 9.4, 9.4, 0.67, 0.49),
  wright: basin(landmarks.wright, 0, 0, 37.9, 4.9, 0.68, 0.43, "rectangle"),
  plaza: basin(places.plaza, -14, 11, 2.66, 2.66, 0.822, 0.63),
  spring: basin(places.spring, 1, -3, 8.36, 6.15, 0.066, -0.58),
  highStreet: basin({ x: 1172, y: cityY, z: highStreet }, 0, 0, 6.43, 6.43, 0.097, 0),
}
export type BasinId = keyof typeof basins

export const upperBowls = {
  roses: [
    basin(landmarks.roses, 0, 0, 3.34, 3.34, 3.39, 3.18),
    basin(landmarks.roses, 0, 0, 1.51, 1.51, 5.14, 4.97),
  ],
  plaza: [basin(places.plaza, -14, 11, 1.36, 1.36, 2.7, 2.53)],
}

export const dyeFrames = Array.from({ length: 8 }, (_, j) => {
  const z = (j - 3.5) * 3.3
  const x = 0.956 - (z * 11) / 35
  // Keep the first vat west of the fork into Sinulid.
  const side = j !== 0 && j % 2 === 0 ? 1 : -1
  return { x, z, side, vat: x + side * 3.133 }
})
export const dyePools = dyeFrames.map(({ vat, z }) => basin(places.dyers, vat, z, 0.825, 0.825, 1.11, 1))

function inside(pool: Basin, x: number, z: number) {
  const u = Math.abs(x - pool.x)
  if (u > pool.rx) return false
  const v = Math.abs(z - pool.z)
  return v <= pool.rz && (pool.shape === "rectangle" || (u / pool.rx) ** 2 + (v / pool.rz) ** 2 <= 1)
}

const footprints = Object.values(basins)
export const raisedPools = Object.values(upperBowls)
  .flat()
  .sort((a, b) => b.level - a.level)

export function basinAt(x: number, z: number, height = -Infinity) {
  // The pool sits on solid podium with no room or walkable route beneath it.
  if (inside(grandPool, x, z)) return grandPool
  if (x > 900 && x < 1690 && z > 510 && z < 846) {
    for (const site of skyline.nearby.near(x, z)) {
      if (site.pool && inside(site.pool, x, z)) return site.pool
    }
  }
  if (Math.abs(x - places.dyers.x) < 10 && Math.abs(z - places.dyers.z) < 14) {
    for (const pool of dyePools) if (inside(pool, x, z)) return pool
  }
  for (const pool of footprints) {
    if (!inside(pool, x, z)) continue
    if (height > pool.level) {
      // A downhill arrow may land just below a shallow bowl's bed in one sample.
      for (const raised of raisedPools) if (height >= raised.bed - 0.07 && inside(raised, x, z)) return raised
    }
    return pool
  }
}

export const steppingStones = Array.from({ length: 8 }, (_, i) => ({
  x: basins.spring.x - 4 + i * 1.14,
  y: basins.spring.level + 0.032,
  z: basins.spring.z - 0.81 + Math.sin(i * 0.91) * 0.73,
  rx: 0.73,
  ry: 0.134,
  rz: 0.532,
}))

export const springRocks = Array.from({ length: 38 }, (_, i) => {
  const a = (2 * Math.PI * i) / 38
  const r = 1 + 0.042 * Math.sin(i * 2.42)
  return {
    x: basins.spring.x + Math.sin(a) * 8.242 * r,
    y: places.spring.y + 0.037,
    z: basins.spring.z + Math.cos(a) * 6.18 * r,
    rx: 0.947,
    ry: 0.174 + 0.16 * Math.sin(a * 3),
    rz: 0.79,
  }
})
const stones = [...steppingStones, ...springRocks]

export function springRockHeight(x: number, z: number) {
  if (Math.abs(x - basins.spring.x) > 10 || Math.abs(z - basins.spring.z) > 8) return -Infinity
  let y = -Infinity
  for (const stone of stones) {
    const dx = x - stone.x,
      dz = z - stone.z
    if (Math.abs(dx) > stone.rx || Math.abs(dz) > stone.rz) continue
    const d = (dx / stone.rx) ** 2 + (dz / stone.rz) ** 2
    if (d <= 1) y = Math.max(y, stone.y + stone.ry * Math.sqrt(1 - d))
  }
  return y
}

export function springSupport(x: number, z: number) {
  return Math.max(springRockHeight(x, z), baleteRootHeight(x, z))
}

// The shallows in Balete follow the old stepping stones. Keep a shelf under
// the stones and slope down to the deeper, open side of the spring.
export function springBed(x: number, z: number) {
  const p = basins.spring
  const r = Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz)
  const shelf = smooth(0, 2.3, Math.abs(z - p.z + 0.81)) + smooth(4.6, 6.9, Math.abs(x - p.x))
  return places.spring.y + (p.bed - places.spring.y) * (1 - smooth(0.42, 1, r)) * Math.min(1, shelf)
}
