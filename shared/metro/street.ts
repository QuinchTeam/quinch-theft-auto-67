import { along, grid } from "../baguio/roads.js"
import { overlaps, plot, worldPoint, type Rectangle } from "../plots.js"
import { randomSequence } from "../random.js"
import { baySites, baySolids } from "./bay.js"
import { manilaLots, manilaTrees } from "./blocks.js"
import { crossingAt } from "./crossings.js"
import { ruralRoad } from "../province/roads.js"
import { canalZ, streetHeight } from "./estero.js"
import { civicFrontage, gardens, planted } from "./gardens.js"
import { inRightOfWay, manilaLanes, manilaRoad, manilaRoads, plazas } from "./roads.js"
import { columns, roadSignSolids, spans, upperSquare } from "./transit.js"
import { curbHeight, sidewalkHeight } from "./sidewalks.js"

export const sizes = {
  cart: [2.52, 1.35, 1.08],
  stall: [3.88, 2.53, 1.14],
  kiosk: [3.12, 1.92, 2.95],
  bus: [7.54, 2.54, 3.28],
  wreck: [4.34, 1.87, 1.47],
  lamp: [0.3, 0.3, 6.53],
  pole: [0.36, 0.36, 8.75],
  bin: [1.58, 1.03, 1.13],
  crates: [1.74, 1.05, 1.45],
  barrel: [0.75, 0.75, 1.03],
  bench: [2.33, 0.76, 0.83],
  barrier: [2.35, 0.57, 0.83],
  planter: [4.35, 1.18, 0.7],
  fence: [6.1, 0.11, 2.24],
  sign: [2.29, 0.44, 3.54],
  container: [11.4, 2.65, 2.86],
  tank: [7, 7, 10.6],
  stack: [3.68, 3.68, 42],
  monolith: [7.7, 2.9, 21.6],
  banner: [0.48, 0.48, 6.14],
  canteen: [7.51, 4.35, 4.7],
  dining: [2.82, 1.38, 0.83],
  lantern: [0.23, 0.23, 6.21],
  directory: [2.1, 0.66, 4.28],
} as const
export type PropKind = keyof typeof sizes
export type Prop = Rectangle & {
  id: number
  kind: PropKind
  angle: number
  y: number
  height: number
  seed: number
}
export const streetProps: Prop[] = []
export const cables: [Prop, Prop][] = []
const registry = grid<Rectangle>(24)
function keep(p: Rectangle) {
  const d = Math.hypot(p.width, p.depth) * 0.5 + 0.6
  registry.add(p.x, p.z, d, d, p)
}
for (const s of columns) if (s.bottom === -Infinity) keep(s)
for (const s of roadSignSolids) if (s.bottom < streetHeight) keep(s)
for (const s of spans) if (s.kind === "stairs" || (s.kind === "walk" && s.y <= 13)) keep(s)
for (const tree of manilaTrees) keep(plot(tree.x, tree.z, 2.5, 2.5))
for (const b of manilaLots) keep({ ...b, depth: b.depth + 2.2 })
function place(kind: PropKind, x: number, z: number, angle = 0, y = streetHeight) {
  const [w, d, h] = sizes[kind]
  // Do not cap the four southbound exits with a former curbside stall or lamp.
  if (z < 751 && y === streetHeight && ruralRoad(x,z).gap < 1 + Math.hypot(w,d)/2) return
  const body = plot(x, z, w, d, angle)
  if (y === streetHeight && registry.near(x, z).some((o) => overlaps(body, o, 0.32))) return
  const key = Math.floor(x * 1e5) + Math.floor(z * 100) * 13007 + Math.floor(y * 10)
  const seed = Math.floor(randomSequence(key)() * 1e9)
  // Raise the feet only on a full paving slab. Posts and long fences
  // spanning a curb cut need their footings anchored down at road level.
  let base = y
  if (y === streetHeight) {
    const n = Math.ceil(w / 0.8),
      m = Math.ceil(d / 0.8)
    base += curbHeight
    for (let i = 0; i <= n && base > y; i++)
      for (let j = 0; j <= m; j++) {
        const q = worldPoint(body, w * (i / n - 0.5), d * (j / m - 0.5))
        if (sidewalkHeight(q.x, q.z) < base - 0.0001) base = y
      }
  }
  const prop = { ...body, kind, y: base, height: h, angle, id: streetProps.length, seed }
  streetProps.push(prop)
  if (y === streetHeight) keep(prop)
  return prop
}
const random = randomSequence(9417133)
// The fifth-floor walkway continues into a sheltered food court between
// the two shafts of Hagdan Exchange. Both end terraces overlook the street.
for (const b of manilaLots) {
  if (b.name !== "Hagdan Exchange" && b.name !== "Bahay sa Langit") continue
  const y = b.y + b.podium
  for (const s of [-1, 1]) {
    if (b.name === "Hagdan Exchange") {
      for (let j = -2; j <= 2; j++) {
        const x = b.x + j * 14
        place(j % 2 ? "kiosk" : "stall", x, b.z + s * 8.6, s === 1 ? 0 : Math.PI, y)
        place(j % 2 ? "bench" : "dining", x, b.z + s * 4.9, s === 1 ? 0 : Math.PI, y)
      }
    }
    for (const edge of [-1, 1]) {
      const x = b.x + edge * (b.depth * 0.5 - 3)
      place("planter", x, b.z + s * 8.6, Math.PI / 2, y)
      place("bench", x, b.z + s * 13.52, (edge * Math.PI) / 2, y)
    }
  }
}
const frontage: PropKind[] = [
  "cart",
  "barrel",
  "bench",
  "wreck",
  "barrier",
  "bin",
  "stall",
  "planter",
  "crates",
  "kiosk",
  "fence",
  "sign",
]
for (const route of manilaRoads) {
  if (route.style !== "avenue") continue
  const path = manilaLanes.filter((l) => l.route === route)
  const last = path.at(-1)!
  const length = last.start + last.length
  for (const side of [-1, 1]) {
    let previous: Prop | undefined
    let index = 0
    // Street stalls crowd the curb, keeping every side street, overpass
    // entrance and all four stair routes to the flood bypass unobstructed.
    for (let i = 0, t = 9 + random() * 6; t < length - 5; t += 8.14 + random() * 3.4, i++) {
      while (index + 1 < path.length && path[index + 1].start <= t) index++
      const l = path[index]
      let kind = i % 3 === 0 ? (side < 0 ? "lamp" : "pole") : frontage[Math.floor(random() * frontage.length)]
      if (i % 3 && civicFrontage(l.x, l.z)) kind = i % 3 === 1 ? "bench" : "planter"
      const gap = l.route.width * 0.5 + Math.max(1.19, sizes[kind][1] * 0.5 + 0.66)
      const { x, z, angle } = along(l, (t - l.start) / l.length, -side * gap)
      if (crossingAt(x, z, 0.6 + Math.hypot(sizes[kind][0], sizes[kind][1]) * 0.5)) continue
      if (Math.abs(z - canalZ) < 40 || Math.abs(z - 1558) < 22 || manilaRoad(x, z).gap < 1.04) continue
      const test = plot(x, z, sizes[kind][0] + 0.72, sizes[kind][1] + 0.41, angle)
      if (inRightOfWay(test, 0.33)) continue
      const prop = place(kind, x, z, angle + (side === 1 ? 0 : Math.PI))
      if (prop?.kind === "pole") {
        if (previous && Math.hypot(x - previous.x, z - previous.z) < 48) cables.push([previous, prop])
        previous = prop
      }
    }
  }
}

for (const { x, z, name, width } of plazas) {
  if (name === "Junction") {
    place("monolith", x, z)
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        c = Math.cos(a),
        s = Math.sin(a)
      place(i % 3 ? "barrier" : "planter", x + c * 28, z + s * 28, a + Math.PI / 2)
      place(
        i % 5 ? "wreck" : "bus",
        x + c * (15 + (i % 4)),
        z + s * (15 + (i % 4)),
        a + Math.PI * (i % 2 ? 0.37 : 0.58),
      )
      if (i % 2) place("lamp", x + c * 24, z + s * 24)
      else place("barrel", x + c * 9, z + s * 9)
    }
  } else if (name === "Bagsakan") {
    for (const side of [-1, 1])
      for (let j = -2; j <= 2; j++) {
        const u = x + side * width * 0.32,
          v = z + j * 17
        place("container", u, v)
        place("fence", u + side * 6, v + 4, Math.PI * 0.5)
        for (let i = -1; i <= 1; i++) place("crates", u - side * 13, v + i * 4, random() * 0.52)
        place("lamp", u, v - 4)
        if (j % 2 === 0) place("bus", u - side * 22, v + 2, Math.PI * 0.5)
      }
  } else if (name === "Pabrika 12") {
    for (const side of [-1, 1])
      for (let n = -1; n <= 1; n++) {
        place("stack", x + side * 27, z + n * 22)
        place("tank", x + side * 16, z + n * 22)
        place("container", x + side * 21, z + n * 22 + 8)
        place("barrier", x + side * 8, z + n * 22 + 5)
        place("barrel", x + side * 8, z + n * 22 + 2.7)
      }
  } else if (name === "Pamilihang Gabi" || name === "Hagdan Plaza") {
    const hagdan = name === "Hagdan Plaza"
    for (const band of [-2, -1, 1, 2]) {
      for (let i = -5; i <= 5; i++) {
        if (!i) continue
        const u = x + i * 7.21,
          v = z + band * 8.02
        place(i % 3 ? "stall" : "cart", u, v, band > 0 ? 0 : Math.PI)
      }
    }
    for (const side of [-1, 1]) for (const sign of [-1, 1]) place("banner", x + side * 21, z + sign * 3.64)
    const roof = hagdan ? upperSquare.y : streetHeight
    const width = hagdan ? 36.7 : 45
    for (const s of [-1, 1]) {
      const angle = s === 1 ? 0 : Math.PI
      for (let i = -4; i <= 4; i++) {
        if (!i) continue
        const row = x + i * 8.61
        const side = s * Math.sign(i)
        if (hagdan) {
          // Leave the central promenade, both landings and both links to
          // the adjoining tower roofs open through the fifth-floor market.
          place("canteen", row, z + s * (21 + (i % 2) * 0.51), angle, roof)
          place("dining", row + side * 0.68, z + s * 13.55, angle + Math.sin(i * 12) * 0.17, roof)
          if (Math.abs(i) % 2) place("planter", row - side * 1.3, z + s * 8.36, angle, roof)
          else place("bench", row, z + s * 7.9, angle, roof)
          if (Math.abs(i) !== 4) place("planter", row, z + s * 28.86, angle, roof)
          if (Math.abs(i) === 1) place("directory", x + Math.sign(i) * 5, z + s * 7.42, angle, roof)
        } else {
          place("dining", row, z + s * (24.9 + (i % 2) * 0.77), angle, roof)
          if (Math.abs(i) % 2 === 1) place("crates", row + 3, z + s * 17.91, angle)
          if (Math.abs(i) === 4) place("cart", x + i * 11, z + s * 11, (Math.sign(i) * -Math.PI) / 2)
        }
      }
    }
    // Lantern strings have their own posts. Their bases participate in
    // collision at the correct storey, including where the market stacks.
    const rows = hagdan ? [streetHeight, roof] : [streetHeight]
    for (const y of rows) {
      const rail = y === streetHeight ? 4.7 : 6.12
      let lastLeft: Prop | undefined, lastRight: Prop | undefined
      for (let i = -3; i <= 3; i++) {
        const u = x + (i * width) / 3
        const left = place("lantern", u, z - rail, 0, y)
        const right = place("lantern", u, z + rail, 0, y)
        if (left && right) cables.push([left, right])
        if (lastLeft && left) cables.push([lastLeft, left])
        if (lastRight && right) cables.push([lastRight, right])
        lastLeft = left
        lastRight = right
      }
    }
  } else {
    for (const side of [-1, 1]) {
      for (let n = -2; n <= 2; n++) {
        const u = x + n * width * 0.176,
          v = z + side * 11
        place(n === 0 ? "cart" : "bench", u, v, side < 0 ? Math.PI : 0)
        place("planter", u, v + side * 2.61)
      }
      if (name === "People's Forum") place("monolith", x + side * 31, z, Math.PI * 0.5)
      else place("banner", x + side * 33, z)
    }
  }
}

// Leave the centre of each promenade open to pedestrians. The flower
// beds and snack stalls occupy the landward band between the spurs.
for (const s of baySolids) if (s.y >= streetHeight && s.bottom < streetHeight + 2.6) keep(s)
for (const s of baySites) {
  if (s.kind !== "walk" || s.variant % 3 !== 1) continue
  const p = worldPoint(s, 0, -5.79)
  place(s.variant % 9 === 1 ? "cart" : "planter", p.x, p.z, s.angle + Math.PI)
}
for (const garden of gardens) {
  for (const path of garden.trails)
    for (let i = 3; i + 1 < path.length; i += 7) {
      const p = path[i],
        q = path[i + 1]
      const a = Math.atan2(q.z - p.z, q.x - p.x)
      const sign = i % 2 === 0 ? -1 : 1
      const x = p.x - Math.sin(a) * sign * 3.75,
        z = p.z + Math.cos(a) * sign * 3.75
      if (!planted(x, z, 1.12)) continue
      place(i % 3 === 0 ? "lamp" : "bench", x, z, a + (sign > 0 ? 0 : Math.PI))
    }
}
