import { smooth } from "../geography.js"
import { projection, segments } from "../paths.js"
import { bends, grid, along, type Lane, type Route } from "../baguio/roads.js"

export const cityY = 8
export const avenues = [444, 572, 700, 828, 956, 1100, 1244, 1388, 1532, 1660]
export const streets = [880, 990, 1100, 1210, 1320, 1430, 1540, 1650, 1760]
export const fifth = avenues[4]
export const highStreet = streets[4]
export const centre = { x: fifth, z: highStreet }
export const cityBounds = { west: 415, east: 1690, south: 851, north: 1796 }
export function downtownEdge(x: number, z: number) {
  return Math.max(cityBounds.west - x, x - cityBounds.east, cityBounds.south - z, z - cityBounds.north)
}
export const boulevards: Route[] = []
function road(
  name: string,
  width: number,
  walk: number,
  points: Route["points"],
  style: Route["style"] = "street",
) {
  const r = { name, width, walk, points, style }
  boulevards.push(r)
  return r
}
export const avenuesNS = avenues.map((x, i) =>
  road(
    [
      "1st Avenue",
      "2nd Avenue",
      "3rd Avenue",
      "4th Avenue",
      "5th Avenue",
      "6th Avenue",
      "7th Avenue",
      "8th Avenue",
      "9th Avenue",
      "10th Avenue",
    ][i],
    [18, 13, 18, 13, 23, 14, 18, 14, 14, 17][i],
    i === 4 ? 8.5 : 5.6,
    [
      { x, z: 880 },
      { x, z: 1760 },
    ],
    "avenue",
  ),
)
export const streetsEW = streets.map((z, i) =>
  road(
    [
      "24th Street",
      "25th Street",
      "26th Street",
      "27th Street",
      "28th Street",
      "29th Street",
      "30th Street",
      "31st Street",
      "32nd Street",
    ][i],
    [19, 12, 17, 13, 15, 13, 16, 13, 19][i],
    5.8,
    [
      { x: 444, z },
      { x: i === 4 ? 700 : 1660, z },
    ],
  ),
)
export const promenade = road(
  "Bonifacio High Street",
  38,
  0,
  [
    { x: 700, z: 1320 },
    { x: 1660, z: 1320 },
  ],
  "walk",
)

// Heights are surveyed along the centre line. The high road starts flush with
// Ridge Road, then eases into the coastal grid at the foot of Fifth Avenue.
export const descent = bends([
  [1220, 493, 108.77],
  [1220, 533, 106],
  [1276, 562, 100],
  [1420, 543, 87],
  [1516, 554, 77],
  [1580, 594, 70],
  [1596, 656, 64],
  [1550, 713, 57],
  [1462, 728, 49],
  [1385, 703, 42],
  [1230, 637, 28],
  [1128, 641, 21],
  [1029, 683, 14.8],
  [960, 752, 9.5],
  [956, 806, 8],
  [956, 880, 8],
])
export const parkway = road("Skyline Parkway", 20, 3.6, descent, "highway")
export const campPath = bends([
  [34, -18, 22.7],
  [46, -58, 24],
  [44, -146, 27],
  [17, -221, 22],
  [10, -286, 18],
  [48, -356, 15],
  [74, -395, 16],
  [73, -469, 16.7],
  [141, -546, 8.2],
  [187, -546, 5.8],
  [230, -546, 1.3],
  [247, -546, -0.14],
  [282, -546, -0.14],
  [306, -546, 6.4],
  [318, -546, 10.15],
  [330, -546, 10.4],
])
export const campDrive = road("Camp Drive", 8.6, 1.85, campPath)

export const metroLanes = boulevards.flatMap((route) => {
  let start = 0
  return segments([route.points]).map((s, index): Lane => {
    const length = Math.sqrt(s.length2)
    const lane = { ...s, length, index, route, start }
    start += length
    return lane
  })
})
export const descentLanes = metroLanes.filter((l) => l.route === parkway)
export const campLanes = metroLanes.filter((l) => l.route === campDrive)
export function pathLength(path: Lane[]) {
  const s = path.at(-1)!
  return s.start + s.length
}
export const parkwayLength = pathLength(descentLanes)
export function atDistance(path: Lane[], metres: number, side = 0) {
  const lane = path.find((l) => l.start + l.length >= metres) ?? path.at(-1)!
  return along(lane, Math.min(1, Math.max(0, (metres - lane.start) / lane.length)), side)
}
const vicinity = grid<Lane>(48)
for (const l of metroLanes) {
  const extra = l.route === parkway ? 78 : l.route === campDrive ? 32 : 26
  vicinity.add(l.x + l.dx / 2, l.z + l.dz / 2, Math.abs(l.dx) / 2 + extra, Math.abs(l.dz) / 2 + extra, l)
}
export function metroRoad(x: number, z: number, driving = false) {
  let result: Lane | undefined,
    gap = Infinity
  for (const l of vicinity.near(x, z)) {
    if (driving && l.route === promenade) continue
    const t = projection(l, x, z)
    const d = Math.hypot(x - l.x - t * l.dx, z - l.z - t * l.dz) - l.route.width / 2
    if (d < gap) {
      gap = d
      result = l
    }
  }
  return { route: result?.route, gap }
}
export function roadCut(x: number, z: number, route: Route) {
  let d2 = Infinity,
    y = 0
  const profile = route === campDrive ? campPath : descent
  for (const l of vicinity.near(x, z)) {
    if (l.route !== route) continue
    const t = projection(l, x, z)
    const r = (x - l.x - t * l.dx) ** 2 + (z - l.z - t * l.dz) ** 2
    if (r >= d2) continue
    d2 = r
    y = profile[l.index].y + t * (profile[l.index + 1].y - profile[l.index].y)
  }
  return { distance: Math.sqrt(d2), y }
}
export function metroGrade(x: number, z: number, base: number) {
  if (z > 481 && x > 265) {
    const city = 1 - smooth(0, 112, downtownEdge(x, z))
    if (city === 1) return cityY
    let y = base + (cityY - base) * city
    if (z < 888 && x > 873 && x < 1690) {
      const cut = roadCut(x, z, parkway)
      if (cut.distance < 78) {
        const width = 8 + 7 * smooth(493, 518, z)
        const w = (1 - smooth(width, 78, cut.distance)) * smooth(488, 495, z)
        y += (cut.y - y) * w
      }
    }
    return y
  }
  if (z < 4 && z >= -564 && x > 0 && x <= 333) {
    const cut = roadCut(x, z, campDrive)
    const w = (1 - smooth(6.4, 26, cut.distance)) * (1 - smooth(318, 324, x)) * smooth(-564, -554, z)
    return base + (cut.y - base) * w
  }
  return base
}

export function metroClearance(x: number, z: number) {
  if (z > 470) return Math.min(downtownEdge(x, z) - 3, roadCut(x, z, parkway).distance - 17)
  if (x > 0 && x < 343 && z < 2 && z >= -565) return roadCut(x, z, campDrive).distance - 7.6
  return Infinity
}
