import { boardwalk, dryingRacks, grove, halls, veranda } from "../../../../shared/passages.js"
import { fishWalk, places } from "../../../../shared/places.js"
import { pier } from "../../../../shared/surfaces.js"
import { northWest, southEast, neighborhoods, roads, type Area } from "../../../../shared/streets.js"
import { lotDistance, lots, nearestRoad } from "../../../../shared/village.js"
import { paintwork } from "../../world/buildings/pantalan/palette.js"

function address(area: Area, name: string) {
  const neighborhood = neighborhoods[area]
  return { neighborhood, detail: name === neighborhood ? "" : name }
}

// Reuse the same label between turns so player updates do not redraw the HUD.
const streets = roads.map((s) => address(s.area, s.name))
const publicSites = Object.values(places).map((p) => ({ ...p, label: address(p.area, p.name) }))
const port = address("port", "Fish Port")
const waterfront = address("river", "Boardwalk")
const upstairs = address("terrace", "Veranda")

export function addressAt(x: number, z: number, lift = 0) {
  if (z > northWest.z || x < northWest.x || x > southEast.x || z < southEast.z) return
  if (pier.some((d) => lotDistance(d, x, z) < 1)) return port
  if (boardwalk.some((d) => lotDistance(d, x, z) < 1)) return waterfront
  if (lift > (veranda.y - places.veranda.y) / 2 && lotDistance(veranda, x, z) <= 0) return upstairs
  const site = publicSites.find((p) => lotDistance(p, x, z) <= 0)
  const road = nearestRoad(x, z, site ? 2.3 : 18)
  if (road && (!site || road.area === site.area)) return streets[road.id]
  return site?.label
}

export function paintPantalan(ctx: CanvasRenderingContext2D) {
  function box(x: number, z: number, w: number, d: number, c: string) {
    ctx.fillStyle = c
    ctx.fillRect(x - w / 2, z - d / 2, w, d)
  }
  function circle(x: number, z: number, r: number, c: string) {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(x, z, r, 0, Math.PI * 2)
    ctx.fill()
  }
  function roof(x: number, z: number, w: number, d: number, c: string) {
    box(x, z - 0.26, w + 1.19, d + 1.17, "#573b2a")
    box(x, z, w, d, c)
    box(x, z + d * 0.24, w, d * 0.5, "#fff5c350")
  }
  ctx.save()
  for (const house of lots) {
    ctx.save()
    ctx.translate(house.x, house.z)
    ctx.rotate(house.angle)
    const paint = paintwork(house)
    const color = house.rise || house.river ? paint.roof : paint.base
    roof(0, 0, house.width, house.depth, "#" + color.toString(16).padStart(6, "0"))
    if (house.terrace) box(0, (-house.depth + house.terrace) / 2, house.width, house.terrace, "#c6ad86")
    if (house.kind !== "home") box(0, -house.depth / 2, house.width * 0.78, 1.63, "#216560")
    ctx.restore()
  }
  const { school, ice, market, plaza, spring, garden, terminal, kiln, shipyard, dyers, racks, wreck } = places
  roof(school.x, school.z + 4, 30, 12, "#196184")
  roof(ice.x, ice.z + 1, 18, 16, "#3973a3")
  for (const z of halls) {
    roof(market.x, market.z + z, 20, 29, z > 0 ? "#217362" : "#285971")
    box(market.x, market.z + z, 3.4, 28, "#afd6c9")
  }
  box(market.x, market.z, 8.7, 5.1, "#84acaa")
  circle(plaza.x, plaza.z, 9, "#f5da92")
  circle(plaza.x, plaza.z, 6, "#1b6a5d")
  circle(plaza.x - 14, plaza.z + 11, 3.2, "#2eacbb")
  circle(terminal.x, terminal.z, 13, "#e6c396")
  roof(terminal.x - 7.5, terminal.z, 9, 4.4, "#ad3c26")
  circle(terminal.x + 8, terminal.z, 2.7, "#903525")
  circle(spring.x + 4, spring.z + 4, 12, "#285338")
  for (const place of ["garden", "plaza", "spring"] as const) {
    const p = places[place]
    for (const [x, z, h] of grove[place])
      circle(p.x + x, p.z + z, h * 0.49, place === "plaza" ? "#ba6f45" : "#49783b")
  }
  for (let i = -4; i <= 4; i++) {
    box(garden.x + i * 3.9, garden.z + Math.abs(i) * 0.49, 3.9, 4.7, i % 2 ? "#dd7393" : "#fff7d5")
    box(dyers.x - i, dyers.z + i * 2.79, 7, 2.55, ["#b64d5f", "#eaa74b", "#317897"][(4 + i) % 3])
  }
  roof(kiln.x + 5, kiln.z + 7, 21, 6.6, "#a54826")
  circle(kiln.x + 12, kiln.z + 7, 2.55, "#653630")
  roof(kiln.x - 12, kiln.z - 11, 10, 3.5, "#b07845")
  roof(shipyard.x + 1, shipyard.z, 5.1, 18, "#8c4b31")
  for (const [x, z] of dryingRacks) box(racks.x + x, racks.z + z, 7.8, 2.25, "#925436")
  roof(wreck.x, wreck.z - 1, 11.6, 11, "#5c4741")
  ctx.beginPath()
  ctx.moveTo(wreck.x - 5.8, wreck.z + 4)
  ctx.lineTo(wreck.x, wreck.z + 10)
  ctx.lineTo(wreck.x + 5.8, wreck.z + 4)
  ctx.fillStyle = "#844531"
  ctx.fill()
  ctx.beginPath()
  for (const [i, [x, z]] of fishWalk.entries())
    if (i) ctx.lineTo(x, z)
    else ctx.moveTo(x, z)
  for (const [paint, width] of [
    ["#643c21", 4.2],
    ["#edbf77", 2.9],
  ] as const) {
    ctx.strokeStyle = paint
    ctx.lineWidth = width
    ctx.stroke()
  }
  box(veranda.x, veranda.z, 96, 4.4, "#7c492c")
  box(veranda.x, veranda.z, 96, 3.06, "#e2a768")
  ctx.restore()
}
