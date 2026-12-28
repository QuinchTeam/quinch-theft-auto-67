import { BEACON, smooth, tinagoTrail } from "../geography.js"
import { projection, segments } from "../paths.js"
import { crater, islandRim, riverGrade, taal, type Watercourse } from "./water.js"

export const mayon = { x: -1274, z: -478, rim: 16, base: 346 }

// Height along the footpath, measured from the Orchard Road junction.
// The lake rim remains high while the descent turns back into the gorge.
const levels = [
  [0, 42],
  [10, 42],
  [52, 73],
  [64, 74],
  [94, 72],
  [102, 69],
  [143, 37],
  [151, 35.8],
  [162, 35.4],
]
let walk = 0
const bends = segments([tinagoTrail]).map((segment) => {
  const length = Math.sqrt(segment.length2),
    start = walk
  walk += length
  return { ...segment, length, start }
})
export function footpathGrade(x: number, z: number, ground: number) {
  if (x < -714 || x > -625 || z < 314 || z > 448) return ground
  let weight = 0,
    sum = 0,
    strength = 0
  for (const b of bends) {
    if (Math.abs(x - b.x) > 15 || Math.abs(z - b.z) > 15) continue
    const t = projection(b, x, z)
    const distance = Math.hypot(x - b.x - t * b.dx, z - b.z - t * b.dz)
    if (distance >= 9) continue
    const along = b.start + t * b.length
    const amount = (1 - smooth(2.2, 9, distance)) * smooth(10, 19, along) * (1 - smooth(137, 151, along))
    if (!amount) continue
    const i = levels.findIndex(([s]) => along <= s)
    const [start, low] = levels[i - 1],
      [end, high] = levels[i]
    const y = low + ((high - low) * (along - start)) / (end - start)
    const w = (b.length * amount) / (0.59 + distance ** 3)
    weight += w
    sum += w * y
    strength = Math.max(strength, amount)
  }
  return weight ? ground + (sum / weight - ground) * strength : ground
}

export function sandWidth(x: number, z: number) {
  if (x > -410 || z > 545) return 0
  const weight = (1 - smooth(-614, -410, x)) * (1 - smooth(377, 545, z))
  const point = smooth(48, 131, Math.hypot(x - BEACON.x, z - BEACON.z))
  return (
    weight *
    point *
    (22 +
      10 * Math.sin(x * 0.011 + 0.018 * z) +
      6 * Math.cos(z * 0.031 - x * 0.017) +
      9 * Math.cos(0.008 * z - 0.01 * x) ** 4)
  )
}

// Broad alluvial fan below the summit. Narrow rain cuts become long ridges
// where they reach the tree line. The lip is higher on the north-east rim.
function cone(x: number, z: number, base: number) {
  const dx = x - mayon.x,
    dz = z - mayon.z
  const d = Math.hypot(dx, dz)
  if (d > 415) return base
  const a = Math.atan2(dz, dx)
  const flutes =
    Math.cos(13 * a + 0.013 * d) + 0.58 * Math.sin(22 * a - 0.023 * d) + 0.27 * Math.cos(41 * a + 0.043 * d)
  const spread = mayon.base + 36 * Math.sin(a * 3 + 0.53) + 24 * Math.cos(5 * a) + 17 * flutes
  const lip = mayon.rim + 1.7 * Math.sin(4 * a) + 1.2 * Math.cos(7 * a)
  const t = Math.max(0, 1 - Math.max(0, d - lip) / (spread - lip))
  const cuts =
    (5.6 * flutes + 2.2 * Math.sin(x * 0.18 - z * 0.22) + 1.8 * Math.cos(z * 0.61 + x * 0.24)) *
    smooth(10, 88, d)
  const y =
    19 +
    249 * t ** 1.72 +
    cuts * t ** 0.49 +
    (7 * Math.cos(a - 0.64) + 3 * Math.sin(6 * a)) * t ** 3 * smooth(0, lip, d) -
    32 * (1 - smooth(5, lip, d))
  return base + (y - base) * smooth(0, 0.27, t)
}

function knoll(x: number, z: number, cx: number, cz: number, rx: number, rz: number) {
  return Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2))
}

export function provinceRelief(x: number, z: number, base: number, shore: number) {
  if (x > -214 || z > 685) return base
  const fan = Math.hypot(x + 777, z - 325)
  // Forested watersheds, open fields near the windmill, then the southern
  // line of hills above the coast. Small gullies break up the long slopes.
  const folds =
    Math.sin(0.034 * x + 0.027 * z) +
    0.49 * Math.sin(0.043 * x - 0.087 * z) +
    0.25 * Math.cos(0.021 * x + 0.16 * z)
  let y = base
  if (fan < 358) {
    const spine = 88 + 19 * Math.sin(0.011 * x + 0.017 * z) + 7.6 * folds
    y += (spine - y) * (1 - smooth(61, 358, fan))
  }
  const foothills =
    66 * knoll(x, z, -873, -568, 145, 151) +
    63 * knoll(x, z, -602, -631, 142, 109) +
    46 * knoll(x, z, -1096, -591, 139, 143) +
    31 * knoll(x, z, -909, 38, 167, 140) +
    51 * knoll(x, z, -1248, 324, 241, 135) +
    26 * knoll(x, z, -1547, 374, 126, 97)
  y +=
    foothills *
    (1 + 0.16 * folds) *
    (1 - smooth(-620, -429, x)) *
    (1 - smooth(454, 641, z)) *
    smooth(85, 140, Math.hypot(x + 521, z + 281))
  // Narrow rice terraces and the floodplain grow out of softer relief.
  const plain =
    smooth(-1040, -834, x) * (1 - smooth(-322, -214, x)) * smooth(-470, -352, z) * (1 - smooth(39, 208, z))
  y +=
    (14 + 0.24 * (y - 14) + 1.18 * folds - y) * 0.84 * plain * smooth(85, 199, Math.hypot(x + 521, z + 281))
  y = cone(x, z, y)
  const d = Math.hypot((x - taal.x) * 0.82, z - taal.z)
  if (d < 265) {
    const rim = (1 - smooth(172, 265, d)) * smooth(105, 162, d)
    const high = 41 + 7 * folds + 15 * Math.cos(0.034 * x - 0.025 * z)
    y += (high - y) * rim
    const inner = islandRim(x, z)
    if (inner < 0) {
      // A high western lip shelters the crater. The gentler eastern
      // slope has shallow rain channels and a broad landing by the pens.
      const u = x - crater.x,
        v = z - crater.z
      const radius = Math.hypot(u * 0.82, v),
        a = Math.atan2(v, u)
      const crest = 51 - 5 * Math.cos(a + 0.35) + 2.5 * Math.sin(3 * a) + 2.1 * Math.sin(7 * a + 0.42)
      const t = Math.min(1, -inner / (radius - inner - 26))
      const ribs =
        2.8 * Math.sin(10 * a + 0.054 * radius) + 1.4 * Math.sin(18 * a - 0.038 * radius) + 0.8 * folds
      y = taal.level + (crest - taal.level) * t ** 1.21 + ribs * 4 * t * (1 - t)
    }
  }
  // Keep the transplanted lighthouse on a low promontory above the surf.
  const beacon = Math.hypot(x - BEACON.x, z - BEACON.z)
  if (beacon < 77) y += (BEACON.height - y) * (1 - smooth(10, 77, beacon))
  const sand = sandWidth(x, z)
  if (sand > 0) {
    const dune = Math.max(0.074 * shore, shore * 0.119 + 0.21 * folds)
    y += (dune - y) * (1 - smooth(sand + 13, sand + 63, shore)) * smooth(0, 15, sand)
  }
  return y
}

export function provinceBed(x: number, z: number, base: number, shore: number, w: Watercourse | undefined) {
  if (!w) return base
  const bed = riverGrade(x, z, base, w)
  // A tidal inlet takes the sea-level last reach down to the beach.
  if (w.kind !== "Pansol" || shore >= 45) return bed
  const margin = smooth(0, 7, w.edge)
  const channel = base + (bed - base) * smooth(-7, 0, shore)
  return channel + (base - channel) * margin * (1 - smooth(0, 45, shore))
}
