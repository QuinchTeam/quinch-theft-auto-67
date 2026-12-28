import { smooth } from "../geography.js"

// East is the water side in this world. Keep the three existing approaches
// to High Street on grade. All plan dimensions are in metres from this datum.
export const mallX = 1996,
  mallZ = 1320
export const plaza = 8.055,
  basement = 1.655,
  floorHeight = 8
export const globe = { x: 1752, z: mallZ, radius: 34 }
export const levelY = (floor: number) => (floor === 0 ? basement : plaza + (floor - 1) * floorHeight)
export const atMall = (u: number, v: number) => ({ x: mallX + u, z: mallZ + v })

// The swooping street fascia and the porte-cochère share their profiles
// with the walking surface and the glass-clearance checks underneath.
export const canopyY = 14.47
export const wallAt = (v: number) => -139.3 - 11.5 * Math.sin((Math.abs(v) - 13) * 0.023)
export const topAt = (v: number) => 32.6 + 0.047 * Math.abs(v) + 0.71 * Math.cos(v * 0.053)
export const baseAt = (v: number) => 15.7 + Math.sin(v * 0.024) * 0.56
export function canopyPoint(j: number) {
  return { u: -148 - 27 * Math.cos((j * Math.PI) / 32), v: 35.9 * Math.sin((j * Math.PI) / 32) }
}

export function estateEdge(x: number, z: number) {
  const across = Math.abs(z - mallZ)
  return Math.min(
    Math.max(1669 - x, x - 2317, across - 349),
    Math.max(2316 - x, x - 2398, across - 250),
    Math.max(2396 - x, x - 2404, across - 224),
    Math.max(2404 - x, x - 2459, across - 5),
    Math.max(2459 - x, x - 2481, across - 16),
  )
}

// Excavate beneath the central mall and both parking wings, leaving a
// service apron all around the retaining wall. The ground floor spans
// this cut on real slabs, with openings for the ramps to B1.
export function bayGrade(x: number, z: number, base: number, shore: number) {
  if (x < 1660 || z < 870 || z > 1766) return base
  const side = Math.abs(z - mallZ)
  const fill = 1 - smooth(345, 445, side)
  const weight = fill * smooth(1660, 1690, x)
  const beach = 8 * smooth(-4, 29, shore) * smooth(0, 4, shore)
  const grade = base + (beach - base) * weight
  const pit = Math.max(Math.abs(x - mallX) - 133, side - 271)
  return grade + (0.7 - grade) * (1 - smooth(0, 7, pit))
}
