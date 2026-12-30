import { rideStations } from "../../../../shared/by-the-bay/layout.js"
import { auditoriums } from "../../../../shared/moa/cinema.js"
import { arcadeStalls } from "../../../../shared/moa/arcade.js"
import { terminalStops } from "../../../../shared/moa/terminal.js"
import { mallX, mallZ, estateEdge, atMall, plaza } from "../../../../shared/moa/site.js"
import { shops, type Shop } from "../../../../shared/moa/retail.js"
import { mallCasino, stationApproach } from "../../../../shared/stations.js"
import type { Point } from "../../../../shared/world.js"

export const mallView = { x: 2074, z: mallZ, radius: 442 }
export const floorNames = ["B1", "GF", "L2", "L3", "Sky", "P5", "P6", "Roof"]
export const floorTitles = [
  "Lower concourse",
  "Main Mall",
  "Cyberzone & IMAX",
  "Skating & Game Park",
  "MOA Sky",
  "Parking 5",
  "Parking 6",
  "Solar car parks",
]
export type MallStop = Point & { floor: number; name: string }
const stop = (name: string, u: number, v: number, floor = 1): MallStop => ({ name, ...atMall(u, v), floor })
export const mallEntry = stop("SM Mall of Asia", -157, 0)
export const byTheBay = stop("SM by the Bay", 325, 0)
const market = arcadeStalls.map(({ name, u, v, floor }) => stop(name, u, v, floor))
export const mallSites: MallStop[] = [
  mallEntry,
  stop("MOA Globe", -224, 0),
  byTheBay,
  stop("Bay Lookout", 475, 0),
  ...terminalStops.map(({ name, u, v, floor }) => stop(name, u, v, floor)),
  ...rideStations.map(({ x, z, name }) => ({ x, z, name, floor: 1 })),
  stop("North Parking", -75, 255),
  stop("South Parking", 75, -255),
  stop("Lower concourse", 0, 0, 0),
  stop("Central Atrium", -59, 0),
  stop("Music Hall", 239, 0),
  stop("South Footbridge", -183, -138, 2),
  stop("SM Hypermarket", 0, 169),
  stop("The SM Store", 0, -169),
  stop("SM Cinema", 218, 164),
  stop("Cyberzone", 0, 169, 2),
  stop("Game Zone", 256, -193, 2),
  stop("Director’s Club", 218, 164, 3),
  stop("SM Game Park", 218, -164, 3),
  stop("Bowling", 186, -198, 3),
  stop("Arcade", 247, -195, 3),
  { name: mallCasino.name, floor: mallCasino.floor, ...stationApproach(mallCasino) },
  ...auditoriums.map(({ number, u, side, front, format, floor }) =>
    stop(
      format === "imax" ? "IMAX" : format === "club" ? "Director’s Club " + (number - 6) : "Cinema " + number,
      u,
      side * (front + 3),
      floor,
    ),
  ),
  stop("Ice Skating", 85, 0, 3),
  stop("Food Hall", -4, 0, 3),
  stop("MOA Sky", 0, 97, 4),
  stop("Football Pitch", 0, 0, 4),
  stop("Paw Park", 89, -31, 4),
  stop("Sanctuary", -100, 30, 4),
  stop("Amphitheatre", -84, -48, 4),
  stop("South Sky Plaza", 0, -97, 4),
  stop("Sea Gardens", 182, 20, 4),
  stop("Bay Lounge", 248, 207, 4),
  stop("Sunset Deck", 248, -200, 4),
  stop("North Commons", 0, 169, 3),
  stop("North Parking 5", 0, 201, 5),
  stop("South Parking 5", 0, -201, 5),
  stop("North Parking 6", 0, 201, 6),
  stop("South Parking 6", 0, -201, 6),
  stop("North solar roof", 0, 201, 7),
  stop("South solar roof", 0, -201, 7),
  ...market,
]

const labels = new Map<string, number>()
export const mallDoors = shops.map((s) => {
  const n = (labels.get(s.name) ?? 0) + 1
  labels.set(s.name, n)
  const name = s.name + (n > 1 ? " · " + n : "") + " (" + floorNames[s.floor] + ")"
  const front = s.d / 2 - 1
  return {
    ...stop(name, s.u + Math.sin(s.angle) * front, s.v - Math.cos(s.angle) * front, s.floor),
    specialty: s.floor === 0 ? "B1" : s.u > 152 ? "Entertainment Mall" : "Main Mall",
    shop: s,
  }
})
export const mallDestinations = new Map<string, MallStop>(
  [...mallSites, ...mallDoors].map((d) => [d.name, d]),
)

// Organize pins once. Keep major destinations first, then an alphabetical
// directory within each shopping floor for keyboard and touch selection.
const byName = (a: MallStop, b: MallStop) => a.name.localeCompare(b.name, "en")
export const mallIndex = [
  { label: "Landmarks, parking and rides", stops: mallSites.filter((d) => !market.includes(d)) },
  ...[0, 1, 2, 3].flatMap((floor) => {
    const label = floorNames[floor] + " · "
    return [
      { label: label + "Shops and dining", stops: mallDoors.filter((s) => s.floor === floor).sort(byName) },
      {
        label: label + "Arcade stalls and concierge",
        stops: market.filter((s) => s.floor === floor).sort(byName),
      },
    ].filter((s) => s.stops.length)
  }),
]

export const mallLevel = (y: number) => Math.max(0, Math.min(7, Math.round((y - plaza) / 8) + 1))
export function shopAt(s: Shop, u: number, v: number) {
  const dx = u - s.u,
    dz = v - s.v,
    c = Math.cos(s.angle),
    sn = Math.sin(s.angle)
  return Math.abs(c * dx + sn * dz) < s.w / 2 && Math.abs(c * dz - sn * dx) < s.d / 2
}

export function pickMall(a: number, b: number, floor = 1) {
  const x = mallView.x + (a - 0.5) * 2 * mallView.radius,
    z = mallView.z + (0.5 - b) * 2 * mallView.radius
  const door = mallDoors.find((p) => p.floor === floor && shopAt(p.shop, x - mallX, z - mallZ))
  if (door) return door.name
  const d = (p: Point) => Math.hypot(p.x - x, p.z - z)
  const options = mallSites.filter((p) => p.floor === floor)
  const site = options.sort((a, b) => d(a) - d(b))[0]
  return site && d(site) < 58 ? site.name : ""
}
export function mallAddress(x: number, z: number, y: number) {
  if (estateEdge(x, z) > 1) return
  const floor = mallLevel(y),
    u = x - mallX,
    v = z - mallZ,
    abs = Math.abs(v),
    north = v > 0
  const tag = (a: string, b?: string) => ({
    city: "Mall of Asia",
    neighborhood: a,
    detail: b ?? floorTitles[floor],
  })
  if (floor === 2 && u >= -247 && u < -132 && Math.abs(v + 138) < 5)
    return tag("South Footbridge", "L2 · South Arcade")
  for (const terminal of terminalStops)
    if (Math.abs(u - terminal.u) < 53.5 && Math.abs(v - terminal.v) <= 22)
      return tag(terminal.name, "Bay City")
  if (u > 318) {
    if (u > 407) return tag("SM by the Bay", "Bay Lookout")
    if (u >= 400) return tag("SM by the Bay", "Promenade")
    const ride = rideStations.find((p) => Math.hypot(x - p.x, z - p.z) < 25)
    return tag("SM by the Bay", ride?.name ?? "Seaside Park")
  }
  if (u > 278) return tag("Seaside Boulevard", "BGC waterfront")
  if (u < -156 || abs > 270)
    return tag(
      u < -204 && abs < 52 ? "MOA Globe" : "Bay City",
      abs > 285 ? (north ? "North Access" : "South Access") : "J.W. Diokno Boulevard",
    )
  const room = shops.find((s) => s.floor === floor && shopAt(s, u, v))
  if (room) return tag(room.name, floorNames[floor] + (u > 156 ? " · Entertainment Mall" : " · Main Mall"))
  if (!floor) return tag("B1", "Lower concourse")
  if (u > 155) {
    if (floor === 4) return tag("Sky promenade", "Bay lookout")
    const cinema =
      abs > 154
        ? north
          ? ["", "SM Cinema", "IMAX", "Director’s Club"][floor]
          : ["", "SM Cinema", "Game Zone", "SM Game Park"][floor]
        : ""
    return tag(
      "Entertainment Mall",
      floorNames[floor] + " · " + (cinema || (abs < 35 ? "Music Hall" : "Bay Gallery")),
    )
  }
  if (abs > 222 || (abs > 154 && floor >= 4))
    return tag(north ? "North Parking" : "South Parking", floor === 7 ? "Solar roof" : "Deck " + floor)
  if (floor === 4)
    return tag(
      "MOA Sky",
      u > 50 ? "Paw Park" : u < -66 ? (north ? "Sanctuary" : "Amphitheatre") : "Football Pitch",
    )
  if (abs > 154)
    return tag(
      north ? ["", "SM Hypermarket", "Cyberzone", "North Commons"][floor] : "The SM Store",
      floorNames[floor] + (north ? " · North Wing" : " · South Wing"),
    )
  if (abs > 122) return tag(north ? "North Arcade" : "South Arcade", floorNames[floor])
  if (floor === 3 && abs < 46) return tag("Main Mall", u > 57 ? "L3 · Ice Skating" : "L3 · Food Hall")
  return tag("Main Mall", floorNames[floor] + (u < -82 ? " · Rotunda" : " · Central Atrium"))
}
