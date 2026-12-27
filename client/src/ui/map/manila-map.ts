import { surfaceOf } from "../../../../shared/baguio/city.js"
import { grid } from "../../../../shared/baguio/roads.js"
import { manilaLots, type Business, type Lot } from "../../../../shared/metro/blocks.js"
import { branches, branchAt } from "../../../../shared/metro/chains.js"
import { crossingAt, linkCenter, linkLevel, riverLinks } from "../../../../shared/metro/crossings.js"
import { canalZ, culvert, floodway, streetHeight } from "../../../../shared/metro/estero.js"
import { baywalk, fishPort, gardenAt, luntian, pier } from "../../../../shared/metro/gardens.js"
import { residenceFloor, residenceName, stairEntry } from "../../../../shared/metro/residences.js"
import { manilaClearance, manilaDistricts, manilaRoad, plazas } from "../../../../shared/metro/roads.js"
import { skyways } from "../../../../shared/metro/skyways.js"
import { isManilaDeck, lineZ, sewerEntries, stations, upperSquare } from "../../../../shared/metro/transit.js"
import { nearbyStructures } from "../../../../shared/passages.js"
import { lotDistance, worldPoint } from "../../../../shared/plots.js"
import type { Point } from "../../../../shared/world.js"

export const manilaView = { x: -872, z: 1234, radius: 1078 }
const scale = 512 / manilaView.radius
const px = (x: number) => 512 + (x - manilaView.x) * scale
const py = (z: number) => 512 - (z - manilaView.z) * scale
type Stop = Point & { name: string }
const express = skyways.filter((p) => !p.fork)
const rail = stations.map((p) => ({ name: p.name + " station", x: p.x - 32, z: lineZ + 15.6 }))
const exits = sewerEntries.map((p) => ({ ...p, name: p.name + " sewer stairs" }))
const ramps = express.map((s) => ({
  name: s.name,
  ...(s.points[0].x === s.points[1].x ? s.points[0] : s.points.at(-1)!),
}))
export const bridgeStops = riverLinks.map(({ z, name }) => ({ name, x: linkCenter, z }))
const shoreStops = [
  { ...baywalk, name: "Manila Bay" },
  { ...pier, name: "Pier 06" },
  { ...luntian, name: "Luntian Park" },
  { ...fishPort, name: "Kalakal Fish Port" },
]
export const manilaSites: Stop[] = [
  ...shoreStops,
  ...exits,
  ...rail,
  ...ramps,
  ...plazas.map((p) => {
    if (p.name === upperSquare.name) return { name: p.name, x: upperSquare.x + 44, z: upperSquare.z - 33 }
    // The billboard and impound yard occupy the centre of the roundabout.
    if (p.name === "Junction") return { name: p.name, x: p.x, z: p.z - 30.85 }
    return p
  }),
  ...bridgeStops,
]

const specialty: Record<Business, string> = {
  arcade: "Games & music",
  eatery: "Food",
  factory: "Factory",
  home: "Residence",
  office: "Office",
  repair: "Workshop",
  store: "Shop",
}
const buildings = grid<Lot>()
for (const b of manilaLots) {
  const r = Math.hypot(b.width, b.depth) / 2 + 1.4
  buildings.add(b.x, b.z, r, r, b)
}
function businessName(b: Lot) {
  return branchAt(b)?.name ?? (b.landmark ? b.name : b.label)
}
const door = (b: Lot) => ({
  ...worldPoint(b, 0, -b.depth / 2 - (branchAt(b) ? 1.25 : 0.6)),
  name: businessName(b),
  specialty: specialty[b.shop],
})
export const manilaDoors = manilaLots.filter((b) => b.landmark).map(door)
// Pin a representative branch or staircase in the least crowded part of
// the guide. Leave the full hit area of the ramp and station badges clear.
function feature(choices: typeof manilaDoors) {
  let best: (typeof manilaDoors)[number] | undefined
  let score = -1
  const reserved = [...manilaSites, ...manilaDoors, ...manilaDistricts, ...express.map((r) => r.points[0])]
  for (const p of choices) {
    if (manilaDoors.some((d) => d.name === p.name)) continue
    if (
      stations.some(
        (s) => Math.abs(px(s.x) - px(p.x)) < 61 && py(p.z) > py(lineZ) - 47 && py(p.z) < py(lineZ) + 18,
      )
    )
      continue
    const nearest = Math.min(...reserved.map((r) => Math.hypot(p.x - r.x, p.z - r.z)))
    if (nearest <= score) continue
    if (
      nearbyStructures(p.x, p.z).some(
        (s) => s.y > streetHeight + 0.03 && s.bottom < streetHeight + 1.8 && lotDistance(s, p.x, p.z) < 0.33,
      )
    )
      continue
    score = nearest
    best = p
  }
  if (best) manilaDoors.push(best)
}
for (const brand of ["7-Eleven", "Jollibee"])
  feature(branches.filter((b) => b.brand === brand).map((b) => door(b.lot)))
const stairs = manilaLots
  .filter((b) => b.use === "condo" && b.height > 60)
  .map((b) => ({ ...stairEntry(b), name: residenceName(b), specialty: "Condo stairs" }))
for (let i = 0; i < 2; i++) feature(stairs)
for (const shop of Object.keys(specialty))
  feature(manilaLots.filter((b) => b.open && !b.landmark && !branchAt(b) && b.shop === shop).map(door))
manilaDoors.sort((a, b) => a.name.localeCompare(b.name, "en"))
export const manilaDestinations = new Map([...manilaSites, ...manilaDoors].map((p) => [p.name, p]))
export const manilaPins = [
  ...rail.map((point) => ({
    point,
    name: point.name,
    path: "M-9-9H9V5L6 8H-6L-9 5ZM-6-6V0H6V-6ZM-5 9L-8 12H8L5 9Z",
  })),
  ...exits.map((point) => ({
    point,
    name: point.name,
    path: "M-11-3H-4V-11H4V-3H11L0 9ZM-11 10H11V13H-11Z",
  })),
  ...bridgeStops.map((point) => ({
    point,
    name: point.name,
    path: "M-12 1H-8V-8H-4V1H4V-8H8V1H12V5H8V10H4V5H-4V10H-8V5H-12Z",
  })),
]

const tag = (neighborhood: string, detail: string) => ({ city: "Metro Manila", neighborhood, detail })
export function manilaAddress(x: number, z: number, height: number) {
  const link = crossingAt(x, z)
  if (link && x > -42 && x < 435 && height > linkLevel(link, x) - 1)
    return tag(link.name, "Pampang Drive · BGC")
  if (manilaClearance(x, z) > 0) return
  if (height < streetHeight - 2.5) {
    if (z > 1700 || x < -1667) return tag("Manila Bay", "Harbour")
    const underground = x >= culvert.west && x <= culvert.east
    return tag("Estero de Salamin", underground ? (z > canalZ + 22 ? "Flood bypass" : "Sewer") : "Lower quay")
  }
  for (const s of nearbyStructures(x, z)) {
    if (!isManilaDeck(s) || lotDistance(s, x, z) > 0) continue
    if (Math.abs(surfaceOf(s, x, z) - height) > 0.45) continue
    const { name, kind } = s
    if (kind === "pier") return tag(name, "Manila Bay")
    if (kind === "flyover") return tag(name, "Skyway · " + Math.round(height - streetHeight) + " m up")
    if (kind === "platform" || kind === "rail") return tag(name, "Linya Dos")
    if (kind === "stairs" || kind === "walk" || kind === "concourse") return tag(name, "Upper walk")
  }
  for (const b of buildings.near(x, z)) {
    if (lotDistance(b, x, z) >= 1.32) continue
    if (
      b.use === "condo" &&
      (height > b.y + 1 || !b.open || Math.hypot(x - stairEntry(b).x, z - stairEntry(b).z) < 1.42)
    )
      return tag(residenceName(b), residenceFloor(b, height))
    return tag(businessName(b), manilaDistricts[b.ward].name)
  }
  for (const p of plazas)
    if (Math.abs(x - p.x) <= p.width / 2 && Math.abs(z - p.z) <= p.depth / 2)
      return tag(p.name, "Street level")
  const distance = (p: Point) => (x - p.x) ** 2 + (z - p.z) ** 2
  const district = manilaDistricts.reduce((a, b) => (distance(a) < distance(b) ? a : b))
  const { route, gap } = manilaRoad(x, z)
  const garden = gap > 0 && gardenAt(x, z)
  if (garden) return tag(garden.name, garden.name === "Manila Bay" ? "Baywalk" : "City park")
  if (x < -1652 && Math.abs(z - 1362) < 64) return tag("Pier 06", "Muelle del Sur")
  return tag(district.name, route?.name ?? "Street level")
}

const background = "#0c1b31",
  ice = "#70f5e8",
  cream = "#fff1d4",
  coral = "#ff819f"
const numberAt = (i: number) => ({ x: 201 + (i % 3) * 277, y: 912 + Math.floor(i / 3) * 61 })
const badgeAt = (i: number) => {
  const a = express[i].points[0]
  return { x: px(a.x), y: py(a.z) }
}
export function pickManila(u: number, v: number) {
  const x = u * 1024,
    y = v * 1024
  for (let i = 0; i < express.length; i++) {
    const label = numberAt(i),
      sign = badgeAt(i)
    if (
      (Math.abs(y - label.y) < 27 && x > label.x - 21 && x < label.x + 245) ||
      Math.hypot(x - sign.x, y - sign.y) < 22
    )
      return express[i].name
  }
  for (const [i, s] of stations.entries()) {
    if (Math.abs(x - px(s.x)) < 54 && y >= py(lineZ) - 36 && y < py(lineZ) + 11) return rail[i].name
  }
  for (const b of bridgeStops) if (x > 954 && Math.abs(y - py(b.z)) < 25) return b.name
  let best = "",
    distance = 27
  for (const p of manilaDestinations.values()) {
    const d = Math.hypot(x - px(p.x), y - py(p.z))
    if (d < distance) {
      distance = d
      best = p.name
    }
  }
  return best
}

export function paintManilaGuide(c: CanvasRenderingContext2D, directions: () => void) {
  c.save()
  c.fillStyle = "#00132d80"
  c.fillRect(0, 0, 1024, 1024)
  c.lineCap = c.lineJoin = "round"
  c.textBaseline = "middle"
  function label(title: string, x: number, y: number, size: number, color = cream, center = true) {
    c.textAlign = center ? "center" : "left"
    c.font = "800 " + size + 'px "Manrope Variable", sans-serif'
    c.lineWidth = 6
    c.strokeStyle = background
    c.strokeText(title, x, y)
    c.fillStyle = color
    c.fillText(title, x, y)
  }
  function path(points: Point[], color: string, width: number) {
    c.beginPath()
    for (const p of points) c.lineTo(px(p.x), py(p.z))
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  function dot(x: number, y: number, tint: string, radius: number) {
    c.fillStyle = tint
    c.strokeStyle = background
    c.lineWidth = 3
    c.beginPath()
    c.arc(x, y, radius, 0, Math.PI * 2)
    c.fill()
    c.stroke()
  }
  function badge(i: number, x: number, y: number) {
    const tint = "#" + express[i].color.toString(16).padStart(6, "0")
    dot(x, y, tint, 18)
    c.textAlign = "center"
    c.fillStyle = background
    c.font = "bold 22px sans-serif"
    c.fillText(String(i + 1), x, y + 1)
  }

  const trainLine = [
    { x: -1491, z: lineZ },
    { x: -70, z: lineZ },
  ]
  path(trainLine, background, 10)
  path(trainLine, coral, 6)
  for (const route of skyways) {
    path(route.points, background, 8)
    path(route.points, "#" + route.color.toString(16).padStart(6, "0"), route.fork ? 3 : 4.5)
  }
  const channel = [
    { x: culvert.west, z: canalZ },
    { x: culvert.east, z: canalZ },
  ]
  const lower = [
    { x: floodway.west, z: canalZ },
    { x: floodway.west, z: floodway.z },
    { x: floodway.east, z: floodway.z },
    { x: floodway.east, z: canalZ },
  ]
  c.setLineDash([7, 9])
  for (const line of [channel, lower]) {
    path(line, background, 7)
    path(line, ice, 3.5)
  }
  c.setLineDash([])
  directions()
  for (const p of manilaDoors) dot(px(p.x), py(p.z), "#ffcf72", 6)
  for (const p of plazas) dot(px(p.x), py(p.z), cream, 5)
  for (const b of exits) {
    dot(px(b.x), py(b.z), ice, 13)
    c.fillStyle = background
    c.textAlign = "center"
    c.font = "bold 22px sans-serif"
    c.fillText("↓", px(b.x), py(b.z) - 1)
  }
  for (const b of bridgeStops) label("BGC ›", 980, py(b.z), 18, ice)
  for (const p of manilaDistricts) {
    const row = p.z > 1540 ? 1740 : p.z < 900 ? 872 : p.z > canalZ ? 1477 : 1093
    label(p.name, px(p.x), py(row), 23, p.z === canalZ ? ice : cream)
  }
  for (const stop of stations) {
    dot(px(stop.x), py(lineZ), "#ffe2e8", 9)
    label(stop.name, px(stop.x), py(lineZ) - 24, 17, "#ffcfdb")
  }
  for (const p of shoreStops) {
    const x = px(p.x),
      y = py(p.z)
    dot(x, y, ice, 7)
    label(p.name, x, p.name === "Luntian Park" || p.name === "Kalakal Fish Port" ? y + 23 : y - 21, 18, ice)
  }
  c.fillStyle = background
  c.fillRect(0, 0, 1024, 142)
  c.fillRect(0, 875, 1024, 149)
  c.fillStyle = ice
  c.fillRect(0, 138, 1024, 4)
  c.fillRect(0, 875, 1024, 4)
  label("METRO MANILA", 32, 53, 48, cream, false)
  label("Linya Dos", 32, 106, 24, coral, false)
  label("↓  Sewer access", 204, 106, 23, ice, false)
  label("●  Open doors", 439, 106, 23, "#ffcf72", false)
  label("Three crossings to BGC  ›", 657, 106, 22, cream, false)
  label("N ↑", 959, 51, 29, ice)
  label("SKYWAYS", 20, 913, 22, ice, false)
  for (const [i, road] of express.entries()) {
    const legend = numberAt(i),
      end = badgeAt(i)
    badge(i, end.x, end.y)
    badge(i, legend.x, legend.y)
    label(road.name, legend.x + 28, legend.y, 22, cream, false)
  }
  c.restore()
}
