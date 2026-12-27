import { FORDS, northTrail, riverHalfWidth, riverX, smooth, tipAccess } from "../geography.js"
import { projection, segments } from "../paths.js"
import { lotDistance, plot } from "../plots.js"
import { fenceRadius, nearestCut, onRoad, summit, summitDistance } from "./route.js"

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
function yard(kind: YardKind, name: string, metres: number, offset: number, width: number, depth: number) {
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
  yard("depot", "Transfer Station", 294, 17, 36, 16),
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
  [31, 310],
  [45, 293],
  [60, 273],
  [75, 249],
  [91, 222],
  [107, 191],
  [116, 167],
  [124, 146],
  [134, 126],
  [145, 109],
  [158, 101],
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
  if (x < 198 || x > 730 || z < 66 || z > 434) return height
  let gap = 34 ** 2,
    grade = height
  for (const s of cuts) {
    if (x < s.x - 34 || x > s.x + s.dx + 34) continue
    const t = projection(s, x, z),
      u = s.x + t * s.dx,
      v = s.z + t * s.dz
    const d = (x - u) ** 2 + (z - v) ** 2
    if (d >= gap) continue
    gap = d
    const west = 0.25 * (crossing - halfWidth - u)
    const east = 0.2 * (u - crossing - halfWidth) + 0.226 * (v - FORDS[0])
    const shoulder = 95.5 + 6 * smooth(581, 643, u) - 10 * smooth(647, 706, u)
    grade = Math.min(shoulder, Math.max(0, west, east))
  }
  const blend = (1 - smooth(5.4, 34, Math.sqrt(gap))) * smooth(198, 225, x) * (1 - smooth(706, 730, x))
  return height + (grade - height) * blend
}

export function ashGrade(x: number, z: number, height: number) {
  if (x < 335 || x > 819 || z < 344 || z > 838) return height
  const r = summitDistance(x, z)
  const approach = z < 402 ? 1 - smooth(7, 32, Math.abs(x - summit.x)) : 0
  if (r >= 242) return height + (95.1 - height) * approach * smooth(344, 354, z)
  if (r <= 17) return summit.height
  const dx = x - summit.x,
    dz = z - summit.z
  // The lower rim faces the wooded valley to the north. The southern gate
  // stays level with the highland path, and the crown is a small flat cap.
  const a = Math.atan2(dx, -dz)
  const ledge = 76 + 22 * Math.cos(a) + 2 * Math.sin(4 * a) + 1.3 * Math.sin(12 * a)
  const folds =
    3.6 * Math.sin(17 * a + r * 0.027) +
    2.9 * Math.cos(x * 0.092 + z * 0.121) +
    1.15 * Math.sin(x * 0.3 - z * 0.24)
  const rubble = 0.42 * Math.sin(z * 0.73 + x * 0.31) + 0.24 * Math.cos(z * 1.12 - x * 0.41)
  const ridges =
    (7.1 * Math.sin(a * 4 + 0.61) + 4.21 * Math.cos(a * 7 + r * 0.067)) * (1 - smooth(124, 164, r))
  const raw = cone(r) + (folds + rubble + ridges) * smooth(17, 49, r)
  // A narrow apron lets walkers circle the old tipping floor inside the fence.
  let y = raw + (ledge - raw) * smooth(140, fenceRadius - 14, r)
  if (r > fenceRadius + 3) {
    const outer = y + (height - y) * smooth(fenceRadius + 3, 242, r)
    const pass = 95.1 + 2.9 * smooth(354, 410, z)
    const shoulder = (1 - smooth(7, 32, Math.abs(x - summit.x))) * (1 - smooth(400, 411, z))
    return outer + (pass - outer) * shoulder
  }
  const cut = nearestCut(x, z)
  // Make room for the ruined buildings before cutting the final road profile.
  let shoulder = 15
  for (const p of yards) {
    if (Math.abs(x - p.x) > 35 || Math.abs(z - p.z) > 35) continue
    const d = lotDistance(p, x, z)
    if (d < 12) {
      y += (p.y - y) * (1 - smooth(1, 12, d))
      shoulder = Math.min(shoulder, 6.5 + 8.5 * smooth(0.5, 9, d))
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
