import { plot } from "../plots.js"
import { randomSequence } from "../random.js"
import { caves } from "./caves.js"
import { islandShore } from "./coast.js"
import { palawanMoorings } from "./ports.js"
import type { Solid } from "../baguio/city.js"

export type Stack = { x: number; z: number; radius: number; height: number; seed: number }

// A fault line produces several related pinnacles. Leave the lagoon gates,
// ferry approaches and a straight run out from every berth navigable.
const faults = [
  // Center, strike in radians, length, largest radius and summit.
  [1030, -944, 0.34, 155, 13, 52], [1144, -1198, -0.59, 94, 5, 21],
  [972, -1284, 0.78, 111, 16, 64], [1374, -1365, 0.9, 146, 18, 73],
  [1157, -1442, 0.33, 56, 9, 39], [1324, -975, -0.55, 125, 11, 44],
  [1600, -1116, 1.04, 98, 16, 57], [1740, -944, 0.1, 117, 19, 61],
  [1832, -1218, -0.49, 116, 14, 52], [2073, -871, 0.74, 133, 13, 55],
  [2364, -1186, -1.14, 115, 17, 68], [2174, -1407, 0.36, 152, 13, 51],
  [2247, -1355, -0.27, 51, 9, 26], [1958, -1108, -0.62, 38, 5, 15],
  [765, -1446, -0.9, 95, 15, 59], [907, -1561, -0.71, 114, 13, 56],
  [586, -1626, 1.22, 146, 12, 44], [752, -1904, -0.53, 97, 14, 48],
  [859, -1653, 1.25, 37, 5, 16], [989, -1955, -0.6, 77, 12, 45],
  [1225, -1822, 0.77, 71, 14, 52], [1332, -1995, 1.23, 136, 13, 50],
  [1401, -1523, 0.81, 82, 12, 41], [1652, -1496, -0.51, 79, 10, 31],
  [1812, -1643, 1.1, 99, 18, 66], [1741, -1872, 0.34, 88, 11, 37],
  [1902, -1710, -0.92, 133, 9, 34], [2174, -1872, -0.35, 84, 9, 23],
  [2311, -1622, -0.95, 77, 11, 42], [665, -1331, 0.9, 85, 9, 28],
]

function stacks() {
  const random = randomSequence(562211)
  const rocks: Stack[] = []
  function place(x: number, z: number, radius: number, height: number) {
    if (islandShore(x, z) > -0.7 || Math.abs(x - 1198) < 27 && z > -1438 && z < -1305) return
    if (Math.abs(z + 1081) < 16 && x > 1580 && x < 1780) return
    if (Math.abs(z + 1643) < 10 && x > 803 && x < 940) return
    if (caves.some((c) => Math.hypot(c.x - x, c.z - z) < radius + c.width / 2 + 16)) return
    if (palawanMoorings.some((m) => Math.hypot(m.x - x, m.z - z) < radius + 19)) return
    if (rocks.some((r) => Math.hypot(x - r.x, z - r.z) < (radius + r.radius) * 0.79)) return
    rocks.push({ x, z, radius, height, seed: Math.floor(random() * 1000000) })
  }
  for (const [x, z, yaw, length, radius, height] of faults) {
    for (let i = 0; i < 20; i++) {
      const t = i ? random() - 0.5 : 0
      const dx = (random() - 0.5) * radius * 1.65
      const size = i ? (0.23 + 0.76 * random()) * (1 - 0.74 * Math.abs(t)) : 1
      place(x + length * t * Math.cos(yaw) - dx * Math.sin(yaw),
        z + length * t * Math.sin(yaw) + dx * Math.cos(yaw),
        size * radius, size * height * (0.73 + random() * 0.38))
    }
  }
  return rocks
}
export const seaStacks = stacks()

// Overlapping rectangular chords give the hull and camera a rounded
// footprint. Narrower upper tiers leave a shoulder below the summit.
export function stackSolids(r: Stack): Solid[] {
  const parts: Solid[] = []
  for (const [width, height] of [[0.9, 0.46], [0.7, 0.79], [0.4, 0.97]]) {
    const radius = r.radius * width
    for (let i = 0; i < 3; i++) {
      const cap = plot(r.x, r.z, radius * 1.84, radius * 1.04, i * Math.PI / 3 + r.seed)
      parts.push({ ...cap, y: r.height * height, bottom: -Infinity, climb: true })
    }
  }
  return parts
}
