import { FORDS, northTrail, riverHalfWidth, riverX, smooth, tipAccess } from "../geography.js"
import { groundRelief } from "../erosion.js"
import { projection, segments } from "../paths.js"
import { localPoint, lotDistance, plot } from "../plots.js"
import { fenceRadius, nearestCut, onRoad, rimRadius, roadStation, slopeRadius, summit } from "./route.js"

type YardKind =
  | "gate"
  | "weighbridge"
  | "salvage"
  | "compressor"
  | "refuge"
  | "depot"
  | "village"
  | "tip"
  | "crane"
  | "bus"
  | "power"
  | "glass"
  | "weather"
  | "radio"
function yard(kind: YardKind, name: string, marker: number, offset: number, width: number, depth: number) {
  const metres = roadStation(marker)
  const p = onRoad(metres, offset)
  // The pad faces the road. Local -z is the shopfront.
  const angle = p.angle + (offset > 0 ? Math.PI : 0)
  return { ...plot(p.x, p.z, width, depth, angle), angle, kind, name, y: p.y, metres }
}
export const yards = [
  yard("gate", "The Breach", 13, -13, 13, 10),
  yard("weighbridge", "Scale House", 71, 14, 25, 12),
  yard("salvage", "Razor Yard", 149, 15, 30, 14),
  yard("compressor", "Press No. 3", 208, 16, 23, 13),
  yard("depot", "Transfer Station", 294, 20.6, 36, 16),
  yard("refuge", "Tin Roof Camp", 381, 16, 35, 15),
  yard("village", "Lost Row", 473, 15, 34, 15),
  yard("tip", "Lower Sink", 554, 16, 34, 16),
  yard("crane", "Cable End", 636, 16, 30, 15),
  yard("bus", "Last Stop", 727, 13, 22, 10),
  yard("power", "The Blackout", 814, 13, 22, 10),
  yard("glass", "Glass Shelf", 900, 13, 22, 10),
  yard("weather", "Frost Camp", 1003, 13, 18, 11),
  yard("radio", "Dead Air", 1110, 11, 13, 8),
]
export type Yard = (typeof yards)[number]

// Fit the rock to the successive turns of the road. A constant slope would
// leave an extremely high cutting on the approach and a wall below the ice.
const profile = [
  [17, 316],
  [31, 306],
  [45, 291],
  [60, 266],
  [75, 244],
  [91, 219],
  [107, 189],
  [116, 173],
  [124, 157],
  [134, 141],
  [145, 125],
  [158, 112],
  [182, 96],
]
function cone(r: number) {
  for (let i = 1; i < profile.length; i++)
    if (r < profile[i][0]) {
      const a = profile[i - 1],
        b = profile[i]
      return a[1] + ((b[1] - a[1]) * (r - a[0])) / (b[0] - a[0])
    }
  return 96
}

// Follow the old trail across the ford. Cut the east bank gradually so a
// chassis can clear the slope, keeping the riverbed and gate apron intact.
const crossing = riverX(FORDS[0])
const halfWidth = riverHalfWidth(FORDS[0])
const cuts = segments([northTrail, tipAccess]).filter((s) => s.x + s.dx > 185)
export function approachGrade(x: number, z: number, height: number) {
  if (x < 198 || x > 730 || z < 61 || z > 440) return height
  let gap = 34 ** 2,
    grade = height,
    bankSum = 0,
    weight = 0
  for (const s of cuts) {
    if (x < s.x - 34 || x > s.x + s.dx + 34) continue
    const t = projection(s, x, z),
      u = s.x + t * s.dx,
      v = s.z + t * s.dz
    const d = (x - u) ** 2 + (z - v) ** 2
    if (d >= 34 ** 2) continue
    const west = 0.25 * (crossing - halfWidth - u)
    const east = 0.2 * (u - crossing - halfWidth) + 0.226 * (v - FORDS[0])
    const shoulder = 95.5 + 6 * smooth(581, 643, u) - 10 * smooth(647, 706, u)
    const level = Math.min(shoulder, Math.max(0, west, east))
    if (d < gap) {
      gap = d
      grade = level
    }
    // Shape the inside bank of the bend above the ford using both
    // legs of the trail. Keep the centre and its shoulder unchanged.
    const w = Math.sqrt(s.length2) * (34 ** 2 / Math.max(1, d) - 1) ** 2
    bankSum += level * w
    weight += w
  }
  if (!weight) return height
  const distance = Math.sqrt(gap)
  grade += (bankSum / weight - grade) * smooth(5.4, 9.5, distance)
  const bank = Math.abs(x - riverX(z)) - riverHalfWidth(z)
  const blend =
    (1 - smooth(5.4, 34, distance)) * smooth(198, 225, x) * (1 - smooth(706, 730, x)) * smooth(0, 4, bank)
  return height + (grade - height) * blend
}

// Wind and rain carry ash down the ribs, with pockets of grass between.
// Shared by the overview and terrain tiles so the scar follows the survey.
export function ashCover(x: number, z: number) {
  if (x < 242 || x > 900 || z < 242 || z > 851) return 0
  const r = slopeRadius(x, z)
  const a = Math.atan2(x - summit.x, summit.z - z)
  const wash = 34 * Math.sin(a * 5 + 0.017 * r) + 18 * Math.cos(a * 13 - 0.013 * r)
  const erosion = Math.sin(0.083 * x + 0.112 * z) * 7 + Math.cos(z * 0.051 - x * 0.114) * 8
  const cover = 1 - smooth(117, 224, r + erosion + wash * smooth(95, 178, r))
  const garden = Math.hypot(Math.max(0, 831 - x), Math.max(0, z - 502))
  return (
    cover *
    smooth(0, 18, garden) *
    (1 - smooth(866, 900, x)) *
    (1 - smooth(811, 851, z)) *
    smooth(242, 328, z) *
    smooth(242, 301, x)
  )
}

export function ashGrade(x: number, z: number, height: number) {
  if (x < 242 || x > 900 || z < 223 || z > 857) return height
  const r = slopeRadius(x, z)
  if (r <= 17) return summit.height
  const dx = x - summit.x,
    dz = z - summit.z
  // The lower rim faces the wooded valley to the north. The southern gate
  // stays level with the highland path, and the crown is a small flat cap.
  const a = Math.atan2(dx, -dz)
  // A low toe runs out onto the BGC plain, while the raised saddle
  // continues south to Baguio. Gullies drain the western ribs to the river.
  const bench = 73 + 28 * Math.cos(a) + 5 * Math.sin(a) + 8 * Math.sin(4 * a) + 4 * Math.sin(9 * a)
  const ledge = bench + (98 - bench) * (1 - smooth(9, 43, Math.abs(dx))) * (1 - smooth(418, 469, z))
  let y: number
  if (r > fenceRadius) {
    const outside = Math.hypot(dx, dz) - rimRadius(a)
    // Leave room for Casa Rosa's court, the Parkway and the first BGC block.
    const limit = Math.max(
      0,
      Math.min(
        x - 242,
        900 - x,
        857 - z,
        z - (223 + 161 * smooth(429, 803, x)),
        Math.hypot(Math.max(0, 812 - x), Math.max(0, z - 473)),
        Math.hypot(Math.max(0, 835 - x), Math.max(0, z - 505)),
      ),
    )
    const reach = Math.min(156 + 24 * Math.sin(5 * a) + 18 * Math.sin(9 * a), outside + limit)
    const edge = Math.abs(x - riverX(z)) - riverHalfWidth(z)
    const weight = (1 - smooth(0, reach, outside)) * smooth(0, 72, edge)
    const ribs = 15 * Math.sin(a * 11 - outside * 0.017) + 5 * Math.sin(0.067 * x + 0.11 * z)
    const spur = ledge + (ribs - 0.22 * outside) * smooth(0, 47, outside)
      + groundRelief(x, z, 0.87) * smooth(0, 14, outside)
    const outer = height + (spur - height) * weight
    const pass = 95.1 + 2.9 * smooth(354, 410, z)
    const shoulder = (1 - smooth(7, 32, Math.abs(dx))) * smooth(336, 356, z) * (1 - smooth(404, 414, z))
    y = outer + (pass - outer) * shoulder
    if (outside > 16) return y
  } else {
    const folds =
      4.2 * Math.sin(17 * a + r * 0.027) +
      2.9 * Math.cos(x * 0.092 + z * 0.121) +
      1.15 * Math.sin(x * 0.3 - z * 0.24)
    const rubble = 0.42 * Math.sin(z * 0.73 + x * 0.31) + 0.24 * Math.cos(z * 1.12 - x * 0.41)
      + groundRelief(x, z, 1.23)
    const ridges = 10.5 * Math.sin(a * 4 + 0.61) + 6.3 * Math.cos(a * 7 + r * 0.057)
    // Spread the change in rim elevation over the whole lower mountain.
    // A short blend here would form a vertical ring under the first loop.
    const raw =
      cone(r) +
      (ledge - 96) * smooth(91, 180, r) +
      (folds + rubble + ridges) * smooth(17, 58, r) * (1 - smooth(129, 177, r))
    y = raw + (ledge - raw) * smooth(166, fenceRadius - 3, r)
  }
  // Rubbish and scree build long fans below the heavy salvage yards.
  // Start at the terrace and taper into the foothill before the fence.
  if (r > 99 && r < fenceRadius) {
    let fill = 0
    for (const p of yards) {
      if (p.y > 199 || y >= p.y || Math.abs(x - p.x) > 86 || Math.abs(z - p.z) > 86) continue
      const q = localPoint(p, x, z)
      const d = Math.hypot(Math.max(0, Math.abs(q.x) - p.width / 2), Math.max(0, Math.abs(q.z) - p.depth / 2))
      if (d > 64) continue
      const apron = (p.y - y - 0.92 * d) * (1 - smooth(1, 64, d))
      fill = Math.max(fill, apron)
    }
    y += fill * smooth(99, 120, r) * (1 - smooth(158, fenceRadius, r))
  }
  const cut = nearestCut(x, z)
  // Make room for the ruined buildings before cutting the final road profile.
  let shoulder = 15
  for (const p of yards) {
    if (Math.abs(x - p.x) > 35 || Math.abs(z - p.z) > 35) continue
    const d = lotDistance(p, x, z)
    if (d < 12) {
      y += (p.y - y) * (1 - smooth(1, 12, d))
      shoulder = Math.min(shoulder, 4.3 + 10.7 * smooth(0.5, 9, d))
    }
  }
  if (cut.distance < shoulder) {
    const roughness =
      0.047 * Math.sin(0.65 * cut.metres) + 0.025 * Math.cos(1.8 * cut.metres) + 0.015 * Math.sin(x + z)
    const rut = (cut.y + roughness) * smooth(17, 20, r) + summit.height * (1 - smooth(17, 20, r))
    y += (rut - y) * (1 - smooth(4.2, shoulder, cut.distance))
  }
  return Math.min(summit.height, y)
}
