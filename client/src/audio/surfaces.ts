import { waterLevel } from "../../../shared/baguio/water.js"
import { closestRoute } from "../../../shared/baguio/roads.js"
import { metroRoad } from "../../../shared/bgc/roads.js"
import { inland, trailDistance } from "../../../shared/geography.js"
import { crossingAt, linkLevel } from "../../../shared/metro/crossings.js"
import { manilaRoad } from "../../../shared/metro/roads.js"
import { rink } from "../../../shared/moa/retail.js"
import { iceY } from "../../../shared/moa/rink.js"
import { estateEdge, mallX, mallZ, levelY } from "../../../shared/moa/site.js"
import { pierDeck } from "../../../shared/palawan/landing.js"
import { ruralRoad } from "../../../shared/province/roads.js"
import { nearestCut, slopeRadius, fenceRadius } from "../../../shared/smokey/route.js"
import { decks, roofLevel } from "../../../shared/surfaces.js"
import { paddyLevel } from "../../../shared/terrain.js"
import { lotDistance, streetDistance } from "../../../shared/village.js"
import type { Area, Cue } from "./catalog.js"

export type Footstep = Extract<Cue, `step.${string}`>

// Resolve only at contact. A roof, road and underground quay can all
// occupy the same map coordinate, so compare the supporting floor first.
export function surfaceAt(x: number, z: number, floor: number, area: Area): Footstep {
  const on = (y: number) => Math.abs(floor - y) < 0.36
  if (waterLevel(x, z, floor) > floor + 0.015) {
    return x < 20 && z < 655 && paddyLevel(x, z) !== undefined ? "step.mud" : "step.shallow"
  }
  if (on(pierDeck(x, z, floor)) || decks.some(d => on(d.y) && lotDistance(d, x, z) <= 0)) return "step.wood"
  if (estateEdge(x, z) <= 0) {
    const u = x - mallX
    const v = z - mallZ
    if (on(iceY) && Math.abs(u - rink.u) < rink.w / 2 && Math.abs(v - rink.v) < rink.d / 2) return "step.ice"
    if (area === "bay.lower" || on(levelY(0))) return "step.road"
    if (area === "bay.sky") return "step.roof"
    if (area === "bay.seaside" || area === "bay.rides") return "step.stone"
    return "step.tile"
  }
  const link = crossingAt(x, z)
  if (link && on(linkLevel(link, x))) return "step.metal"
  if (on(roofLevel(x, z))) return "step.roof"
  if (slopeRadius(x, z) < fenceRadius) {
    const cut = nearestCut(x, z)
    if (floor >= 246) return cut.distance < 3 ? "step.ice" : "step.snow"
    return cut.distance < 4 ? "step.gravel" : "step.scrap"
  }
  if (area === "bgc.rooms" || area === "manila.shops") return "step.tile"
  if (area === "bgc.sky") return "step.roof"
  if (area === "manila.elevated" || area === "manila.industry") return "step.metal"
  if (x < 125 && z < 762 && ruralRoad(x, z).gap <= 0.4) return "step.road"
  if (manilaRoad(x, z, true).gap <= 0.4 || metroRoad(x, z, true).gap <= 0.4 || streetDistance(x, z) <= 0.4)
    return "step.road"
  if (area.startsWith("baguio.")) {
    const { route, gap } = closestRoute(x, z, 1)
    if (route && route.walk > 0 && gap + route.walk < 0.4) return "step.road"
  }
  if (area === "bgc.beach" || area.startsWith("palawan.") || inland(x, z) < 9) return "step.sand"
  if (area.endsWith(".garden") || area === "baguio.pines" || area === "baguio.lake") return "step.grass"
  if (/^(bgc|manila|pantalan|baguio|bay)\./.test(area)) return "step.stone"
  if (area === "province.ridge" || area === "province.falls" || area === "province.crater") return "step.gravel"
  return trailDistance(x, z) < 0.3 || area === "province.homes" ? "step.earth" : "step.grass"
}
