import { ARCH, bank, inland, POND, TOWER, BEACON, MILL, FORDS, riverX } from "../../../shared/geography.js"
import { skyBell } from "../../../shared/baguio/grade.js"
import { parks } from "../../../shared/bgc/blocks.js"
import { auditoriums } from "../../../shared/moa/cinema.js"
import { levelY, mallX, mallZ } from "../../../shared/moa/site.js"
import { crossingAt, linkLevel } from "../../../shared/metro/crossings.js"
import { islandRegion } from "../../../shared/palawan/survey.js"
import { places } from "../../../shared/places.js"
import { hotSpring, taal } from "../../../shared/province/water.js"
import { mayon } from "../../../shared/province/relief.js"
import { farmClearance } from "../../../shared/province/villages.js"
import { viewpoints } from "../../../shared/province/laybys.js"
import { northWest, southEast } from "../../../shared/streets.js"
import { beachEast, beachWest, beachShore } from "../../../shared/waterfront/survey.js"
import { minuteOfDay } from "../../../shared/time.js"
import type { Address } from "../ui/map/address.js"
import type { Area } from "./catalog.js"

export function nightAt(tick: number) {
  const minute = minuteOfDay(tick)
  return minute < 360 || minute >= 1080
}

function mall(name: string, detail: string): Area {
  if (name === "SM by the Bay") return /Lookout|Promenade/.test(detail) ? "bay.seaside" : "bay.rides"
  if (/^B1$|Parking|Terminal/.test(name) || detail.startsWith("B1")) return "bay.lower"
  if (/Sky|Paw Park|Football Pitch|Amphitheatre|Sanctuary/.test(name)) return "bay.sky"
  if (/Seaside|Bay City|Globe/.test(name)) return "bay.seaside"
  if (/Cyberzone|Game Zone|Game Park|Ice Skating|Bowling/.test(name + " " + detail)) return "bay.games"
  if (/Entertainment Mall|Cinema|Footbridge/.test(name + " " + detail)) return "bay.cinema"
  return "bay.hall"
}

function highland(place: string): Area {
  if (/Baguio Landing|Cliff steps/.test(place)) return "baguio.landing"
  if (/Cathedral|Mount Mary|Sky Bell/.test(place)) return "baguio.bell"
  if (/Market|Bazaar/.test(place)) return "baguio.bazaar"
  if (/Burnham|Rose Garden|Pavilion|Athletic Bowl|Skating|Orchidarium/.test(place)) return "baguio.lake"
  if (/Kennon|Victory|Terminal|Camp Eight|Ernesto Global City/.test(place)) return "baguio.climb"
  if (/View|Wright|Mansion|Botanical|Pine Hill|Aurora|Ridge Road/.test(place)) return "baguio.pines"
  return "baguio.town"
}

function city(place: string): Area {
  if (/Beach Park|White sand|promenade/.test(place)) return "bgc.beach"
  if (/Sky deck|Sky lift|Pool terrace/.test(place)) return "bgc.sky"
  if (/Lobby · Elevator|Gallery|Light wall|Coffee bar|Sneakers|Bookshop|Conservatory|Ramen|Studio/.test(place)) return "bgc.rooms"
  if (/Park|Garden|Orrery/.test(place) && !place.includes("Parkway")) return "bgc.garden"
  if (/Gateway|Skyline|Residences|North Point/.test(place)) return "bgc.hills"
  return "bgc.avenue"
}

function manila(place: string): Area {
  if (/Sewer|Flood bypass|Lower quay|Estero/.test(place)) return "manila.sewer"
  if (/Skyway|Linya Dos|Upper walk|station/.test(place)) return "manila.elevated"
  if (/Manila Bay|Pier |Muelle|Port|Harbour|Baywalk|City park|Luntian/.test(place)) return "manila.bay"
  if (/Talyer|Daungang Bakal|Usok|Factory|Pabrika 12|Bagsakan/.test(place)) return "manila.industry"
  if (/Parian|Balumbon|Market|Arcade|Shop|Pamilihang Gabi/.test(place)) return "manila.shops"
  if (/Looban|San Isidro|Silangan|Bituwin|Floor |Residences|Condo/.test(place)) return "manila.housing"
  return "manila.streets"
}

function village(place: string): Area {
  if (/Bagsakan|Daingan|Gawaan|Anod|Fish Port|Pier/.test(place)) return "pantalan.harbor"
  if (/Palengke|Hurno|Yelo/.test(place)) return "pantalan.market"
  if (/Tabing-Ilog|Azotea|Habi|Amihan|Boardwalk|Veranda/.test(place)) return "pantalan.bank"
  if (/Balete|Sampaguita|Makulay/.test(place)) return "pantalan.garden"
  return "pantalan.plaza"
}

function islands(place: string, dive: number): Area {
  if (dive > 1.5 || /Twin Lagoon|Secret Lagoon|Cathedral Cave|Shimizu|passage/.test(place)) return "palawan.dive"
  if (/Pangulasian|Palawan Grand/.test(place)) return "palawan.resort"
  if (/Kayangan|Coron|CYC/.test(place)) return "palawan.coron"
  if (/Lagoon|Miniloc|Entalula|Lagen/.test(place)) return "palawan.lagoon"
  if (/Beach|Matinloc|Malcapuya|Bulog|Banana|Ditaytayan|Linapacan|Dibutunay/.test(place)) return "palawan.sand"
  return "palawan.sea"
}

function mountain(name: string, height: number): Area {
  if (/Frost|Dead Air|Ice|Snow|Observation|Lookout/.test(name)) return "smokey.ice"
  if (/Tin Roof|Lost Row|Last Stop/.test(name)) return "smokey.refuge"
  if (/Blackout|Glass Shelf|Smoke belt/.test(name)) return "smokey.smoke"
  if (/Razor|Press|Sink|Cable|Dump/.test(name)) return "smokey.press"
  return height >= 246 ? "smokey.ice" : height >= 166 ? "smokey.smoke" : "smokey.road"
}

// Address labels cover streets and interiors. Use the same land and water
// surveys as the renderer to bridge unlabelled gaps between pins.
export function areaAt(x: number, z: number, level: number, dive: number, address: Address): Area {
  const region = address && ("city" in address ? address.city : "Pantalan")
  const name = address?.neighborhood ?? ""
  const detail = address?.detail ?? ""
  const place = name + " " + detail
  const near = (p: { x: number; z: number }, radius: number) => (x - p.x) ** 2 + (z - p.z) ** 2 < radius ** 2
  if (region === "Mall of Asia") {
    if (auditoriums.some(a => Math.abs(x - mallX - a.u) < a.width / 2 && Math.abs(level - levelY(a.floor)) < 4 &&
      (z - mallZ) * a.side >= a.front && (z - mallZ) * a.side < a.front + a.depth)) return "bay.cinema"
    return mall(name, detail)
  }
  const link = crossingAt(x, z)
  if (link && level >= linkLevel(link, x) - 1) return "bgc.channel"
  if (region === "Metro Manila") return manila(place)
  if (region === "Smokey Mountain") return mountain(name, level)
  if (region === "Skyline Hills" || region === "Ernesto Global City") return "bgc.hills"
  if (x >= beachWest && x <= beachEast && z > 1774 && z < beachShore(x) + 16) return "bgc.beach"
  if (region === "BGC") return parks.some(p => p.name === name) ? "bgc.garden" : city(place)
  if (region === "Palawan" || islandRegion(x, z)) return islands(place, dive)
  // Kennon's address stretches down to the far end of the southern ford.
  if (FORDS.some(ford => Math.abs(z - ford) < 18 && Math.abs(x - riverX(ford)) < 112))
    return bank(x, z) < 12 ? "camp.water" : "camp.path"
  if (region === "Baguio") return near(skyBell, 22) ? "baguio.bell" : highland(place)
  if (near(ARCH, 38)) return "camp.coast"
  if (region === "Pantalan" || (z <= northWest.z && z >= southEast.z && x >= northWest.x && x <= southEast.x && inland(x, z) > 0)) {
    if (near(places.ice, 19)) return "pantalan.market"
    if (region === "Pantalan") return village(place)
    if (Math.abs(bank(x, z)) < 10) return "pantalan.bank"
    if (z < -910) return x < 190 ? "pantalan.harbor" : "pantalan.bank"
    return x > 350 ? "pantalan.garden" : "pantalan.plaza"
  }
  if (x * x + z * z < 45 ** 2) return "camp.home"
  if (z > 850 && z < 1860 && x > -50 && x < 450) return "bgc.channel"
  if (x < 92 && z < 745) {
    const vista = viewpoints.find(p => near(p, 30))?.name ?? name
    if (/Tinago/.test(vista) || near({ x: -665, z: 300 }, 55)) return "province.falls"
    if (/Pansol/.test(vista) || near(hotSpring, 53)) return "province.spring"
    if (/Mayon|Lahar/.test(vista) || near(mayon, 245)) return "province.ridge"
    if (/Taal|Talisay/.test(vista) || near(taal, 181)) return "province.crater"
    if (near(BEACON, 59) || near(TOWER, 40) || /Lookout|Cove|Vista/.test(vista)) return "province.cape"
    if (near(POND, 104)) return "camp.water"
    if (near(MILL, 50)) return "province.fields"
    if (farmClearance(x, z) < 12) return "province.homes"
    if (inland(x, z) < 22) return "province.cape"
    if (x < -100 || region === "Lalawigan") return "province.fields"
  }
  if (inland(x, z) < 22) return "camp.coast"
  if (bank(x, z) < 12) return "camp.water"
  return "camp.path"
}
