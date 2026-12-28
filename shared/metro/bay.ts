import type { Solid } from "../baguio/city.js"
import { plot, worldPoint, type Rectangle } from "../plots.js"
import { streetHeight } from "./estero.js"
import { fishPort, luntian } from "./gardens.js"
import { bayShore } from "./survey.js"

type BayKind =
  | "quay"
  | "walk"
  | "landing"
  | "freighter"
  | "ferry"
  | "sailboat"
  | "cargo"
  | "gantry"
  | "gate"
  | "canopy"
  | "sign"
  | "lookout"
  | "seat"
  | "lamp"
  | "rail"
  | "flower"
  | "market"
  | "fishmonger"
  | "banca"
export type BaySite = Rectangle & {
  kind: BayKind
  angle: number
  reach: number
  variant: number
  y: number
}
export const baySites: BaySite[] = []
export const baySolids: Solid[] = []
export const bayDecks: { name: string; site: BaySite; thickness: number }[] = []

function site(
  kind: BayKind,
  x: number,
  z: number,
  width: number,
  depth: number,
  angle = 0,
  variant = 0,
  y = streetHeight,
) {
  const reach = Math.hypot(width, depth) / 2 + 1
  const s = { ...plot(x, z, width, depth, angle), angle, y, reach, variant, kind }
  baySites.push(s)
  return s
}
function part(s: BaySite, x: number, z: number, w: number, d: number, height: number, base = 0) {
  const p = worldPoint(s, x, z)
  const body: Solid = { ...plot(p.x, p.z, w, d, s.angle), y: s.y + height, bottom: s.y + base }
  baySolids.push(body)
  return body
}
function roof(...args: Parameters<typeof part>) {
  const body = part(...args)
  body.climb = true
  body.climbBase = args[0].y
}
function slab(s: BaySite) {
  const name =
    s.kind === "quay"
      ? "Pier 06"
      : s.kind === "landing"
        ? "Manila Bay Ferry"
        : s.kind === "market"
          ? "Kalakal Fish Port"
          : "Manila Baywalk"
  const thickness = 0.82
  bayDecks.push({ name, site: s, thickness })
  for (const { x, z } of piles(s)) part(s, x, z, 1.26, 1.26, -thickness, -13)
}
export function piles(s: BaySite) {
  const supports = { count: s.kind === "walk" ? 1 : Math.ceil(s.width / 9), first: -s.width / 2 + 2 }
  const result: { x: number; z: number }[] = []
  for (let i = 0; i < supports.count; i++) {
    const x = supports.count === 1 ? 0 : supports.first * (1 - (2 * i) / (supports.count - 1))
    for (const side of [-1, 1]) result.push({ x, z: side * (s.depth * 0.5 - 1.42) })
  }
  return result
}
function rail(s: BaySite, x: number, z: number, length: number, angle = 0) {
  const p = worldPoint(s, x, z)
  const r = site("rail", p.x, p.z, length, 0.22, s.angle + angle, s.kind === "quay" ? 1 : 0)
  part(r, 0, 0, length, 0.22, 1.1)
}
function shelter(x: number, z: number, angle: number, variant: number) {
  const s = site("canopy", x, z, 12, 7, angle, variant)
  for (const i of [-1, 1]) for (const j of [-1, 1]) part(s, i * 4.75, j * 2.5, 0.34, 0.34, 4.6)
  roof(s, 0, 0, 12, 7, 5.3, 3.52)
}
function seat(x: number, z: number, angle: number) {
  part(site("seat", x, z, 2.5, 0.65, angle), 0, 0, 2.5, 0.65, 0.89)
}
function sign(x: number, z: number, angle: number, variant: number) {
  part(site("sign", x, z, 10, 1.2, angle, variant), 0, 0, 9.6, 0.86, 2.05)
}

// A continuous driving lane through the middle finger, with the cranes,
// freight stacks and tie-offs kept outside the turning area.
for (const side of [-1, 0, 1]) {
  const dock = side
    ? site("quay", -1712, 1362 + side * 45, 72, 16, 0, side)
    : site("quay", -1721, 1362, 86, 23)
  slab(dock)
  rail(dock, -dock.width / 2 + 0.3, 0, dock.depth, Math.PI / 2)
  for (const k of [-1, 1]) rail(dock, 0, k * (dock.depth / 2 - 0.26), dock.width)
}
const barrier = site("gate", -1675, 1362, 25, 2, Math.PI / 2)
for (const i of [-1, 1]) part(barrier, i * 11, 0, 1.5, 1.5, 8)
part(barrier, 0, 0, 25, 2, 8.4, 6)
const tower = site("lookout", -1669, 1335, 10, 10, Math.PI / 2)
part(tower, 0, 0, 4.9, 4.9, 15)
roof(tower, 0, 0, 9, 9, 21.4, 14)
for (const [x, z, angle] of [
  [-1728, 1317, 0],
  [-1704, 1317, 0],
  [-1724, 1407, Math.PI],
]) {
  const s = site("gantry", x, z, 13, 48, angle)
  s.reach = 35
  for (const i of [-1, 1]) for (const j of [-1, 1]) part(s, 5 * i, 5 * j, 2.1, 2.2, 19)
  part(s, 0, 9, 12, 42, 23, 18.5)
}
for (const [x, z, tiers] of [
  [-1750, 1354, 2],
  [-1737, 1354, 1],
  [-1720, 1354, 3],
  [-1707, 1354, 2],
  [-1732, 1370, 2],
  [-1696, 1370, 1],
  [-1690, 1313, 3],
  [-1690, 1321, 1],
  [-1703, 1403, 1],
  [-1690, 1403, 2],
  [-1690, 1411, 3],
]) {
  part(site("cargo", x, z, 12.1, 2.5, 0, tiers), 0, 0, 12.1, 2.5, tiers * 2.59)
}
const ship = site("freighter", -1731, 1337.6, 51, 15.4, 0, 0, 0)
part(ship, 0, 0, 46, 15, 5.9, -5)
const tender = site("ferry", -1727, 1386.5, 36, 10, Math.PI, 0, 0)
part(tender, 0, 0, 32, 9.8, 3.2, -4)

// Every chord in the promenade owns both a deck slab and its outboard
// railing. A small overlap takes up the mitres through the bend into the
// ferry berth. Only the seaward edge is closed to pedestrians.
for (let i = 0; i < 44; i++) {
  const x = -1260 + i * 8
  const z = bayShore(x) - 3.75,
    dz = bayShore(x + 8) - bayShore(x)
  const chord = Math.hypot(8, dz),
    angle = Math.atan2(dz, 8)
  const s = site("walk", x + 4, z + dz / 2, chord + 1.5, 15, angle, i)
  slab(s)
  if (x < -964 || x >= -948) rail(s, 0, 7.2, chord + 1.3)
  if (i % 3 === 1) {
    const a = worldPoint(s, -2, 6.45),
      b = worldPoint(s, 1.5, 5.5)
    part(site("lamp", a.x, a.z, 1, 1, angle, i), 0, 0, 0.35, 0.35, 5.4)
    seat(b.x, b.z, angle)
  }
  if ([3, 13, 24, 33].includes(i)) shelter(s.x, s.z, s.angle, i)
  if (i === 29) {
    const p = worldPoint(s, 0, 5.9)
    sign(p.x, p.z, s.angle, 0)
  }
}
const landing = site("landing", -956, 1806.5, 19, 12)
slab(landing)
for (const side of [-1, 1]) rail(landing, side * 9.25, 1.3, 8.9, Math.PI / 2)
rail(landing, 0, 5.75, 19)
shelter(-956, 1807.5, 0, 0)
site("ferry", -958, 1822.8, 33, 10, -0.04, 1, 0)
for (const [x, z, angle] of [
  [-1120, 1911, 0.33],
  [-1190, 1946, -0.57],
  [-1030, 1857, -0.27],
  [-986, 1852, 0.63],
  [-1071, 1881, -0.7],
]) {
  site("sailboat", x, z, 14, 4.6, angle, 0, 0)
}

// The civic garden has two shaded seats and a steel sampaguita. Leave
// the centre of each path walkable in both directions.
shelter(luntian.x, luntian.z, 0, 9)
for (const side of [-1, 1]) seat(luntian.x + side * 4, luntian.z, (side * Math.PI) / 2)
sign(luntian.x - 10, luntian.z - 9, -0.29, 1)
const sculpture = site("flower", luntian.x + 12, luntian.z + 11, 8, 8)
part(sculpture, 0, 0, 3, 3, 6.5)

// Kalakal is a smaller working harbour around the north headland. Keep
// the stall fronts recessed to leave one uninterrupted line for handcarts.
const angle = Math.atan2(bayShore(fishPort.x + 42) - bayShore(fishPort.x - 42), 84)
const fish = site("market", fishPort.x, fishPort.z, 84, 23, angle)
slab(fish)
rail(fish, 0, 11.1, 84)
for (const side of [-1, 1]) {
  rail(fish, 41.66 * side, 0, 22.5, Math.PI / 2)
  for (const u of [6, 35]) {
    const p = worldPoint(fish, u * side, 9.7)
    part(site("lamp", p.x, p.z, 1, 1, angle), 0, 0, 0.35, 0.35, 5.4)
  }
}
for (const [i, u] of [-28, -12, 12, 28].entries()) {
  const p = worldPoint(fish, u, 5.1)
  const s = site("fishmonger", p.x, p.z, 9, 7, angle, i)
  part(s, 0, 0.42, 7.58, 4.96, 3.08)
  part(s, 0, -2.35, 7.72, 0.92, 1.2)
  roof(s, 0, 0, 9, 7, 4.5, 3)
  part(s, -3, -3.39, 1.4, 0.86, 0.81)
}
for (const [i, u] of [-32, -2, 28].entries()) {
  const p = worldPoint(fish, u, 20 + i * 3.6)
  site("banca", p.x, p.z, 13, 2.6, angle + (i - 1) * 0.34, i, 0)
}
