import type { Solid } from "./baguio/city.js"
import { grid } from "./baguio/roads.js"
import { CAMP_HEIGHT } from "./geography.js"
import { baySites } from "./metro/bay.js"
import { manilaLots } from "./metro/blocks.js"
import { atMall, levelY } from "./moa/site.js"
import { kioskOffset } from "./palawan/landing.js"
import { ports } from "./palawan/ports.js"
import { places } from "./places.js"
import { lotDistance, plot, worldPoint, type Rectangle } from "./plots.js"
import { randomSequence } from "./random.js"
import { homeStoves, type Stove } from "./stoves.js"
import { elevation } from "./terrain.js"
import { waterfrontSites } from "./waterfront/sites.js"

export type StationKind = "fire" | "stove" | "fishery" | "casino"
export type Station = {
  id: string
  name: string
  kind: StationKind
  x: number
  y: number
  z: number
  angle: number
  variant: Stove | "camp" | "pit" | "counter" | "market" | "stall" | "arcade"
  room?: Rectangle
  region?: "Baguio" | "Pantalan" | "Province" | "Metro Manila" | "Palawan" | "Bonifacio Global City"
  floor?: number
}

const catalog: Station[] = [
  { id: "camp", name: "Campfire", kind: "fire", variant: "camp", x: 0, y: CAMP_HEIGHT, z: 0, angle: 0 },
]

// Keep the merchants at familiar landing places. The three pier stalls
// already have a staffed seafood counter, roof, fish baskets and collision.
for (const [i, p] of ports.entries()) {
  catalog.push({
    id: "pier-" + i, kind: "fishery", variant: "counter",
    name: ["Pantalan Fishery", "Baguio Pier Fishery", "Pangulasian Fishery"][i],
    region: (["Pantalan", "Baguio", "Palawan"] as const)[i],
    x: p.x + kioskOffset - 1.1, z: p.z - p.side * 9, y: p.y, angle: -Math.PI / 2,
  })
}
for (const shop of baySites) {
  if (shop.kind !== "fishmonger" || shop.variant > 1) continue
  catalog.push({
    id: "kalakal-" + shop.variant, kind: "fishery", variant: "market",
    name: "Kalakal Fishery " + (shop.variant + 1), ...worldPoint(shop, 0, -2.35),
    y: shop.y, angle: shop.angle, region: "Metro Manila",
  })
}
// One seafood counter at each end of the Palengke wet market aisle.
for (const side of [-1, 1]) {
  catalog.push({
    id: side === 1 ? "palengke-east" : "palengke-west", kind: "fishery", variant: "market",
    name: side === 1 ? "Palengke East Fishery" : "Palengke West Fishery",
    x: places.market.x + side * 4.03, z: places.market.z - 17 + side * 10.84,
    y: places.market.y, angle: -side * Math.PI / 2, region: "Pantalan",
  })
}
for (const [id, name, region, x, z, angle] of [
  ["pond", "Lily Pond", "Province", -228, 63, 0],
  ["river", "Riverbend", "Province", 119, -126, -Math.PI / 6],
  ["taal", "Taal", "Province", -1405, -66, 0],
  ["banca", "Banca Beach", "Province", -1588, -270, Math.PI / 12],
  ["burnham", "Burnham", "Baguio", 987, -63, 0],
] as const) {
  catalog.push({
    id: id + "-fishery", name: name + " Fishery", kind: "fishery", variant: "stall",
    region, x, z, y: elevation(x, z), angle,
  })
}
for (const pier of waterfrontSites) {
  if (pier.kind !== "pier" || (pier.z !== 1260 && pier.z !== 1070)) continue
  const east = pier.x > 200
  catalog.push({
    id: east ? "bgc-fishery" : "manila-fishery", name: east ? "BGC Fishery" : "Manila Fishery",
    kind: "fishery", variant: "stall", region: east ? "Bonifacio Global City" : "Metro Manila",
    x: pier.x, z: pier.z + 3.8, y: pier.y, angle: 0,
  })
}

export const mallCasino: Station & { floor: number } = {
  id: "mall-casino", name: "MOA Star Casino", kind: "casino", variant: "arcade",
  region: "Bonifacio Global City", ...atMall(226, -191), angle: 0, y: levelY(3), floor: 3,
}
catalog.push(mallCasino, {
  id: "baguio-casino", name: "Session Road Casino", kind: "casino", variant: "arcade",
  region: "Baguio", x: 1202, z: -48, angle: 0, y: elevation(1202, -48),
})
for (const [id, name] of [[2330, "San Isidro"], [1916, "Distrito Uno"]] as const) {
  const b = manilaLots[id]
  catalog.push({
    id: "manila-casino-" + id, name: name + " Casino", kind: "casino", variant: "arcade",
    region: "Metro Manila", ...worldPoint(b, b.width / 2 - 1.05, 0),
    angle: b.angle - Math.PI / 2, y: b.y, room: b,
  })
}

// Seed each clearing separately so adding a campsite never moves a
// previously saved map pin. The surveyed pockets avoid launch ramps,
// swimming lanes, traffic, farmland and steep shoreline cuttings.
for (const [name, region, cx, cz] of [
  ["Lily Pond", "Province", -272, 11], ["West Reeds", "Province", -406, 18],
  ["Riverbank", "Province", 232, 41], ["North Bend", "Province", 157, 331],
  ["Camp Trail", "Province", 15, 495], ["Tinago", "Province", -794, 322],
  ["Taal Overlook", "Province", -1213, 18], ["Taal West", "Province", -1558, 26],
  ["West Beach", "Province", -1609, -600], ["South Cape", "Province", -1423, -818],
  ["Farm Road", "Province", -581, -470], ["Windmill", "Province", -568, -301],
  ["Daingan", "Pantalan", -64, -1002], ["Pantalan Pier", "Pantalan", 83, -1112],
  ["Sea Arch", "Pantalan", 677, -934], ["Burnham East", "Baguio", 990, 4],
  ["Burnham South", "Baguio", 810, -164], ["Pine Walk", "Baguio", 744, -20],
  ["Pangulasian", "Palawan", 1501, -1572], ["West Lagoon", "Palawan", 1014, -1038],
  ["North Reef", "Palawan", 1773, -1031], ["East Lagoon", "Palawan", 2136, -1770],
  ["Shell Beach", "Palawan", 770, -1725], ["South Reef", "Palawan", 1155, -1917],
  ["Island Trail", "Palawan", 1439, -1434], ["Coral Beach", "Palawan", 1814, -2027],
  ["West Islet", "Palawan", 529, -1400], ["BGC Shore", "Bonifacio Global City", 1514, 1864],
  ["North Strand", "Bonifacio Global City", 739, 1855],
] as const) {
  const random = randomSequence(Math.imul(cx, 3571) ^ Math.imul(cz, 1429))
  const x = cx + random() * 2 - 1, z = cz + random() * 2 - 1
  catalog.push({
    id: "fire-" + cx + "-" + cz, name: name + " Campfire", kind: "fire", variant: "pit",
    // The north side of the Shell Beach pit has a clear view past the cliff.
    region, x, z, y: elevation(x, z), angle: name === "Shell Beach" ? Math.PI : random() * 2 * Math.PI,
  })
}

catalog.push(...homeStoves())
export const stations: readonly Station[] = catalog
export const stationSolids: Solid[] = []
const index = grid<Station>()
for (const s of stations) {
  index.add(s.x, s.z, 4, 4, s)
  if (["camp", "counter", "market", "kitchen", "tin", "commercial"].includes(s.variant)) continue
  const [w, d, h] = s.kind === "stove" ? [0.94, 0.66, 1.06]
    : s.kind === "casino" ? [2.56, 1.22, 2.75]
    : s.kind === "fishery" ? [2.84, 1.66, 2.83] : [1.16, 1.16, 0.55]
  stationSolids.push({ ...plot(s.x, s.z, w, d, s.angle), bottom: s.y - 0.18, y: s.y + h })
}

// Map navigation ends on the player's side of the counter.
export function stationApproach(s: Station) {
  const distance = s.kind === "stove" ? 1.14 : s.kind === "fire" ? 2 : 1.72
  return { x: s.x + Math.sin(s.angle) * distance, y: s.y, z: s.z - Math.cos(s.angle) * distance }
}

export function nearbyStation(x: number, y: number, z: number): Station | undefined {
  if (!Number.isFinite(y)) return
  let candidate: Station | undefined
  let distance = Infinity
  for (const s of index.near(x, z)) {
    if (Math.abs(y - s.y) > 0.72) continue
    const dx = x - s.x, dz = z - s.z
    const d = dx * dx + dz * dz
    const reach = s.variant === "camp" ? 4 : s.kind === "stove" ? 1.9 : 3
    if (d > reach * reach || d >= distance) continue
    if (s.room && lotDistance(s.room, x, z) > 0) continue
    candidate = s
    distance = d
  }
  return candidate
}
