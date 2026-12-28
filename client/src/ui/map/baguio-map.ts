import { inBaguio, landmarks, properties, stops } from "../../../../shared/baguio/grade.js"
import { hillsideHomes } from "../../../../shared/baguio/homes.js"
import { mangostanX } from "../../../../shared/geography.js"
import { closestRoute, highway, rotunda } from "../../../../shared/baguio/roads.js"
import { lake, lakeEdge, lakeShore } from "../../../../shared/baguio/water.js"
import { overlook, pontoons } from "../../../../shared/baguio/city.js"
import { lotDistance, worldPoint, type Rectangle } from "../../../../shared/plots.js"
import { paintRoads } from "../../world/terrain/paving/baguio.js"

const tag = (neighborhood: string, detail = "") => ({ neighborhood, detail, city: "Baguio" })
const labels = new Map<string, ReturnType<typeof tag>>()
function label(area: string, name: string) {
  const key = area + "/" + name
  if (!labels.has(key)) labels.set(key, tag(area, area === name ? "" : name))
  return labels.get(key)!
}
function quarter(x: number, z: number) {
  if (z > 379) return "Aurora Heights"
  if (x >= 681 && x <= 1112 && z >= -284 && z <= 185) return "Burnham Park"
  if (z >= 246 && x >= 1013 && x < 1222) return "City Market"
  if (z >= 185 && x > 690 && x < 1112) return "City Hall"
  if (x < 681) return z > 33 ? "Pine Hill" : z > -134 ? "Legarda" : "Kisad Lodges"
  if (z < -284 && x < 1112) return x < 1010 ? "Camp Eight" : "Victory Terminal"
  if (x > 1294)
    return z > 156 ? "Botanical Garden" : z >= 78 ? "Mines View" : z < -155 ? "Wright Park" : "Cathedral Loop"
  if (x > 1112 && x < 1167 && z < 185 && z > -284) return "Harrison"
  return z > 175 ? "Malcolm Square" : z > -52 ? "Lower Session" : "Upper Session"
}
export function baguioAddress(x: number, z: number) {
  if (x < 192 || z < -1152 || z > 768 || x > 1920) return
  for (const s of stops) if (lotDistance(s, x, z) < 6) return label("Kennon Road", s.name)
  const { route, gap } = closestRoute(x, z)
  if (route === highway && gap < 18) return label("Ernesto Global City", route.name)
  if (route === rotunda && gap < 18) return label("Victory Circle", "Ernesto Global City")
  if (lotDistance(overlook, x, z) < 3) return label("Mines View", "Lookout Terrace")
  if (!inBaguio(x, z) && gap > 8) return
  if (lotDistance(landmarks.pavilion, x, z) <= 2) return label("Burnham Lake", "Island Pavilion")
  if (lakeEdge(x, z) <= 1) return label("Burnham Park", "Burnham Lake")
  if (x >= 1249 && x <= 1329 && Math.abs(z + 52) < 9) return label("Mount Mary", "Cathedral Steps")
  if (x > 1297 && x < 1415 && z < 20 && z > -118) return label("Mount Mary", "Baguio Cathedral")
  const area = quarter(x, z)
  for (const p of Object.values(landmarks)) if (lotDistance(p, x, z) <= 3) return label(area, p.name)
  if (x > 1013 && x < 1084 && z < 25 && z > -113) return label("Burnham Park", "Melvin Jones Field")
  if (!route || gap > -1) {
    for (const b of properties) if (lotDistance(b, x, z) < 3.5) return label(area, b.name)
  }
  return label(area, route?.name ?? "Ernesto Global City")
}
export const cityPins = [
  { point: landmarks.cathedral, name: "Cathedral", path: "M-2 -11H2V-5H8V-1H2V10H-2V-1H-8V-5H-2Z" },
  { point: landmarks.boats, name: "Boats", path: "M-12 2H12L7 9H-7ZM-1 0V-11L-10 0ZM2 -11L10 0H2Z" },
  {
    point: landmarks.cityHall,
    name: "City Hall",
    path: "M-11 -4L0 -11L11 -4ZM-9 -2H-5V7H-9ZM-2 -2H2V7H-2ZM5 -2H9V7H5ZM-11 8H11V11H-11Z",
  },
  { point: landmarks.roses, name: "Rose Garden", path: "M0 11L0 1Q-13 2 -7 -7Q0 -14 7 -7Q13 1 0 1L8 4Z" },
  { point: landmarks.market, name: "Market", path: "M-8 -9H8L11 -2H-11ZM-9 0H-5V6H5V0H9V10H-9Z" },
  { point: landmarks.terminal, name: "Terminal", path: "M-8 -10H8V9H4V6H-4V9H-8ZM-5 -7H5V-1H-5Z" },
  { point: landmarks.mansion, name: "Mansion", path: "M-11 -1L0 -10L11 -1H8V9H2V3H-2V9H-8V-1Z" },
  { point: landmarks.view, name: "Mines View", path: "M-11 8L-4 -8L2 2L6 -6L12 8Z" },
]
export function paintBaguio(c: CanvasRenderingContext2D) {
  c.save()
  paintRoads(c, true)
  c.beginPath()
  for (let i = 0; i <= 96; i++) {
    const p = lakeShore((i * 2 * Math.PI) / 96)
    if (i) c.lineTo(p.x, p.z)
    else c.moveTo(p.x, p.z)
  }
  c.fillStyle = "#227c89"
  c.fill()
  c.lineWidth = 4
  c.strokeStyle = "#74cbb8"
  c.stroke()
  const roof = (b: Rectangle, color: string) => {
    c.save()
    c.translate(b.x, b.z)
    c.rotate(Math.atan2(b.sin, b.cos))
    const w = b.width,
      d = b.depth
    c.fillStyle = "#312d27a8"
    c.fillRect(-w / 2 - 1, -d / 2 - 2, w + 3, d + 3)
    c.fillStyle = color
    c.fillRect(-w / 2, -d / 2, w, d)
    c.fillStyle = "#fff0c43f"
    c.fillRect(-w / 2, 0, w, d / 2)
    c.fillStyle = "#fce8bd"
    c.fillRect(-w * 0.13, -d / 2 - 1, w * 0.26, 2.3)
    c.restore()
  }
  for (const b of properties) roof(b, "#" + b.trim.toString(16).padStart(6, "0"))
  for (const b of hillsideHomes) roof(b, "#" + b.roof.toString(16).padStart(6, "0"))
  for (const b of [...pontoons, overlook]) roof(b, "#956535")
  for (const [name, b] of Object.entries(landmarks)) {
    if (["botanical", "bowl", "playground", "roses", "rink"].includes(name)) continue
    roof(
      b,
      name === "wright"
        ? "#328a8a"
        : name === "cathedral"
          ? "#ca646d"
          : name === "orchids"
            ? "#659a93"
            : "#ad5c3d",
    )
  }
  for (const s of stops) if (s.id !== "gate" && s.id !== "welcome" && s.id !== "cliff") roof(s, "#ae6a37")
  for (let i = 0; i < 104; i += 3) {
    c.fillStyle = "#a0765a"
    c.fillRect(1252 + i * 0.521, -57, 0.76, 10)
  }
  for (const [x, z] of [
    [884, 137],
    [1220, -350],
    [884, 288],
  ]) {
    for (let j = 0; j < 8; j++) {
      const a = ((0.5 + j) * Math.PI) / 4,
        r = x === 884 ? 21 : 9
      c.fillStyle = j % 2 ? "#ed9879" : "#c94b62"
      c.beginPath()
      c.arc(x + r * Math.cos(a), z + r * 0.87 * Math.sin(a), r * 0.21, 0, Math.PI * 2)
      c.fill()
    }
  }
  c.restore()
}
export const cityCenter = lake

export const districtMap = { x: 960, z: -48, radius: 720 }

// Pin the entrance instead of the centre of a closed building or a fountain.
export const shopDoors = properties
  .filter((b) => b.open)
  .map((b) => ({
    ...worldPoint(b, 0, -b.depth / 2 - 1.8),
    name: b.name,
    specialty: b.specialty,
  }))
  .sort((a, b) => a.name.localeCompare(b.name))
function point(name: string, x: number, z: number, left = false, caption = true) {
  return { name, x, z, left, caption }
}
const pullouts = stops
  .filter((s) => ["lion", "gazebo", "checkpoint"].includes(s.id))
  .map((s) => {
    const { x, z } = worldPoint(s, 0, -s.depth / 2 - 1)
    return point(s.id === "gazebo" ? "View deck" : s.name, x, z, s.id !== "lion")
  })
// prettier-ignore
export const guideSites=[
  point("South ford",329,-551),point("Pantalan",mangostanX,-595),...pullouts,
  point("Victory Circle",1240,-350),point("Terminal",1081,-391,true),
  point("City Hall",914,305,true),point("Sky Bell",1031,486),
  point("Public Market",1061,282,true),point("Bazaar",1161,282),
  point("Cathedral",1359,-52),point("Mines View",1531,134,true),
  point("The Mansion",1406,-252,true),point("Botanical Garden",1384,214,true),
  point("Orchidarium",742,-42,true),point("Playground",744,81,true),
  point("Rose Garden",895,137),point("Grandstand",1082,-91,true),
  point("Boats",836,-182,true),point("Skating rink",972,-203),
  point("Athletic Bowl",802,-246,true),point("Session Road",1220,-52,false,false),
  point("Burnham Lake",884,-43,false,false),point("Island Pavilion",902,8,false,false),
  point("Wright Park",1350,-245,false,false),point("Aurora Steps",1031,388,false,false),
]
export const destinations = new Map([...shopDoors, ...guideSites].map((p) => [p.name, p]))

export function guidePick(u: number, v: number) {
  const x = districtMap.x + (u - 0.5) * 2 * districtMap.radius
  const z = districtMap.z + (0.5 - v) * 2 * districtMap.radius
  let best = 29,
    name = ""
  for (const p of destinations.values()) {
    const distance = Math.hypot(x - p.x, z - p.z)
    if (distance < best) {
      name = p.name
      best = distance
    }
  }
  return name
}

export function paintGuide(c: CanvasRenderingContext2D) {
  const scale = 512 / districtMap.radius
  const px = (x: number) => 512 + (x - districtMap.x) * scale
  const py = (z: number) => 512 - (z - districtMap.z) * scale
  const ink = "#153b35",
    cream = "#fff4ce",
    honey = "#ffcb67"
  c.save()
  c.lineJoin = "round"
  c.textBaseline = "middle"
  function text(name: string, x: number, y: number, font: string, tint = cream, stroke = ink) {
    c.font = font
    c.lineWidth = 6
    c.strokeStyle = stroke
    c.strokeText(name, x, y)
    c.fillStyle = tint
    c.fillText(name, x, y)
  }
  function pin(x: number, y: number, door = false) {
    c.fillStyle = door ? honey : cream
    c.strokeStyle = ink
    c.lineWidth = 3
    c.beginPath()
    if (door) {
      c.moveTo(x - 6, y)
      c.lineTo(x, y - 7)
      c.lineTo(x + 6, y)
      c.lineTo(x, y + 7)
      c.closePath()
    } else c.arc(x, y, 5.4, 0, Math.PI * 2)
    c.fill()
    c.stroke()
  }
  function mark(name: string, x: number, z: number, left = false) {
    const u = px(x),
      v = py(z)
    pin(u, v)
    c.textAlign = left ? "right" : "left"
    const dy = name === "City Hall" ? -16 : name === "Sky Bell" ? -15 : 0
    text(name, u + (left ? -13 : 13), v + dy, "bold 21px Georgia,serif")
  }
  function road(name: string, x: number, z: number, angle = 0) {
    c.save()
    c.translate(px(x), py(z))
    c.rotate(angle)
    c.textAlign = "center"
    text(
      name,
      0,
      0,
      name === "SESSION ROAD" ? "bold 15px Arial,sans-serif" : "bold 18px Arial,sans-serif",
      honey,
    )
    c.restore()
  }

  c.fillStyle = "#0d3332df"
  c.beginPath()
  c.roundRect(32, 31, 362, 95, 12)
  c.fill()
  c.fillStyle = honey
  c.font = "bold 17px Arial,sans-serif"
  c.fillText("E R N E S T O   G L O B A L   C I T Y", 54, 56)
  c.fillStyle = cream
  c.font = "bold 43px Georgia,serif"
  c.fillText("Baguio", 53, 93)

  // Trace the two approaches to the circle. The east spur meets Mangostan in Pantalan.
  c.lineCap = "round"
  c.beginPath()
  for (const [i, p] of highway.points.entries()) {
    if (!i) c.moveTo(px(p.x), py(p.z))
    else c.lineTo(px(p.x), py(p.z))
  }
  c.moveTo(px(mangostanX), py(-567))
  c.lineTo(px(mangostanX + 1), py(-521))
  c.strokeStyle = "#412a1f"
  c.lineWidth = 8
  c.stroke()
  c.strokeStyle = honey
  c.lineWidth = 4.4
  c.stroke()
  for (const p of guideSites) if (p.caption) mark(p.name, p.x, p.z, p.left)
  road("KENNON ROAD", 1009, -477, -0.055)
  road("SESSION ROAD", 1220, -110, -Math.PI / 2)
  road("HARRISON", 1112, 66, -Math.PI / 2)
  road("KISAD ROAD", 681, -152, -Math.PI / 2)
  road("OUTLOOK DRIVE", 1545, -170, -Math.PI / 2)
  road("LAKE DRIVE", 942, -284)
  road("SHANUM STREET", 779, 185)
  road("AURORA HEIGHTS", 1028, 422)
  road("PINE HILL", 555, 205, -0.21)
  c.textAlign = "center"
  text("Burnham Park", px(884), py(44), "bold 24px Georgia,serif")
  text("Lake", px(884), py(-43), "italic 23px Georgia,serif")
  for (const b of shopDoors) pin(px(b.x), py(b.z), true)
  c.fillStyle = "#0d3332ee"
  c.beginPath()
  c.roundRect(694, 875, 298, 113, 12)
  c.fill()
  c.textAlign = "left"
  pin(724, 901, true)
  pin(724, 931)
  c.fillStyle = honey
  c.fillRect(712, 960, 24, 4)
  for (const [i, label] of ["Open shop", "Landmark", "Mountain approach"].entries()) {
    c.font = "bold 20px Arial,sans-serif"
    c.fillStyle = cream
    c.fillText(label, 752, 902 + i * 30)
  }
  c.restore()
}
