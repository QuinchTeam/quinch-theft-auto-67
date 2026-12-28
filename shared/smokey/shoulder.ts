import { plot } from "../plots.js"
import { elevation } from "../terrain.js"
import { onRoad, roadStation } from "./route.js"
import type { Solid } from "../baguio/city.js"

export const roadside: Solid[] = []
function stake(metres: number, side: number, r: number, height: number) {
  const p = onRoad(metres, side),
    y = elevation(p.x, p.z)
  roadside.push({ ...plot(p.x, p.z, r, r), bottom: -Infinity, y: y + height })
  return { ...p, y, metres, side }
}

// Sorting bays have been cut out of the rock on the inside of the bends.
// Elsewhere the wider points on the outer side catch spill from the lorries.
const banks: [number, number, number, number][] = [
  [6, 19, 1, 1.5],
  [31, 55, -1, 2.7],
  [74, 93, -1, 2.2],
  [99, 117, -1, 1.54],
  [124, 142, -1, 2.88],
  [158, 198, -1, 2.62],
  [225, 247, -1, 1.96],
  [266, 282, -1, 2.18],
  [295, 318, -1, 2.37],
  [334, 365, -1, 1.98],
  [396, 414, -1, 1.51],
  [424, 457, -1, 2.74],
  [482, 513, -1, 2.58],
  [536, 559, -1, 2.75],
  [572, 586, -1, 1.87],
  [610, 625, -1, 2.28],
  [647, 673, -1, 1.63],
  [702, 714, -1, 2.1],
  [741, 759, -1, 1.84],
  [778, 799, -1, 1.57],
  [849, 867, -1, 1.43],
  [879, 890, -1, 1.47],
  [921, 946, -1, 1.74],
  [962, 979, -1, 1.33],
  [1022, 1036, -1, 1.17],
  [1071, 1088, -1, 0.96],
  [1130, 1143, -1, 0.81],
]
export const banksOfScrap = banks.map(([start, end, side, height]) => {
  const from = roadStation(start),
    to = roadStation(end)
  const n = Math.ceil((to - from) / 2.4),
    length = (to - from) / n
  const sections = []
  for (let i = 0; i <= n; i++) {
    const metres = from + i * length,
      p = onRoad(metres, side * 6.02)
    const h =
      height *
      (0.73 + 0.21 * Math.sin(metres * 0.52) + 0.16 * Math.cos(metres * 1.1)) *
      (i === 0 || i === n ? 0.24 : 1)
    const y = Math.max(p.y, elevation(p.x, p.z))
    if (i > 0 && i < n)
      roadside.push({ ...plot(p.x, p.z, length + 0.09, 2.93, p.angle), bottom: -Infinity, y: y + h * 0.82 })
    sections.push({ metres, h, y })
  }
  return { from, to, side, sections }
})

const warningSigns = [
  [24, 1, "way"],
  [110, 1, "fall"],
  [238, 1, "way"],
  [346, 1, "fall"],
  [507, 1, "way"],
  [670, 1, "ice"],
  [770, -1, "way"],
  [936, 1, "ice"],
  [1049, 1, "way"],
  [1149, 1, "peak"],
] as const
export const warnings = warningSigns.map(([d, s, text]) => ({
  ...stake(roadStation(d), 4.95 * s, 0.43, 3.71),
  text,
}))

export const railRuns = [
  [32, 52],
  [91, 104],
  [164, 192],
  [246, 267],
  [316, 341],
  [409, 445],
  [519, 534],
  [581, 606],
  [683, 708],
  [751, 765],
  [834, 868],
  [950, 983],
  [1054, 1087],
  [1125, 1145],
].map(([start, end]) => {
  const from = roadStation(start),
    to = roadStation(end)
  const n = Math.ceil((to - from) / 4.7)
  const rail = Array.from({ length: n + 1 }, (_, j) => stake(from + (j * (to - from)) / n, 4.78, 0.32, 1.35))
  for (let i = 1; i < rail.length; i++) {
    const a = rail[i - 1],
      b = rail[i]
    const panel = plot(
      (a.x + b.x) / 2,
      (a.z + b.z) / 2,
      Math.hypot(b.x - a.x, b.z - a.z),
      0.16,
      Math.atan2(b.z - a.z, b.x - a.x),
    )
    roadside.push({ ...panel, bottom: -Infinity, y: (a.y + b.y) / 2 + 0.98 })
  }
  return rail
})

export const feedLines = [
  [8, 40, 65, 96, 132],
  [189, 219, 253, 277],
  [324, 351, 373, 406, 432, 458],
  [589, 619, 652, 679],
  [774, 802, 828, 862],
].map((line, i) =>
  line.map((d, j) => ({
    ...stake(roadStation(d), 5.95, 0.47, 8.1),
    derelict: (i === 2 && j === 4) || (i === 4 && j === 2),
  })),
)
