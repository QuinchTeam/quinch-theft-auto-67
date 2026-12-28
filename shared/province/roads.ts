import { along, bends, grid, type Route, type Lane } from "../baguio/roads.js"
import { smooth } from "../geography.js"
import { projection, segments } from "../paths.js"
import { localPoint, lotDistance, plot, worldPoint } from "../plots.js"
import { watercourse } from "./water.js"

type Station = [number, number, number]
export type Highway = Route & { points: ReturnType<typeof bends>; length: number; firstLane: number }
export type RoadCut = Lane & { route: Highway; y: number; rise: number }
export const highways: Highway[] = []
export const farmLanes: RoadCut[] = []
const roadGrid = grid<RoadCut>(32)

function road(name: string, width: number, ...points: Station[]) {
  const path = bends(points)
  const route: Highway = {
    name,
    width,
    walk: width >= 11 ? 1.85 : 1.15,
    style: width >= 11 ? "highway" : "street",
    points: path,
    length: 0,
    firstLane: farmLanes.length,
  }
  highways.push(route)
  for (const [index, s] of segments([path]).entries()) {
    const length = Math.sqrt(s.length2),
      y = path[index].y
    const cut = { ...s, length, route, index, start: route.length, y, rise: path[index + 1].y - y }
    route.length += length
    farmLanes.push(cut)
    roadGrid.add(s.x + s.dx / 2, s.z + s.dz / 2, Math.abs(s.dx) / 2 + 52, Math.abs(s.dz) / 2 + 52, cut)
  }
  return route
}

// Only shared junctions terminate a spline. The same endpoints feed
// painted road markings, driving grades, land reservations and directions.
const orchard: Station = [-1152, 433, 19]
const lakeside: Station = [-1164, 178, 32]
const boiling: Station = [-1127, -166, 24]
const sugar: Station = [-834, -391, 17]
const delta: Station = [-616, -471, 20]
const harvest: Station = [-371, -450, 27]
const sampaguita: Station = [47, -466, 16.1]
const ridge: Station = [-539, 336, 40]
const market: Station = [-528, 23, 17]
const canefield: Station = [-447, -191, 16]
const camp: Station = [-106, -92, 19]
const stone: Station = [-149, 337, 36]
const coast: Station = [-1427, 355, 33]
const beacon: Station = [-1588, 222, 23]
const ferry: Station = [-1511, -166, 19]
const dunes: Station = [-1468, -709, 15]
const fan: Station = [-1111, -762, 21]
const gorge: Station = [-853, -734, 26]
const grove: Station = [-887, 151, 41]
const hillside: Station = [-934, -118, 26]
const overlook: Station = [-850, 453, 36]
const mill: Station = [-545, -359, 16]

road("Maharlika Highway", 15, [-1152, 601, 8], [-1152, 517, 8], orchard)
road("Maharlika Highway", 15, orchard, [-1152, 399, 22], [-1104, 311, 36], [-1155, 244, 34], lakeside)
road(
  "Maharlika Highway",
  15,
  lakeside,
  [-1172, 134, 30],
  [-1168, 44, 24],
  [-1204, -76, 25],
  [-1163, -142, 24],
  boiling,
)
road("Maharlika Highway", 15, boiling, [-1033, -214, 21], [-910, -239, 23], [-878, -333, 17], sugar)
road("Maharlika Highway", 15, sugar, [-788, -461, 19], [-720, -488, 19], delta)
road("Maharlika Highway", 15, delta, [-550, -445, 21], [-447, -478, 31], harvest)
road(
  "Maharlika Highway",
  15,
  harvest,
  [-304, -415, 24],
  [-220, -479, 19],
  [-131, -494, 18],
  [-39, -465, 16],
  sampaguita,
)
// This junction meets Camp Drive before the old ford, then Kennon Road.
road("Kennon Link", 10, sampaguita, [78.03125, -464.65625, 15.79375])
road("Sampaguita", 8.2, sampaguita, [43, -503, 14], [51, -550, 11.6], [51, -596, 11.21])

road("Sierra Highway", 12, [-598, 571, 8], [-598, 493, 8], [-584, 444, 17], [-539, 389, 33], ridge)
road(
  "Sierra Highway",
  12,
  ridge,
  [-539, 290, 29],
  [-539, 265, 24],
  [-539, 203, 24],
  [-539, 177, 24],
  [-494, 96, 15],
  market,
)
road("Sierra Highway", 12, market, [-552, -30, 16], [-544, -99, 17], [-469, -144, 15], canefield)
road("Sierra Highway", 12, canefield, [-355, -264, 15], [-394, -361, 22], harvest)

// The old bay road leaves Kalakal, follows the caldera and wraps the
// southern volcano. The lee-side bends are slow and narrow.
road(
  "Dagat Highway",
  11.5,
  [-1429.8178349199943, 650.610420252753, 8],
  [-1425, 561, 8],
  [-1370, 496, 18],
  [-1376, 402, 31],
  coast,
)
road("Dagat Highway", 11.5, coast, [-1464, 318, 34], [-1561, 313, 27], beacon)
road(
  "Dagat Highway",
  11.5,
  beacon,
  [-1609, 157, 19],
  [-1600, 84, 17],
  [-1648, -2, 11],
  [-1608, -96, 14],
  ferry,
)
road(
  "Dagat Highway",
  11.5,
  ferry,
  [-1456, -205, 21],
  [-1509, -283, 29],
  [-1555, -319, 30],
  [-1536, -384, 37],
  [-1602, -515, 19],
  [-1537, -590, 18],
  [-1513, -668, 15],
  dunes,
)
road(
  "Dagat Highway",
  11.5,
  dunes,
  [-1430, -747, 14],
  [-1315, -743, 24],
  [-1232, -821, 11],
  [-1160, -794, 17],
  fan,
)
road(
  "Dagat Highway",
  11.5,
  fan,
  [-1054, -725, 17],
  [-1004, -739, 16],
  [-990, -739, 16],
  [-914, -739, 16],
  gorge,
)
road(
  "Dagat Highway",
  11.5,
  gorge,
  [-791, -726, 30],
  [-759, -677, 41],
  [-680, -672, 46],
  [-601, -624, 52],
  [-658, -532, 27],
  delta,
)

road("Taal Ridge Road", 9, coast, [-1368, 387, 34], [-1267, 413, 34], orchard)
road("Taal Lake Road", 8.6, ferry, [-1434, -128, 18], [-1341, -117, 14], [-1240, -196, 22], boiling)
road("Orchard Road", 9.4, orchard, [-1080, 465, 17], [-964, 536, 16], overlook)
road("Orchard Road", 9.4, overlook, [-782, 439, 46], [-707, 455, 40], [-637, 398, 48], ridge)
road("Talampas Road", 10.2, ridge, [-452, 317, 38], [-418, 275, 30], [-290, 244, 26], [-242, 286, 35], stone)
road("Talampas Road", 10.2, stone, [-33, 389, 27], [28, 550, 17], [-52, 643, 8], [-52, 730, 8])
road(
  "Camp Orchard Road",
  8,
  stone,
  [-98, 307, 37],
  [-75, 227, 35],
  [-32, 141, 27],
  [-41, 69, 22],
  [-84, 8, 18],
  camp,
)
road("Camp Orchard Road", 8, camp, [-53, -110, 22], [15, -80, 25], [45, -87, 25])
road("Lily Lake Road", 9, camp, [-152, -71, 15], [-247, -30, 11], [-338, -43, 10], [-458, -31, 14], market)
road("Lily Lake Road", 9, market, [-602, 84, 17], [-701, 58, 20], [-835, 74, 29], grove)
road("Lily Lake Road", 9, grove, [-953, 193, 39], [-1060, 123, 25], lakeside)
road("Tinago Road", 7.2, overlook, [-916, 405, 42], [-945, 334, 52], [-908, 290, 65], [-939, 211, 47], grove)
road("Abaca Road", 7.6, grove, [-924, 116, 37], [-884, -15, 42], [-910, -76, 32], hillside)
road("Abaca Road", 7.6, hillside, [-1014, -129, 22], boiling)
road(
  "Bayanihan Road",
  8.5,
  hillside,
  [-848, -145, 36],
  [-738, -89, 27],
  [-638, -103, 21],
  [-579, -175, 16],
  canefield,
)
road("Mill Road", 7.4, canefield, [-459, -231, 15], [-425, -323, 17], [-462, -371, 15], mill)
road("Mill Road", 7.4, mill, [-656, -357, 17], [-730, -318, 25], sugar)
road("Mill Road", 7.4, mill, [-593, -395, 18], delta)
road(
  "Mayon Scenic Drive",
  7.6,
  sugar,
  [-918, -411, 28],
  [-972, -378, 41],
  [-1047, -427, 58],
  [-985, -511, 54],
  [-1018, -537, 48],
  [-998, -565, 41],
)
road(
  "Lahar Road",
  7.2,
  fan,
  [-1126, -724, 28],
  [-1158, -678, 37],
  [-1117, -648, 43],
  [-1142, -591, 54],
  [-1136, -566, 55],
)
road("Bantay Road", 6.2, beacon, [-1604, 221, 22], [-1616, 219, 20])

export const spans = [
  { name: "Tinago Bridge", ...plot(-539, 230, 62, 16, Math.PI / 2), angle: Math.PI / 2, y: 24 },
  { name: "Pansol Bridge", ...plot(-954, -739, 68, 15.5), angle: 0, y: 16 },
]
export function bridgeAt(x: number, z: number) {
  if (x < -1000 || x > -525 || z > 264 || (z < 195 && z > -729) || z < -749) return
  return spans.find((p) => lotDistance(p, x, z) <= 0)
}

// Match the grade as well as the height at both ends of a bridge. A short
// dip here would turn the expansion joint into a ramp at highway speeds.
const apron = 27
const approaches = spans.map((b) => ({
  b,
  ends: [-1, 1].map((side) => {
    function height(end: number) {
      const p = worldPoint(b, side * (b.width / 2 + end), 0)
      return roadGrade(p.x, p.z, b.y)
    }
    return { rise: height(apron) - b.y, tangent: (apron / 6) * (height(apron + 3) - height(apron - 3)) }
  }),
}))

export function abutment(x: number, z: number, graded: number, bank: number) {
  for (const { b, ends } of approaches) {
    if (Math.abs(x - b.x) > 76 || Math.abs(z - b.z) > 76) continue
    // A river meanders beneath the entire graded road shoulder, which can
    // reach forty metres beyond the rail. Keep its bed open on both sides.
    const p = localPoint(b, x, z)
    const channel = watercourse(x, z)
    const wash = channel
      ? (1 - smooth(1, 16, channel.edge)) * (1 - smooth(60, 76, Math.max(Math.abs(p.x), Math.abs(p.z))))
      : 0
    const land = graded + wash * (bank - graded)
    const blend = 1 - smooth(0, 9, Math.abs(p.z) - b.depth / 2)
    const end = Math.abs(p.x) - b.width / 2
    if (!blend || end >= apron) return land
    if (end < 0) {
      const grade = b.y + (bank - b.y) * smooth(0, 9, -end)
      const bed = Math.min(grade, b.y - 0.61 * smooth(0, 3, -end))
      return land + (bed - land) * blend
    }
    const { rise, tangent } = ends[p.x > 0 ? 1 : 0]
    const t = end / apron
    const y = b.y + t * t * (rise * (3 - 2 * t) + tangent * (t - 1))
    return land + (y - land) * blend * (1 - smooth(apron - 8, apron, end))
  }
  return graded
}

export function ruralRoad(x: number, z: number) {
  let gap = Infinity
  let lane: RoadCut | undefined
  let fraction = 0
  for (const l of roadGrid.near(x, z)) {
    const t = projection(l, x, z)
    const d = Math.hypot(x - l.x - t * l.dx, z - l.z - t * l.dz) - l.route.width / 2
    if (d < gap) {
      gap = d
      lane = l
      fraction = t
    }
  }
  return { lane, gap, fraction }
}

export function roadStation(route: Highway, station: number, side = 0) {
  let i = route.firstLane
  let end = i + route.points.length - 2
  while (i < end) {
    const mid = (i + end) >>> 1,
      cut = farmLanes[mid]
    if (cut.start + cut.length < station - 1e-7) i = mid + 1
    else end = mid
  }
  const lane = farmLanes[i]
  const t = Math.max(0, Math.min(1, (station - lane.start) / lane.length))
  return { ...along(lane, t, side), y: lane.y + t * lane.rise }
}

export function roadGrade(x: number, z: number, natural: number) {
  if (x > 135 || z > 784 || z < -903) return natural
  let influence = 0,
    sum = 0,
    weight = 0
  for (const s of roadGrid.near(x, z)) {
    const t = projection(s, x, z)
    const d2 = (x - s.x - s.dx * t) ** 2 + (z - s.z - s.dz * t) ** 2
    const turf = s.route.width / 2 + s.route.walk + 0.5
    const blend = turf + (s.route.width < 9 ? 22 : 38)
    if (d2 >= blend * blend) continue
    const h = s.y + s.rise * t
    if (d2 < 1e-7) return h
    const w = 1 - smooth(turf, blend, Math.sqrt(d2))
    const amount = (s.length * w) / (d2 * Math.sqrt(d2))
    sum += amount * h
    weight += amount
    influence = Math.max(influence, w)
  }
  return weight ? natural + (sum / weight - natural) * influence : natural
}
