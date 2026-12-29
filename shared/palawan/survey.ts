import { groundRelief, noise } from "../erosion.js"
import { smooth } from "../geography.js"
import { caveFloor, caves } from "./caves.js"
import { lagoonShelter, nearIslands } from "./coast.js"
import { nearPass, passGrade } from "./kayangan.js"

export const resort = { x: 1540, z: -1640, y: 4.6 }
export const tideLine = -1558
// Extra dry sand between the wave wash and the first grass on a flat shore.
export const strandWidth = 6.4
export const resortPools = [-1, 1].map((s) => ({
  x: resort.x + s * 32, z: resort.z + 27, rx: 12, rz: 5.5,
  level: resort.y - 0.06, bed: resort.y - 1.72, shape: "rectangle" as const,
}))

export function palawanWater(x: number, z: number) {
  return smooth(420, 720, x) * smooth(730, 930, -z)
}

// These two open-water cuts keep the mainland cape and the Baguio
// foothills on their own survey. Every Palawan shore lies inside them.
export function islandRegion(x: number, z: number) {
  return nearIslands(x, z) && (z < -1190 || (x > 880 && z < -736))
}

export function seabed(x: number, z: number, coast: number) {
  const depth = -coast
  const tropical = palawanWater(x, z)
  // An apron of rippled carbonate sand drops away at the reef edge.
  // Keep the mainland's first few metres untouched at the fords and piers.
  const reef = noise(x, z, 45)
  const shelf = 15 + 6 * reef + 2.5 * noise(x, z, 12)
  const ridges = noise(x + 8 * reef, z, 19)
  const ripple = 0.06 * Math.sin(2.9 * x + 1.24 * z + 4.1 * ridges) + 0.18 * noise(x, z, 4)
  const plain = 17 + 3.1 * reef + 1.85 * ridges + 1.2 * noise(z, x, 10)
  const mainland = Math.min(plain, 0.128 * depth + 0.009 * depth * depth)
  const slope = smooth(shelf, shelf + 37, depth)
  const blue = Math.min(depth * (0.138 + 0.027 * ridges), 6.8) + slope * (12 + 4 * reef + 1.8 * ridges)
    + smooth(46, 108, depth) * (15 + 5 * noise(x, z, 89))
  return -mainland + (mainland - blue) * tropical + ripple * smooth(3, 13, depth)
}

function knoll(x: number, z: number, cx: number, cz: number, w: number, d: number) {
  return 1 - smooth(0.08, 1, ((x - cx) / w) ** 2 + ((z - cz) / d) ** 2)
}

// Fluted limestone ribs alternate with wooded saddles. A deposit of sand
// reaches inland on sheltered faces while exposed ridges start at the tide.
function relief(x: number, z: number, coast: number) {
  const folds = noise(x, z, 63)
  const cross = noise(0.85 * x + 0.53 * z, 0.85 * z - 0.53 * x, 24)
  const seam = noise(x + 4 * cross, z - 5 * folds, 9.6)
  const rim = Math.max(
    knoll(x, z, 1136, -1178, 292, 253),
    knoll(x, z, 1997, -1082, 412, 317),
    knoll(x, z, 742, -1681, 173, 281),
    knoll(x, z, 1161, -1921, 152, 145),
  )
  const massif = 0.32 + 0.68 * rim
  const ridge = Math.max(0, folds + 0.46 * cross + 0.17 * seam)
  const face = smooth(-0.34, 0.31, folds + 0.55 * cross + 0.26 * rim)
  const sand = 3.2 + 20 * (1 - face) + 3.5 * Math.sin(x * 0.047 + z * 0.023)
  const rise = Math.max(0, coast - sand)
  const beach = Math.min(coast * (0.124 + 0.026 * cross), 3.3)
  const toe = smooth(0, 9, rise)
  const spires = (0.65 + 0.35 * Math.sin(x * 0.34 + 1.5 * seam + z * 0.11)) * (0.5 + 0.5 * seam)
  const rock = (14 + 31 * ridge + 10 * spires) * smooth(0, 6 + 11 * (1 - face), rise)
    + (13 + 26 * ridge + 16 * cross + 9 * seam) * smooth(10, 32, rise)
    + (18 + 14 * folds + 9 * seam) * smooth(27, 67, rise)
  const ridgeline = (0.22 + 0.78 * face) * massif * rock
  const lowland = (0.12 + 0.15 * rim) * rise + 1.28 * groundRelief(x, z, massif) * toe
  return beach + Math.max(0, lowland + ridgeline)
}

export function islandHeight(x: number, z: number, coast: number) {
  let height = coast <= 0 ? seabed(x, z, coast) : relief(x, z, coast)
  if (height < -1.2) {
    // Carbonate sand collects behind the rim. Keep a distinct dark
    // channel through each basin and a deeper sounding at the caves.
    height += (-height - 1.2) * 0.69 * lagoonShelter(x, z)
  }
  if (coast > 0 && Math.abs(x - resort.x) < 99 && z > -1702 && z < tideLine + 13) {
    // No retaining wall across the beach. The tide line slopes right up
    // to the palm court, the lobby floor and both guest wings.
    const apron = Math.max(Math.abs(x - resort.x) - 71, -1673 - z, 2 - coast)
    const level = Math.min(resort.y, coast * 0.119)
    height += (level - height) * (1 - smooth(0, 28, apron))
    for (const pool of resortPools) {
      const margin = Math.min(pool.rx - Math.abs(x - pool.x), pool.rz - Math.abs(z - pool.z))
      if (margin > 0) height += (pool.bed - height) * Math.min(1, margin / 2.25)
    }
  }
  return caveFloor(x, z, passGrade(x, z, height))
}

export function islandClearance(x: number, z: number) {
  if (nearPass(x, z)) return false
  if (Math.abs(x - resort.x) < 76 && z > -1675 && z < -1540) return false
  for (const c of caves) {
    if (Math.abs(x - c.x) > 60 || Math.abs(z - c.z) > 60) continue
    const dx = x - c.x, dz = z - c.z
    if (Math.abs(dx * c.cos + dz * c.sin) < c.width / 2 + 6 &&
        Math.abs(dz * c.cos - dx * c.sin) < 13) return false
  }
  return true
}
