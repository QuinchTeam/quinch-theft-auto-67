import { bank, inland, riverHalfWidth, riverX, smooth, trailDistance } from "../geography.js"
import { randomSequence } from "../random.js"
import { groundRelief } from "../erosion.js"
import { homeClearance } from "./homes.js"
import { closestRoute, grid } from "./roads.js"

// Leave the stilt town and the plain beside Bonifacio on sand.
export function rockyCoast(x: number, z: number) {
  return smooth(748, 848, x) * (1 - smooth(682, 814, z))
}

// The south cliffs run nearly parallel to several of the island's radial
// survey lines. A metre up one of those rays can be only 30 cm inland.
// Walk the actual waterline once, then measure the mountain perpendicular
// to it. Rocks, footpaths and the wave wash use this same contour.
function shoreSurvey() {
  const points: { x: number; z: number }[] = []
  for (let i = 0; i <= 3200; i++) {
    const a = 1.09 + 0.00045 * i
    const u = Math.sin(a),
      v = Math.cos(a)
    const radius = inland(u, v) + 1
    const x = u * radius,
      z = v * radius
    const last = points.at(-1)
    if (!last || (x - last.x) ** 2 + (z - last.z) ** 2 >= 9) points.push({ x, z })
  }
  return points.map(({ x, z }, i) => {
    const a = points[Math.max(0, i - 1)]
    const b = points[Math.min(points.length - 1, i + 1)]
    const width = Math.hypot(b.x - a.x, b.z - a.z)
    return { x, z, nx: (a.z - b.z) / width, nz: (b.x - a.x) / width }
  })
}
export const headlands = shoreSurvey()

const west = 720,
  south = -1080,
  step = 6,
  cols = 204,
  rows = 330,
  reach = 300
function surveyDistance() {
  const field = new Float32Array(cols * rows).fill(reach ** 2)
  const radius = reach / step
  for (const p of headlands) {
    const i = Math.floor((p.x - west) / step)
    const j = Math.floor((p.z - south) / step)
    for (let v = Math.max(0, j - radius); v <= Math.min(rows - 1, j + radius); v++) {
      const dz = (p.z - south - v * step) ** 2
      const end = Math.min(cols - 1, i + radius)
      for (let u = Math.max(0, i - radius); u <= end; u++) {
        const k = v * cols + u
        const d = (p.x - west - u * step) ** 2 + dz
        if (d < field[k]) field[k] = d
      }
    }
  }
  for (let i = 0; i < field.length; i++) {
    const d = Math.sqrt(field[i])
    const x = west + (i % cols) * step
    const z = south + Math.floor(i / cols) * step
    field[i] = d < 16 && inland(x, z) < 0 ? -d : d
  }
  return field
}
const distance = surveyDistance()

export function shoreDistance(x: number, z: number, shore = inland(x, z)) {
  const u = (x - west) / step,
    v = (z - south) / step
  if (u < 0 || v < 0 || u >= cols - 1 || v >= rows - 1) return reach
  const i = Math.floor(u),
    j = Math.floor(v),
    k = j * cols + i
  const a = distance[k] + (u - i) * (distance[k + 1] - distance[k])
  const b = distance[k + cols] + (u - i) * (distance[k + cols + 1] - distance[k + cols])
  // Pin the actual waterline exactly even between samples.
  return Math.min(shore * 3, Math.max(0, a + (v - j) * (b - a)))
}

export function coastRelief(x: number, z: number, distance: number, base: number) {
  const d = distance
  const weight =
    rockyCoast(x, z) * smooth(817, 899, x) * (1 - smooth(475, 686, z) * (1 - smooth(1650, 1720, x)))
  if (weight === 0) return base
  // Two broken ledges above a wave-cut foot. Interleaving the gullies at
  // different wavelengths keeps a ravine from running along a contour.
  const folds =
    0.52 * Math.sin(x * 0.036 + z * 0.024) +
    0.31 * Math.sin(z * 0.069 - x * 0.017) +
    0.17 * Math.cos(z * 0.104 + x * 0.058)
  const seams = 0.68 * Math.cos(z * 0.043 - x * 0.048) + 0.32 * Math.sin(x * 0.17 + z * 0.08)
  const toes = (13 + 5.6 * folds) * (1 - Math.exp(-d / 13))
  const shelves =
    (8 + 4 * seams) * smooth(22 + 9 * folds, 44 + 9 * folds, d) +
    (7.4 + 4 * folds) * smooth(61 + 17 * seams, 96 + 17 * seams, d)
  const ridges = (10.8 * folds + 4.1 * seams) * smooth(6, 114, d)
  const grain =
    (0.45 * Math.sin(x * 0.31 + z * 0.28) + 0.24 * Math.cos(z * 0.59 - x * 0.42)) * smooth(2, 18, d)
  const talus = groundRelief(x, z, 0.75) * smooth(4, 30, d)
  const height = d * (0.237 + 0.085 * smooth(122, 450, -z)) + toes + shelves + ridges + grain + talus
  // The northern cape descends before meeting Skyline Parkway.
  const shoulder = 1 - 0.56 * smooth(281, 675, z)
  const blend = weight * (1 - smooth(231, reach, d))
  return base + (height * shoulder - base) * blend
}

type Rock = { x: number; z: number; radius: number }
const rockGrid = grid<Rock>()
export function rockClearance(x: number, z: number) {
  let gap = Infinity
  for (const r of rockGrid.near(x, z)) gap = Math.min(gap, Math.hypot(x - r.x, z - r.z) - r.radius)
  return gap
}

// Debris accumulates on the benches and around the ends of the reefs.
// A strip of wet rock stays clear between each bank and the surf.
function talus() {
  const out: Rock[] = []
  const random = randomSequence(71024)
  function place(x: number, z: number, radius: number, offshore = false) {
    const shore = inland(x, z)
    if (offshore ? shore < -10 || shore > -1 : shore < radius + 3.5) return
    if (
      bank(x, z) < radius + 3 ||
      homeClearance(x, z) < radius + 3 ||
      closestRoute(x, z).gap < radius + 2 ||
      trailDistance(x, z) < radius + 1
    )
      return
    if (rockClearance(x, z) < radius * 0.72) return
    const rock = { x, z, radius }
    out.push(rock)
    rockGrid.add(x, z, radius + 11, radius + 11, rock)
  }
  for (const [i, p] of headlands.entries()) {
    if (p.x < 867 || p.z > 714) continue
    const patch = Math.sin(i * 0.095) + Math.sin(i * 0.43) * 0.42
    if (patch > -0.54) {
      const radius = 0.65 + random() ** 2 * 3.8
      const d = 4.3 + radius + random() * 6
      place(p.x - d * p.nx, p.z - d * p.nz, radius)
    }
    if (patch > 0) {
      const radius = 1.55 + 3.4 * random()
      const d = 16 + random() * 22
      place(p.x - d * p.nx, p.z - d * p.nz, radius)
    }
    if (patch > 0.21 && i % 2 === 0) {
      const r = 1.25 + 1.4 * random()
      const run = r + 1.1 + 3.6 * Math.cos(1.24 * i) ** 2
      place(p.x + run * p.nx, p.z + run * p.nz, r, true)
    }
  }
  for (let z = -450; z < 240; z += 3.5 + random() * 2) {
    if (Math.abs(z - 125) < 26 || Math.sin(z * 0.089) < -0.7) continue
    const x = riverX(z) + riverHalfWidth(z)
    place(x + 7 + 19 * random(), z, 1.3 + random() * 3.4)
  }
  return out
}
export const slopeRocks = talus()

// A shared envelope keeps lowland palms and random boulders out of the
// pine forests. Leave gaps around the upper parkway and the old summit.
export function mountainEdge(x: number, z: number) {
  if (x < 182 || z > 790 || z < -803) return Infinity
  const west = Math.max(192 - x, x - 475, -481 - z, z - 226)
  const east = Math.max(1520 - x, z - 437)
  const cape = Math.max(1696 - x, z - 731)
  const south = Math.max(688 - x, z + 406, -540 - z - 147 * smooth(770, 904, x))
  const north = Math.max(1360 - x, 305 - z, z - 434)
  return Math.min(west, east, cape, south, north)
}
