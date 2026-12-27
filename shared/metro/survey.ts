import { inland, smooth } from "../geography.js"

type Node = { x: number; z: number }
type Knot = [chainage: number, offset: number]

// A chainage survey preserves the old junction names. Shape-preserving
// Hermite curves carry the setbacks along the bends and meet the straight
// sections tangentially. A repeated ordinate reserves a level approach.
function alignment(...marks: Knot[]) {
  const gradient = marks.slice(1).map(([s, q], i) => (q - marks[i][1]) / (s - marks[i][0]))
  const slopes = marks.map((_, i) => {
    const a = gradient[i - 1],
      b = gradient[i]
    return a * b > 0 ? (2 * a * b) / (a + b) : 0
  })
  return (at: number) => {
    if (at <= marks[0][0]) return marks[0][1]
    for (let i = 1; i < marks.length; i++) {
      const [end, q] = marks[i]
      if (at > end) continue
      const [start, p] = marks[i - 1]
      if (p === q) return p
      const d = end - start
      const t = (at - start) / d,
        r = 1 - t
      return p + (q - p) * t * t * (3 - 2 * t) + d * t * r * (r * slopes[i - 1] - t * slopes[i])
    }
    return marks.at(-1)![1]
  }
}

// West of Daungang Bakal the boulevard follows two coves. Dagat stays on
// its original line over the mouth of the estero and meets the cargo quay
// at a right angle. Pampang bends between the three BGC bridge approaches.
const west = alignment(
  [740, -62],
  [844, -80],
  [988, -13],
  [1084, 0],
  [1204, 0],
  [1328, -94],
  [1416, -94],
  [1550, -18],
  [1652, -48],
  [1770, -30],
)
const east = alignment(
  [730, 0],
  [831, 26],
  [942, 0],
  [1192, 0],
  [1252, 14],
  [1300, 0],
  [1340, 0],
  [1454, 22],
  [1540, 0],
  [1670, 0],
  [1792, -34],
)
// Bagumbayan winds around the foothills on the way to the southern gate.
// Aurora bends inland at the deepest part of Manila Bay and follows the
// two headlands. The rail line and all six expressway axes stay fixed.
const south = alignment(
  [-1606, 12],
  [-1486, -42],
  [-1288, -158],
  [-1152, -129],
  [-1008, -26],
  [-884, 14],
  [-738, -54],
  [-598, -159],
  [-507, -187],
  [-310, -102],
  [-183, -32],
  [-52, 0],
)
const north = alignment(
  [-1574, -21],
  [-1428, 64],
  [-1315, 78],
  [-1152, 4],
  [-995, -58],
  [-911, -43],
  [-732, 20],
  [-598, 83],
  [-496, 44],
  [-386, 0],
  [-260, 31],
  [-86, -24],
)

function surveyedX(x: number, z: number) {
  if (x < -1405) return x + (1 - smooth(-1544, -1405, x)) * west(z)
  if (x > -164) return x + smooth(-164, -52, x) * east(z)
  if (z > 730 && z < 1070) {
    // A pre-war market lane curves through three old property lines.
    const turn = 1 - smooth(0, 115, Math.abs(x + 732))
    return x + 32 * turn * Math.sin(((z - 730) * Math.PI * 2) / 340)
  }
  return x
}
function surveyedZ(x: number, z: number) {
  if (z > 1660) {
    // Preserve headroom for traffic under the two northern off-ramps.
    const start = 1660 + 83 * (1 - smooth(74, 152, Math.min(Math.abs(x + 598), Math.abs(x + 310))))
    return z + smooth(start, 1822, z) * north(x)
  }
  const offset = z < 852 ? (1 - smooth(730, 852, z)) * south(x) : 0
  if (x > -1270 && x < -532 && z > 730 && z < 990)
    return (
      z +
      offset +
      smooth(45, 153, Math.abs(x + 1079)) *
        (1 - smooth(0, 120, Math.abs(z - 852))) *
        34 *
        Math.sin(((x + 1270) * Math.PI * 3) / 738)
    )
  return z + offset
}
export function surveyPoint(x: number, z: number) {
  x = surveyedX(x, z)
  return { x, z: surveyedZ(x, z) }
}

// Invert each increasing axis separately. Only the route planner needs
// this inverse when a street-level player on a curve selects another pin.
export function streetCoordinates({ x, z }: Node) {
  function original(target: number, project: (v: number) => number) {
    if (target === project(target)) return target
    let low = target - 205,
      high = target + 205
    for (let i = 0; i < 22; i++) {
      const probe = (low + high) / 2
      if (project(probe) > target) high = probe
      else low = probe
    }
    return (low + high) / 2
  }
  const v = original(z, (q) => surveyedZ(x, q))
  return { x: original(x, (q) => surveyedX(q, v)), z: v }
}

export function surveyedPath(points: Node[]) {
  const path = [surveyPoint(points[0].x, points[0].z)]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 7.5))
    for (let j = 1; j <= n; j++) {
      const p = surveyPoint(a.x + ((b.x - a.x) * j) / n, a.z + ((b.z - a.z) * j) / n)
      const r = path.at(-1)!
      if (p.x === r.x && p.z === r.z) continue
      // Collapse straight sections so a kilometre-long avenue remains
      // one strip in the road index and in the sidewalk mesher.
      const q = path.at(-2)
      if (
        q &&
        ((q.x === r.x && r.x === p.x && (p.z - r.z) * (r.z - q.z) > 0) ||
          (q.z === r.z && r.z === p.z && (p.x - r.x) * (r.x - q.x) > 0))
      )
        path.pop()
      path.push(p)
    }
  }
  return path
}

// One inexpensive signed clearance for terrain, foliage and driving.
// Sample the street easement once per metre instead of solving splines
// during every ground-height or minimap query.
const line = (n: number, sample: (v: number) => number) =>
  Float64Array.from({ length: n }, (_, i) => sample(i))
const wharf = line(2100, (z) => surveyedX(-1572, z))
const embankment = line(2100, (z) => surveyedX(-24, z))
const foothill = line(1900, (i) => surveyedZ(-i, 704))
const seafront = line(1900, (i) => surveyedZ(-i, 1848))
// The Baywalk follows the *water* rather than an offset from the road.
// Search the north-facing reach only. Outside it the shore turns west.
const bay = line(601, (i) => {
  let low = 1740,
    high = 2020
  for (let n = 0; n < 16; n++) {
    const z = (low + high) / 2
    if (inland(i - 1480, z) > 0) low = z
    else high = z
  }
  return (low + high) / 2
})
function at(values: Float64Array, v: number) {
  const t = Math.min(values.length - 1.001, Math.max(0, v))
  const i = Math.floor(t)
  return values[i] + (values[i + 1] - values[i]) * (t - i)
}
export function bayShore(x: number) {
  return at(bay, x + 1480)
}
export function urbanClearance(x: number, z: number) {
  const city = Math.max(at(wharf, z) - x, x - at(embankment, z), at(foothill, -x) - z, z - at(seafront, -x))
  const cargo = Math.max(Math.abs(x + 1695) - 70, Math.abs(z - 1362) - 63)
  const paseo = Math.max(-1260 - x, x + 908, z - bayShore(x) - 4.5, 1720 - z)
  const ferry = Math.max(Math.abs(x + 956) - 10, Math.abs(z - 1806.5) - 6.5)
  const market = Math.max(-1466 - x, x + 1310, z - bayShore(x) - 9, 1880 - z)
  return Math.min(city, cargo, paseo, ferry, market)
}
