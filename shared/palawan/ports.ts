import { islandShore } from "./coast.js"
import { resort } from "./survey.js"

export const ports = [
  { name: "Pantalan Pier", x: 80, z: -1136, y: 1.18, side: -1, length: 23 },
  { name: "Baguio Landing", x: 1248, z: -644, y: 1.18, side: -1, length: 14.8 },
  { name: "Pangulasian Pier", x: resort.x, z: -1543, y: 1.18, side: 1, length: 26 },
] as const
export type Port = (typeof ports)[number]
export const hotel = { name: "Palawan Grand", x: resort.x, z: resort.z + 38, y: resort.y }

// Both mainland agents take visitors to the same court. Two desks there
// offer the return trips, with room to arrive outside either interaction.
export const ferries = ports.slice(0, 2).flatMap((p, i) => [
  {
    x: p.x - 2.8, y: p.y, z: p.z, yaw: 0, to: hotel, heading: Math.PI,
    name: p.name, label: "Sail to Palawan Grand",
  },
  {
    x: hotel.x + (i ? 10 : -10), y: hotel.y, z: resort.z + 28, yaw: 0,
    to: { x: p.x, y: p.y, z: p.z + 5 }, heading: 0,
    name: "Return to " + p.name, label: "Sail to " + p.name,
  },
])
export function nearbyFerry(x: number, z: number, y: number) {
  return ferries.find((f) => Math.abs(y - f.y) < 0.55 && (f.x - x) ** 2 + (f.z - z) ** 2 <= 3.8 ** 2)
}

type Mooring = { x: number; z: number; yaw: number; kind: "speedboat" | "kayak" }
export const palawanMoorings: Mooring[] = ports.map((p) => ({
  x: p.x + 13.8, z: p.z, yaw: p.side < 0 ? Math.PI : 0, kind: "speedboat",
}))
palawanMoorings.push(
  { x: 1527, z: -1543, yaw: 0, kind: "kayak" },
  { x: 1524.4, z: -1543, yaw: 0, kind: "kayak" },
)

// Walk out from each beach to the first connected navigable contour.
// The pass at the hotel is reserved for the boats tied alongside the pier.
function moor(x: number, z: number, yaw: number, kind: Mooring["kind"]) {
  const gap = kind === "kayak" ? 6 : 10
  const dx = Math.sin(yaw), dz = Math.cos(yaw)
  for (let i = 0; i < 240; i++) {
    if (islandShore(x, z) <= -gap) {
      palawanMoorings.push({ x, z, yaw, kind })
      return
    }
    x += dx
    z += dz
  }
  throw new Error("Inland mooring at " + x + ", " + z)
}

moor(1048, -1035, Math.PI, "kayak")
moor(1194, -1110, Math.PI, "kayak")
moor(1263, -1353, Math.PI, "speedboat")
moor(1800, -1020, Math.PI, "kayak")
moor(1960, -1026, Math.PI, "kayak")
moor(1746, -1144, -Math.PI / 2, "speedboat")
moor(787, -1728, 0, "kayak")
moor(814, -1715, Math.PI / 2, "speedboat")
moor(2080, -1755, 0, "kayak")
moor(2132, -1785, Math.PI, "speedboat")
moor(1153, -1894, 0, "kayak")
moor(1100, -1954, -Math.PI / 2, "speedboat")
moor(1825, -2007, 0, "kayak")
moor(911, -1379, Math.PI / 2, "kayak")
moor(1110, -842, 0, "speedboat")
moor(1433, -1414, Math.PI / 2, "kayak")
moor(510, -1410, 0, "kayak")
