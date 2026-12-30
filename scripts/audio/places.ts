import { writeFileSync } from "node:fs"
import { areaAt } from "../../client/src/audio/areas.js"
import { areaBeds } from "../../client/src/audio/catalog.js"
import { worldAddress } from "../../client/src/ui/map/address.js"
import { islandDestinations } from "../../client/src/ui/map/minimap.js"
import { mallDoors, mallSites } from "../../client/src/ui/map/mall-directory.js"
import { metroDoors, metroSites } from "../../client/src/ui/map/bgc-map.js"
import { guideSites, shopDoors } from "../../client/src/ui/map/baguio-map.js"
import { manilaDoors, manilaSites } from "../../client/src/ui/map/manila-map.js"
import { dives, palawanSites } from "../../client/src/ui/map/palawan-map.js"
import { mountainStops } from "../../client/src/ui/map/smokey-map.js"
import { provinceStops } from "../../client/src/ui/map/province-map.js"
import { elevation } from "../../shared/terrain.js"
import { streetDeck } from "../../shared/surfaces.js"
import { levelY } from "../../shared/moa/site.js"
import { places } from "../../shared/places.js"
import { ARCH } from "../../shared/geography.js"
import { manilaDistricts } from "../../shared/metro/roads.js"
import { homesteads } from "../../shared/province/villages.js"
import { islands } from "../../shared/palawan/coast.js"
import { attractions } from "../../shared/bgc/interiors.js"
import { bossSpecs } from "../../shared/bosses.js"

type Pin = { name: string; x: number; z: number; floor?: number; y?: number }
const covered = new Set<string>()
const rows = ["Guide\tDestination\tX\tZ\tLevel (m)\tScore\tAmbience"]
function guide(label: string, pins: Pin[]) {
  for (const { name, x, z, floor, y } of pins) {
    const ground = elevation(x, z)
    const level = floor !== undefined ? levelY(floor) : y ?? Math.max(ground, streetDeck(x, z))
    const region = areaAt(x, z, level, 0, worldAddress(x, z, level, level - ground, 0))
    covered.add(region)
    rows.push([label, name, x.toFixed(1), z.toFixed(1), level.toFixed(2), region, areaBeds[region]].join("\t"))
  }
}

guide("Island", [...islandDestinations, { name: "Sea Arch", ...ARCH }])
guide("Pantalan", Object.values(places))
guide("Baguio", [...guideSites, ...shopDoors])
guide("Smokey Mountain", mountainStops)
guide("BGC", [...metroSites, ...metroDoors, ...attractions.map(a => ({ ...a, name: a.key }))])
guide("Manila", [...manilaDistricts, ...manilaDoors, ...manilaSites])
guide("Bay City", [...mallSites, ...mallDoors])
guide("Palawan", [...palawanSites, ...dives, ...islands.map(i => ({ name: i.name, ...i.land[0] }))])
guide("Province", [...provinceStops, ...homesteads.map((h, i) => ({ ...h, name: h.title + " " + (i + 1) }))])
guide("Boss home (idle)", Object.values(bossSpecs))
console.log(rows.length - 1, "map locations.", "Outside the guide pins:", Object.keys(areaBeds).filter(k => !covered.has(k)))
writeFileSync(new URL("../../docs/audio/v1/locations.tsv", import.meta.url), rows.join("\n") + "\n")
