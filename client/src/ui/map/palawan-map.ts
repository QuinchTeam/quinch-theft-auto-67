import { caves } from "../../../../shared/palawan/caves.js"
import { islands } from "../../../../shared/palawan/coast.js"
import { seaStacks } from "../../../../shared/palawan/karst.js"
import { nearPass, pass } from "../../../../shared/palawan/kayangan.js"
import { cliff, jettyDecks, stairEnd } from "../../../../shared/palawan/landing.js"
import { hotel, ports } from "../../../../shared/palawan/ports.js"
import { guestWings } from "../../../../shared/palawan/resort.js"
import { islandRegion, resort, resortPools } from "../../../../shared/palawan/survey.js"
import { lotDistance, worldPoint } from "../../../../shared/plots.js"
import type { Point } from "../../../../shared/world.js"

// Both mainland departure points and the outermost Palawan reefs fit
// the same chart. The three dive pins target water just outside a mouth.
export const palawanView = { x: 1240, z: -1180, radius: 1260 }
export const dives = caves.map((c) => ({
  ...worldPoint(c, -c.width / 2 - 4, 0), name: c.name, specialty: "Dive passage",
}))
const lagoons = [
  { name: "Big Lagoon", x: 1158, z: -1201 },
  { name: "Small Lagoon", x: 1045, z: -1099 },
  { name: "Kayangan Lake", x: 2113, z: -1171 },
  { name: "Hidden Beach", x: 785, z: -1661 },
  { name: "Secret Beach", x: 653, z: -1726 },
]
const beaches = [
  { name: "Miniloc", x: 1186, z: -1373 },
  { name: "Coron", x: 1717, z: -1060 },
  { name: "Matinloc", x: 784, z: -1715 },
  { name: "Shimizu", x: 1146, z: -1885 },
  { name: "Malcapuya", x: 2080, z: -1710 },
  { name: "Ditaytayan", x: 1923, z: -2029 },
  { name: "Linapacan", x: 507, z: -1387 },
  { name: "Cadlao", x: 1121, z: -809 },
  { name: "Banana Island", x: 1768, z: -1456 },
  { name: "Bulog Dos", x: 2254, z: -1515 },
]
export const palawanSites = [...ports, hotel, ...lagoons, pass, ...beaches]
const stops = [...palawanSites, ...dives]

const boat = "M-11 0H11L6 8H-6ZM-6 -6H5L8 -1H-8ZM-3 -10H2V-7H-3Z"
const palm = "M-10 10Q-5 6 1 7L-1 0L-8 2Q-6 -3 -2 -4L-10 -5Q-6 -9 -1 -7Q3 -13 7 -9L3 -6Q11 -6 11 -2L4 -3Q8 0 7 3L1 -1L4 7Q9 8 11 10Z"
const gem = "M-10 -3L-5 -9H5L10 -3L0 10ZM-7 -2L0 6L-3 -2ZM1 -4H6L4 -7H2Z"
export const sailingPins = [
  { point: ports[0], name: ports[0].name, path: boat, alias: "Pier", lift: -7 },
  { point: ports[1], name: ports[1].name, path: boat, alias: "Landing", lift: 5 },
  { point: hotel, name: hotel.name, path: palm, alias: "Palawan" },
]
export const shorePins = [
  { point: ports[2], name: ports[2].name, path: boat },
  ...dives.map((p) => ({ point: p, name: p.name, path: gem })),
]

export function pickPalawan(u: number, v: number) {
  const x = palawanView.x + (u - 0.5) * 2 * palawanView.radius
  const z = palawanView.z + (0.5 - v) * 2 * palawanView.radius
  const distance = (p: Point) => Math.hypot(p.x - x, p.z - z)
  const p = stops.reduce((a, b) => distance(a) < distance(b) ? a : b)
  return distance(p) < 63 ? p.name : ""
}

const addresses = new Map<string, { city: string; neighborhood: string; detail: string }>()
function label(neighborhood: string, detail = "", city = "Palawan") {
  const key = city + "/" + neighborhood + "/" + detail
  if (!addresses.has(key)) addresses.set(key, { city, neighborhood, detail })
  return addresses.get(key)!
}
export function palawanAddress(x: number, z: number, dive = 0) {
  if (Math.abs(x - ports[0].x) < 16 && Math.abs(z - ports[0].z) < 23)
    return label(ports[0].name, "Palawan ferry", "Pantalan")
  if (Math.abs(x - cliff.x) < 16 && z > ports[1].z - 12 && z < stairEnd + 3)
    return label(ports[1].name, z < cliff.z ? "Palawan ferry" : "Cliff steps", "Baguio")
  if (!islandRegion(x, z)) return
  if (nearPass(x, z)) return label("Coron", pass.name)
  if (Math.abs(x - resort.x) < 73 && z > resort.z - 24 && z < ports[2].z + 8) {
    if (z >= ports[2].z - ports[2].length) return label("Pangulasian", ports[2].name)
    return label(hotel.name, z > resort.z + 42 ? "Pangulasian Beach" : "Pangulasian")
  }
  for (const c of caves) if (lotDistance(c, x, z) < 8)
    return label(c.name, dive > 2.8 ? "Underwater passage" : "Dive below the arch")
  for (const p of lagoons) if (Math.hypot(p.x - x, p.z - z) < 53)
    return label(p.name, p.x < 900 ? "Matinloc" : p.x > 1800 ? "Coron" : "Miniloc")
  let area = "Open sea", gap = 67
  for (const i of islands) for (const o of i.land) {
    const a = x - o.x, b = z - o.z
    const distance = (Math.hypot((a * o.cos + b * o.sin) / o.rx, (b * o.cos - a * o.sin) / o.rz) - 1) *
      Math.min(o.rx, o.rz)
    if (distance < gap) {
      area = i.name
      gap = distance
    }
  }
  return label(area)
}

export function islandColour(h: number, coast: number) {
  if (h <= 0) {
    if (h > -1.25) return [157, 237, 213]
    if (h > -3.8) return [75, 208, 191]
    if (h > -7) return [31, 169, 168]
    if (h > -16 && coast > -59) return [27, 123, 146]
    if (h > -25 && coast > -89) return [25, 101, 132]
    return [23, 86, 111]
  }
  if (coast < 19 && h < 3.6) return [255, 241, 198]
  if (h < 14) return [117, 173, 89]
  if (h < 42) return [78, 141, 82]
  return h < 74 ? [111, 145, 116] : [162, 166, 150]
}

export function paintPalawan(ctx: CanvasRenderingContext2D) {
  for (const { x, z, radius, seed } of seaStacks) {
    ctx.fillStyle = "#36565a"
    ctx.beginPath()
    ctx.ellipse(x, z, radius, 0.83 * radius, seed, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = "#92a778"
    ctx.beginPath()
    ctx.arc(x - radius * 0.14, z + radius * 0.14, radius * 0.59, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = "#5c7861"
  for (const c of caves) {
    ctx.save()
    ctx.translate(c.x, c.z)
    ctx.rotate(c.angle)
    ctx.fillRect(-c.width / 2, -c.depth / 2, c.width, c.depth)
    ctx.restore()
  }
  ctx.fillStyle = "#c69555"
  ctx.save()
  ctx.translate(pass.x, pass.z)
  ctx.rotate(pass.angle)
  ctx.fillRect(-pass.width / 2, -2.6, pass.width, 5.2)
  ctx.fillRect(-5, -5, 10, 10)
  ctx.restore()
  for (const { x, z, width, depth } of jettyDecks) ctx.fillRect(x - width / 2, z - depth / 2, width, depth)
  ctx.fillRect(cliff.x - 2.8, cliff.z, 5.6, stairEnd - cliff.z)
  ctx.fillStyle = "#fae4af"
  ctx.fillRect(resort.x - 4.5, resort.z + 8, 9, 64)
  for (const p of resortPools) {
    ctx.fillStyle = "#e5c183"
    ctx.fillRect(p.x - 16, p.z - 10, 32, 20)
    ctx.fillStyle = "#5ccbd7"
    ctx.fillRect(p.x - p.rx, p.z - p.rz, p.rx * 2, p.rz * 2)
  }
  ctx.fillStyle = "#124943"
  for (const b of guestWings) ctx.fillRect(resort.x + b.x - b.width / 2, resort.z + b.z - b.depth / 2, b.width, b.depth)
  ctx.fillRect(resort.x - 20, resort.z - 14, 40, 28)
}
