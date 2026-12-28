import { smooth } from "../geography.js"
import { localPoint, lotDistance, plot } from "../plots.js"
import { along, grid, scenicLanes, scenicRoutes } from "./roads.js"

// Signed metres along each alignment. Choose the sheltered pockets in
// groups, leaving views of the river and sea between the hamlets.
const plots = {
  "Asin Road": [-264, 282, 348, 426, 450, -516, -558, 588, -600, -630, 654, -678, 696],
  "Lourdes Gully": [42, -60, 72, 102, -108, -132, -180, 276, 300, -318, 336],
  "Santo Tomas Road": [54, -204, -228, -252, 294, -402, 558, 588, -816, 828],
  "Kias Road": [114, 138, -162, 210, 234, 324, -354],
  "Loakan Lane": [-48, 120],
  "Tuding Road": [-54, -84, -138, 150, 174, 246, 270, -444, 462, -474, 492, -552, -606, 624, -738],
  "Ambiong Road": [-60, 78, 108, -246, -270, -312],
  "Mines View Extension": [-42, 60, -78, 90],
  "Camp Four Cliff Road": [-96, 120, 156, 186, -216, 252, 306, 384, 432, -552, -576],
  "Dalupirip Road": [132, 156, 180, -210, 234, -258, 282, -294],
}

const colors = [
  [0xd5b68e, 0x944d37],
  [0x97b7b0, 0x335b63],
  [0xf6d69d, 0x774433],
  [0xba8363, 0x44594f],
  [0xe4c6a3, 0x517180],
  [0xcf8263, 0x6f3830],
  [0xcacfc1, 0x345449],
  [0x789da1, 0x6c3633],
  [0xe8ae53, 0x43525d],
]
export const hillsideHomes = scenicRoutes.flatMap((r, index) => {
  const sections = scenicLanes.filter((l) => l.route === r)
  return plots[r.name as keyof typeof plots].map((distance, i) => {
    const d = Math.abs(distance)
    const lane = sections.find((l) => l.start + l.length >= d)!
    const t = (d - lane.start) / lane.length
    const side = Math.sign(distance)
    const p = along(lane, t, side * (r.width / 2 + r.walk + 11))
    const angle = p.angle + (side > 0 ? Math.PI : 0)
    const a = r.points[lane.index],
      b = r.points[lane.index + 1]
    const y = a.y + (b.y - a.y) * t
    const seed = (i * 31 + index * 17 + d) % 97
    const [paint, roof] = colors[seed % colors.length]
    const width = 11.9 + (seed % 7) * 0.61,
      depth = 8.9 + (seed % 6) * 0.41
    const floors = seed % 5 === 0 ? 1 : seed % 8 === 0 ? 3 : 2
    const h = floors * 3.25 + 0.32
    const pitch = [0.31, 0.47, 0.56, 0.39][seed % 4]
    return {
      ...plot(p.x, p.z, width, depth, angle),
      y,
      angle,
      roof,
      paint,
      seed,
      floors,
      h,
      pitch,
      name: i + 1 + " " + r.name,
    }
  })
})
export type HillsideHome = (typeof hillsideHomes)[number]
const houses = grid<HillsideHome>()
for (const b of hillsideHomes) houses.add(b.x, b.z, 22, 22, b)

export function homeClearance(x: number, z: number) {
  let gap = Infinity
  for (const b of houses.near(x, z)) gap = Math.min(gap, lotDistance(b, x, z))
  return gap
}

// Keep each entrance and front path level. On the valley side the
// building sits on a stone foundation rather than a flat earth platform.
export function doorstep(x: number, z: number, ground: number) {
  let blend = 0,
    height = 0,
    sum = 0
  for (const b of houses.near(x, z)) {
    const p = localPoint(b, x, z)
    const v = p.z + b.depth / 2,
      u = Math.abs(p.x)
    const path = Math.max(u - 1.1, -v - 4.7, v - 1.1)
    const wall = Math.max(u - b.width / 2, v - b.depth, -v - 1.96)
    const cut = 1 - smooth(0.45, 4.2, wall)
    const fill = ground > b.y ? 1 : 1 - smooth(0, 3, v)
    const w = Math.max(cut * fill, 1 - smooth(0, 2.15, path))
    // Sloping side yards can share a bank. Give an approaching landing
    // full influence and fade out the first yard without a vertical step.
    if (w === 1) return b.y
    if (w > 0) {
      const weight = w / (1 - w)
      height += b.y * weight
      sum += weight
      blend = Math.max(blend, w)
    }
  }
  return sum ? ground + (height / sum - ground) * blend : ground
}
