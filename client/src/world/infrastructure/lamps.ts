import { furniture, sessionLamp } from "../../../../shared/baguio/furniture.js"
import { landmarks } from "../../../../shared/baguio/grade.js"
import { streetItems } from "../../../../shared/bgc/streetscape.js"
import { baySites } from "../../../../shared/metro/bay.js"
import { eastEnd, hasRail, linkLevel, panelLength, riverLinks, sideWidth, westEnd } from "../../../../shared/metro/crossings.js"
import { streetProps } from "../../../../shared/metro/street.js"
import { shoreBays } from "../../../../shared/moa/baywalk.js"
import { boulevardPosts } from "../../../../shared/moa/boulevard.js"
import { atMall, plaza } from "../../../../shared/moa/site.js"
import { gate, kioskOffset } from "../../../../shared/palawan/landing.js"
import { ports } from "../../../../shared/palawan/ports.js"
import { resortLanterns } from "../../../../shared/palawan/resort.js"
import { resort } from "../../../../shared/palawan/survey.js"
import { places } from "../../../../shared/places.js"
import { worldPoint } from "../../../../shared/plots.js"
import { lines } from "../../../../shared/province/wayside.js"
import { stations } from "../../../../shared/stations.js"
import { elevation } from "../../../../shared/terrain.js"
import { waterfrontSites } from "../../../../shared/waterfront/sites.js"

export type Lamp = { x: number; z: number; floor: number; height: number; color: number }

// The pavilion draws its lanterns and lights the deck from the same anchors.
export const pavilionLamp = { post: 5.3, reach: 0.51, height: 5.21, color: 0xff9860 }

// Place light at the bulb, including the cantilever over the carriageway.
// Surveyed deck levels keep lamps on bridges and piers above the water.
export function streetLights() {
  const lamps: Lamp[] = []
  function add({ x, z }: { x: number; z: number }, floor: number, height: number, color = 0xffb65e) {
    lamps.push({ x, z, floor, height, color })
  }
  for (const p of streetItems)
    if (p.kind === "lamp") add(worldPoint(p, 0, -2.19), p.y, p.variant === 4 ? 8.7 : 7.5, 0xffd58c)
  for (const p of streetProps) {
    if (p.kind === "lamp") add(worldPoint(p, 0, -2.21), p.y, p.height - 0.37, p.seed % 3 ? 0xffac62 : 0x55dafa)
    if (p.kind === "lantern") add(p, p.y, p.height, 0xff7549)
  }
  for (const link of riverLinks) {
    for (let x = westEnd; x < eastEnd; x += panelLength) {
      const i = (x - westEnd) / panelLength
      if (i % 7 !== 3 || !hasRail(x)) continue
      const z = link.z + (i % 2 ? 1 : -1) * (sideWidth(link) - 0.16 - link.walk - 1.5)
      add({ x, z }, linkLevel(link, x), 7.21, 0xffcd83)
    }
  }
  for (const p of baySites) if (p.kind === "lamp") add(p, p.y, 5.05)
  for (const p of waterfrontSites)
    if (p.kind === "lantern")
      for (const s of [-1, 1]) add(worldPoint(p, 0, s * 0.88), p.y, 4.75)
  for (const p of furniture)
    if (p.kind === "lamp")
      for (const s of sessionLamp(p) ? [-1, 1] : [1]) add(worldPoint(p, s * 1.38, 0), p.y, 5.92, 0xffcd89)
  const { pavilion } = landmarks
  const { post, reach, height, color } = pavilionLamp
  for (const x of [-post, post])
    for (const z of [-post, post])
      add({ x: pavilion.x + x, z: pavilion.z + z - reach }, pavilion.y, height, color)
  for (const row of lines)
    for (const p of row) if (p.lamp) add(worldPoint(p, 0, -3.69), p.y, 7.34)
  for (const side of [-1, 1]) {
    for (const u of [-191, 285])
      for (const z of boulevardPosts) add(atMall(u - Math.sign(u) * 2.65, z * side), plaza, 8.065, 0xffe5af)
    for (const v of shoreBays) add(atMall(407.7, v + 18 * side), plaza, 4.35 + 0.37)
    for (const u of [466, 482]) add(atMall(u, 13.84 * side), plaza, 4.48 + 0.37)
    for (const u of [413, 428, 443, 458]) add(atMall(u, 4.8 * side), plaza, 3.65 + 0.37)
    for (const x of [-8, 8]) add(worldPoint(places.plaza, x, 8 * side), places.plaza.y, 3.78)
    for (const p of ports) {
      add({ x: p.x + 3.54 * side, z: p.z + p.side * gate.offset }, p.y, gate.eaves - 0.7)
      add({ x: p.x + kioskOffset * side, z: p.z - 9 * p.side - 0.88 }, p.y, 2.29)
    }
    add({ x: resort.x + 10 * side, z: resort.z + 6.1 }, resort.y, 4.7)
    add({ x: resort.x + 11.54 * side, z: resort.z + 28.6 }, resort.y, 2.24)
    for (const v of resortLanterns) {
      const x = resort.x + side * (v > 42 ? 2.5 : 4.6)
      const z = resort.z + v
      add({ x, z }, elevation(x, z), 0.93)
    }
  }
  add(places.plaza, places.plaza.y, 3.78)
  add(worldPoint(places.lantern, -3, 5.42), places.lantern.y, 6.28, 0xff7549)
  for (const s of stations) {
    if (s.variant === "pit") add(s, s.y, 0.8, 0xff7832)
    if (s.variant === "stall") add(s, s.y, 2.32, 0xffcd89)
    if (s.variant === "arcade") add(s, s.y, 2.38, 0xff5c97)
  }
  return lamps
}
