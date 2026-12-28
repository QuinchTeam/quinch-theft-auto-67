import { grid } from "../baguio/roads.js"
import { BEACON, TOWER, bank, fieldEdge, inland, smooth, trailDistance } from "../geography.js"
import { manilaClearance } from "../metro/roads.js"
import { localPoint, lotDistance, overlaps, plot, worldPoint } from "../plots.js"
import { randomSequence } from "../random.js"
import { farmPlan, planFarmstead, type Farmstead } from "./homes.js"
import { waysideClearance } from "./laybys.js"
import { mayon, sandWidth } from "./relief.js"
import { highways, roadStation, ruralRoad } from "./roads.js"
import { watercourse } from "./water.js"

const titles = ["Silong", "Bodega", "Kubo", "Sari-sari", "Bahay", "Kapilya"]
const uses: Farmstead["kind"][] = ["silong", "bodega", "kubo", "tindahan", "bungalow", "kapilya"]
export type Holding = Farmstead & {
  drive: ReturnType<typeof plot>
  path: { x: number; z: number }[]
  title: string
}
export const homesteads: Holding[] = []
const neighbours = grid<Holding>()
const growth = randomSequence(952217)
const centres = [
  [-1090, 415],
  [-991, -221],
  [-1430, -176],
  [-1270, -783],
  [-394, -392],
  [-115, 341],
  [-514, 46],
  [-713, -88],
  [-849, -406],
  [-851, 131],
  [-266, -465],
]
const occupied = (x: number, z: number) =>
  Math.min(
    bank(x, z) - 19,
    fieldEdge(x, z) - 7,
    inland(x, z) - sandWidth(x, z) - 21,
    trailDistance(x, z) - 1.6,
    manilaClearance(x, z) - 38,
    waysideClearance(x, z) - 1.9,
    Math.hypot(x - BEACON.x, z - BEACON.z) - 38,
    Math.hypot(x - TOWER.x, z - TOWER.z) - 32,
    Math.hypot(x - mayon.x, z - mayon.z) - 287,
    (watercourse(x, z)?.edge ?? Infinity) - 19,
    ruralRoad(x, z).gap - 5,
  )

// A hamlet clusters around a junction. The long agricultural reaches
// between them have only the occasional isolated store or field hut.
for (const route of highways) {
  for (let station = 34; station < route.length - 25; station += 24 + growth() * 14) {
    const seed = Math.floor(growth() * 2147483647)
    const random = randomSequence(seed)
    const front = roadStation(route, station)
    const close = centres.some(([x, z]) => Math.hypot(front.x - x, front.z - z) < 105)
    if (
      random() > (close ? 0.68 : 0.103) ||
      front.y > 46 ||
      front.x > -72 ||
      front.z > 553 ||
      (front.x > -493 && front.z < -494)
    )
      continue
    const use = Math.floor(random() * 100)
    const index = use < 23 ? 0 : use < 36 ? 1 : use < 65 ? 2 : use < 78 ? 3 : use < 95 || !close ? 4 : 5
    const side = random() < 0.5 ? -1 : 1
    const distance = 26 + random() * 6
    const { x, z } = roadStation(route, station, distance * side)
    const angle = front.angle + (side > 0 ? Math.PI : 0)
    const lot = planFarmstead(x, z, angle, front.y, seed, uses[index])
    if (occupied(x, z) < 10 || homesteads.some((other) => overlaps(lot, other, 6))) continue
    const corners = [-1, 1].flatMap((u) =>
      [-1, 1].map((v) => worldPoint(lot, (lot.width / 2) * u, (lot.depth / 2) * v)),
    )
    if (corners.some((p) => occupied(p.x, p.z) < 2 || ruralRoad(p.x, p.z).gap < 17 - route.width / 2))
      continue
    const { x: door } = farmPlan(lot)
    const length = distance - lot.depth / 2 - route.width / 2
    const mid = worldPoint(lot, door, -lot.depth / 2 - length / 2)
    const drive = plot(mid.x, mid.z, 3.8, length, angle)
    if (waysideClearance(mid.x, mid.z) < length / 2 + 1) continue
    const path = [
      worldPoint(lot, door, -lot.depth / 2),
      worldPoint(lot, door, -distance + route.width / 2 - 0.1),
    ]
    const house = { ...lot, drive, path, title: titles[index] }
    neighbours.add(x, z, 45, 45, house)
    homesteads.push(house)
  }
}

export function farmClearance(x: number, z: number) {
  let gap = Infinity
  for (const lot of neighbours.near(x, z))
    gap = Math.min(gap, lotDistance(lot, x, z), lotDistance(lot.drive, x, z))
  return gap
}
export function farmGrade(x: number, z: number, base: number) {
  let weight = 0,
    rise = 0,
    amount = 0
  for (const b of neighbours.near(x, z)) {
    const d = lotDistance(b, x, z)
    if (d <= 0.9) return b.y
    if (d >= 25) continue
    const drive = localPoint(b.drive, x, z)
    const apron =
      (1 - smooth(1.9, 6.4, Math.abs(drive.x))) *
      smooth(-0.5 * b.drive.depth, 0, drive.z) *
      (1 - smooth(b.drive.depth / 2, b.drive.depth / 2 + 4, drive.z))
    const w = Math.max(1 - smooth(0.9, 25, d), apron)
    const fraction = w / (d * d)
    weight += fraction
    rise += fraction * b.y
    amount = Math.max(amount, w)
  }
  if (!weight) return base
  return base + (rise / weight - base) * amount * smooth(2, 8, ruralRoad(x, z).gap)
}
