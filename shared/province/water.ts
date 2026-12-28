import { smooth } from "../geography.js"

// The outer caldera, island rim and little lake sit at three distinct heights.
// The two rivers each use a downhill station rather than a series of basins.
// A station fixes both the water table and the bed, including across falls.
export const taal = { x: -1383, z: 52, rx: 156, rz: 116, level: 13 }
export const crater = { x: -1404, z: 61, rx: 22, rz: 15, level: 38 }
export const tinago = { x: -753, z: 357, rx: 54, rz: 39, level: 74 }
export const hotSpring = { x: -1090, z: -546, rx: 31, rz: 23, level: 46 }
export const streams = ["Tinago", "Pansol"] as const
export type Stream = (typeof streams)[number]
type Pool = typeof taal

function shore(pool: Pool, x: number, z: number) {
  const u = (x - pool.x) / pool.rx,
    v = (z - pool.z) / pool.rz
  const ripple =
    0.035 * Math.sin(6 * u + 5 * v) + 0.047 * Math.cos(8 * v - 3 * u) + 0.018 * Math.sin(16 * u - 11 * v)
  return (Math.hypot(u, v) - 1 + ripple) * pool.rz
}

export function islandRim(x: number, z: number) {
  const u = x - crater.x,
    v = z - crater.z
  const a = Math.atan2(v, u)
  // A weathered crescent of tuff with a low tongue reaching the fishing
  // channel. Measure the footprint from the offset inner crater.
  const shore =
    68 + 6 * Math.cos(a + 0.75) + 5.6 * Math.cos(3 * a + 0.5) + 3.8 * Math.sin(5 * a) + 1.8 * Math.sin(9 * a)
  return Math.hypot(u * 0.82, v) - shore
}

// In the north the river runs east (station = x). In the south it flows
// towards the sea (station = -z). Each bridge sits on a straight reach.
const paths: Record<Stream, [number, number][]> = {
  Tinago: [
    [-758, 357],
    [-711, 353],
    [-692, 335],
    [-681, 304],
    [-657, 300],
    [-633, 299],
    [-616, 284],
    [-600, 244],
    [-578, 227],
    [-558, 230],
    [-539, 230],
    [-513, 230],
    [-489, 217],
    [-479, 178],
    [-448, 162],
    [-435, 130],
    [-392, 95],
  ],
  Pansol: [
    [533, -1090],
    [563, -1083],
    [584, -1050],
    [616, -1042],
    [636, -1012],
    [656, -1014],
    [678, -983],
    [712, -954],
    [739, -954],
    [762, -951],
    [784, -963],
    [813, -942],
    [832, -907],
    [853, -918],
    [893, -900],
    [928, -870],
  ],
}

function bend(stream: Stream, station: number) {
  const points = paths[stream]
  let i = 0
  while (i < points.length - 2 && station > points[i + 1][0]) i++
  const a = points[Math.max(0, i - 1)],
    b = points[i],
    c = points[i + 1],
    d = points[Math.min(points.length - 1, i + 2)]
  const length = c[0] - b[0]
  const t = Math.max(0, Math.min(1, (station - b[0]) / length))
  const inTangent = ((c[1] - a[1]) * length) / (c[0] - a[0])
  const outTangent = ((d[1] - b[1]) * length) / (d[0] - b[0])
  const m = 3 * (c[1] - b[1]) - 2 * inTangent - outTangent
  const n = inTangent + outTangent - 2 * (c[1] - b[1])
  const centre = b[1] + t * (inTangent + t * (m + t * n))
  const derivative = (inTangent + t * (2 * m + 3 * t * n)) / length
  return { centre, derivative }
}

// [lip, foot, drop]. Short ledges catch the light above the large cataract.
export const rapids: Record<Stream, [number, number, number][]> = {
  Tinago: [
    [-702, -695, 2],
    [-689, -684, 3],
    [-665, -659, 33],
    [-622, -613, 4],
    [-595, -591, 4],
    [-570, -566, 3],
    [-499, -493, 4],
    [-487, -482, 3],
    [-461, -456, 3],
    [-450, -444, 4],
  ],
  Pansol: [
    [582, 588, 4],
    [594, 601, 3],
    [624, 632, 15],
    [662, 668, 4],
    [695, 701, 3],
    [778, 787, 3],
    [813, 820, 4],
  ],
}
export function flow(stream: Stream, station: number) {
  const north = stream === "Tinago"
  let level = north
    ? tinago.level - 11 * smooth(-698, -444, station)
    : hotSpring.level - 10 * smooth(578, 843, station)
  for (const [lip, foot, drop] of rapids[stream]) level -= drop * smooth(lip, foot, station)
  return Math.max(0, level)
}
export function channel(stream: Stream, station: number) {
  const { centre, derivative } = bend(stream, station)
  const north = stream === "Tinago"
  const width =
    (north ? 7.2 : 6.1) +
    1.25 * Math.cos(station * 0.141) +
    1.1 * Math.sin(station * 0.063) +
    2.8 * Math.sin(station * 0.041) ** 4
  const x = north ? station : centre,
    z = north ? centre : -station
  return { x, z, derivative, width, level: flow(stream, station) }
}
// Take the shortest distance to a series of small chords. Measuring
// straight across the map pinches the river into triangles at tight bends.
function survey(stream: Stream) {
  const first = paths[stream][0][0],
    last = paths[stream].at(-1)![0]
  const sections = []
  let a = channel(stream, first)
  for (let s = first; s < last; s += 2) {
    const length = Math.min(2, last - s)
    const b = channel(stream, s + length)
    const dx = b.x - a.x,
      dz = b.z - a.z
    sections.push({
      x: a.x,
      z: a.z,
      dx,
      dz,
      inv: 1 / (dx * dx + dz * dz),
      width: a.width,
      change: b.width - a.width,
    })
    a = b
  }
  return { first, sections }
}
const surveys = { Tinago: survey("Tinago"), Pansol: survey("Pansol") }

function streamEdge(stream: Stream, x: number, z: number, station: number) {
  const { first, sections } = surveys[stream]
  const centre = Math.floor((station - first) / 2)
  let best = 44
  const end = Math.min(centre + 28, sections.length)
  for (let i = Math.max(0, centre - 28); i < end; i++) {
    const b = sections[i]
    const dx = x - b.x,
      dz = z - b.z
    const t = Math.max(0, Math.min(1, (dx * b.dx + dz * b.dz) * b.inv))
    const gap = (dx - b.dx * t) ** 2 + (dz - b.dz * t) ** 2
    const width = b.width + t * b.change
    // At a hairpin the two banks can be equally close while the two
    // reaches have different widths. Use their union, not a hard seam.
    if (best + width > 0 && gap < (best + width) ** 2) best = Math.sqrt(gap) - width
  }
  return best
}
export const falls = streams.flatMap((stream) =>
  rapids[stream].map(([lip, foot, drop]) => ({
    stream,
    lip,
    foot,
    drop,
    top: channel(stream, lip),
    base: channel(stream, foot),
  })),
)
export type BasinName = "Taal" | "Crater" | Stream
export type Watercourse = { kind: BasinName; edge: number; level: number; depth: number; station?: number }
export function watercourse(x: number, z: number): Watercourse | undefined {
  if (x > -338 || x < -1615 || z > 480 || z < -946) return
  if (x < -1160 && z > -138 && z < 242) {
    const outer = shore(taal, x, z),
      inner = islandRim(x, z)
    if (inner < -15) {
      return { kind: "Crater", edge: shore(crater, x, z), level: crater.level, depth: 5 }
    }
    return { kind: "Taal", edge: Math.max(outer, -inner), level: taal.level, depth: 9 }
  }
  const north = x > -884 && z > 32 && z < 465
  if (!north && (z > -451 || x < -1190 || x > -780)) return
  const stream = north ? "Tinago" : "Pansol"
  const spring = north ? tinago : hotSpring
  const station = north ? x : -z
  let edge = streamEdge(stream, x, z, station)
  let depth = 2.05 + 0.56 * Math.sin(0.11 * station)
  const upstream = shore(spring, x, z)
  edge = Math.min(edge, upstream)
  depth += (5.2 - depth) * (1 - smooth(-9, -1, upstream))
  // Pools scoured at the foot of the largest falls. They broaden just
  // downstream, where the water table has already levelled off.
  const pool = north
    ? Math.hypot((x + 644) * 1.13, z - 299) - 20
    : Math.hypot(x + 1011, (z + 645) * 1.22) - 18
  edge = Math.min(edge, pool)
  depth += (4.3 - depth) * (1 - smooth(-8, -1, pool))
  if (edge > 42) return
  // Erosion cuts back the lip at its centre. Narrow grooves and outcrops
  // split the falling sheet into ribbons at slightly different heights.
  const across = (north ? z : x) - bend(stream, station).centre
  const cataract = north ? -662 : 628
  const weight = 1 - smooth(8, 19, Math.abs(station - cataract))
  const cut =
    (0.89 * Math.sin(0.89 * across) + 0.32 * Math.sin(2.43 * across) - 0.088 * across) *
      (1 - smooth(10, 28, Math.abs(across))) -
    3.9 * smooth(0, 21, Math.abs(across))
  const along = station + cut * weight
  return { kind: stream, level: flow(stream, along), edge, depth, station: along }
}

export function provinceLevel(x: number, z: number) {
  const w = watercourse(x, z)
  return w && w.edge < 7 ? w.level : 0
}

// Carry aeration in the spare blue channel of the terrain water grid.
// It peaks at the foot of a fall and disperses downstream.
export function whitewater(w: Watercourse, x: number, z: number) {
  if (w.kind !== "Tinago" && w.kind !== "Pansol") return 0
  const s = w.station ?? (w.kind === "Tinago" ? x : -z)
  let froth = 0
  for (const [lip, foot, drop] of rapids[w.kind]) {
    if (s < lip - 1 || s > foot + 18) continue
    froth = Math.max(
      froth,
      smooth(lip - 1, lip + 2, s) * (1 - smooth(foot, foot + Math.min(18, 4 + drop * 0.68), s)),
    )
  }
  return froth
}

export function riverGrade(x: number, z: number, base: number, w: Watercourse) {
  const { kind, edge, depth, level } = w
  const below = Math.min(depth, Math.max(0, -edge) * (0.42 + 0.1 * Math.cos(0.39 * x + 0.2 * z)))
  if (edge <= 0) return level - below
  if (kind === "Crater" || kind === "Taal") {
    const inner = kind === "Crater"
    const bank =
      level +
      edge * (inner ? 1.3 : 0.51) +
      Math.min(edge / 9, 1) * (1.1 * Math.sin(x * 0.17) + 1.8 * Math.cos(z * 0.22))
    const width = inner ? 9 : edge === -islandRim(x, z) ? 14 : 25
    return bank + (base - bank) * smooth(0, width, edge)
  }
  const bank = level + Math.min(edge, 13) * (0.32 + 0.12 * Math.sin(x * 0.28 + 0.24 * z))
  return bank + (base - bank) * smooth(8, 39, edge)
}
