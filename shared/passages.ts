import { fishWalk, places, type Place } from "./places.js"
import { basins, dyePools, raisedPools } from "./basins.js"
import { plot, lotDistance, type Rectangle } from "./plots.js"
import { citySolids, soffitOf, surfaceOf, type Solid } from "./baguio/city.js"
import { metroSolids } from "./bgc/city.js"
import { siteSolids } from "./smokey/sites.js"
import { crossingSolids } from "./metro/crossings.js"
import { manilaSolids } from "./metro/city.js"
import { waterfrontSolids } from "./waterfront/sites.js"
import { byTheBaySolids } from "./by-the-bay/sites.js"
import { farmSolids } from "./province/homes.js"
import { homesteads } from "./province/villages.js"
import { waysideSolids } from "./province/wayside.js"
import { carabaos } from "./province/herds.js"
import { fishingSolids } from "./province/fishing.js"
import { adornmentSolids } from "./province/adornments.js"
import { utilitySolids } from "./province/utilities.js"
import { basaltSolids } from "./province/basalt.js"
import { sidewalkHeight } from "./metro/sidewalks.js"
import { curbSupport } from "./curbs.js"
import { mallSolids } from "./moa/layout.js"
import { landmarkSolids } from "./landmarks.js"
import { caves, caveSolids } from "./palawan/caves.js"
import { seaStacks, stackSolids } from "./palawan/karst.js"
import { jettySolids } from "./palawan/landing.js"
import { resortSolids } from "./palawan/resort.js"
import { passSolids } from "./palawan/kayangan.js"
import { stationSolids } from "./stations.js"

export type Platform = Rectangle & { y: number }
export type Structure = Solid & { place: Place }

// A solid has foundations. A suspended floor can have two different travelers
// at the same x/z. The quay and steps have no usable space underneath.
export const boardwalk = fishWalk.slice(1).map(([x, z], i) => {
  const [ax, az] = fishWalk[i]
  return {
    ...plot((ax + x) / 2, (az + z) / 2, Math.hypot(x - ax, z - az) + 1.3, 2.9, Math.atan2(z - az, x - ax)),
    y: 2.47,
  }
})

export const veranda = {
  ...plot(places.veranda.x, -909.3, 75.4, 3.4),
  y: places.veranda.y + 4.32,
}
export const stairs: Platform[] = []
for (const side of [-1, 1]) {
  for (let i = 0; i < 24; i++) {
    stairs.push({
      ...plot(veranda.x + side * (veranda.width / 2 + (23.5 - i) * 0.42), veranda.z, 0.42, veranda.depth),
      y: places.veranda.y + (i + 1) * 0.18,
    })
  }
}

const cells = new Map<number, Solid[]>()
const stride = 512
const key = (x: number, z: number) => Math.floor(x / 16) + Math.floor(z / 16) * stride
export const structures: Structure[] = []
function structure(
  place: Place,
  x: number,
  z: number,
  width: number,
  depth: number,
  top: number,
  bottom = -Infinity,
  angle = 0,
): Structure {
  const p = places[place]
  const body = { ...plot(p.x + x, p.z + z, width, depth, angle), y: p.y + top, bottom: p.y + bottom, place }
  structures.push(body)
  register(body)
  return body
}
function exterior(...args: Parameters<typeof structure>) {
  const body = structure(...args)
  body.climb = true
  body.climbBase = places[body.place].y
}
function register(body: Solid) {
  // Long galleries and ramps touch only a narrow band of the grid.
  // Index their rotated extents with space for the swept chassis.
  const { width, depth } = body
  const c = Math.abs(body.cos), s = Math.abs(body.sin)
  const rx = (width*c + depth*s) / 2 + 3, rz = (width*s + depth*c) / 2 + 3
  for (let i = Math.floor((body.x - rx) / 16); i <= Math.floor((body.x + rx) / 16); i++)
    for (let j = Math.floor((body.z - rz) / 16); j <= Math.floor((body.z + rz) / 16); j++) {
      const k = i + j * stride
      if (!cells.has(k)) cells.set(k, [])
      cells.get(k)!.push(body)
    }
}
for (const body of citySolids) register(body)
for (const body of landmarkSolids) register(body)
for (const cave of caves) for (const body of caveSolids(cave)) register(body)
for (const rock of seaStacks) for (const body of stackSolids(rock)) register(body)
for (const body of jettySolids) register(body)
for (const body of resortSolids) register(body)
for (const body of passSolids) register(body)
for (const body of metroSolids) register(body)
for (const body of mallSolids) register(body)
for (const body of siteSolids) register(body)
for (const body of crossingSolids) register(body)
for (const body of manilaSolids) register(body)
for (const body of waterfrontSolids) register(body)
for (const body of byTheBaySolids) register(body)
for (const b of homesteads) for (const body of farmSolids(b)) register(body)
for (const body of waysideSolids) register(body)
for (const body of fishingSolids) register(body)
for (const body of adornmentSolids) register(body)
for (const body of utilitySolids) register(body)
for (const body of basaltSolids) register(body)
for (const body of stationSolids) register(body)
for (const b of carabaos) register({ ...b, bottom: -Infinity, y: b.y + 1.45 })

exterior("veranda", 0, -4.3, veranda.width, veranda.depth, 4.32, 4.02)
structure("veranda", 0, -5.915, veranda.width, 0.14, 5.44, 4.32)
structure("veranda", 0, -2.664, 6.6, 0.14, 5.44, 4.32)
export const arcadePosts = [-37.49, -29.1, -20.5, -11.9, -3.3, 3.3, 11.9, 20.5, 29.1, 37.49]
for (const x of arcadePosts) structure("veranda", x, -5.73, 0.24, 0.24, 4.02)

export const halls = [-17, 17]
export const stalls: { x: number; z: number; hall: number; side: number; index: number }[] = []
for (const hall of halls) {
  exterior("market", 0, hall, 19.6, 29, 6.25, 5.54)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = side * 5.97,
        z = hall + (i - 2) * 5.42
      stalls.push({ x, z, hall, side, index: i })
      structure("market", x, z, 4.85, 5.2, 1.12)
      structure("market", side * 8.44, z, 0.24, 5.28, 5.54)
    }
  }
}
structure("market", 0, 0, 9, 5.2, 5.13, 4.94)
exterior("school", 0, 5, 30, 9, 5.04)
exterior("school", 0, -1.3, 31, 3.7, 4.5, 4.24)
exterior("ice", 0, 1.8, 17, 15.8, 9.1)
for (const x of [5.34, 7.55]) structure("ice", x, -7.29, 1.84, 1.84, 7.1)
for (let i = 0; i < 3; i++) structure("ice", -5.726 + i * 1.266, -8.777, 1.21, 2.21, 0.34 + (4 - i) * 0.457)
exterior("kiln", 5, 7, 21, 6.6, 4.1)
exterior("kiln", 12, 7, 4.5, 4.5, 13.2)
// There is no room to stand between the jar display and its low roof.
structure("kiln", -12, -11, 10, 3.5, 4.15)
exterior("kiln", -12, -11, 10.92, 4.13, 4.15, 4)
structure("kiln", -12, -8.79, 5.81, 0.1, 4.82, 3.49)
for (const x of [-5.43, -0.57]) structure("lantern", x, 5.74, 0.23, 0.25, 9.52)
structure("lantern", -3, 5.5, 9.56, 0.29, 11.06, 2.9)
structure("lantern", -3, 5.42, 4.55, 0.61, 2.91)
exterior("shipyard", 1, 0, 5, 18, 3.05)
exterior("wreck", 0, -1, 11.6, 11, 7.1)
exterior("wreck", 0, 6.7, 6.2, 5, 7.1)
exterior("wreck", 0, -2.787, 6.52, 4.58, 10.55)
structure("wreck", -8.7, 11, 4.26, 0.2, 2.44)
for (const pool of dyePools) {
  const vat = pool.x - places.dyers.x,
    z = pool.z - places.dyers.z
  structure("dyers", vat, z, pool.rx * 2, pool.rz * 2, pool.bed - places.dyers.y)
  for (const side of [-1, 1]) {
    structure("dyers", vat + pool.rx * side, z, 0.13, 1.63, 1.35)
    structure("dyers", vat, z + pool.rz * side, 1.63, 0.13, 1.35)
  }
}
structure("dyers", -6.38, -3.44, 2.61, 1.56, 1.12)
structure("dyers", 6.837, 5, 2.61, 1.56, 1.12)
structure("spring", 4, 4, 4.5, 4.4, 12)
const plaza = basins.plaza
const fx = plaza.x - places.plaza.x,
  fz = plaza.z - places.plaza.z
structure("plaza", fx, fz, 5.8, 5.8, plaza.bed - places.plaza.y)
structure("plaza", fx, fz, 1.4, 1.4, 2.36)
for (let i = 0; i < 16; i++) {
  const a = ((i + 0.5) * Math.PI) / 8
  structure("plaza", fx + 2.78 * Math.cos(a), fz + 2.78 * Math.sin(a), 0.36, 1.11, 1, -Infinity, a)
}
// Elevated basins support a landing on the submerged floor, while preserving
// the overhang and its headroom for people below.
export const bowlLedges: Solid[] = []
for (const bowl of raisedPools) {
  const slices = Math.ceil(bowl.rz * 4)
  const depth = (2 * bowl.rz) / slices
  for (let i = 0; i < slices; i++) {
    const dz = (i + 0.5) * depth - bowl.rz
    const width = 2 * bowl.rx * Math.sqrt(1 - (dz / bowl.rz) ** 2)
    // Adjacent strips overlap by a millimetre so the centerline never falls
    // through the seam due to floating-point rounding.
    const ledge = {
      ...plot(bowl.x, bowl.z + dz, width, depth + 0.001),
      bottom: bowl.bed - 0.23,
      y: bowl.bed,
      climb: true,
      climbBase: -Infinity,
    }
    bowlLedges.push(ledge)
    register(ledge)
  }
}
exterior("plaza", 0, 0, 9.7, 9.7, 6.5, 4.39)
for (let i = 0; i < 8; i++) {
  const a = ((i + 0.5) * Math.PI) / 4
  structure("plaza", 4.798 * Math.sin(a), 4.798 * Math.cos(a), 0.34, 0.34, 4.39)
}
export const grove = {
  plaza: [
    [-20, -14, 10],
    [-9, -16, 8],
    [20, 12, 11],
    [21, -13, 8],
    [-22, 14, 9],
    [10, 16, 9],
  ],
  spring: [
    [-17, 13, 8],
    [15, 15, 11],
    [18, -10, 8],
    [-10, -17, 6],
    [5, -15, 8],
    [-6, 17, 8],
    [-20, -16, 10],
  ],
  garden: [
    [15, -9, 6.6],
    [-15, 10, 7.5],
  ],
} as const
for (const place of ["plaza", "spring", "garden"] as const) {
  for (const [x, z, h] of grove[place]) structure(place, x, z, 0.67, 0.67, h * 0.63)
}
exterior("terminal", 8, 0, 3.1, 3.1, 12.1)
exterior("terminal", -7.426, 0, 8.98, 4.51, 4.27, 3.86)
for (const x of [-10.46, -4.38]) structure("terminal", x, 0, 0.39, 0.39, 3.86)
for (let i = -3; i <= 3; i++) structure("school", i * 4.95, -2.89, 0.22, 0.24, 4.24)
export const dryingRacks = [
  [-13, 6],
  [-13, 0],
  [-13, -6],
  [-3, -6],
  [7, -6],
  [10, 2],
  [10, 8],
]
for (const [x, z] of dryingRacks) structure("racks", x, z, 7.8, 2.25, 1.02)
export const beds = [
  [-11, 6],
  [-10, -7],
  [9, -8],
  [9, 6],
]
for (const [x, z] of beds) structure("garden", x, z, 7, 3.8, 0.78)
export const gardenWalls = [
  [0, 22, 51, 0.64],
  [25.2, 0, 0.64, 44],
  [0, -22, 51, 0.64],
  [-25.2, 15, 0.64, 14],
  [-25.2, -10.3, 0.64, 23.4],
  [-16, -10, 0.62, 13],
] as const
for (const [x, z, w, d] of gardenWalls) structure("spring", x, z, w, d, 3.3)

const none: Solid[] = []
export function nearbyStructures(x: number, z: number) {
  return cells.get(key(x, z)) ?? none
}

export function intersectsStructure(x: number, z: number, low: number, high: number, padding: number) {
  return nearbyStructures(x, z).some(
    (s) =>
      high > s.bottom &&
      lotDistance(s, x, z) < padding &&
      low < surfaceOf(s, x, z) &&
      high > soffitOf(s, x, z),
  )
}

export const headroom = 1.82

// A wall grip or a jump can rise in place, without ever taking a horizontal step.
export function ceiling(x: number, z: number, feet: number) {
  let limit = Infinity
  for (const s of nearbyStructures(x, z)) {
    if (s.bottom > -Infinity && lotDistance(s, x, z) < 0.24 && feet < surfaceOf(s, x, z) - 0.39)
      limit = Math.min(limit, soffitOf(s, x, z))
  }
  return limit
}

// Descending through a thin floor on a long tick must still land on it.
export function upperSupport(x: number, z: number, feet: number) {
  let surface = x < 0 && z > 500 ? sidewalkHeight(x, z, feet) : curbSupport(x, z, feet)
  for (const s of nearbyStructures(x, z)) {
    if (
      s.bottom > -Infinity &&
      feet >= s.bottom - 0.39 &&
      lotDistance(s, x, z) <= 0 &&
      feet >= surfaceOf(s, x, z) - 0.39
    )
      surface = Math.max(surface, surfaceOf(s, x, z))
  }
  return surface
}
