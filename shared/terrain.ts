import {
  ARCH,
  BEACON,
  CAMP_HEIGHT,
  FORDS,
  ORIGINAL_RADIUS,
  MILL,
  OGRE_CLEARING,
  TOWER,
  archPiers,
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
import { roadBed } from "./roadbed.js"
import { groundRelief, noise } from "./erosion.js"
import { gradeBaguio, urbanEdge } from "./baguio/grade.js"
import { slopeRocks } from "./baguio/coast.js"
import { cut } from "./baguio/roads.js"
import { basins, springBed } from "./basins.js"
import { plantings } from "./baguio/pines.js"
import { cityY, downtownEdge, metroClearance, metroGrade } from "./bgc/roads.js"
import { manilaClearance, manilaGrade } from "./metro/roads.js"
import { crossingAt, sideWidth } from "./metro/crossings.js"
import { waterfrontClearance, waterfrontGrade } from "./waterfront/survey.js"
import { bayGrade, estateEdge } from "./moa/site.js"
import { citySand } from "./waterfront/dunes.js"
import { footpathGrade, mayon, provinceRelief, provinceBed, sandWidth } from "./province/relief.js"
import { channel, streams, taal, watercourse, type Watercourse } from "./province/water.js"
import { ruralRoad, roadGrade, abutment } from "./province/roads.js"
import { waysideClearance, laybyGrade } from "./province/laybys.js"
import { fieldAt } from "./province/crops.js"
import { paddyGrade, surveyPaddies } from "./province/terraces.js"
import { farmClearance, farmGrade } from "./province/villages.js"
import { approachGrade, ashCover, ashGrade } from "./smokey/grade.js"
import { fenceRadius, slopeRadius, summitGate } from "./smokey/route.js"
import { islandClearance, islandHeight, islandRegion, seabed } from "./palawan/survey.js"
import { landingGrade } from "./palawan/landing.js"
export { randomSequence }
export { paddyLevel } from "./province/terraces.js"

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

function landHeight(x: number, z: number, shore: number, course: Watercourse | undefined) {
  const oceanFloor = shore < 0 ? seabed(x, z, shore) : Math.min(1.2, 0.128 * shore)
  if (shore < -8) return oceanFloor
  const edge = bank(x, z)
  if (edge < 0 || shore < 0) {
    const ford = Math.min(Math.abs(z - FORDS[0]), Math.abs(z - FORDS[1]))
    const channel = smooth(5, 18, ford) * smooth(4, 21, -edge)
    const stones = 0.35 * noise(x, z, 8.7) + 0.15 * noise(z, x, 2.1)
    const bed = Math.max(edge * 0.32, -0.14 - 3.2 * smooth(5, 18, ford) + channel * stones)
    const ground = oceanFloor + smooth(-8, 0, shore) * (Math.min(oceanFloor, bed) - oceanFloor)
    if (x > -950 && x < -835 && z < -831 && shore < 0) {
      if (course && course.edge < 7) return provinceBed(x, z, ground, shore, course)
    }
    if (x < -357 && x > -461 && z > 45 && z < 157 && shore > 0) {
      if (course && course.edge < 0 && !course.level)
        return Math.min(ground, provinceBed(x, z, ground, shore, course))
    }
    return ground
  }
  // Inside BGC, the street survey fully replaces the hills beyond both
  // shoreline blends. Keep the later waterfront, bridge and mall grades.
  if (shore >= 54 && edge >= 22 && downtownEdge(x, z) <= 0)
    return districtHeight(x, z, shore, edge, cityY)
  // Bound slopes at the beach and on both banks, including where a mountain meets water.
  const high = Math.max(2.3, provinceRelief(x, z, relief(x, z), shore))
  // The usual beach grade would shave off the west-facing crater wall.
  // Let Mayon's cone rise above it only within the inland summit area.
  const volcano = x < -990 && z < -200 ? 1 - smooth(62, 254, Math.hypot(x - mayon.x, z - mayon.z)) : 0
  const coast = oceanFloor + Math.max(0, shore - 11) * (0.31 + 0.22 * smooth(55, 212, shore) + 0.44 * volcano)
  const slope = edge * (0.19 + 0.21 * smooth(5, 59, edge) + 0.3 * smooth(84, 214, edge))
  let base = Math.min(high, coast, slope)
  // Vary the undisturbed ground before cutting roads, beds and foundations.
  // Preserve surveyed yards, streets and landmark clearings. Let the same
  // small undulations continue through unbuilt parts of Pantalan.
  const town = Math.max(northWest.x - x, x - southEast.x, z - northWest.z, southEast.z - z)
  const opening = town < 9 ? Math.max(town, villageClearance(x, z) - 2) : town
  const camp = Math.sqrt(x * x + z * z)
  const free = Math.min(
    opening,
    camp - 5,
    Math.sqrt((x - TOWER.x) ** 2 + (z - TOWER.z) ** 2) - 7,
    Math.sqrt((x - BEACON.x) ** 2 + (z - BEACON.z) ** 2) - 10,
    Math.sqrt((x - ARCH.x) ** 2 + (z - ARCH.z) ** 2) - 22,
    fieldEdge(x, z) - 2,
  )
  if (free > 0 && base > 1.2) {
    const amplitude = smooth(0, 9, free) * smooth(1.2, 5, base) * smooth(5, 51, camp)
    base += amplitude * groundRelief(x, z, smooth(23, 97, base))
  }
  if (x < 137 && z < 785) {
    const river = provinceBed(x, z, base, shore, course)
    const graded = roadGrade(x, z, river)
    base = abutment(x, z, graded, river)
    base = farmGrade(x, z, base)
    base = laybyGrade(x, z, base)
    base = footpathGrade(x, z, base)
    // Blend earthworks back into the river and spring before reaching
    // the shore. An elevated road shoulder must never dam the stream.
    if (course) {
      base += (river - base) * (1 - smooth(1, 9, course.edge))
      if (course.kind === "Tinago" && course.level === 0) base = Math.min(base, slope)
    }
    if (x < -1590 && z > 184) {
      base = terrace(base, Math.hypot(x - BEACON.x, z - BEACON.z), BEACON.height, 9, 8)
    }
  }
  if (x >= 190 && z >= -1152 && z < 820) base = gradeBaguio(x, z, base, shore, edge)
  // The market spur climbs into Kennon across both district boundaries.
  const spur = Math.abs(x - mangostanX - 1)
  if (z >= -576 && z < -530 && spur < 17) {
    const rise = Math.min(1, (z + 573) / 42)
    const approach = 10.88 + (cut(x, -531).level - 10.88) * rise
    base += (approach - base) * (1 - smooth(4, 17, spur)) * smooth(-576, -573, z)
  }
  const planned = metroGrade(x, z, base)
  return districtHeight(x, z, shore, edge, base + (planned - base) * smooth(16, 54, shore) * smooth(0, 22, edge))
}

function districtHeight(x: number, z: number, shore: number, edge: number, level: number) {
  const grade = ashGrade(x, z, level)
  const city = manilaGrade(x, z, approachGrade(x, z, grade), shore)
  const district = bayGrade(x,z,waterfrontGrade(x, z, city, shore),shore)
  const link = crossingAt(x, z, 18)
  if (!link) return x < 137 && z < 785 ? paddyGrade(x, z, district) : district
  const across = Math.abs(z - link.z) - sideWidth(link)
  return district + (8 - district) * smooth(0, 34, edge) * (1 - smooth(0, 18, across))
}

// Fit the level beds to the finished hills before placing the first building or tree.
surveyPaddies((x, z) => landHeight(x, z, inland(x, z), watercourse(x, z)))

export const buildings = lots.map((lot) => {
  const { x, z } = lot.door
  return { ...lot, y: landHeight(x, z, inland(x, z), watercourse(x, z)) }
})
export type Building = (typeof buildings)[number]

export function elevation(x: number, z: number, shore = inland(x, z)) {
  return surveyedElevation(x, z, shore, watercourse(x, z))
}

// The map and terrain mesh already need the water table for each vertex.
// Reuse that exact survey to cut the channel under the surface.
export function surveyedElevation(x: number, z: number, shore: number, course: Watercourse | undefined) {
  if (islandRegion(x, z)) return islandHeight(x, z, shore)
  const ground = landingGrade(x, z, roadBed(x, z, landHeight(x, z, shore, course)))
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
const key = (i: number, j: number) => i + j * 256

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

export function siteClearance(x: number, z: number, coast?: number, layer: "tall" | "grass" = "tall") {
  const grass = layer === "grass"
  if ((z > 1540 || x > 2230) && citySand(x,z,coast ?? inland(x,z)) > 0.81) return -1
  // Grass roots already use the exact road, drive, lay-by and riverbank
  // footprints. Only larger plants and rocks need these wider setbacks.
  if (
    !grass &&
    x < 130 &&
    z < 780 &&
    (ruralRoad(x, z).gap < 7 || farmClearance(x, z) < 4 || waysideClearance(x, z) < 2)
  )
    return -1
  if (!grass && x < -357 && z < 547) {
    const edge = watercourse(x, z)?.edge ?? Infinity
    if (edge < 8 || (coast ?? inland(x, z)) < sandWidth(x, z) + 4) return -1
  }
  // Trees and rocks leave the entire charge lane and stone arch clear.
  // Low grass can fill the pasture and grow up to the actual piers.
  let arch = Infinity
  if (grass) {
    for (const pier of archPiers) arch = Math.min(arch, Math.hypot(x - pier.x, z - pier.z) - pier.radius)
  } else arch = Math.hypot(x - ARCH.x, z - ARCH.z) - 23
  return Math.min(
    Math.hypot(x - TOWER.x, z - TOWER.z) - 5,
    grass ? Infinity : Math.hypot(x - OGRE_CLEARING.x, z - OGRE_CLEARING.z) - OGRE_CLEARING.radius,
    Math.hypot(x - BEACON.x, z - BEACON.z) - 6,
    slopeRadius(x, z) - fenceRadius - 6,
    Math.max(Math.abs(x - summitGate.x) - 25, Math.abs(z - summitGate.z + 22) - 28),
    arch,
    fieldEdge(x, z),
    urbanEdge(x, z),
    metroClearance(x, z, grass),
    manilaClearance(x, z),
    waterfrontClearance(x, z),
    estateEdge(x, z),
    crossingAt(x, z, 7) ? -1 : Infinity,
  )
}

function clear(x: number, z: number, r: number, coast = inland(x, z)) {
  return (
    !islandRegion(x, z) &&
    !fieldAt(x, z) &&
    coast > 11 &&
    bank(x, z) > 4 &&
    Math.hypot(x, z) > 8 &&
    siteClearance(x, z, coast) > r &&
    villageClearance(x, z) > r &&
    trailDistance(x, z) > r
  )
}

// At the lip of a cascade one side of a trunk or rock can sit a full
// waterfall above the other. Check the entire footprint, including both
// diagonals, so only the cliff formations grow on those faces.
function stableBank(x: number, z: number, radius: number, height?: number) {
  if (x > -338 || z > 480 || !watercourse(x, z)) return true
  const h = height ?? elevation(x, z)
  const span = Math.max(1.6, radius)
  const delta = span * 0.98
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4
    if (Math.abs(elevation(x + span * Math.sin(angle), z + span * Math.cos(angle)) - h) > delta) return false
  }
  return true
}

function plantTrees() {
  const random = randomSequence(99)
  const grove: Trunk[] = []
  function plant(x: number, z: number, coast = inland(x, z)) {
    if (nearby(x, z).trees.some(([tx, tz]) => (tx - x) ** 2 + (tz - z) ** 2 < 8.8 ** 2)) return
    if (!clear(x, z, 3.1, coast)) return
    const y = elevation(x, z, coast)
    if (y > 117 || !stableBank(x, z, 2.5, y)) return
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
  // Stagger windbreaks on the two newly reclaimed shoulders of the mall.
  const breeze = randomSequence(98278)
  for (let u=1880;u<2400;u+=12) for(let v=560;v<1810;v+=12) {
    const x=u+12*breeze(),z=v+12*breeze(),chance=breeze()
    if(estateEdge(x,z)>9 && chance<.41+.38*noise(x,z,62)) plant(x,z)
  }
  // Preserve open farmland between stands. Along the forest headwaters
  // and coastal ridges the canopies close over the footpaths.
  const forest = randomSequence(971641)
  for (let u = -1730; u < -438; u += 10) {
    for (let v = -934; v < 570; v += 10) {
      const x = u + 10 * forest(),
        z = v + 10 * forest()
      const chance = forest()
      const shore = inland(x, z)
      if (shore < 11 || manilaClearance(x, z) < 9) continue
      const ridges = Math.max(
        hill(x + 744, z - 326, 243, 203),
        hill(x + 871, z + 605, 214, 260),
        hill(x + 1494, z + 331, 142, 417),
      )
      const extent = x < -1270 && z < 0 ? 0.21 : 0.04
      const strand = 1 - smooth(23, 60, shore - sandWidth(x, z))
      const cover = extent + 0.75 * ridges + 0.34 * strand + 0.49 * noise(x, z, 85) + 0.24 * noise(x, z, 32)
      if (chance < cover) plant(x, z, shore)
    }
  }
  // Forest returns in fingers along the damp gullies below the dump. Leave
  // the exposed spoil faces, haul road, eroded river edge and gate visible.
  const fringe = randomSequence(197103)
  for (let u = 248; u < 879; u += 10) {
    for (let v = 218; v < 842; v += 10) {
      const x = u + 10 * fringe(),
        z = v + 10 * fringe()
      const radius = slopeRadius(x, z)
      if (radius < fenceRadius + 11 || radius > 283 || bank(x, z) < 23 || trailDistance(x, z) < 8) continue
      const cover = 0.33 + 0.62 * noise(x, z, 58) + 0.44 * noise(x, z, 24) - 0.48 * ashCover(x, z)
      if (fringe() > cover) continue
      const dy =
        Math.hypot(elevation(x + 1, z) - elevation(x - 1, z), elevation(x, z + 1) - elevation(x, z - 1)) / 2
      if (dy < 0.94) plant(x, z)
    }
  }
  // A separate sequence keeps the original groves stable. Reject cliff
  // lips where coarse hillside tiles would leave a trunk suspended in air.
  const palms = randomSequence(81274)
  for (let i = 408; i < 2380; i += 10) {
    for (let j = -2080; j < -760; j += 10) {
      const x = i + 10 * palms(), z = j + 10 * palms()
      if (!islandRegion(x, z) || palms() > 0.73 + 0.32 * noise(x, z, 54)) continue
      const coast = inland(x, z)
      if (coast < 10 || !islandClearance(x, z)) continue
      const y = elevation(x, z, coast)
      if (y < 1 || y > 113 ||
          Math.hypot(elevation(x + 1, z) - elevation(x - 1, z), elevation(x, z + 1) - elevation(x, z - 1)) > 2.6 ||
          nearby(x, z).trees.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 8.8 ** 2)) continue
      const p: Trunk = [x, z]
      index(x, z, (c) => c.trees.push(p))
      grove.push(p)
    }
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
  function place(x: number, z: number, radius: number) {
    if (!stableBank(x, z, radius)) return
    const area = nearby(x, z)
    if (
      area.trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < radius + 1.4) ||
      area.boulders.some((r) => Math.hypot(r.x - x, r.z - z) < r.radius + radius + 1)
    )
      return
    const rock = { x, z, radius }
    rocks.push(rock)
    index(x, z, (cell) => cell.boulders.push(rock))
  }
  for (let i = 0; i < 3700; i++) {
    const x = ORIGINAL_RADIUS * (2 * random() - 1),
      z = ORIGINAL_RADIUS * (2 * random() - 1)
    const radius = 0.68 + random() ** 2 * 2.5
    if (!clear(x, z, radius + 1) || Math.hypot(x, z) < 20) continue
    place(x, z, radius)
  }
  // Basalt shoulders alternate across the river bends. Leave the
  // thalweg, bridge openings and both approaches clear for swimming.
  function bankRock(x: number, z: number) {
    const r = 0.51 + random() ** 2 * 2.96
    const w = watercourse(x, z)
    if (!w || w.edge < -r * 1.44 || w.edge > r + 6 || inland(x, z) < 18 || bank(x, z) < 5) return
    if (
      ruralRoad(x, z).gap < r + 5 ||
      trailDistance(x, z) < r + 1 ||
      farmClearance(x, z) < r + 3 ||
      waysideClearance(x, z) < r + 1 ||
      fieldAt(x, z)
    )
      return
    place(x, z, r)
  }
  for (const stream of streams) {
    const north = stream === "Tinago"
    for (let s = north ? -720 : 550; s < (north ? -411 : 892); s += 1.62) {
      const { x, z, width, derivative } = channel(stream, s)
      const offset =
        (random() < 0.5 ? -1 : 1) * (width + 0.6 + 4.4 * random() - 1.9) * Math.hypot(1, derivative * 0.62)
      bankRock(north ? x : x + offset, north ? z + offset : z)
    }
  }
  for (let i = 0; i < 310; i++) {
    const a = random() * 2 * Math.PI,
      r = 0.94 + random() * 0.17
    if (Math.sin(a * 6) + Math.cos(a * 9) > 0.16)
      bankRock(taal.x + taal.rx * r * Math.cos(a), taal.z + taal.rz * r * Math.sin(a))
  }
  for (let i = 0; i < 248; i++) {
    const a = random() * 2 * Math.PI,
      r = 23 + random() * 201
    const x = mayon.x + r * Math.cos(a),
      z = mayon.z + r * Math.sin(a)
    const radius = 0.82 + random() ** 2 * 3.6
    if (clear(x, z, radius + 1)) place(x, z, radius)
  }
  for (const rock of slopeRocks) {
    rocks.push(rock)
    index(rock.x, rock.z, (bucket) => bucket.boulders.push(rock))
  }
  return rocks
}
export const boulders = scatterBoulders()
