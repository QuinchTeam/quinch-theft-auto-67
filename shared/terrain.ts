import {
  ARCH,
  BEACON,
  CAMP_HEIGHT,
  FORDS,
  ORIGINAL_RADIUS,
  MILL,
  TOWER,
  bank,
  fieldEdge,
  inland,
  mangostanX,
  smooth,
  trailDistance,
} from "./geography.js"
import { grades, places } from "./places.js"
import {
  localPoint,
  lotDistance,
  lots,
  nearbyLots,
  northWest,
  southEast,
  villageClearance,
} from "./village.js"
import { randomSequence } from "./random.js"
import { gradeBaguio, urbanEdge } from "./baguio/grade.js"
import { cut } from "./baguio/roads.js"
import { basins, springBed } from "./basins.js"
import { plantings } from "./baguio/pines.js"
import { metroClearance, metroGrade } from "./bgc/roads.js"
import { manilaClearance, manilaGrade } from "./metro/roads.js"
import { crossingAt, sideWidth } from "./metro/crossings.js"
import { approachGrade, ashGrade } from "./smokey/grade.js"
import { fenceRadius, summitDistance, summitGate } from "./smokey/route.js"
export { randomSequence }

export {
  bank,
  CAMP_HEIGHT,
  inland,
  LAND_RADIUS,
  POND,
  pondEdge,
  riverX,
  smooth,
  SWIM_LIMIT,
  TOWER,
  WORLD_SIZE,
} from "./geography.js"

function hill(x: number, z: number, width: number, depth: number) {
  return Math.exp(-((x / width) ** 2 + (z / depth) ** 2))
}

function hash(i: number, j: number) {
  let n = Math.imul(i, 374761393) + Math.imul(j, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1
}

function noise(x: number, z: number, scale: number) {
  const i = Math.floor(x / scale),
    j = Math.floor(z / scale)
  const u = smooth(0, 1, x / scale - i),
    v = smooth(0, 1, z / scale - j)
  return (
    (1 - v) * ((1 - u) * hash(i, j) + u * hash(i + 1, j)) +
    v * ((1 - u) * hash(i, j + 1) + u * hash(i + 1, j + 1))
  )
}

// Blend a level building site into the surrounding hills, leaving the approaches walkable.
function terrace(height: number, distance: number, level: number, size: number, blend: number) {
  return level + (height - level) * smooth(size, size + blend, distance)
}

function relief(x: number, z: number) {
  const mountain =
    125 * hill(x - 580, z - 500, 220, 192) +
    86 * hill(x - 758, z - 265, 129, 224) +
    94 * hill(x - 552, z + 376, 171, 275) +
    62 * hill(x + 627, z - 347, 258, 179) +
    74 * hill(x + 353, z + 586, 162, 235) +
    45 * hill(x + 809, z + 108, 173, 207)
  const crags = 0.22 * noise(x, z, 102) + 0.1 * noise(x, z, 45) + 0.025 * noise(x, z, 17)
  let y =
    13 +
    mountain * (1 + crags) +
    27 * hill(x + 175, z - 260, 199, 160) +
    22 * hill(x - 108, z + 82, 113, 130) +
    15 * hill(x, z + 765, 202, 189) +
    11 * noise(x, z, 167) +
    4.5 * noise(x, z, 67) +
    0.85 * noise(x, z, 18) +
    0.11 * noise(x, z, 6)

  // Grade the village into the hill. Leave the shoreline and water beds intact.
  const outside = Math.max(northWest.x - x, x - southEast.x, z - northWest.z, southEast.z - z)
  if (outside < 190) {
    const height = 1.55 + Math.max(0, z + 1090) * 0.019 + 1.8 * noise(x, z, 148) + 0.22 * noise(x, z, 18)
    const shore = inland(x, z)
    const ridge = 19.8 * hill(x + 357, z + 656, 105, 96) * smooth(16, 122, shore)
    const grade = Math.min(Math.max(1.6, height), 1.7 + bank(x, z) * 0.055, 1.4 + shore * 0.059) + ridge
    const flank = Math.max(
      0,
      northWest.x - x + 13 * Math.cos(z * 0.036),
      x - southEast.x + 12 * Math.sin(z * 0.025),
    )
    // Follow the spur of Mangostan before climbing into the foothills.
    const north = Math.max(0, z + 585 + 9 * Math.sin(x * 0.018) - 36 * hill(x - mangostanX - 3, 0, 34, 1))
    y = terrace(y, Math.hypot(flank / 161, north / 75), grade, 0, 1)
    for (const site of grades) {
      const blend =
        site === places.kiln || site === places.dyers || site === places.lookout || site === places.launch
          ? 18
          : 9
      if (
        Math.abs(x - site.x) > site.width / 2 + blend + 1 ||
        Math.abs(z - site.z) > site.depth / 2 + blend + 1
      )
        continue
      y = terrace(y, lotDistance(site, x, z), site.y, 0.8, blend)
    }
  }
  y = terrace(y, Math.hypot(x - TOWER.x, z - TOWER.z), TOWER.height, 6.2, 58)
  y = terrace(y, Math.hypot(x - BEACON.x, z - BEACON.z), BEACON.height, 9, 55)
  y = terrace(y, Math.hypot(x - ARCH.x, z - ARCH.z), ARCH.height, 21, 42)
  y = terrace(y, fieldEdge(x, z), MILL.height, 2, 75)
  return terrace(y, Math.hypot(x, z), CAMP_HEIGHT, 4, 47)
}

function landHeight(x: number, z: number, shore = inland(x, z)) {
  const oceanFloor =
    shore < 0 ? Math.max(-15, 0.128 * shore - 0.009 * shore * shore) : Math.min(1.2, 0.128 * shore)
  if (shore < -8) return oceanFloor
  const edge = bank(x, z)
  if (edge < 0 || shore < 0) {
    const ford = Math.min(Math.abs(z - FORDS[0]), Math.abs(z - FORDS[1]))
    const bed = Math.max(edge * 0.32, -0.14 - 3.2 * smooth(5, 18, ford))
    return oceanFloor + smooth(-8, 0, shore) * (Math.min(oceanFloor, bed) - oceanFloor)
  }
  // Bound slopes at the beach and on both banks, including where a mountain meets water.
  const high = Math.max(2.3, relief(x, z))
  const coast = oceanFloor + Math.max(0, shore - 11) * (0.31 + 0.22 * smooth(55, 212, shore))
  const slope = edge * (0.19 + 0.21 * smooth(5, 59, edge) + 0.3 * smooth(84, 214, edge))
  let base = Math.min(high, coast, slope)
  if (x >= 274 && z >= -558 && z < 756) {
    const city = gradeBaguio(x, z, base)
    const blend = smooth(18, 75, shore) * smooth(11, 41, edge)
    base = blend === 1 ? city : base + (city - base) * blend
  }
  // The market spur climbs into Kennon across both district boundaries.
  const spur = Math.abs(x - mangostanX - 1)
  if (z >= -576 && z < -530 && spur < 17) {
    const rise = Math.min(1, (z + 573) / 42)
    const approach = 10.88 + (cut(x, -531).level - 10.88) * rise
    base += (approach - base) * (1 - smooth(4, 17, spur)) * smooth(-576, -573, z)
  }
  const planned = metroGrade(x, z, base)
  const grade = ashGrade(x, z, base + (planned - base) * smooth(16, 54, shore) * smooth(0, 22, edge))
  const district = manilaGrade(x, z, approachGrade(x, z, grade), shore)
  const link = crossingAt(x, z, 18)
  if (!link) return district
  const across = Math.abs(z - link.z) - sideWidth(link)
  return district + (8 - district) * smooth(0, 34, edge) * (1 - smooth(0, 18, across))
}

export const buildings = lots.map((lot) => ({ ...lot, y: landHeight(lot.door.x, lot.door.z) }))
export type Building = (typeof buildings)[number]

export function elevation(x: number, z: number, shore = inland(x, z)) {
  const ground = landHeight(x, z, shore)
  if (z > northWest.z || z < southEast.z || x < northWest.x || x > southEast.x) return ground
  const pool = basins.spring
  if (Math.abs(x - pool.x) < pool.rx && Math.abs(z - pool.z) < pool.rz) return springBed(x, z)
  // Grade inside each surveyed lot. Keep the street grade at the gate and leave
  // the river free to flow between the piles beneath the stilt houses.
  for (const b of nearbyLots(x, z)) {
    if (b.river || Math.abs(x - b.x) > 16 || Math.abs(z - b.z) > 16) continue
    const p = localPoint(b, x, z)
    const along = Math.abs(p.x)
    const depth = p.z + b.depth / 2
    if (along >= b.width / 2 || depth <= -b.yard || depth >= b.depth) continue
    const side = smooth(0, Math.min(1.23, b.width * 0.134), b.width / 2 - along)
    const entry = smooth(0, Math.min(1.4, b.yard - 0.69), depth + b.yard)
    const rear = smooth(0, 1.62, b.depth - depth)
    return ground + (buildings[b.id].y - ground) * side * entry * rear
  }
  return ground
}

type Rock = { x: number; z: number; radius: number }
type Trunk = [number, number]
type Cell = { trees: Trunk[]; boulders: Rock[] }
const cells = new Map<number, Cell>()
const empty: Cell = { trees: [], boulders: [] }
const cell = (n: number) => Math.floor(n / 32)
const key = (i: number, j: number) => i + j * 128

// Insert into every cell within spacing distance so each movement query reads just one bucket.
function index(x: number, z: number, insert: (bucket: Cell) => void) {
  for (let i = cell(x - 10); i <= cell(x + 10); i++) {
    for (let j = cell(z - 10); j <= cell(z + 10); j++) {
      const id = key(i, j)
      if (!cells.has(id)) cells.set(id, { trees: [], boulders: [] })
      insert(cells.get(id)!)
    }
  }
}

export function nearby(x: number, z: number) {
  return cells.get(key(cell(x), cell(z))) ?? empty
}

export function siteClearance(x: number, z: number) {
  return Math.min(
    Math.hypot(x - TOWER.x, z - TOWER.z) - 5,
    Math.hypot(x - BEACON.x, z - BEACON.z) - 6,
    summitDistance(x, z) - fenceRadius - 6,
    Math.max(Math.abs(x - summitGate.x) - 25, Math.abs(z - summitGate.z + 22) - 28),
    Math.hypot(x - ARCH.x, z - ARCH.z) - 23,
    fieldEdge(x, z),
    urbanEdge(x, z),
    metroClearance(x, z),
    manilaClearance(x, z),
    crossingAt(x, z, 7) ? -1 : Infinity,
  )
}

function clear(x: number, z: number, r: number) {
  return (
    inland(x, z) > 11 &&
    bank(x, z) > 4 &&
    Math.hypot(x, z) > 8 &&
    siteClearance(x, z) > r &&
    villageClearance(x, z) > r &&
    trailDistance(x, z) > r
  )
}

function plantTrees() {
  const random = randomSequence(99)
  const grove: Trunk[] = []
  function plant(x: number, z: number) {
    if (!clear(x, z, 3.1) || elevation(x, z) > 117) return
    if (nearby(x, z).trees.some(([tx, tz]) => (tx - x) ** 2 + (tz - z) ** 2 < 8.8 ** 2)) return
    const position: Trunk = [x, z]
    index(x, z, (cell) => cell.trees.push(position))
    grove.push(position)
  }
  for (const [x, z] of [
    [-9, 4],
    [8, 6],
    [-17, 10],
    [16, 15],
    [12, -7],
    [-9, -11],
    [10, 27],
    [-32, 22],
  ])
    plant(x, z)
  // Leave pockets of shade in the yards and beside the entrance.
  for (let i = 0; i < 1100; i++) plant(random() * 1190 - 434, random() * 533 - 1124)
  for (let i = 0; i < 24200; i++) {
    const x = ORIGINAL_RADIUS * (2 * random() - 1),
      z = ORIGINAL_RADIUS * (2 * random() - 1)
    if (Math.hypot(x, z) < 30 || (z > 0 && z < 64 && x > -6 - 0.58 * z && x < 11)) continue
    if (random() < 0.54 + 0.53 * noise(x, z, 107) + 0.28 * noise(x, z, 39)) plant(x, z)
  }
  for (let i = 0; i < 6200; i++) {
    const x = 855 + random() * 1040,
      z = random() * 1470 - 735
    if (x > ORIGINAL_RADIUS || (x > 890 && Math.abs(z) > 360)) plant(x, z)
  }
  // The eastern ridge gives way to the planted avenue and a coastal windbreak.
  for (let i = 0; i < 7350; i++) {
    const x = 270 + random() * 1610,
      z = 476 + random() * 1436
    if (z > 529) plant(x, z)
  }
  // Fill only the new coastline west of the BGC survey. A separate stream
  // keeps the old species and clearings stable. Leave the surveyed Baguio
  // plantings last, where the renderer looks up their species and heights.
  const coast = randomSequence(62413)
  const spacing = 15
  for (let u = -2048; u < 270; u += spacing)
    for (let v = 0; v < 2048; v += spacing) {
      const x = u + spacing * coast(),
        z = v + spacing * coast(),
        chance = coast()
      if (Math.max(-x, z) < ORIGINAL_RADIUS + 5 || manilaClearance(x, z) < 9 || crossingAt(x, z, 12)) continue
      if (chance < 0.51 + 0.39 * noise(x, z, 112) + 0.2 * noise(x, z, 38)) plant(x, z)
    }
  for (const { x, z } of plantings) {
    const p: Trunk = [x, z]
    index(x, z, (c) => c.trees.push(p))
    grove.push(p)
  }
  return grove
}
export const trees = plantTrees()

function scatterBoulders() {
  const random = randomSequence(2104)
  const rocks: Rock[] = []
  for (let i = 0; i < 3700; i++) {
    const x = ORIGINAL_RADIUS * (2 * random() - 1),
      z = ORIGINAL_RADIUS * (2 * random() - 1)
    const radius = 0.68 + random() ** 2 * 2.5
    if (!clear(x, z, radius + 1) || Math.hypot(x, z) < 20) continue
    const area = nearby(x, z)
    if (
      area.trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < radius + 1.4) ||
      area.boulders.some((r) => Math.hypot(r.x - x, r.z - z) < r.radius + radius + 1)
    )
      continue
    const rock = { x, z, radius }
    rocks.push(rock)
    index(x, z, (cell) => cell.boulders.push(rock))
  }
  return rocks
}
export const boulders = scatterBoulders()
