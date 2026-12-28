import { waterfrontSites, waterfrontTrees } from "../../../../shared/waterfront/sites.js"
import {
  beachEast,
  beachShore,
  sandEdge,
  walks,
  waterline,
  type Point,
} from "../../../../shared/waterfront/survey.js"

type Brush = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
export function paintWaterfront(c: Brush) {
  c.save()
  c.lineCap = c.lineJoin = "round"
  function patch(a: Point[], b: Point[], color: string) {
    c.beginPath()
    for (const p of [...a, ...b.reverse()]) c.lineTo(p.x, p.z)
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  function line(points: Point[], width: number, color: string) {
    c.beginPath()
    for (const p of points) c.lineTo(p.x, p.z)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  const zs = Array.from({ length: 168 }, (_, i) => 865 + 5.8 * i)
  const west = zs.map((z) => ({ x: waterline(-1, z), z }))
  const east = zs.map((z) => ({ x: waterline(1, z), z }))
  // Leave the mouth of the drainage canal blue between the two aprons.
  for (const points of [west.filter((p) => p.z < 1140), west.filter((p) => p.z > 1171)])
    patch(
      points,
      points.map(({ z }) => ({ x: -12, z })),
      "#928570",
    )
  patch(
    east,
    east.map(({ z }) => ({ x: 428, z })),
    "#88ae70",
  )
  line(
    east.map(({ x, z }) => ({ x: x + 4, z })),
    7,
    "#d9ceae",
  )
  const xs = Array.from({ length: 253 }, (_, i) => 400 + 5 * i)
  const coast = xs.map((x) => ({ x, z: beachShore(x) }))
  const sand = xs.map((x) => ({ x, z: sandEdge(x) }))
  patch(
    [...sand],
    [
      { x: 400, z: 1776 },
      { x: beachEast, z: 1776 },
    ],
    "#86b464",
  )
  patch(coast, sand, "#f9f1d8")
  line(
    coast.map(({ x, z }) => ({ x, z: z - 2 })),
    3,
    "#dbbf91",
  )
  for (const t of waterfrontTrees) {
    c.fillStyle = t.kind === "palm" ? "#327558" : "#457940"
    c.beginPath()
    c.arc(t.x, t.z, 3.7, 0, 2 * Math.PI)
    c.fill()
  }
  for (const { style, width, points } of walks) {
    line(points, width + 1.45, style === "west" ? "#605c53" : "#688364")
    line(points, width, style === "west" ? "#b6a390" : "#f4e4c8")
    if (style === "east" || style === "beach") line(points, 1.9, "#45a695")
  }
  for (const s of waterfrontSites) {
    let color: string
    switch (s.kind) {
      case "hut":
      case "warehouse":
        color = s.variant % 3 ? "#775442" : "#535766"
        break
      case "davit":
      case "rescue":
        color = "#e35536"
        break
      case "kiosk":
      case "awning":
        color = "#47a99e"
        break
      case "pier":
      case "landing":
        color = s.x < 200 ? "#9b8063" : "#dabb86"
        break
      case "boat":
        color = s.x < 200 ? "#795843" : "#f5f3d9"
        break
      case "net":
        color = "#ecd694"
        break
      case "parasol":
        c.fillStyle = s.variant % 3 ? "#dc683a" : "#2ca4a9"
        c.beginPath()
        c.arc(s.x, s.z, 2.2, 0, 2 * Math.PI)
        c.fill()
        continue
      default:
        continue
    }
    c.save()
    c.translate(s.x, s.z)
    c.rotate(s.angle)
    c.fillStyle = color
    c.fillRect(-s.width / 2, -s.depth / 2, s.width, s.depth)
    c.strokeStyle = "#625740ad"
    c.lineWidth = 1.1
    c.strokeRect(-s.width / 2, -s.depth / 2, s.width, s.depth)
    c.restore()
  }
  c.restore()
}
