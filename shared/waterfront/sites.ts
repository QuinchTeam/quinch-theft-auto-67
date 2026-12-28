import type { Solid } from "../baguio/city.js"
import { grid } from "../baguio/roads.js"
import { cityY } from "../bgc/roads.js"
import { segments } from "../paths.js"
import { lotDistance, overlaps, plot, worldPoint, type Rectangle } from "../plots.js"
import { randomSequence } from "../random.js"
import {
  bankWalkX,
  bankWidth,
  beachCourts,
  beachGrade,
  beachShore,
  bridgeMargin,
  foodStops,
  onWalk,
  paseoZ,
  promenadeHeight,
  sandEdge,
  walks,
  waterline,
  type Bank,
} from "./survey.js"

type Kind =
  | "pier"
  | "rail"
  | "landing"
  | "bridge"
  | "hut"
  | "davit"
  | "outfall"
  | "debris"
  | "boat"
  | "scrap"
  | "utility"
  | "wire"
  | "warehouse"
  | "fuel"
  | "awning"
  | "lantern"
  | "bench"
  | "planter"
  | "fitness"
  | "bikes"
  | "parasol"
  | "rescue"
  | "kiosk"
  | "letters"
  | "net"
  | "surf"
  | "buoy"
export type WaterfrontSite = Rectangle & {
  kind: Kind
  y: number
  angle: number
  variant: number
  reach: number
}
export const waterfrontSites: WaterfrontSite[] = []
export const waterfrontSolids: Solid[] = []
export const waterfrontTrees: {
  kind: "palm" | "grove" | "rain"
  x: number
  z: number
  y: number
  variant: number
  angle: number
}[] = []
const ground = grid<Rectangle>(20)
const decks = grid<Solid>(16)
const rand = randomSequence(43802)
const occupied = (p: Rectangle, gap = 0.6) => ground.near(p.x, p.z).some((b) => overlaps(p, b, gap))
function reserve(s: Rectangle) {
  const r = Math.hypot(s.width, s.depth) / 2 + 7
  ground.add(s.x, s.z, r, r, s)
}
function site(kind: Kind, x: number, z: number, w: number, d: number, angle = 0, variant = 0, y = cityY) {
  const s = { ...plot(x, z, w, d, angle), kind, y, angle, variant, reach: Math.hypot(w, d) / 2 + 2 }
  waterfrontSites.push(s)
  reserve(s)
  return s
}
function body(s: WaterfrontSite, u: number, v: number, w: number, d: number, top: number, base = 0) {
  const p = worldPoint(s, u, v)
  const part: Solid = { ...plot(p.x, p.z, w, d, s.angle), y: s.y + top, bottom: s.y + base }
  waterfrontSolids.push(part)
  return part
}
function roof(...args: Parameters<typeof body>) {
  const part = body(...args)
  part.climb = true
  part.climbBase = args[0].y
}
function slab(p: Rectangle, y: number, thickness: number) {
  const solid = { ...p, y, bottom: y - thickness }
  waterfrontSolids.push(solid)
  const r = Math.hypot(p.width, p.depth) / 2 + 1
  decks.add(p.x, p.z, r, r, solid)
}

export function waterfrontDeck(x: number, z: number, feet = cityY) {
  if (z < 850 || x > 1670 || x < -91) return -Infinity
  let y = -Infinity
  for (const s of decks.near(x, z)) if (s.y <= feet + 0.39 && s.y > y && lotDistance(s, x, z) <= 0) y = s.y
  return y
}
for (const walk of walks)
  for (const s of segments([walk.points])) {
    const t = walk.style === "west" && Math.abs(s.z - 1154) < 31 ? 0.76 : 0.21
    slab(
      plot(s.x + s.dx / 2, s.z + s.dz / 2, Math.sqrt(s.length2) + 0.26, walk.width, Math.atan2(s.dz, s.dx)),
      walk.y,
      t,
    )
  }
function railing(x: number, z: number, length: number, angle: number, y: number) {
  body(site("rail", x, z, length, 0.18, angle, 0, y), 0, 0, length, 0.18, 1.07)
}
// Carry the old service path across the still-navigable estero.
const bridge = site("bridge", 5, 1154, 55, 7.4, Math.PI / 2, 0, promenadeHeight)
for (const a of [-1, 1]) {
  railing(5 + 3.53 * a, 1154, 54, Math.PI / 2, promenadeHeight)
  for (const b of [-1, 1]) body(bridge, 20 * a, 3 * b, 1.1, 1.1, -0.76, -11)
}

export function piles(s: WaterfrontSite) {
  const posts = []
  const n = Math.ceil((s.width - 2) / 7)
  for (let i = 0; i <= n; i++)
    for (const side of [-1, 1])
      posts.push({ x: (i / n - 0.5) * (s.width - 2), z: side * (s.depth / 2 - 0.83) })
  return posts
}
function platform(s: WaterfrontSite) {
  slab(s, s.y, 0.51)
  for (const p of piles(s)) body(s, p.x, p.z, 0.79, 0.79, -0.51, -13)
}
function canopy(x: number, z: number, angle: number, variant: number, y = cityY) {
  const s = site("awning", x, z, 10, 6, angle, variant, y)
  for (const a of [-1, 1]) for (const b of [-1, 1]) body(s, a * 4.36, b * 2.48, 0.19, 0.19, 3.45)
  roof(s, 0, 0, s.width, s.depth, 4.32, 3.43)
}
function seat(x: number, z: number, angle: number, y = cityY) {
  body(site("bench", x, z, 2.75, 0.75, angle, 0, y), 0, 0, 2.75, 0.75, 0.92)
}

// The arms have a clear four metre centre aisle. The last two bays have
// more room for a roof, a fishing winch or a riverboat loading station.
export const jettyLevel = cityY + 0.129
function pier(side: Bank, z: number, i: number) {
  const end = waterline(side, z) - side * (i % 2 ? 19 : 13)
  const foot = bankWalkX(side, z) - side * (bankWidth(side) / 2 - 0.82)
  const w = Math.abs(end - foot)
  const d = i % 2 ? 13.2 : 10.4
  const s = site("pier", (end + foot) / 2, z, w, d, 0, i, jettyLevel)
  platform(s)
  const railLength = Math.abs(end - waterline(side, z)) + 13
  for (const a of [-1, 1]) railing(end + (side * railLength) / 2, z + a * (d / 2 - 0.14), railLength, 0, s.y)
  railing(end + side * 0.12, z, d - 0.1, Math.PI / 2, s.y)
  if (side === 1) {
    canopy(end + side * 7, z, 0, i, s.y)
    for (const a of [-1, 1]) seat(end + 6.4, z + a * (d / 2 - 1.2), a > 0 ? 0 : Math.PI, s.y)
  } else {
    const v = site("davit", end - 5, z - 3.1, 3, 2.5, 0, i, s.y)
    body(v, 0, 0, 2.32, 2.32, 5.7)
    body(v, 4, 0, 9, 1.3, 6.5, 5.5)
    body(site("scrap", end - 10, z + 3.3, 5.2, 2.6, 0, i, s.y), 0, 0, 4.6, 2.1, 1.62)
  }
  const boat = site("boat", end - side * 5, z + 2, side < 0 ? 15 : 11, 4.2, Math.PI / 2, i, 0)
  body(boat, 0, 0, boat.width - 2, boat.depth - 1, side < 0 ? 2.97 : 1.2, -1.33)
}
for (const [i, z] of [910, 1070, 1241, 1461, 1569, 1760, 1829].entries()) pier(-1, z, i)
for (const [i, z] of [924, 1058, 1163, 1260, 1388, 1490, 1580, 1717].entries()) pier(1, z, i)
// Currents push broken pallets, tied refuse bags and packaging against
// the upstream corner of each loading pier. Keep the fairway clear.
for (const s of waterfrontSites.filter((p) => p.kind === "pier" && p.x < 200)) {
  for (const a of [-1, 1]) {
    const z = s.z + a * (s.depth / 2 + 3.7)
    const x = waterline(-1, z) + 6.65
    site("debris", x, z, 10.1, 5.9, a * 0.22, s.variant + 41, 0)
  }
}

// Set the board houses at the water's edge on timber piles, with a
// continuous porch between their front steps and the maintenance walk.
for (const [i, z] of [
  1041, 1091, 1107, 1194, 1227, 1415, 1432, 1486, 1503, 1520, 1537, 1553, 1725, 1742, 1782, 1800, 1816,
].entries()) {
  const x = bankWalkX(-1, z)
  const face = Math.max(x + 12, waterline(-1, z) - 12)
  const d = face - x + 4.87
  const porch = site("landing", x + 3.13 + d / 2, z, d, 13.8, 0, i, jettyLevel)
  platform(porch)
  const s = site("hut", face + 2, z, 11, 8, -Math.PI / 2, i, jettyLevel)
  roof(s, 0, 0, 11, 8, 3.86)
  roof(s, 0, -5.12, 11.6, 2.6, 3.15, 2.86)
}
for (const [i, z] of [881, 945, 1021, 1122, 1180, 1259, 1402, 1474, 1545, 1606, 1709, 1773].entries()) {
  const line = waterline(-1, z)
  const s = site("outfall", line - 5, z, 28, 6, 0, i, 0)
  body(s, -4.3, 0, 19, 3.6, 9, -2)
  body(s, 6.3, 0, 7, 2.7, 2.5, -1.5)
  for (let j = 0; j < 3; j++) {
    const u = line + 10 + rand() * 17,
      v = z - 8 + j * 7 + rand() * 3
    const caught = waterfrontSites.some(
      (b) => (b.kind === "pier" || b.kind === "boat") && lotDistance(b, u, v) < 4,
    )
    site("debris", u + (caught ? 20 : 0), v, 9, 5, rand() * 3, i * 3 + j, 0)
  }
}
for (let z = 890; z < 1835; z += 17.7) {
  if (bridgeMargin(z) < 18 || Math.abs(z - 1154) < 34) continue
  const x = bankWalkX(-1, z) - 11.8
  if (x < -19 || onWalk(x, z, 3.2) || occupied(plot(x, z, 4.4, 5))) continue
  const s = site("scrap", x, z, 5.2, 2.9, Math.PI / 2, z | 0)
  body(s, 0, 0, 4.63, 2.32, 1.74)
}

// The older back lane has a scattered line of workshops, stacked salvage
// and repair sheds. Do not put a shed across its connection into town.
for (let i = 0, z = 884; z < 1843; z += 15.6 + rand() * 5, i++) {
  const x = bankWalkX(-1, z) - 17 - rand() * 6
  if (x < -12 || bridgeMargin(z) < 31 || Math.abs(z - 1154) < 37 || onWalk(x, z, 6)) continue
  const kind = i % 4 === 1 ? "fuel" : i % 4 === 2 ? "scrap" : "warehouse"
  const w = kind === "warehouse" ? 12.4 : 6.8,
    d = kind === "warehouse" ? 9.25 : 4.6
  const a = Math.PI / 2 + rand() * 0.09
  if (occupied(plot(x, z, w, d, a))) continue
  const s = site(kind, x, z, w, d, a, i)
  body(s, 0, 0, w, d, kind === "warehouse" ? 5.45 : 2.36).climb = kind === "warehouse"
}

function tree(x: number, z: number, kind: "palm" | "rain" | "grove", variant: number) {
  const bed = plot(x, z, 3.25, 3.25)
  if (onWalk(x, z, 1.4) || occupied(bed, 1.48)) return
  reserve(bed)
  waterfrontTrees.push({ kind, x, z, y: cityY, angle: variant * 1.69, variant })
  waterfrontSolids.push({ ...plot(x, z, 0.49, 0.49), y: cityY + 6.5, bottom: cityY - 0.24 })
}

// The clean bank is a running circuit with shaded exercise stops between
// crossings. Keep the active equipment away from the shared cycle lane.
for (const [i, z] of [890, 1082, 1196, 1240, 1410, 1450, 1518, 1699, 1750].entries()) {
  const x = bankWalkX(1, z) + 14
  if (x > 419 || occupied(plot(x, z, 14, 7, Math.PI / 2))) continue
  if (i % 3 === 1) canopy(x, z, Math.PI / 2, i)
  else {
    const kind = i % 3 === 0 ? "bikes" : "fitness"
    const s = site(kind, x, z, 7, 3.4, Math.PI / 2, i)
    body(s, 0, 0, 6.8, 2.2, kind === "bikes" ? 1.32 : 2.2)
  }
}
const poles: WaterfrontSite[] = []
for (const side of [-1, 1] as const) {
  for (let i = 0, z = 875; z < (side < 0 ? 1843 : 1775); i++, z += side < 0 ? 22 : 14.8) {
    const cx = bankWalkX(side, z)
    if (bridgeMargin(z) < 12 || (side < 0 && Math.abs(z - 1154) < 32)) continue
    if (side === 1) {
      const x = cx - 8.3
      if (!onWalk(x, z, 1.3) && !occupied(plot(x, z, 1.2, 2, Math.PI / 2))) {
        if (i % 3 === 0) seat(x, z, -Math.PI / 2)
        else if (i % 3 === 1) body(site("planter", x, z, 3.2, 1.4, Math.PI / 2, i), 0, 0, 3.2, 1.4, 0.63)
        else body(site("lantern", x, z, 0.32, 0.32, 0, i), 0, 0, 0.32, 0.32, 5)
      }
      for (let j = 0; j < 3; j++) {
        const x = cx + 10 + 9 * j + rand() * 3
        if (x < 424) tree(x, z + rand() * 4, j ? "rain" : "palm", 1000 + i * 3 + j)
      }
    } else if (cx > -14 && !onWalk(cx - 6.8, z, 0.4) && !occupied(plot(cx - 6.8, z, 0.9, 0.9))) {
      const p = site("utility", cx - 6.8, z, 0.65, 0.65, 0, i)
      body(p, 0, 0, 0.48, 0.48, 8.5)
      const prior = poles.at(-1)
      if (prior && z - prior.z <= 46 && Math.abs(z - 1154) > 36) {
        const dx = p.x - prior.x,
          dz = z - prior.z
        site(
          "wire",
          (p.x + prior.x) / 2,
          (z + prior.z) / 2,
          Math.hypot(dx, dz),
          1,
          Math.atan2(dz, dx),
          i,
          cityY + 7.9,
        )
      }
      poles.push(p)
    }
  }
}

function beachFurniture() {
  // Major facilities sit on a level terrace. The beach stays open, with
  // small clusters of umbrellas following the contours of each cove.
  for (const [i, x] of [489, 709, 893, 1157, 1370, 1573].entries()) {
    const s = site("rescue", x, sandEdge(x) + 0.8, 5.4, 4.6, Math.PI, i)
    for (const a of [-1, 1]) for (const b of [-1, 1]) body(s, a * 2.2, b * 1.67, 0.26, 0.26, 2.81, -0.32)
    roof(s, 0, 0, 5.4, 4.45, 3, 2.74)
    body(s, 0, 0.67, 4, 2.9, 5.9, 3).climb = true
    for (const side of [-1, 1]) body(s, side * 0.8, 2.51, 0.12, 0.79, 2.98)
  }
  for (const [i, x] of foodStops.entries()) {
    const z = paseoZ(x) - 16
    reserve(plot(x - 4.8, z + 2.73, 36.4, 14.3))
    slab(plot(x - 4.8, z + 2.73, 36.4, 14.3), cityY + 0.029, 0.15)
    const kiosk = site("kiosk", x, z, 10.6, 5.8, Math.PI, i)
    roof(kiosk, 0, 0, 10.6, 5.8, 4.4)
    roof(kiosk, 0, -3.65, 11.8, 2.2, 3.96, 3.12)
    canopy(x - 17, z, 0, i)
    seat(x - 17, z - 1.9, Math.PI)
    const shelf = site("surf", x + 10.3, z + 1, 5.5, 2, Math.PI, i)
    body(shelf, 0, 0, 5.5, 1.39, 2.64)
  }
  for (const [i, x] of [471, 929, 1354].entries()) {
    const y = paseoZ(x) - 12
    const s = site("letters", x, y, 18, 2.2, Math.PI, i)
    body(s, 0, 0, 17.8, 1.95, 3.15)
  }
  for (const [i, x] of beachCourts.entries()) {
    const z = paseoZ(x) - 16
    const s = site("net", x, z, 17.8, 9.8, 0, i)
    for (const side of [-1, 1]) body(s, 0, side * 4.65, 0.19, 0.19, 2.7)
    body(s, 0, 0, 0.06, 9.3, 2.42, 1.49)
  }
  for (const [j, c] of [441, 550, 670, 813, 952, 1083, 1247, 1336, 1443, 1601].entries()) {
    const count = j % 2 ? 5 : 4
    for (let i = 0; i < count; i++) {
      const x = c + (i - count / 2) * 8.6 + rand() * 2
      const z = sandEdge(x) + (beachShore(x) - sandEdge(x)) * (0.25 + 0.17 * (i % 2) + 0.13 * rand())
      const a = Math.atan((beachShore(x + 1) - beachShore(x - 1)) / 2)
      const s = site("parasol", x, z, 5.4, 4.2, a, i + j, beachGrade(x, z))
      body(s, 0, 0, 0.125, 0.125, 2.4, -0.4)
      for (const side of [-1, 1]) body(s, side * 1.17, 0, 0.82, 1.99, 0.47, -0.16)
    }
    if (j % 2 === 0) {
      for (let k = -2; k <= 2; k++) {
        const x = c + k * 10
        site("buoy", x, beachShore(x) + 8, 0.52, 0.52, 0, k + 2, 0)
      }
    }
  }
  for (let i = 0, x = 395; x < 1651; i++, x += 10.5) {
    const z = paseoZ(x)
    if (x > 422) {
      const side = i % 2 ? 1 : -1
      const p = z + side * 7.3
      if (!occupied(plot(x, p, 3.6, 1.6)) && !onWalk(x, p, 0.5)) {
        if (i % 3 === 0) seat(x, p, Math.PI)
        else if (i % 3 === 1) body(site("lantern", x, p, 0.32, 0.32, Math.PI / 2, i), 0, 0, 0.32, 0.32, 5)
        else body(site("planter", x, p, 3.2, 1.4, 0, i), 0, 0, 3.2, 1.4, 0.63)
      }
    }
    if (i % 2 === 0 && x > 420) tree(x + 3, z + 9.6, "palm", i)
    for (let j = 0; j < 4; j++) {
      const u = x - 2 + rand() * 4
      const v = z - 10 - j * 10.9 - rand() * 3
      if (v > 1781) tree(u, v, j === 0 || i % 3 === 0 ? "palm" : j % 2 ? "rain" : "grove", i * 4 + j)
    }
  }
}
beachFurniture()
