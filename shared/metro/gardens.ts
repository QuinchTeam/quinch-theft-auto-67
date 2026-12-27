import { grid } from "../baguio/roads.js"
import { pathDistance, segments } from "../paths.js"
import { manilaRoad, parcels, type Parcel } from "./roads.js"
import { bayShore, surveyedPath, surveyPoint } from "./survey.js"

type Point = { x: number; z: number }
export const parkPath = 3.6
export const luntian = surveyPoint(-418, 769.7)
export const baywalk = { x: -1024, z: bayShore(-1024) - 21 }
export const pier = { x: -1668, z: 1362 }
export const fishPort = { x: -1417, z: bayShore(-1417) - 5 }
export function gardenName(p: Parcel) {
  if (p.row === 0 && (p.col === 7 || p.col === 8) && p.south < 755) return "Luntian Park"
  if (p.row === 9 && (p.col === 3 || p.col === 4) && p.south > 1770) return "Aurora Gardens"
  if (p.row === 5 && p.col === 10 && p.south > 1380) return "Silangan Green"
}
export function parcelBoundary({ west, east, south, north }: Parcel) {
  return surveyedPath([
    { x: west, z: south },
    { x: east, z: south },
    { x: east, z: north },
    { x: west, z: north },
    { x: west, z: south },
  ])
}
function garden(name: string, outline: Point[], trails: Point[][]) {
  const xs = outline.map((p) => p.x),
    zs = outline.map((p) => p.z)
  return {
    name,
    outline,
    trails,
    border: segments([outline]),
    paths: segments(trails),
    west: Math.min(...xs),
    east: Math.max(...xs),
    south: Math.min(...zs),
    north: Math.max(...zs),
  }
}
export const gardens: ReturnType<typeof garden>[] = []
for (const p of parcels) {
  const name = gardenName(p)
  if (!name) continue
  const path = (across: boolean) =>
    Array.from({ length: 25 }, (_, i) => {
      const t = i / 24
      const r = 0.5 + Math.sin(t * Math.PI * 2) * 0.16 * (p.id % 2 ? -1 : 1)
      return surveyPoint(
        p.west + (p.east - p.west) * (across ? t : r),
        p.south + (p.north - p.south) * (across ? r : t),
      )
    })
  gardens.push(
    garden(name, parcelBoundary(p), name === "Luntian Park" ? [path(false), path(true)] : [path(true)]),
  )
}
// A planted strip follows Aurora Avenue to the sea. The shaded paths
// cross the wider reaches and become one promenade at the ferry landing.
const lower: Point[] = [],
  upper: Point[] = [],
  loop: Point[] = [],
  spurs: Point[][] = []
for (let i = 0; i <= 44; i++) {
  const x = -1260 + i * 8
  const a = { x, z: surveyPoint(x, 1822).z + 15 },
    b = { x, z: bayShore(x) - 13 }
  lower.push(a)
  upper.push(b)
  loop.push({ x, z: a.z + (b.z - a.z) * (0.52 + 0.24 * Math.sin(i * 0.46)) })
  if (i % 6 === 0 || i === 29 || i === 38) spurs.push([a, b])
}
gardens.push(garden("Manila Bay", [...lower, ...upper.reverse(), lower[0]], [loop, ...spurs]))
gardens.push(
  garden(
    "Kalakal Fish Port",
    [
      { x: -1422, z: 1907 },
      { x: -1347, z: 1915 },
      { x: -1363, z: 1948 },
      { x: -1435, z: 1955 },
      { x: -1435, z: 1940 },
      { x: -1422, z: 1907 },
    ],
    [
      [
        { x: -1420, z: 1910 },
        { x: -1401, z: 1922 },
        { x: -1385, z: 1939 },
        { x: -1386, z: 1952 },
      ],
    ],
  ),
)
const greens = grid<(typeof gardens)[number]>(32)
for (const g of gardens)
  greens.add(
    (g.west + g.east) / 2,
    (g.south + g.north) / 2,
    (g.east - g.west) / 2,
    (g.north - g.south) / 2,
    g,
  )

// Use the same outlines for blades, tree roots and paving. Streets take
// precedence where the jogger's loop passes a side road.
export function gardenAt(x: number, z: number) {
  for (const g of greens.near(x, z)) {
    if (x < g.west || x > g.east || z < g.south || z > g.north) continue
    let inside = false
    for (const edge of g.border)
      if (z > edge.z !== z > edge.z + edge.dz && x < edge.x + ((z - edge.z) * edge.dx) / edge.dz)
        inside = !inside
    if (inside) return g
  }
}
export function planted(x: number, z: number, margin = 0.55) {
  const g = gardenAt(x, z)
  if (!g || pathDistance(g.border, x, z) < margin || pathDistance(g.paths, x, z) < parkPath / 2 + margin)
    return false
  const { gap, route } = manilaRoad(x, z)
  return gap > (route?.walk ?? 0) + margin + 0.85
}

export function civicFrontage(x: number, z: number) {
  return (x > -1270 && x < -887 && z > surveyPoint(x, 1732).z + 15) || (x > -589 && x < -313 && z < 769)
}
