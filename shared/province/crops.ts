import { grid } from "../baguio/roads.js"
import { bank, fieldEdge, inland, OGRE_CLEARING, smooth } from "../geography.js"
import { randomSequence } from "../random.js"
import { watercourse } from "./water.js"
import { mayon, sandWidth } from "./relief.js"

export type CropType = "palay" | "seedlings" | "cane" | "taro" | "stubble"
export const fieldRoadMargin = 2.6
export const crops = {
  palay: { soil: "#bfab4a", blade: 0xf1ce58, spacing: 0.78 },
  seedlings: { soil: "#86b941", blade: 0x96c641, spacing: 0.72 },
  cane: { soil: "#56843d", blade: 0x7ea43e, spacing: 1.21 },
  taro: { soil: "#639752", blade: 0x70af46, spacing: 1.35 },
  stubble: { soil: "#b49560", blade: 0xc9ad64, spacing: 0.98 },
}
type Point = { x: number; z: number }
type Corner = [x: number, z: number]
export type Paddy = Point & {
  loop: Point[]
  crop: CropType
  fallow: boolean
  seed: number
  cos: number
  sin: number
  radius: number
}
const parcels = grid<Paddy>(28)
const overlaps = new Map<Paddy, Paddy[]>()
export const paddies: Paddy[] = []

// Survey four corners of each growing area. The common bend in each row
// keeps adjoining bunds joined. Split holdings at different widths and
// leave a few unplanted pockets along the roads for grazing and shade.
function tract(
  cols: number,
  rows: number,
  a: Corner,
  b: Corner,
  c: Corner,
  d: Corner,
  seed: number,
  highland = false,
) {
  const random = randomSequence(seed)
  const previous = paddies.length
  const at = (u: number, v: number) => {
    const row = v / rows,
      fraction = u / cols
    const t = fraction + 0.064 * Math.sin(5 * row + seed * 0.4 + 0.64 * fraction)
    const f = row + 0.046 * Math.cos(5 * t + seed * 2 + row) + 0.025 * Math.sin(13 * t + seed + 0.8 * row)
    return {
      x: (a[0] + (b[0] - a[0]) * t) * (1 - f) + (c[0] + (d[0] - c[0]) * t) * f,
      z: (a[1] + (b[1] - a[1]) * t) * (1 - f) + (c[1] + (d[1] - c[1]) * t) * f,
    }
  }
  for (let row = 0; row < rows; row++) {
    const fallow = random()
    let first = 0.47 * random()
    while (first < cols - 0.49) {
      let end = Math.min(cols, first + 0.68 + random() * 0.87)
      if (end > cols - 0.54) end = cols - 0.14 * random()
      const width = end - first
      const centre = at((first + end) * 0.5, row + 0.5)
      const loop: Point[] = []
      for (let i = 0; i <= 5; i++) loop.push(at(first + (width * i) / 5, row))
      for (let i = 5; i >= 0; i--) loop.push(at(first + (width * i) / 5, row + 1))
      first = end
      const { x, z } = centre
      const radius = Math.max(...loop.map((p) => Math.hypot(p.x - x, p.z - z)))
      if (
        random() < 0.1 ||
        fieldEdge(x, z) < radius - 3 ||
        bank(x, z) < radius ||
        inland(x, z) < radius + sandWidth(x, z) + 14 ||
        (watercourse(x, z)?.edge ?? Infinity) < radius + 4
      )
        continue
      const s = random() * 0.77 + fallow * 0.23
      // The volcanic apron and the steep southern ridge above the highway
      // carry upland crops. The floodplain and gentler toes can hold water.
      const upland = highland || Math.hypot(x - mayon.x, z - mayon.z) < 325 ||
        (x < -1150 && x > -1390 && z > 300 && z < 437)
      const crop: CropType = upland
        ? s < 0.68
          ? "cane"
          : "taro"
        : s < 0.37
          ? "seedlings"
          : s < 0.69
            ? "palay"
            : s < 0.79
              ? "taro"
              : s < 0.92
                ? "stubble"
                : "cane"
      const theta =
        Math.atan2(loop[5].z - loop[0].z, loop[5].x - loop[0].x) + (random() < 0.28 ? Math.PI / 2 : 0)
      const fieldSeed = Math.floor(random() * 0x7fffffff)
      const parcel = {
        x,
        z,
        loop,
        crop,
        radius,
        seed: fieldSeed,
        fallow: isRice(crop) && (fieldSeed % 7 === 0 || (crop === "stubble" && fieldSeed % 7 >= 4)),
        cos: Math.cos(theta),
        sin: Math.sin(theta),
      }
      // Leave entire parcels as pasture at the clearing. A bund through
      // the middle of a charge can trap a runner in the irrigation ditch.
      const clearing = OGRE_CLEARING
      const d = (x - clearing.x) ** 2 + (z - clearing.z) ** 2
      if (d <= clearing.radius ** 2 || (d < (radius + clearing.radius) ** 2 &&
          edgeSquared(parcel, clearing.x, clearing.z) < clearing.radius ** 2)) continue
      // Tracts were surveyed independently. The first owner keeps a
      // disputed strip. Its outer edge also bounds the adjoining bed.
      if (fieldAt(x, z)) continue
      const adjacent = paddies.slice(0, previous).filter((other) =>
        (x - other.x) ** 2 + (z - other.z) ** 2 < (radius + other.radius + 4) ** 2,
      )
      if (adjacent.length) overlaps.set(parcel, adjacent)
      paddies.push(parcel)
      parcels.add(x, z, radius + 9, radius + 9, parcel)
    }
  }
}

tract(8, 7, [-1026, -320], [-632, -300], [-1065, 111], [-612, 62], 311)
tract(6, 4, [-678, -200], [-445, -202], [-663, 25], [-411, 23], 915)
tract(7, 6, [-382, -398], [-117, -449], [-434, -105], [-120, -139], 663)
tract(9, 3, [-726, -464], [-318, -408], [-722, -347], [-343, -298], 424)
tract(6, 5, [-416, 203], [-191, 259], [-468, 451], [-246, 505], 941)
tract(5, 4, [-245, 350], [-40, 427], [-294, 523], [-91, 604], 618)
tract(5, 4, [-1170, 312], [-955, 240], [-1133, 512], [-930, 484], 728, true)
tract(6, 3, [-1515, 367], [-1260, 296], [-1372, 533], [-1133, 459], 834)
tract(4, 2, [-1370, -203], [-1171, -230], [-1331, -105], [-1140, -144], 672, true)
tract(5, 3, [-852, -788], [-622, -726], [-802, -628], [-603, -596], 341, true)
tract(5, 3, [-1416, -794], [-1180, -847], [-1399, -702], [-1136, -718], 721)
tract(4, 4, [-98, -373], [2, -332], [-145, -179], [-12, -169], 518)

export const fieldsNear = parcels.near
export function isRice(crop: CropType) {
  return crop === "palay" || crop === "seedlings" || crop === "stubble"
}

function edgeSquared(field: Paddy, x: number, z: number) {
  let edge = Infinity
  let a = field.loop.at(-1)!
  for (const b of field.loop) {
    const dx = b.x - a.x,
      dz = b.z - a.z
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)))
    edge = Math.min(edge, (x - a.x - t * dx) ** 2 + (z - a.z - t * dz) ** 2)
    a = b
  }
  return edge
}

export function fieldAt(x: number, z: number) {
  if (x > 20 || x < -1560 || z > 655 || z < -874) return
  for (const field of parcels.near(x, z)) {
    if ((field.x - x) ** 2 + (field.z - z) ** 2 > field.radius ** 2) continue
    let inside = false
    let a = field.loop.at(-1)!
    for (const b of field.loop) {
      if (a.z > z !== b.z > z && x < ((z - a.z) * (b.x - a.x)) / (b.z - a.z) + a.x) inside = !inside
      a = b
    }
    if (!inside) continue
    let edge = edgeSquared(field, x, z)
    const neighbors = overlaps.get(field)
    if (neighbors)
      for (const other of neighbors)
        if ((x - other.x) ** 2 + (z - other.z) ** 2 < (other.radius + 4.2) ** 2)
          edge = Math.min(edge, edgeSquared(other, x, z))
    return { field, gap: Math.sqrt(edge) }
  }
}

// Upland cane and taro retain their original contours.
// A raised bund breaks into the narrow mud channel around each field.
// The centre keeps the broad roll of the original hillside.
export function dryFieldHeight(gap: number) {
  if (gap <= 0 || gap >= 3) return 0
  return smooth(0, 0.53, gap) * (0.16 - 0.24 * smooth(0.58, 1.56, gap)) * (1 - smooth(1.75, 3, gap))
}
