import { pathDistance, segments, type Segment } from "./paths.js"
import { haulRoad, summit, summitGate } from "./smokey/route.js"
import { manilaWaterEdge } from "./metro/estero.js"
import { westernRadius } from "./province/capes.js"
import { reclaimedShore } from "./moa/coast.js"
import { islandShore, nearIslands } from "./palawan/coast.js"

// Metres, with mean sea level at zero. Scale radius by sqrt(3) for three times the area.
// Enlarge the original coastline tenfold on both axes. Keep the swimmer's range in metres.
export const WORLD_SCALE = 10
export const CAMP_HEIGHT = 24
export const SWIM_LIMIT = 450
export const ORIGINAL_RADIUS = 128 * WORLD_SCALE
export const LAND_RADIUS = 256 * WORLD_SCALE
// LAND_RADIUS bounds the square terrain mesh. Diagonal capes reach
// farther from the origin, with open ocean beyond the mesh on each axis.
export const WORLD_SIZE = 3500
// A further 640 m tile column carries wave geometry and the diveable seabed
// past the eastern headland. The other three sides fit the original grid.
export const SEA_EAST = LAND_RADIUS + 640
export const TOWER = { x: -162, z: 225, radius: 4.3, height: 48 }
export const POND = { x: -333, z: 72, rx: 94, rz: 68 }
export const MILL = { x: -521, z: -281, radius: 4.8, height: 15 }
// Keep the Windmill Ogre's starting meadow clear for the first charge and dodge.
export const OGRE_CLEARING = { x: -302, z: -160, radius: 26 }
export const BEACON = { x: -1632, z: 219, radius: 5.5, height: 20 }
export const SUMMIT = summit
// Pantalan's west bank stays put. Carry its east-bank survey out by the
// extra width of the channel, including the cape and the stone arch.
export const eastBankExtension = 64
export const mangostanX = 483 + eastBankExtension
export const ARCH = { x: 546 + eastBankExtension, z: -967, height: 9.8 }
export const FORDS = [125, -546]

export const archPiers = [-14, 14].map((dx) => ({ x: ARCH.x + dx, z: ARCH.z, radius: 6, top: 24 }))
export const monuments = [{ ...MILL, top: 16 }, { ...BEACON, top: 32 }, ...archPiers]

export function smooth(low: number, high: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - low) / (high - low)))
  return t * t * (3 - 2 * t)
}

function islandRadius(a: number) {
  const coast =
    61 +
    6 * Math.sin(a * 3) -
    3 * Math.cos(a * 5) +
    2.1 * Math.sin(a * 8) -
    1.5 * Math.cos(a * 11) -
    21 * Math.max(0, Math.cos(a - 0.06)) ** 10
  // The old coast anchors the lighthouse and the fishing port.
  const old = coast * Math.sqrt(3) * WORLD_SCALE
  const east = a - Math.PI / 2
  const headland = 1830 + 32 * Math.sin(east * 13) - 14 * Math.cos(east * 23)
  const shoulder = east < 0 ? smooth(0.383, 0.75, -east) : smooth(0.285, 0.62, east)
  let radius = old + (headland - old) * (1 - shoulder)
  // Fold the northern beach around a low peninsula. Keep a single shoreline
  // along each ray, including the two coves beside the mouth of the river.
  if (a > 0.015 && a < 1.39) {
    const north = (1890 + 17 * Math.cos(24 * a) - 9 * Math.sin(47 * a)) / Math.cos(a)
    const shore = (1818 + 21 * Math.sin(19 * a) + 13 * Math.cos(34 * a)) / Math.sin(a)
    const cape = Math.min(north, shore, 2510 + 11 * Math.sin(37 * a))
    radius += Math.max(0, cape - radius) * smooth(0.015, 0.17, a) * (1 - smooth(1.09, 1.39, a))
  }
  if (a > -1.45 && a < 0.33) {
    const north = (1978 + 17 * Math.sin(18 * a) + 9 * Math.cos(45 * a)) / Math.cos(a)
    const west = (1734 + 19 * Math.sin(19 * a) + 11 * Math.cos(33 * a)) / Math.max(0.01, -Math.sin(a))
    const cape = Math.min(north, west, 2520 + 11 * Math.sin(36 * a))
    radius += Math.max(0, cape - radius) * smooth(-1.45, -1.12, a) * (1 - smooth(0.18, 0.33, a))
    // The tidal arc of Manila Bay and three smaller inlets. Cutting the
    // mainland on the same radial survey keeps beach scatter, navigation
    // and the swim limit on the same side of each newly exposed headland.
    if (a < -0.075 && a > -1.111) {
      radius -= 101 * (1 - smooth(0, 0.064, Math.abs(a + 1.038)))
      radius -= 126 * (1 - smooth(0, 0.053, Math.abs(a + 0.824)))
      radius -= 186 * (1 - smooth(0, 0.135, Math.abs(a + 0.502)))
      radius -= 97 * (1 - smooth(0, 0.096, Math.abs(a + 0.195)))
    }
  }
  return radius
}

// Resample the translated cape on radial rays once. The walkable coast,
// minimap and beach scatter all ask for the same radius along each ray.
const southCape = Float64Array.from({ length: 1025 }, (_, i) => {
  const a = 2 + i / 1024
  let lo = a,
    hi = a + 0.1
  for (let j = 0; j < 18; j++) {
    const b = (lo + hi) / 2
    const r = islandRadius(b)
    if (Math.atan2(r * Math.sin(b) + eastBankExtension, r * Math.cos(b)) < a) lo = b
    else hi = b
  }
  const initial = islandRadius(a)
  const shifted = (islandRadius(lo) * Math.cos(lo)) / Math.cos(a)
  return initial + (shifted - initial) * smooth(2, 2.15, a) * (1 - smooth(2.765, 2.82, a))
})

// Signed radial distance to the ocean. Rivers do not move the swimming boundary.
function mainland(x: number, z: number, originalSurvey = false) {
  const a = Math.atan2(x, z)
  if (a > 2 && a < 3) {
    const t = (a - 2) * 1024,
      i = Math.floor(t)
    return southCape[i] + (southCape[i + 1] - southCape[i]) * (t - i) - Math.hypot(x, z)
  }
  const radius = islandRadius(a)
  const extent = originalSurvey ? radius : x < 0 ? westernRadius(a, radius) : reclaimedShore(a, radius)
  return extent - Math.hypot(x, z)
}

// A ray can now cross several shores. Keep the distance to dry land
// separate from the outside edge of the navigable sea.
export function inland(x: number, z: number, originalSurvey = false) {
  const shore = mainland(x, z, originalSurvey)
  return !originalSurvey && shore < 0 && nearIslands(x, z) ? Math.max(shore, islandShore(x, z)) : shore
}

function seaRadius(angle: number, coast: number) {
  const radius = coast + SWIM_LIMIT
  if (angle < 1.62 || angle > Math.PI) return radius
  const channel = smooth(1.62, 1.90, angle) * (1 - smooth(2.88, Math.PI, angle))
  const edge = Math.min(2750 / Math.sin(angle), -2480 / Math.cos(angle), 3400)
  return radius + channel * Math.max(0, edge - radius)
}

export function swimClearance(x: number, z: number) {
  const margin = mainland(x, z) + SWIM_LIMIT
  if (x <= 0 || z >= 0) return margin
  const radius = Math.hypot(x, z)
  return seaRadius(Math.atan2(x, z), radius + margin - SWIM_LIMIT) - radius
}

export function swimBoundary(angle: number) {
  const x = Math.sin(angle),
    z = Math.cos(angle)
  const r = seaRadius(Math.atan2(x, z), mainland(x, z) + 1)
  return { x: r * x, z: r * z }
}

export function riverX(z: number) {
  const original =
    250 + 71 * Math.sin(0.0051 * z) + 36 * Math.sin(0.0114 * z + 0.8) + 12 * Math.sin(0.024 * z + 2)
  // Keep Kennon's approach on dry land and the western market street intact.
  if (z < -355)
    return original + eastBankExtension * (0.5 - smooth(-586, -552, z) + 0.5 * smooth(-518, -355, z))
  const port = 204 + 15 * Math.sin(z * 0.009) + 6 * Math.sin(z * 0.024)
  // A flood bend skirts the west spur of Smokey Mountain. Fade it before
  // both the highland ford and the first pair of surveyed bridge abutments.
  const bend = 98 * smooth(268, 526, z) * (1 - smooth(566, 805, z))
  return original + (port - original) * smooth(580, 847, z) - bend
}

export function riverHalfWidth(z: number) {
  const tide = 3 * Math.sin(z * 0.024) + 2 * Math.cos(z * 0.063)
  // The surveyed banks in town retain their small bends. The valley is
  // three times its old width and widens again between the two capitals.
  const valley = 48 + tide * (1 + 2 * smooth(-510, -340, z))
  return valley + (157 + 9 * Math.sin(z * 0.013) + tide - valley) * smooth(666, 910, z)
}

export function pondEdge(x: number, z: number) {
  const u = (x - POND.x) / POND.rx,
    v = (z - POND.z) / POND.rz
  return (Math.hypot(u, v) - 1) * POND.rz + 4 * Math.sin(u * 4 + v * 3) + 2 * Math.cos(u * 9 - v * 4)
}

export function bank(x: number, z: number) {
  const river = Math.abs(x - riverX(z)) - riverHalfWidth(z)
  return Math.min(pondEdge(x, z), river, manilaWaterEdge(x, z), harborEdge(x, z))
}

// Dredge the cargo basin into the west headland. Its two slips reconnect
// with the open sea inside the island's existing swimming boundary.
export function harborEdge(x: number, z: number) {
  return Math.max(x + 1701, Math.abs(z - 1362) - 43)
}

export function fieldEdge(x: number, z: number) {
  return Math.max(Math.abs(x - MILL.x) - 69, Math.abs(z - MILL.z) - 47)
}

// Round the bends while keeping road ends, fords and entrances in place.
function trail(...points: [number, number][]) {
  let line = points.map(([x, z]) => ({ x, z }))
  for (let pass = 0; pass < 2; pass++) {
    const result = [line[0]]
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i]
      for (const t of [0.25, 0.75]) result.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })
    }
    result.push(line.at(-1)!)
    line = result
  }
  return line
}

function entry(point: { x: number; z: number }): [number, number] {
  return [point.x, point.z]
}
const [north, south] = FORDS
const westShore: [number, number] = [-378, -2]
const crossroads: [number, number] = [-112, -96]
export const villageEntry = { x: 51, z: -596 }
const farm: [number, number] = [MILL.x, MILL.z + 9]
const lighthouse: [number, number] = [BEACON.x + 9, BEACON.z]
const beaconTrack: [number, number][] = [
  [-1071, 160],
  [-1145, 242],
  [-1261, 232],
  [-1352, 268],
  [-1483, 230],
  [-1561, 256],
  lighthouse,
]
const farBank: [number, number] = [riverX(south) + 98, south]
const stoneGate: [number, number] = [ARCH.x, ARCH.z + 44]
export const trailWidth = 4.4
export const northTrail = trail(
  [3, 2],
  [68, 62],
  [122, 54],
  [195, 96],
  [riverX(north) - 93, north],
  [riverX(north) - 53, north],
  [riverX(north) + 54, north],
  [riverX(north) + 84, north],
  [396, 209],
  [485, 277],
  [540, 352],
  [577, 367],
)
// Both approaches meet below the fence. Only the last stretch reaches the gate.
export const tipAccess = trail(
  entry(northTrail.at(-1)!),
  [648, 392],
  [706, 405],
  [746, 405],
  [778, 397],
  [801, 393],
)
export const gateTrail = trail([577, 367], entry(summitGate))
// The old north trail now reaches the southern end of Pampang Drive.
export const manilaTrail = trail(
  [0, 4],
  [3, 51],
  [-32, 137],
  [24, 219],
  [17, 338],
  [-55, 429],
  [-33, 543],
  [0, 607],
  [-4, 643],
  [-52, 679],
  [-52, 730],
)
// The northern trail doubles back at the lake rim. Stay on the dry side
// of the stream all the way down to the pool beneath the main falls.
export const tinagoTrail = trail(
  [-701.75, 444.04],
  [-693, 426],
  [-700, 405],
  [-690, 383],
  [-684, 368],
  [-665, 360],
  [-655, 353],
  [-659, 342],
  [-654, 331],
  [-639, 326],
  [-637, 321],
  [-644, 322],
)
export const pansolTrail = trail([-1136, -566], [-1116, -571], [-1109, -570], [-1113, -565])
export const trails = [
  trail([-3, 2], [-29, 30], [-40, 69], [-112, 102], [-118, 155], [-162, 182], [-162, 219]),
  trail(
    [-162, 203],
    [-221, 204],
    [-271, 178],
    [-386, 168],
    [-434, 199],
    [-478, 259],
    [-539, 274],
    [-539, 250],
    [-539, 206],
    [-539, 188],
    [-468, 118],
    [-454, 100],
    [-438, 24],
    westShore,
  ),
  trail([-3, -2], [-23, -44], [-86, -56], crossroads),
  trail(crossroads, [-220, -33], [-253, -8], [-308, -21], westShore),
  trail(westShore, [-500, 38], [-655, 4], [-735, 93], [-924, 82], [-993, 173], ...beaconTrack),
  trail(crossroads, [-250, -189], [-320, -262], [-404, -248], [-453, -283], farm),
  trail(
    farm,
    [-627, -238],
    [-689, -282],
    [-772, -248],
    [-883, -271],
    [-981, -164],
    [-976, -62],
    [-1034, 52],
    beaconTrack[0],
  ),
  manilaTrail,
  northTrail,
  tipAccess,
  gateTrail,
  haulRoad,
  trail([0, -3], [23, -85], [-20, -290], [85, -383], [73, -469]).concat(
    trail(
      [73, -469],
      [139, -546],
      [riverX(south) - 80, south],
      farBank,
      [433 + eastBankExtension, -610],
      [404 + eastBankExtension, -739],
      [451 + eastBankExtension, -751],
      [484 + eastBankExtension, -779],
      [540 + eastBankExtension, -844],
      stoneGate,
      [ARCH.x, ARCH.z - 31],
    ).slice(1),
  ),
  trail([73, -469], [44, -521], entry(villageEntry)),
  trail(
    farm,
    [-539, -232],
    [-602, -239],
    [-652, -345],
    [-616, -481],
    [-437, -542],
    [-352, -465],
    [-188, -525],
    [-102, -465],
    [73, -469],
  ),
  trail(
    [706, 405],
    [781, 409],
    [823, 441],
    [834, 511],
    [931, 552],
    [1155, 554],
    [1405, 467],
    [1598, 346],
    [1586, 142],
    [1630, -52],
    [1582, -293],
    [1505, -443],
    [1276, -532],
    [998, -552],
    [786 + eastBankExtension, -550],
    [653 + eastBankExtension, -588],
    [584 + eastBankExtension, -620],
    [650 + eastBankExtension, -761],
    stoneGate,
  ),
  tinagoTrail,
  pansolTrail,
]

// Index segments once. Grass generation and collision placement sample the same narrow clearings.
const paths = new Map<number, Segment[]>()
const cell = 64
const key = (i: number, j: number) => i + j * 128
for (const s of segments(trails)) {
  const i = Math.floor((Math.min(s.x, s.x + s.dx) - 12) / cell)
  const j = Math.floor((Math.min(s.z, s.z + s.dz) - 12) / cell)
  for (let u = i; u * cell <= Math.max(s.x, s.x + s.dx) + 12; u++) {
    for (let v = j; v * cell <= Math.max(s.z, s.z + s.dz) + 12; v++) {
      const k = key(u, v)
      if (!paths.has(k)) paths.set(k, [])
      paths.get(k)!.push(s)
    }
  }
}

export function trailDistance(x: number, z: number) {
  const lines = paths.get(key(Math.floor(x / cell), Math.floor(z / cell)))
  return lines ? pathDistance(lines, x, z) - trailWidth / 2 : Infinity
}
