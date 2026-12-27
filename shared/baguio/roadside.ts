import { plot } from "../plots.js"
import { elevation } from "../terrain.js"
import { verge } from "./roads.js"

function shoulder(distance: number, side: number) {
  const p = verge(distance, side)
  return { ...p, y: elevation(p.x, p.z) }
}

// Chainage in metres from the ford. Leave the pull-outs and pedestrian shortcuts open.
const works = [
  [23, 76, -1, 1.1],
  [32, 73, 1, 1.1],
  [105, 129, -1, 3.3],
  [100, 150, 1, 1.1],
  [180, 218, 1, 1.1],
  [231, 237, 1, 1.1],
  [218, 278, -1, 4.9],
  [248, 309, 1, 1.1],
  [291, 362, -1, 6.8],
  [318, 380, 1, 1.1],
  [372, 448, -1, 5.2],
  [390, 462, 1, 4.1],
  [472, 545, 1, 5.4],
  [496, 552, -1, 4.4],
  [568, 627, -1, 1.1],
  [556, 615, 1, 6.8],
  [620, 683, 1, 6.2],
  [642, 704, -1, 1.1],
  [700, 741, 1, 4.4],
  [706, 741, -1, 1.1],
  [786, 860, 1, 5.7],
  [790, 844, -1, 2.6],
  [870, 906, 1, 3.4],
  [862, 928, -1, 2.8],
  [920, 981, 1, 1.1],
  [946, 997, -1, 1.1],
  [1023, 1098, -1, 1.1],
  [1008, 1088, 1, 1.1],
  [1109, 1153, -1, 1.1],
  [1106, 1186, 1, 1.1],
  [1210, 1285, -1, 1.1],
  [1208, 1283, 1, 1.1],
  [1295, 1372, 1, 1.1],
  [1302, 1375, -1, 1.1],
  [1410, 1468, -1, 1.1],
  [1412, 1477, 1, 1.1],
  [1492, 1541, 1, 1.1],
  [1489, 1542, -1, 1.1],
]
export const edges = works.map(([from, to, side, height]) => {
  const count = Math.ceil((to - from) / 5)
  const points = Array.from({ length: count + 1 }, (_, i) =>
    shoulder(from + ((to - from) * i) / count, side * (height > 2 ? 13.82 : 12.31)),
  )
  const spans = points.slice(1).map((b, i) => {
    const a = points[i],
      x = (a.x + b.x) / 2,
      z = (a.z + b.z) / 2
    return {
      ...plot(
        x,
        z,
        Math.hypot(b.x - a.x, b.z - a.z) + 0.06,
        height > 2 ? 1.24 : 0.35,
        Math.atan2(b.z - a.z, b.x - a.x),
      ),
      y: (a.y + b.y) / 2 + height,
    }
  })
  return { from, to, side, points, spans, height }
})

export const arrows = [
  [234, 1],
  [275, 1],
  [302, 1],
  [323, 1],
  [342, 1],
  [360, 1],
  [377, 1],
  [405, 1],
  [536, -1],
  [558, -1],
  [580, -1],
  [601, -1],
  [622, -1],
  [647, -1],
  [672, -1],
  [691, -1],
  [716, -1],
  [798, -1],
  [829, -1],
  [907, 1],
  [962, 1],
  [1037, 1],
  [1144, 1],
  [1332, 1],
  [1422, 1],
  [1462, 1],
  [1502, 1],
  [1524, 1],
  [1546, 1],
].map(([distance, side]) => ({ ...shoulder(distance, side * 11.64), distance, side }))

export const directions = [
  [24, -1, "KENNON ROAD"],
  [110, 1, "LION’S HEAD"],
  [257, -1, "MOUNTAIN PASS"],
  [423, -1, "VIEW DECK"],
  [515, 1, "BAGUIO"],
  [723, -1, "MOUNTAIN PASS"],
  [938, -1, "CAMP SEVEN"],
  [1122, 1, "CAMP SEVEN"],
  [1257, -1, "ERNESTO GLOBAL CITY"],
  [1425, -1, "BURNHAM PARK"],
  [1477, 1, "OUTLOOK DRIVE"],
  [1532, -1, "SESSION ROAD"],
] as const
export const directionsSites = directions.map(([distance, s, name]) => ({
  ...shoulder(distance, s * 11.98),
  distance,
  name,
}))
export const roadLights = [
  8, 54, 117, 132, 172, 215, 273, 333, 398, 451, 489, 551, 604, 656, 719, 807, 878, 949, 1031, 1101, 1160,
  1206, 1261, 1312, 1363, 1417, 1461, 1500, 1541,
].map((d, i) => {
  const side = i % 2 ? 1 : -1
  return { ...shoulder(d, side * 11.06), distance: d, side }
})
export const circle = { ...plot(1220, -350, 31, 31), name: "Victory Circle", y: elevation(1220, -350) }
