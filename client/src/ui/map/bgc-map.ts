import {
  avenues,
  avenuesNS,
  streets,
  streetsEW,
  metroRoad,
  parkway,
  skyline,
  campDrive,
  downtownEdge,
  highStreet,
  fifth,
} from "../../../../shared/bgc/roads.js"
import { meridian, venues, parks, portal, lift, buildingsBGC } from "../../../../shared/bgc/blocks.js"
import { insideVenue, stampFor, fullPage } from "../../../../shared/bgc/interiors.js"
import { condominium } from "../../../../shared/bgc/condo.js"
import { lotDistance } from "../../../../shared/plots.js"
import { WORLD_NAME } from "../../../../shared/world.js"

export const metroView = { x: 1052, z: 1258, radius: 710 }
const specialties = {
  brew: "Coffee bar",
  gallery: "Gallery",
  lift: "Sky lift",
  sneakers: "Sneakers",
  sound: "Studio",
  books: "Bookshop",
  light: "Light wall",
  garden: "Conservatory",
  noodle: "Ramen",
}
export const metroDoors = venues.map((b) => ({
  ...b.entrance,
  name: b.name,
  specialty: specialties[b.open!],
}))
export const metroSites = [
  { name: "5th Avenue & 28th", x: fifth, z: highStreet },
  { name: "High Street cat", x: 934, z: 1298 },
  { name: "The Portal", x: portal.x - 4, z: portal.z },
  { name: "Dancing fountains", x: 1172, z: 1313 },
  { name: "Bonifacio High Street", x: 1127, z: 1320 },
  { name: "Meridian elevator", x: lift.x, z: lift.landZ },
  { name: "Bonifacio Grand pool", ...condominium.entrance },
  { name: "Skyline Parkway", x: fifth, z: 827 },
  ...parks.map((p) => ({ x: p.x, z: p.z - 13, name: p.name })),
]
export const metroPins = [
  {
    name: "Pool",
    point: condominium.entrance,
    path: "M-11 0Q-8-4-5 0T1 0T7 0T13 0V4Q10 8 7 4T1 4T-5 4T-11 4ZM-8-2V-9H-5V-7H1V-9H4V-2H1V-5H-5V-2Z",
  },
  { name: "The Portal", point: portal, path: "M0-11a11 11 0 1 0 .01 0M0-7a7 7 0 1 0 .01 0" },
  { name: "Elevator", point: lift, path: "M-11 5L-5-7L1 5H-3V11H-7V5ZM1-5L6 7L11-5H8V-11H4V-5Z" },
  {
    name: "Fountains",
    point: { x: 1172, z: 1320 },
    path: "M-12 3Q-7-12-2 1Q-5-16 0-7Q6-17 2 1Q6-11 12 2Q2-6 1 6H-1Q-2-6-12 3ZM-10 6H10L6 10H-6Z",
  },
  {
    name: "Cat",
    point: { x: 936, z: 1297 },
    path: "M-9-10L-4-6H4L9-10L10 3Q8 10 0 10Q-8 10-10 3ZM-6-1H-3V2H-6ZM3-1H6V2H3Z",
  },
  ...metroDoors
    .filter((p) => p.name !== meridian.name)
    .map((p) => ({
      name: p.name,
      point: p,
      path: "M-8-5H8L11 1H-11ZM-9 3H-5V7H5V3H9V10H-9ZM-2-7V-10H2V-7Z",
    })),
]
const tag = (neighborhood: string, detail = "", city = "BGC") => ({ city, neighborhood, detail })
export function metroAddress(x: number, z: number, height: number) {
  if (z < 485) {
    if (x > 0 && x < 318 && z <= 0 && z >= -560) {
      const { route, gap } = metroRoad(x, z)
      if (route === campDrive && gap < 7) return tag("Camp Drive", "South ford", WORLD_NAME)
    }
    return
  }
  const { route, gap } = metroRoad(x, z)
  if (route === parkway && gap < 13 && z < 870)
    return tag("Skyline Parkway", "Baguio · 5th Avenue", "Ernesto Global City")
  const estate = skyline.address(x, z)
  if (estate) return estate
  if (downtownEdge(x, z) > 0) return
  if (lotDistance(condominium, x, z) < 0)
    return tag(condominium.name, height >= condominium.podium - 2 ? "Pool terrace" : "Residences · Pool stairs")
  const venue = insideVenue(x, z)
  if (venue)
    return tag(
      venue.name,
      venue === meridian
        ? height > lift.rise - 1
          ? "80 · Sky deck"
          : height > 0.12
            ? "Sky lift"
            : "Lobby · Elevator"
        : specialties[venue.open!],
    )
  for (const p of parks)
    if (Math.abs(x - p.x) < 49 && Math.abs(z - p.z) < 40)
      return tag(p.name, p.kind === "science" ? "Orrery" : "Bonifacio Global City")
  if (Math.abs(z - highStreet) < 31 && x > 690) {
    if (Math.abs(x - fifth) < 33) return tag("Bonifacio High Street", "28th Street · 5th Avenue")
    if (Math.hypot(x - portal.x, z - portal.z) < 15) return tag("The Portal", "Bonifacio High Street")
    if (Math.hypot(x - 1172, z - highStreet) < 14) return tag("Dancing fountains", "Bonifacio High Street")
    return tag("Bonifacio High Street", x < 956 ? "West Garden" : x < 1388 ? "Central Walk" : "East Garden")
  }
  const area =
    z > 1658
      ? "North Point"
      : z < 979
        ? "Gateway"
        : x < 703
          ? "Burgos"
          : x < 1097
            ? "Fifth Avenue"
            : x < 1390
              ? "Central Park"
              : "Market East"
  if (!route || gap > 0) for (const b of buildingsBGC) if (lotDistance(b, x, z) < 6) return tag(area, b.name)
  return tag(area, route?.name ?? "Bonifacio Global City")
}

export const metroDestinations = new Map([...metroDoors, ...metroSites].map((p) => [p.name, p]))
export const stampStops = venues.filter((b) => b !== meridian)
export const stampCount = (page: number) => stampStops.filter((b) => page & stampFor(b.open!)).length
const stamps = {
  gallery: "M0 -8 7 -4 7 4 0 8 -7 4 -7 -4ZM-7 -4 0 0 7 -4M0 0V8",
  light: "M0 -9 2 -2 9 0 2 2 0 9 -2 2 -9 0 -2 -2Z",
  brew: "M-7 -2H4V2Q4 7 -1 7Q-7 7 -7 2ZM4 -1Q11 -1 8 2Q7 4 4 4M-4 -5L-5 -8M0 -5L-1 -8",
  sneakers: "M-9 -4H-4L0 0L9 3V6H-9ZM-9 3H9M0 0L-2 2M4 1L3 3",
  books: "M0 -4Q-4 -7 -8 -6V5Q-3 4 0 7Q3 4 8 5V-6Q4 -7 0 -4V7",
  garden: "M-6 5Q-10 -6 7 -8Q9 8 -6 5L-8 8M-6 5L3 -3",
  noodle: "M-9 0H9Q7 7 0 7Q-7 7 -9 0ZM-2 0L6 -8M2 0L9 -6M-5 -4V-7",
  sound: "M-8 -2V2M-4 -6V6M0 -9V9M4 -4V4M8 -6V6",
}
const stampX = (i: number) => 609 + i * 46
const scale = 512 / metroView.radius
const px = (x: number) => 512 + (x - metroView.x) * scale
const py = (z: number) => 512 - (z - metroView.z) * scale
function indexCell(n: number) {
  return { x: 50 + (n % 3) * 312, y: 851 + Math.floor(n / 3) * 42 }
}
export function pickMetro(u: number, v: number) {
  const x = u * 1024,
    y = v * 1024
  if (y < 101) {
    const b = stampStops.find((_, i) => Math.abs(x - stampX(i)) < 23.5)
    return b?.name ?? ""
  }
  for (const [i, p] of metroDoors.entries()) {
    const cell = indexCell(i)
    if (Math.abs(y - cell.y) < 21 && x >= cell.x - 17 && x < cell.x + 280) return p.name
  }
  let best = 26,
    name = ""
  for (const p of metroDestinations.values()) {
    const d = Math.hypot(x - px(p.x), y - py(p.z))
    if (d < best) {
      best = d
      name = p.name
    }
  }
  if (name) return name
  const wx = (x - 512) / scale + metroView.x,
    wz = (512 - y) / scale + metroView.z
  const building = insideVenue(wx, wz)
  if (building) return building.name
  for (const p of parks) if (Math.abs(wx - p.x) < 50 && Math.abs(wz - p.z) < 42) return p.name
  return ""
}

export function paintMetroGuide(c: CanvasRenderingContext2D, page = 0) {
  const paper = "#fff3cf",
    ink = "#0b302e",
    blue = "#7ef5df",
    gold = "#ffc16f"
  function card(x: number, y: number, w: number, h: number, color: string, r = 7) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = color
    c.fill()
  }
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    color: string,
    stroke = true,
    align: CanvasTextAlign = "center",
    max = 1000,
  ) {
    c.fillStyle = color
    c.font = "bold " + size + "px sans-serif"
    c.lineWidth = 5
    c.strokeStyle = ink
    c.textAlign = align
    c.textBaseline = "middle"
    c.lineJoin = "round"
    if (stroke) c.strokeText(value, x, y, max)
    c.fillText(value, x, y, max)
  }
  function dot(x: number, y: number, number: number) {
    const visited = page & stampFor(venues[number - 1].open!)
    c.fillStyle = visited ? blue : ink
    c.strokeStyle = visited ? ink : gold
    c.lineWidth = 3
    c.beginPath()
    c.arc(x, y, 14.8, 0, 2 * Math.PI)
    c.fill()
    c.stroke()
    text(String(number), x, y + 0.6, 21, visited ? ink : gold, false)
  }
  c.save()
  card(0, 0, 1024, 101, "#092d31ed", 0)
  text("BONIFACIO GLOBAL CITY", 37, 39, 37, paper, false, "left")
  text("ERNESTO GLOBAL CITY    /    NORTH DISTRICT", 39, 76, 18, blue, false, "left")
  text(
    page === fullPage
      ? "HIGH STREET    /    COMPLETE"
      : "HIGH STREET    /    " + stampCount(page) + " OF 8 STAMPS",
    770,
    27,
    20,
    gold,
    false,
  )
  text("N", 983, 28, 20, paper, false)
  c.beginPath()
  c.moveTo(983, 43)
  c.lineTo(996, 79)
  c.lineTo(983, 71)
  c.lineTo(970, 79)
  c.fillStyle = paper
  c.fill()
  for (const [i, b] of stampStops.entries()) {
    const v = b.open!
    if (v === "lift") continue
    const visited = page & stampFor(v)
    c.save()
    c.translate(stampX(i), 66)
    c.lineWidth = 2
    c.fillStyle = visited ? (page === fullPage ? gold : blue) : ink
    c.strokeStyle = visited ? ink : "#86b2ae"
    c.beginPath()
    c.arc(0, 0, 19, 0, Math.PI * 2)
    c.fill()
    c.stroke()
    c.scale(1.35, 1.35)
    c.lineWidth = 1.58
    c.lineCap = "round"
    c.stroke(new Path2D(stamps[v]))
    c.restore()
  }
  for (const [i, x] of avenues.entries()) {
    const n = px(x),
      active = x === fifth
    card(n - 37, 111, 74, 26, active ? gold : ink)
    text(avenuesNS[i].name.replace("Avenue", "Av"), n, 125, 17, active ? ink : paper, false, "center", 68)
  }
  for (const [i, z] of streets.entries()) {
    const active = z === highStreet
    card(8, py(z) - 14, 57, 28, active ? gold : ink)
    text(streetsEW[i].name.split(" ")[0], 36, py(z) + 1, 19, active ? ink : paper, false)
  }
  for (const p of parks) text(p.name, px(p.x), py(p.z), 20, paper, true, "center", 112)
  c.beginPath()
  c.moveTo(px(699), py(highStreet))
  c.lineTo(px(1660), py(highStreet))
  c.lineWidth = 8
  c.strokeStyle = "#ffb83de0"
  c.stroke()
  for (const [i, p] of metroDoors.entries()) {
    const b = venues[i]
    c.strokeStyle = ink
    c.lineWidth = 3.5
    c.beginPath()
    c.moveTo(px(p.x), py(p.z))
    c.lineTo(px(b.x), py(b.z))
    c.stroke()
    dot(px(b.x), py(b.z), i + 1)
  }
  text("High Street", px(1504), py(1320), 24, gold)
  text("5th Ave", px(956), py(1164), 24, paper)
  text("Skyline Parkway", px(956), py(875), 21, paper)
  text("Grand pool", px(condominium.x), py(condominium.z), 19, gold)
  for (const [name, x, z, dx, dz] of [
    ["The Portal", 1003, 1331, 0, -90],
    ["Cat", 934, 1298, -105, 3],
    ["Fountains", 1172, 1313, 58, 90],
  ] as const) {
    const u = px(x),
      v = py(z)
    c.beginPath()
    c.moveTo(u, v)
    c.lineTo(u + dx, v + dz)
    c.lineWidth = 5
    c.strokeStyle = ink
    c.stroke()
    c.lineWidth = 2
    c.strokeStyle = blue
    c.stroke()
    c.beginPath()
    c.arc(u, v, 6, 0, 2 * Math.PI)
    c.fillStyle = blue
    c.fill()
    c.strokeStyle = ink
    c.stroke()
    text(name, u + dx, v + dz, 21, blue)
  }
  card(17, 812, 990, 156, "#092e32", 18)
  for (const [i, p] of metroDoors.entries()) {
    const { x, y } = indexCell(i)
    dot(x, y, i + 1)
    text(p.name, x + 27, y + 1, 23, paper, false, "left", 244)
  }
  text(
    page === fullPage ? "Sky Parade · Meridian One · 80F" : "Press G at the eight displays",
    176,
    996,
    19,
    gold,
    true,
    "left",
  )
  text("Tap a shop to pin its door", 987, 996, 20, paper, true, "right")
  c.restore()
}
