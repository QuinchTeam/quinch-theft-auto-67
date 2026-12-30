import { avenues, avenuesNS, centre as downtown, streets, streetsEW } from "../../../../shared/bgc/roads.js"
import { ARCH, villageEntry } from "../../../../shared/geography.js"
import { manilaCenter, manilaDistricts } from "../../../../shared/metro/roads.js"
import { hotel, ports } from "../../../../shared/palawan/ports.js"
import { places } from "../../../../shared/places.js"
import { stationApproach, stations } from "../../../../shared/stations.js"
import { harbor } from "../../../../shared/streets.js"
import type { Point } from "../../../../shared/world.js"
import { guideSites, shopDoors } from "./baguio-map.js"
import { metroDoors, metroSites } from "./bgc-map.js"
import { bossSites } from "./boss-map.js"
import { byTheBay, mallEntry, mallIndex } from "./mall-directory.js"
import { bridgeStops, manilaDoors, manilaSites } from "./manila-map.js"
import { dives, palawanSites } from "./palawan-map.js"
import { beachPark, provinceStops, skylineHills } from "./province-map.js"
import { mountainStops } from "./smokey-map.js"

export const carPin = "Nearest available car"
export const vehiclePins = {
  car: carPin,
  speedboat: "Nearest available speedboat",
  kayak: "Nearest available kayak",
}

// These are the seven labels at island scale. A region opens around its
// geographic centre, while selecting a destination uses the actual entrance.
export const regions = [
  { name: "Metro Manila", ...manilaCenter, zoom: 2.8, side: -1 },
  { name: "Bonifacio Global City", x: 1290, z: 1280, zoom: 3, side: 1 },
  { name: "Smokey Mountain", x: 577, z: 596, zoom: 10, side: -1 },
  { name: "Province", x: -865, z: -160, zoom: 3, side: -1 },
  { name: "Baguio", x: 1060, z: -45, zoom: 4, side: 1 },
  { name: "Pantalan", x: 135, z: -831, zoom: 4.5, side: -1 },
  { name: "Palawan", x: 1400, z: -1430, zoom: 2.8, side: 1 },
] as const
export type Region = (typeof regions)[number]["name"]
type Place = Point & { name: string; floor?: number; specialty?: string }
export type MapDestination = Place & {
  region: Region
  kind: "landmark" | "site" | "door" | "street" | "dive" | "boss" | "pier" | "fishery" | "casino" | "fire"
  minZoom: number
}
export const placesByName = new Map<string, MapDestination>()
export const destinationGroups: { label: string; stops: MapDestination[] }[] = []

// Use one registry for the menu, label hit testing, saved pins and HUD.
// Shared landmarks (e.g. the mainland ferry piers) have exactly one owner.
function group(region: Region, label: string = region) {
  const stops: MapDestination[] = []
  destinationGroups.push({ label, stops })
  return (kind: MapDestination["kind"], minZoom: number, places: readonly Place[]) => {
    for (const point of places) {
      if (placesByName.has(point.name)) continue
      const destination = { ...point, kind, minZoom, region }
      placesByName.set(point.name, destination)
      stops.push(destination)
    }
  }
}

const camp = { name: "Camp", x: 0, z: -3 }
const drive = { name: "Camp Drive", x: 38, z: -30 }
const ford = { name: "South ford", x: 329, z: -548 }
const pantalan = { name: "Pantalan", ...villageEntry }
const arch = { name: "Sea Arch", ...ARCH }
const baguio = { name: "Baguio", x: 1220, z: -52 }
const ridge = { name: "Ridge Road", x: 1220, z: 475 }
const bgc = { name: "BGC", ...downtown }
const manila = { name: "Metro Manila", ...manilaCenter }
export const accessStops = [pantalan, ...provinceStops]
export const islandDestinations = [
  camp, drive, ford, ...accessStops, beachPark, skylineHills, baguio, ridge,
  bgc, mallEntry, byTheBay, manila, ...bridgeStops, ports[0], ports[1], hotel, arch,
]

// List public services together. Indoor stoves stay off the chart and the
// original Camp keeps its existing pin. None of these pins label habitats.
type StationStop = MapDestination & { kind: "fishery" | "casino" | "fire" }
export const stationStops: StationStop[] = []
for (const [kind, label, minZoom] of [
  ["fishery", "Fisheries · Sell raw fish", 2.2],
  ["casino", "Casinos · Quinch Coin", 2.2],
  ["fire", "Campfires · Cook fish", 3.6],
] as const) {
  const stops: StationStop[] = []
  for (const s of stations) {
    if (s.kind !== kind || !s.region) continue
    const { x, z } = stationApproach(s)
    const stop = { x, z, name: s.name, region: s.region, kind, minZoom, floor: s.floor }
    stops.push(stop)
    placesByName.set(stop.name, stop)
  }
  stationStops.push(...stops)
  destinationGroups.push({ label, stops })
}

const rural = group("Province")
rural("landmark", 1.1, [camp, ...provinceStops])
rural("street", 2, [drive, ford])

const village = group("Pantalan")
village("landmark", 1.1, [pantalan, arch])
village("pier", 1.1, [ports[0]])
village("site", 3, [{ name: "Fish Port", ...harbor }, ...Object.values(places)])

const city = group("Baguio")
city("landmark", 1.1, [baguio])
city("pier", 1.1, [ports[1]])
city("site", 2, [ridge, ...guideSites])
city("door", 4, shopDoors)
city("street", 6, [
  { name: "Kennon Road", x: 1009, z: -477 },
  { name: "Harrison Road", x: 1112, z: 66 },
  { name: "Kisad Road", x: 681, z: -152 },
  { name: "Outlook Drive", x: 1545, z: -170 },
  { name: "Lake Drive", x: 942, z: -284 },
  { name: "Shanum Street", x: 779, z: 185 },
  { name: "Aurora Heights", x: 1028, z: 422 },
  { name: "Pine Hill", x: 555, z: 205 },
  { name: "Burnham Park", x: 884, z: 44 },
])

const metro = group("Metro Manila")
metro("landmark", 1.1, [manila])
metro("site", 2, manilaSites)
metro("door", 3.5, manilaDoors)
metro("street", 4, manilaDistricts)

const mountain = group("Smokey Mountain")
mountain("landmark", 1.1, [mountainStops[0]])
mountain("site", 3, mountainStops)

const islands = group("Palawan")
islands("landmark", 1.1, [hotel])
islands("pier", 1.6, [ports[2]])
islands("dive", 2, dives)
islands("site", 2, palawanSites)

const bonifacio = group("Bonifacio Global City")
bonifacio("landmark", 1.1, [bgc, mallEntry, byTheBay, beachPark, skylineHills])
bonifacio("site", 2, metroSites)
bonifacio("door", 3, metroDoors)
bonifacio("street", 6, [
  ...avenuesNS.map((road, i) => ({ name: road.name, x: avenues[i], z: 1595 })),
  ...streetsEW.map((road, i) => ({ name: road.name, x: 764, z: streets[i] })),
])
for (const section of mallIndex) {
  const mall = group("Bonifacio Global City", "MOA · " + section.label)
  if (section === mallIndex[0]) mall("site", 4, section.stops)
  else mall("door", 7, section.stops)
}

// BossOptions shows live respawn times, so it owns its own optgroup.
const arenas = {
  ogre: "Province",
  cyborg: "Metro Manila",
  phoenix: "Bonifacio Global City",
  maiden: "Baguio",
} as const
for (const boss of bossSites) {
  placesByName.set(boss.name, { ...boss, region: arenas[boss.kind], kind: "boss", minZoom: 1.5 })
}
export const mapDestinations = [...placesByName.values()].sort((a, b) => a.minZoom - b.minZoom)

export function isMapDestination(value: unknown): value is string {
  return typeof value === "string" && placesByName.has(value)
}
