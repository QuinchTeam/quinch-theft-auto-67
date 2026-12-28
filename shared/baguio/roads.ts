import { lakeShore } from "./lake.js"
import { surveyScenic } from "./scenic.js"
import { mangostanX, smooth } from "../geography.js"
import { projection, segments, type Segment } from "../paths.js"
import type { Site } from "../streets.js"

export type Pair = [x: number, z: number]
export type RoadStyle = "highway" | "avenue" | "session" | "street" | "lane" | "walk" | "garden" | "steps"
export type Route = { name: string; style: RoadStyle; width: number; walk: number; points: Site[] }

// Cut corners in three dimensions so the climbing lanes and the cliff cuts share a grade.
export function bends(points: [number, number, number][]) {
  let line = points.map(([x, z, y]) => ({ x, z, y }))
  for (let pass = 0; pass < 3; pass++) {
    const path = [line[0]]
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i]
      for (const t of [0.25, 0.75])
        path.push({ x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z), y: a.y + t * (b.y - a.y) })
    }
    path.push(line.at(-1)!)
    line = path
  }
  return line
}

export const kennon = bends([
  [330, -546, 10.4],
  [356, -532, 12],
  [397, -509, 16],
  [486, -525, 22],
  [572, -520, 27],
  [646, -491, 32],
  [638, -443, 36],
  [594, -411, 40],
  [464, -433, 46],
  [390, -395, 51],
  [407, -332, 56],
  [490, -311, 60],
  [617, -369, 66],
  [711, -440, 72],
  [850, -476, 79],
  [1014, -479, 86],
  [1154, -451, 94],
  [1220, -404, 99],
  [1220, -376, 100],
])

export function oval(x: number, z: number, rx: number, rz: number, count = 64): Site[] {
  return Array.from({ length: count + 1 }, (_, i) => {
    const a = (2 * Math.PI * (i % count)) / count
    return { x: x + rx * Math.cos(a), z: z + rz * Math.sin(a) }
  })
}

export const routes: Route[] = []
function route(name: string, style: RoadStyle, width: number, walk: number, points: Site[]) {
  const r = { name, style, width, walk, points }
  routes.push(r)
  return r
}
function line(name: string, style: RoadStyle, width: number, walk: number, ...points: Pair[]) {
  return route(
    name,
    style,
    width,
    walk,
    points.map(([x, z]) => ({ x, z })),
  )
}
export const highway = route("Kennon Road", "highway", 19, 3.25, kennon)
line("Mangostan Approach", "lane", 4.6, 1.28, [mangostanX, -565], [mangostanX + 2, -554], [mangostanX, -521])
export const rotunda = route("Victory Circle", "avenue", 15, 3.4, oval(1220, -350, 26, 26))
export const session = line("Session Road", "session", 16.8, 6.6, [1220, 246], [1220, -324])
export const harrison = line("Harrison Road", "avenue", 14, 4.5, [1112, 246], [1112, -350], [1194, -350])
export const kisad = line(
  "Kisad Road",
  "avenue",
  12,
  4,
  [681, -284],
  [681, 185],
  [715, 215],
  [778, 246],
  [1112, 246],
  [1220, 246],
)
line("Lake Drive", "avenue", 13, 4, [494, -222], [572, -274], [681, -284], [1220, -284])
line("Shanum Street", "street", 11, 3, [567, 185], [1112, 185], [1220, 185])
line("Abanao Street", "street", 12, 4, [1112, 78], [1310, 78], [1364, 108], [1448, 108], [1496, 87])
line("Calderon Street", "walk", 11, 0, [1112, -52], [1220, -52], [1250, -52])
line("Governor Pack Road", "street", 11, 3, [1112, -162], [1300, -162], [1368, -154], [1480, -154])
line(
  "Cathedral Loop",
  "lane",
  8,
  2.5,
  [1300, -162],
  [1300, -120],
  [1380, -120],
  [1415, -84],
  [1415, 4],
  [1375, 40],
  [1300, 40],
  [1300, 78],
)
line(
  "Outlook Drive",
  "avenue",
  12,
  3.5,
  [1246, -350],
  [1368, -350],
  [1472, -328],
  [1504, -270],
  [1504, -190],
  [1480, -154],
  [1480, -18],
  [1496, 87],
  [1496, 202],
  [1446, 269],
  [1336, 302],
  [1220, 246],
)
line("Mansion Drive", "street", 10, 3, [1300, -350], [1300, -162])
line("Pacdal Lane", "lane", 8, 2, [1415, 4], [1484, 4])
line("Leonard Wood Road", "street", 11, 3.5, [1220, 185], [1320, 185], [1360, 151], [1420, 151], [1496, 202])
line("Gibraltar Road", "lane", 8, 2.5, [1320, 185], [1336, 302])
export const magsaysay = line(
  "Magsaysay Avenue",
  "avenue",
  14,
  4,
  [1220, 246],
  [1220, 342],
  [1144, 379],
  [927, 379],
  [817, 359],
  [776, 311],
  [778, 246],
)
line("Kayang Street", "street", 10, 3, [1013, 246], [1013, 379])
line(
  "Bougainvillea Lane",
  "lane",
  8,
  2.6,
  [814, 410],
  [867, 419],
  [916, 422],
  [1116, 422],
  [1168, 420],
  [1231, 405],
)
line("Sunrise Terrace", "lane", 8, 2.6, [818, 456], [875, 465], [1148, 465], [1236, 451])
export const westRidge = line(
  "Ridge Road",
  "street",
  10,
  3,
  [817, 359],
  [801, 393],
  [814, 410],
  [818, 456],
  [830, 485],
)
export const eastRidge = line(
  "Ridge Road",
  "street",
  10,
  3,
  [1220, 342],
  [1221, 378],
  [1231, 405],
  [1236, 451],
  [1220, 493],
)
line("Aurora Steps", "steps", 8.2, 0, [1031, 379], [1031, 491])
line("Ridge Trail", "garden", 4, 0, [1031, 491], [1031, 555])
line(
  "Bokawkan Road",
  "street",
  9,
  2.5,
  [778, 246],
  [710, 300],
  [608, 252],
  [567, 185],
  [495, 123],
  [466, 33],
  [467, -134],
  [494, -222],
)
line("Legarda Road", "street", 10, 3, [572, -274], [562, -196], [567, -48], [567, 185])
line("Bokawkan Steps", "garden", 5, 0, [608, 252], [542, 305], [533, 332], [540, 352])
line("Lourdes Road", "lane", 7, 2.5, [467, -134], [564, -134], [681, -134])
line("Balsigan Road", "lane", 8, 2, [466, 33], [567, 33], [681, 33])
line("Dominican Road", "lane", 8, 2, [495, 123], [567, 123], [681, 123])
line(
  "Camp Eight Road",
  "street",
  11,
  3.5,
  [681, -284],
  [725, -337],
  [810, -396],
  [934, -396],
  [1030, -350],
  [1112, -350],
)
line("Baguio Dairy Road", "lane", 8, 2, [886, -396], [886, -284])
line("Pine Loop", "lane", 8, 2, [1010, -284], [1010, -361])
line("Museum Walk", "walk", 7, 0, [567, -196], [681, -196])
line("Upper Market Lane", "walk", 9, 0, [1013, 315], [1220, 315])
line("East Market Lane", "walk", 7, 0, [1112, 246], [1112, 379])
line("The Promenade", "walk", 8, 0, [884, 185], [884, 320])
line("Malcolm Square", "walk", 11, 0, [1220, 246], [1276, 208], [1320, 185])
line("Botanical Walk", "garden", 6, 0, [1320, 185], [1385, 210], [1457, 197], [1496, 202])
line("Wright Park", "walk", 6, 0, [1300, -252], [1406, -252])
line(
  "Wright Park",
  "garden",
  5,
  0,
  [1300, -252],
  [1326, -235],
  [1375, -235],
  [1406, -252],
  [1375, -269],
  [1326, -269],
  [1300, -252],
)
line("Outlook Pines", "garden", 4, 0, [1415, -50], [1444, -50], [1480, -67])
line("Cathedral Steps", "steps", 10, 0, [1250, -52], [1328, -52])
line("School Lane", "lane", 7, 2, [1300, 78], [1300, 185])
line("Gallery Walk", "garden", 4, 0, [1112, 0], [1220, 0])
line("Post Office Lane", "walk", 6, 0, [1112, 132], [1220, 132])
line("View Deck Trail", "garden", 5, 0, [1448, 108], [1485, 139], [1510, 134], [1542, 134])
line("View Deck Trail", "garden", 4, 0, [1510, 134], [1513, 149], [1543, 160], [1591, 168])

// Walks meet the circuit at its compass points. Shortcuts pass between the facilities.
export const promenade = route(
  "Lakeside Walk",
  "walk",
  7,
  0,
  Array.from({ length: 129 }, (_, i) => lakeShore((2 * Math.PI * (i % 128)) / 128, 11)),
)
line("Rose Garden", "walk", 7, 0, [884, 90], [884, 185])
line("Rose Garden", "walk", 5, 0, [681, 137], [1112, 137])
route("Fountain Walk", "walk", 5, 0, oval(884, 137, 43, 34))
line("Orchid Walk", "garden", 5, 0, [681, 33], [741, 33], [779, -5])
line("Orchid Walk", "garden", 4, 0, [738, -104], [738, 33], [761, 88], [828, 137])
line("Children’s Park", "garden", 5, 0, [681, -134], [746, -134], [795, -119])
line(
  "Bicycle Lane",
  "walk",
  6,
  0,
  [681, -196],
  [754, -196],
  [801, -221],
  [884, -221],
  [1024, -221],
  [1112, -162],
)
line("Bicycle Lane", "garden", 5, 0, [754, -196], [716, -152], [705, -83], [706, 80], [761, 137])
line("Bowl Walk", "walk", 6, 0, [884, -176], [884, -284])
line("Grandstand Walk", "walk", 5, 0, [989, -43], [1005, -52], [1005, -119], [1070, -119], [1112, -100])
line("Football Green", "garden", 5, 0, [1005, -52], [1005, 30], [1100, 30], [1112, 78])
line("Pine Walk", "garden", 5, 0, [936, 80], [997, 76], [1042, 137], [1062, 185])
line("Harrison Steps", "walk", 6, 0, [1112, -52], [1095, -52])
line("Pavilion Walk", "garden", 4, 0, [975, -121], [1018, -171], [1112, -162])
line("Rink Walk", "garden", 5, 0, [884, -221], [935, -243], [1018, -249], [1058, -229], [1112, -224])
line("Scout Trail", "garden", 4, 0, [775, -148], [754, -196], [730, -235], [724, -284])

export const scenicRoutes = surveyScenic(bends)
routes.push(...scenicRoutes)
export type Lane = Segment & { route: Route; start: number; length: number; index: number }
export const lanes = routes.flatMap((r) => {
  let start = 0
  return segments([r.points]).map((s, index) => {
    const length = Math.sqrt(s.length2)
    const lane = { ...s, route: r, start, length, index }
    start += length
    return lane
  })
})
export const climb = lanes.filter((l) => l.route === highway)
export const scenicLanes = lanes.filter((l) => scenicRoutes.some((r) => l.route === r))
export const kennonLength = climb.at(-1)!.start + climb.at(-1)!.length

export function along(l: Lane, t: number, side = 0) {
  const dx = l.dx / l.length,
    dz = l.dz / l.length
  return { x: l.x + t * l.dx + dz * side, z: l.z + t * l.dz - dx * side, angle: Math.atan2(dz, dx) }
}
export function station(distance: number, side = 0) {
  const l = climb.find((s) => s.start + s.length >= distance) ?? climb.at(-1)!
  return along(l, Math.min(1, Math.max(0, (distance - l.start) / l.length)), side)
}

// Average the tangent across joins so the two guardrails stay parallel through tight turns.
export function verge(distance: number, side: number) {
  const p = station(distance),
    a = station(distance - 5),
    b = station(distance + 5)
  const angle = Math.atan2(b.z - a.z, b.x - a.x)
  return { x: p.x + side * Math.sin(angle), z: p.z - side * Math.cos(angle), angle }
}

export function grid<T>(cell = 32) {
  const cells = new Map<number, T[]>()
  const bucket = (v: number) => Math.floor(v / cell)
  const key = (i: number, j: number) => i + 256 * j
  const empty: T[] = []
  return {
    near(x: number, z: number) {
      return cells.get(key(bucket(x), bucket(z))) ?? empty
    },
    add(x: number, z: number, w: number, d: number, item: T) {
      for (let i = bucket(x - w); i <= bucket(x + w); i++)
        for (let j = bucket(z - d); j <= bucket(z + d); j++) {
          const k = key(i, j)
          if (!cells.has(k)) cells.set(k, [])
          cells.get(k)!.push(item)
        }
    },
  }
}
const ways = grid<Lane>()
const slopes = grid<Lane>()
for (const l of lanes) {
  const x = l.x + l.dx / 2,
    z = l.z + l.dz / 2,
    w = Math.abs(l.dx) / 2,
    d = Math.abs(l.dz) / 2
  const r = l.route.width / 2 + l.route.walk + 25
  ways.add(x, z, w + r, d + r, l)
  if (l.route === highway) slopes.add(x, z, w + 56, d + 56, l)
}
export function closestRoute(x: number, z: number, padding = 24) {
  let result: Route | undefined
  let gap = padding
  for (const s of ways.near(x, z)) {
    const t = projection(s, x, z)
    const d = Math.hypot(x - s.x - t * s.dx, z - s.z - t * s.dz) - s.route.width / 2 - s.route.walk
    if (d < gap) {
      gap = d
      result = s.route
    }
  }
  return { gap, route: result }
}

export function cut(x: number, z: number) {
  let d2 = 56 * 56,
    level = 0
  for (const s of slopes.near(x, z)) {
    const t = projection(s, x, z)
    const sq = (x - s.x - t * s.dx) ** 2 + (z - s.z - t * s.dz) ** 2
    if (sq >= d2) continue
    d2 = sq
    level = kennon[s.index].y + t * (kennon[s.index + 1].y - kennon[s.index].y)
  }
  return { distance: Math.sqrt(d2), level }
}

// Opposite arms of a hairpin can be thirty metres apart vertically.
// Keep the pavement on its surveyed grade, then interpolate the exposed
// slope from both arms, with each segment weighted by its length.
export function kennonGround(x: number, z: number) {
  const nearest = cut(x, z)
  const blend = smooth(highway.width / 2 + highway.walk, 19, nearest.distance)
  if (!blend || nearest.distance >= 46) return nearest
  let sum = 0,
    height = 0
  for (const s of slopes.near(x, z)) {
    const t = projection(s, x, z)
    const sq = (x - s.x - t * s.dx) ** 2 + (z - s.z - t * s.dz) ** 2
    if (sq >= 56 ** 2) continue
    const w = s.length * (56 ** 2 / sq - 1) ** 2
    const y = kennon[s.index].y + t * (kennon[s.index + 1].y - kennon[s.index].y)
    sum += w
    height += y * w
  }
  nearest.level += (height / sum - nearest.level) * blend
  return nearest
}
