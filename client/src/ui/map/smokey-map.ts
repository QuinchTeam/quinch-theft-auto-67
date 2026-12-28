import {
  fenceRadius,
  gateWidth,
  haulRoad,
  lookout,
  nearestCut,
  onRoad,
  summit,
  slopePoint,
  slopeRadius,
  summitGate,
} from "../../../../shared/smokey/route.js"
import { yards } from "../../../../shared/smokey/grade.js"
import { lotDistance } from "../../../../shared/plots.js"

export const mountainStops = [
  { name: "Smokey Mountain", x: summitGate.x, z: summitGate.z - 12 },
  ...yards.map((y) => ({ name: y.name, ...onRoad(y.metres) })),
  { name: "Summit tower", x: summit.x, z: summit.z },
]
export const mountainPins = [
  { name: "Breach", point: summitGate, path: "M-12 9V-7H-4V9ZM4 9V-7H12V9ZM-2 1L0-5L2 1Z" },
  {
    name: "Lookout",
    point: lookout,
    path: "M-10-9H10V-4H7L10 10H6L4 4H-4L-6 10H-10L-7-4H-10ZM-4-4H4L3 1H-3Z",
  },
]
export function mountainAddress(x: number, z: number, y: number) {
  const r = slopeRadius(x, z)
  if (r > fenceRadius + 26) return
  const city = "Smokey Mountain"
  const altitude = Math.round(y) + " m"
  let neighborhood = "Haul Road"
  if (r < 18) neighborhood = y > 359 ? "Observation deck" : y > 317 ? "Lookout tower" : "Snow summit"
  else if (z < 425 && Math.abs(x - summit.x) < 18) neighborhood = "The Breach"
  else if (r > fenceRadius) neighborhood = "Fence perimeter"
  else {
    const cut = nearestCut(x, z)
    const yard = yards.find(
      (p) =>
        lotDistance(p, x, z) < 3 || (cut.distance < 7 && Math.abs(p.metres - cut.metres) < p.width * 0.56),
    )
    if (yard) neighborhood = yard.name
    else if (cut.distance > 7) neighborhood = y > 246 ? "Ice field" : y > 166 ? "Smoke belt" : "Dump slopes"
  }
  return { city, neighborhood, detail: altitude }
}

export function paintSmokey(c: CanvasRenderingContext2D) {
  c.save()
  const gap = gateWidth / (2 * fenceRadius)
  c.beginPath()
  for (let i = 0; i <= 256; i++) {
    const p = slopePoint(fenceRadius, gap + ((Math.PI * 2 - 2 * gap) * i) / 256)
    if (i) c.lineTo(p.x, p.z)
    else c.moveTo(p.x, p.z)
  }
  c.lineWidth = 3.1
  c.strokeStyle = "#3b3938"
  c.stroke()
  c.setLineDash([3.6, 4.1])
  c.lineWidth = 1.5
  c.strokeStyle = "#e9b552"
  c.stroke()
  c.setLineDash([])
  c.beginPath()
  for (const [i, p] of haulRoad.entries()) {
    if (i === 0) c.moveTo(p.x, p.z)
    else c.lineTo(p.x, p.z)
  }
  c.strokeStyle = "#4c433c"
  c.lineWidth = 9.4
  c.stroke()
  c.strokeStyle = "#e4c393"
  c.lineWidth = 6.45
  c.stroke()
  for (const y of yards) {
    c.save()
    c.translate(y.x, y.z)
    c.rotate(y.angle)
    c.fillStyle = y.y > 241 ? "#918e89" : "#844832"
    c.strokeStyle = "#483427"
    c.lineWidth = 1.2
    c.fillRect(-y.width / 2, -y.depth / 2, y.width, y.depth)
    c.strokeRect(-y.width / 2, -y.depth / 2, y.width, y.depth)
    c.restore()
  }
  c.restore()
}
