import { localPoint, plot, worldPoint, type Rectangle } from "../plots.js"
import {
  properties,
  landmarks,
  steps,
  churchBase,
  flightLength,
  stops,
  ridgeFlights,
  ridgeStairs,
  skyBell,
} from "./grade.js"
import type { Pair } from "./roads.js"
import { lake } from "./water.js"
import { basins, upperBowls } from "../basins.js"
import { furnished } from "./shops.js"
import { furniture } from "./furniture.js"
import { edges, arrows, directionsSites, roadLights, circle } from "./roadside.js"
import { hillsideHomes } from "./homes.js"
import { balconySolids } from "./balconies.js"
import { crags } from "./strata.js"
import { guardrails } from "./wayside.js"

export type Property = (typeof properties)[number]
export type Solid = Rectangle & {
  y: number
  bottom: number
  ridge?: number
  slope?: number
  slab?: number
  climb?: boolean
  // An open lobby or a supported canopy extends its exterior below the slab.
  // All other tiers start at their own bottom, in absolute world metres.
  climbBase?: number
  // A shell or pier can expose a single handhold face and lead past the
  // thin skin onto a separate load-bearing roof deck.
  climbFace?: 0 | 1 | 2 | 3
}
type Origin = Rectangle & { y: number }
export const citySolids: Solid[] = [...crags, ...guardrails.flat()]

export function surfaceOf(s: Solid, x: number, z: number) {
  if (s.slope) return s.y + s.slope * localPoint(s, x, z).x
  if (!s.ridge) return s.y
  return s.y + s.ridge * Math.max(0, 1 - (Math.abs(localPoint(s, x, z).z) * 2) / s.depth)
}
// bottom is the lowest corner of a sloping slab's bounding box. The
// underside above a walker on the next flight rises along with the top.
export function soffitOf(s: Solid, x: number, z: number) {
  return s.slope && s.slab ? Math.max(s.bottom, surfaceOf(s, x, z) - s.slab) : s.bottom
}
function part(
  b: Origin,
  x: number,
  z: number,
  width: number,
  depth: number,
  top: number,
  bottom = -Infinity,
  angle = 0,
): Solid {
  const p = worldPoint(b, x, z)
  const s = {
    ...plot(p.x, p.z, width, depth, Math.atan2(b.sin, b.cos) + angle),
    bottom: b.y + bottom,
    y: b.y + top,
  }
  citySolids.push(s)
  return s
}

export function roofRise(b: Property) {
  switch (b.facade) {
    case "chalet":
      return b.depth * 0.3
    case "log":
    case "halfTimber":
      return b.depth * 0.21
    case "mansard":
      return b.depth * 0.18
    case "mill":
    case "portico":
      return b.depth * 0.13
    default:
      return 0
  }
}
export const door = 6.2
for (const b of hillsideHomes) {
  balconySolids(b, citySolids)
  const body = part(b, 0, 0, b.width, b.depth, b.h)
  body.climb = true
  body.ridge = b.depth * 0.5 * b.pitch
}
for (const b of properties) {
  if (b.trade === "home") balconySolids(b, citySolids)
  const w = b.width,
    d = b.depth
  const shell = part(b, 0, 0, w, d, b.height, b.open ? 4.75 : -Infinity)
  shell.ridge = roofRise(b)
  shell.climb = true
  shell.climbBase = b.y
  if (!b.open) continue
  part(b, 0, (d - 0.52) / 2, w, 0.52, 4.75)
  for (const side of [-1, 1]) {
    part(b, (side * (w - 0.52)) / 2, 0, 0.52, d, 4.75)
    part(b, (side * (w + door)) / 4, (-d + 0.52) / 2, (w - door) / 2, 0.52, 4.75)
  }
  for (const o of furnished(b)) part(b, o.x, o.z, o.w, o.d, o.h)
}

const {
  cathedral,
  cityHall,
  market,
  bazaar,
  mansion,
  terminal,
  grandstand,
  orchids,
  boats,
  pavilion,
  view,
  roses,
  playground,
  rink,
  bowl,
  botanical,
  wright,
} = landmarks
export const stairTreads = Array.from({ length: 104 }, (_, i) => {
  const flight = Math.floor(i / steps.flight)
  const length = steps.run + (i % steps.flight === steps.flight - 1 && i !== 103 ? steps.landing : 0)
  return {
    x: steps.x + flight * (flightLength + steps.landing) + (i % steps.flight) * steps.run + length / 2,
    z: steps.z,
    y: churchBase + steps.rise * (i + 1),
    length,
  }
})
function exterior(...args: Parameters<typeof part>) {
  const body = part(...args)
  body.climb = true
  body.climbBase = args[0].y
  return body
}
// The nave is open through the west portal. Twin belfries flank a clear centre aisle.
exterior(cathedral, 0, 4, 51, 33, 24, 17, Math.PI / 2).ridge = 6
part(cathedral, 0, -21, 8, 1.2, 17, 7.7)
part(cathedral, 0, 29.4, 33, 1.2, 17)
part(cathedral, 0, 21, 20, 6, 1.22)
part(cathedral, 0, 21, 5.8, 2.32, 2.67)
for (let j = 0; j < 4; j++) part(cathedral, 0, 17.55 - 0.9 * j, 12, 0.9, 0.305 * (4 - j))
for (const t of stairTreads)
  for (const s of [-1, 1]) {
    const edge = { ...plot(t.x, t.z + (s * steps.width) / 2, t.length, 0.3), y: t.y }
    part(edge, 0, 0, t.length, 0.3, 1.1)
  }
export const pews: Pair[] = []
for (const flight of ridgeFlights) {
  for (const s of [-1, 1]) {
    for (let i = 0; i < ridgeStairs.count; i++) {
      part(
        flight,
        (s * flight.width) / 2,
        (i + 0.5) * ridgeStairs.run - flight.depth / 2,
        0.3,
        ridgeStairs.run,
        (i + 1) * ridgeStairs.rise + 1.13,
      )
    }
  }
}
exterior(skyBell, 0, 0, 11, 9, 14, 6.5)
for (const x of [-4.5, 4.5]) {
  for (const z of [-3, 3]) part(skyBell, x, z, 0.78, 0.78, 6.5)
  part(skyBell, x, 0, 0.95, 4, 1.2)
}
for (const side of [-1, 1]) {
  part(cathedral, side * 16, 4, 1, 51, 17)
  part(cathedral, side * 10, -21, 12, 1.2, 17)
  exterior(cathedral, side * 17, -23, 11, 13, 34)
  part(cathedral, side * 17, -23, 6, 7, 46, 34).climb = true
  for (const z of [-13, -8, -3, 2, 7, 12]) {
    part(cathedral, side * 12, z, 1.2, 1.2, 18)
    part(cathedral, side * 6.7, z, 7.4, 1.12, 1.26)
    pews.push([side * 6.7, z])
  }
}
exterior(cityHall, 0, 5, 84, 34, 19.5)
exterior(cityHall, 0, -16, 44, 8, 17.5, 16)
for (const x of [-20, -12, -4, 4, 12, 20]) part(cityHall, x, -19, 1.4, 1.4, 16)
for (const x of [-31, 31]) part(cityHall, x, -14.25, 15, 2, 0.92)
for (const x of [-31, 31]) part(cityHall, x, -17.18, 5.84, 0.88, 1.2)
exterior(mansion, 0, 4, 61, 36, 15.6).ridge = 4.8
exterior(mansion, 0, -19, 23, 10, 12.3, 11.2)
for (const x of [-10, -6, 6, 10]) part(mansion, x, -22, 1, 1, 11.2)
for (const s of [-1, 1]) {
  part(mansion, s * 18, -33, 24, 0.44, 4.18)
  for (const x of [6, 18, 30]) part(mansion, s * x, -33, 1.45, 1.45, 5.86)
  part(mansion, s * 30, -23.5, 0.46, 19, 3.93)
}
exterior(boats, 0, 2, 33, 10, 6.5).ridge = 2.5
exterior(view, 0, 2, 23, 16, 9, 8)
for (const x of [-11, 11]) for (const z of [-5, 9]) part(view, x, z, 0.66, 0.66, 8)
export const overlook = { ...plot(1559, 134, 35, 13), y: view.y + 0.23 }
part(overlook, 17.47, 0, 0.25, 13, 1.14)
for (const s of [-1, 1]) {
  part(overlook, 0, s * 6.45, 35, 0.22, 1.14)
  part(overlook, 15.7, s * 3, 0.51, 0.51, 1.61)
  part(view, -3, 2 + s * 5.62, 7.2, 0.88, 1.2)
}
exterior(grandstand, 0, 0, 84, 14, 10, 9)
for (let i = 0; i < 7; i++) part(grandstand, 0, -5.8 + 1.8 * i, 82, 1.8, 0.35 * (i + 1))
for (let i = -4; i <= 4; i++) part(grandstand, 10 * i, 6.3, 0.68, 0.68, 9)

export const vendors = [
  "Pechay",
  "Carrots",
  "Baguio beans",
  "Sweet corn",
  "Strawberries",
  "Ube jam",
  "Coffee beans",
  "Cut flowers",
  "Woven bags",
  "Blankets",
  "Brooms",
  "Tin crafts",
  "Slippers",
  "Woodwork",
  "Wool caps",
  "Clay pots",
]
export const marketRows: { x: number; z: number; id: number }[] = []
for (const hall of [market, bazaar]) {
  exterior(hall, 0, 0, 65, 39, 9, 8.5).ridge = 3.2
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 15,
        z = side * 10
      part(hall, x, z, 12, 4, 1.28)
      if (hall === market) marketRows.push({ x, z, id: marketRows.length })
    }
    for (let j = -2; j <= 2; j++) part(hall, j * 15, side * 18, 0.57, 0.57, 8.5)
  }
}
exterior(terminal, 0, 11, 77, 12, 7.8)
exterior(terminal, 0, 0, 81, 13, 7.1, 6.65)
for (const x of [-38, -21, 0, 21, 38]) part(terminal, x, -5.4, 0.62, 0.62, 6.65)
for (const x of [-28, -10, 10, 28]) part(terminal, x, 3.88, 11.4, 1.12, 1.22)
export const coaches = [-29, -11, 12, 30]
for (const x of coaches) part(terminal, x, -10, 4.6, 14.5, 4.65, -Infinity, -0.19)
exterior(orchids, 0, 0, 46, 74, 10, 9.5)
export const nursery: Pair[] = []
for (const side of [-1, 1]) {
  for (let i = -3; i <= 3; i++) part(orchids, side * 22, i * 12, 0.5, 0.5, 9.5)
  part(orchids, side * 22, 0, 0.27, 73, 0.52)
  for (const end of [-1, 1]) part(orchids, side * 5.7, end * 36.2, 0.64, 0.59, 9.5)
  for (const x of [7, 16])
    for (const z of [-23, 0, 23]) {
      part(orchids, side * x, z, 4, 15, 0.91)
      nursery.push([side * x, z])
    }
}

function basin(site: Origin, r: number, top: number) {
  // Short strips follow the curved rim instead of blocking the four corners.
  const n = Math.ceil(r)
  for (let i = -n; i <= n; i++) {
    const scale = r / (n + 0.5)
    part(site, 0, i * scale, 2 * Math.sqrt(r * r - (i * scale) ** 2), scale, top)
  }
}
// A raised rim surrounds the shallow floor. The basin itself is walkable.
basin(roses, 10, basins.roses.bed - roses.y)
for (let i = 0; i < 40; i++) {
  const a = ((i + 0.5) * Math.PI) / 20
  part(roses, 9.71 * Math.cos(a), 9.71 * Math.sin(a), 0.71, 1.55, 0.86, -Infinity, a)
}
const [middle, topBowl] = upperBowls.roses
part(roses, 0, 0, 3.8, 3.8, middle.bed - roses.y)
part(roses, 0, 0, 1.36, 1.36, topBowl.bed - roses.y, middle.bed - roses.y)
for (const s of [-1, 1])
  for (const t of [-1, 1]) {
    part(roses, s * 8, t * 28, 4.67, 0.88, 1.2)
    part(roses, s * 35, t * 16, 0.34, 0.34, 6.5)
    const angle = Math.atan2(-s, t)
    part(
      roses,
      s * 18 + 3.84 * Math.sin(angle),
      t * 11 - 3.84 * Math.cos(angle),
      3,
      0.88,
      1.2,
      -Infinity,
      angle,
    )
  }
export const trellises = [
  [0, -32, 0],
  [0, 32, 0],
  [42, 0, Math.PI / 2],
  [-42, 0, Math.PI / 2],
]
for (const [x, z, a] of trellises) {
  for (const s of [-1, 1]) part(roses, x + s * 4.1 * Math.cos(a), z + s * 4.1 * Math.sin(a), 0.6, 0.6, 5)
  part(roses, x, z, 9, 1.6, 6.5, 4.4, a)
}
part(wright, 0, 0, 77, 11, basins.wright.bed - wright.y)
for (const s of [-1, 1]) {
  part(wright, 0, 5.21 * s, 77, 0.62, 0.806)
  part(wright, 38.19 * s, 0, 0.63, 11, 0.81)
}
for (const side of [-1, 1]) {
  for (let i = -3; i <= 3; i++) part(wright, i * 10.69, side * 8.96, 4.4, 0.88, 1.2)
  part(botanical, side * 7, 2, 3, 0.88, 1.2)
  part(botanical, -20 + 5 * side, -6, 0.56, 0.56, 4.56)
}
export const fernBeds = [
  [-20, 3, 9, 4],
  [-9, 7, 8, 5],
  [7, 7, 12, 6],
  [20, 4, 7, 8],
  [-13, -10, 11, 4],
  [9, -10, 13, 4],
]
for (const [x, z, w, d] of fernBeds) part(botanical, x, z, w, d, 0.54)
part(playground, 10, 8, 8, 8, 3.1)
exterior(playground, 10, 8, 9, 9, 7.4, 6.8)
for (const x of [6.5, 13.5]) for (const z of [4.5, 11.5]) part(playground, x, z, 0.35, 0.35, 6.8)
for (let i = 0; i < 10; i++) part(playground, 10, 12.4 + 0.8 * i, 4, 0.8, 3.1 - 0.31 * i)
for (let i = 0; i < 18; i++)
  part(playground, 5.7 - 0.6 * i, 8, 2.7, 0.61, 3.1 * (1 - i / 18), -Infinity, Math.PI / 2)
for (const x of [-20, -7]) part(playground, x, -13, 0.68, 4.8, 4.4)
part(playground, -13.5, -13, 14, 0.53, 4.7, 4.24)
for (const x of [-17.7, -13.5, -9.3]) part(playground, x, -13, 2, 0.88, 0.86)
part(playground, 11, -12, 9, 1.8, 0.92)
part(playground, -14, 15, 7.6, 7.6, 0.46)
part(playground, -14, 15, 0.6, 0.6, 2.4)
for (const x of [56, -50]) {
  for (const z of [-50, -38]) part(grandstand, x, z, 0.25, 0.25, 3.71)
  part(grandstand, x, -44, 0.23, 12, 3.73, 3.48)
}
for (const x of [-18, -7, 4, 15]) part(playground, x, -22, 4, 0.9, 1.16)
for (let i = 0; i < 7; i++) part(playground, 20, 11 - i * 4, 1.75, 1.78, 1.67)
export const skateRail = Array.from({ length: 49 }, (_, i) => ({
  x: 30 * Math.cos((i * Math.PI) / 24),
  z: 18.85 * Math.sin((i * Math.PI) / 24),
}))
for (let i = 0; i < 48; i++) {
  if (i % 24 === 0 || i % 24 === 23) continue
  const a = skateRail[i],
    b = skateRail[i + 1]
  part(
    rink,
    (a.x + b.x) / 2,
    (a.z + b.z) / 2,
    Math.hypot(b.x - a.x, b.z - a.z),
    0.19,
    1.13,
    -Infinity,
    Math.atan2(b.z - a.z, b.x - a.x),
  )
}
for (const s of [-1, 1]) {
  for (let i = 0; i < 4; i++) part(bowl, s * 31, -21.1 - 1.5 * i, 23, 1.5, 0.35 * (i + 1))
  for (const x of [-14, 14]) part(rink, x, s * 19.5, 4.25, 0.88, 1.18)
}
for (let i = -2; i <= 2; i++) part(bowl, i * 15, 5.8, 0.16, 3.68, 1.25)

// The island has no land bridge. Its submerged step lets swimmers board from any side.
export const pontoons = [
  { ...plot(pavilion.x, pavilion.z, 13, 13), y: pavilion.y },
  { ...plot(pavilion.x, pavilion.z, 16, 16), y: lake.level + 0.14 },
  { ...plot(859, -161, 5, 29), y: lake.level + 0.57 },
  { ...plot(867, -149, 21, 4.5), y: lake.level + 0.57 },
  { ...plot(914, -162, 5, 29), y: lake.level + 0.57 },
  { ...plot(906, -150, 21, 4.5), y: lake.level + 0.57 },
  { ...plot(867, -152.11, 9, 1.8), y: lake.level + 0.25 },
  { ...plot(906, -152.98, 9, 1.5), y: lake.level + 0.25 },
  { ...plot(859, -146.8, 5, 1.5), y: lake.level + 0.25 },
  { ...plot(914, -146.8, 5, 1.5), y: lake.level + 0.25 },
]
exterior(pavilion, 0, 0, 12, 12, 6.8, 6.3)
for (const x of [-5.3, 5.3]) for (const z of [-5.3, 5.3]) part(pavilion, x, z, 0.48, 0.48, 6.3)
for (const s of [-1, 1]) {
  part(pavilion, s * 4.85, 0, 0.88, 3.88, 1.2)
  for (const end of [-1, 1]) {
    part(pavilion, s * 5.43, end * 3.9, 0.15, 2.2, 1.11)
    part(pavilion, end * 3.9, s * 5.43, 2.2, 0.15, 1.11)
  }
}
export const swans = [
  [863, -142, 12, 0xfff5e3],
  [870, -142, -7, 0xf4b2ca],
  [877, -143, 16, 0xfbcb54],
  [897, -144, -16, 0x95ddce],
  [904, -143, 2, 0xfffafa],
  [912, -142, -8, 0xb2cff1],
  [939, -78, 49, 0xfce6a6],
  [832, -44, -39, 0xfffbe5],
  [949, 28, 27, 0xffc8be],
].map(([x, z, degrees, color]) => ({
  ...plot(x, z, 3.8, 6.3, (degrees * Math.PI) / 180),
  color,
  y: lake.level,
}))
for (const s of swans) part(s, 0, 0, 3.8, 6.3, 1.13, -0.53)

for (const e of edges) for (const s of e.spans) citySolids.push({ ...s, bottom: -Infinity })
for (const [group, h] of [
  [arrows, 2.4],
  [directionsSites, 5.1],
  [roadLights, 8.6],
] as const)
  for (const p of group) citySolids.push({ ...plot(p.x, p.z, 0.29, 0.29), y: p.y + h, bottom: -Infinity })
basin(circle, 5, 3.41)
part(circle, 0, 0, 4.12, 4.12, 14.2)

for (const item of furniture) {
  if (item.kind === "pergola") {
    for (const x of [-3.2, 3.2]) for (const z of [-1.8, 1.8]) part(item, x, z, 0.35, 0.35, 4.2)
    exterior(item, 0, 0, 7.8, 5.1, 4.6, 4.2)
  } else part(item, 0, 0, item.width, item.depth, item.height)
}

for (const s of stops) {
  if (s.id === "gate" || s.id === "welcome" || s.id === "cliff") {
    const gallery = s.id === "cliff"
    // The sign spans the carriageway. Local X follows the highway.
    for (const side of [-1, 1])
      for (const x of gallery ? [-13, -6.5, 0, 6.5, 13] : [0]) part(s, x, side * 13.5, 1.2, 1.2, 10)
    part(s, 0, 0, gallery ? 29 : 2.2, 29, 11.5, 8.45)
  } else if (s.id === "lion") part(s, 0, 0, 15, 13, 15)
  else {
    exterior(s, 0, 0, s.width, s.depth, 6, 5.5)
    for (const side of [-1, 1])
      for (const end of [-1, 1])
        part(s, side * (s.width / 2 - 0.7), end * (s.depth / 2 - 0.7), 0.44, 0.44, 5.5)
    if (s.id === "gazebo") {
      part(s, 0, s.depth / 2 - 0.7, s.width - 1.4, 0.2, 1.1)
      for (const x of [-6, 0, 6]) part(s, x, 3.72, 4, 0.88, 1.2)
    } else {
      part(s, 0, 1, s.width - 2.7, 4, 1.28)
      part(s, 0, s.depth / 2 - 0.87, s.width - 1.3, 0.2, 5.55)
    }
  }
}
