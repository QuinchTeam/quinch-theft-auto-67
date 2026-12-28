import type { Solid } from "../baguio/city.js"
import { riverHalfWidth, riverX, smooth } from "../geography.js"
import { lotDistance, plot, type Rectangle } from "../plots.js"
import { randomSequence } from "../random.js"

export const southLimit = 265,
  northLimit = 825
export function riverPollution(x: number, z: number) {
  if (z <= southLimit || z >= northLimit || x < 0 || x > 417) return 0
  const edge = Math.abs(x - riverX(z)) - riverHalfWidth(z)
  if (edge > 5) return 0
  return smooth(southLimit, 348, z) * (1 - smooth(729, northLimit, z)) * (1 - smooth(0, 5, edge))
}

// The compressed core is walkable. Three shelves of increasingly waterlogged
// rubbish ease feet in and out of the water on all four sides of the pile.
export type Mat = Rectangle & { angle: number; y: number; seed: number; bank: boolean }
export const mats: Mat[] = []
export const matSolids = new Set<Solid>()
export const shelf = 0.61
const random = randomSequence(672650)
for (let z = 288, i = 0; z < 808; z += 17 + 9 * random(), i++) {
  for (const side of [-1, 1, 0]) {
    const bank = !!side
    if ((side === -1 && i % 3 === 0) || (!bank && (z < 345 || z > 780))) continue
    const v = z + (random() - 0.5) * 11
    const fraction = side || (i % 2 ? -1 : 1) * (0.31 + random() * 0.27)
    const channel = (u: number) => riverX(u) + fraction * riverHalfWidth(u)
    const x = channel(v) - side * (2.6 + 1.45 * random())
    const angle = -Math.atan2(channel(v + 3) - channel(v - 3), 6) + (random() - 0.5) * (bank ? 0.16 : 1.24)
    const width = (bank ? 6.2 : 3.5) + random() * (bank ? 5.8 : 3.8)
    const depth = (bank ? 9 : 4.3) + random() * (bank ? 9 : 5.1)
    const y = 0.12 + random() * 0.08
    const mat = { ...plot(x, v, width, depth, angle), angle, y, seed: mats.length, bank }
    mats.push(mat)
    for (let j = 0; j <= 3; j++) {
      const extra = 2 * j * shelf
      matSolids.add({
        ...plot(x, v, width + extra, depth + extra, angle),
        y: y - j * 0.32,
        bottom: -Infinity,
      })
    }
  }
}

export type Scrap = { key: string; x: number; z: number; seed: number; radius: number }
export type DriftCell = { x: number; z: number; pieces: Scrap[] }
const size = 22
const cells = new Map<number, DriftCell>()
const index = (i: number, j: number) => i + j * 128
// Anchor positions and keys are shared by the server and every renderer.
// Fixed grid identifiers stay stable if an adjacent bank changes shape.
for (let j = 0; j < 250; j++) {
  const v = southLimit + j * 2.24
  const half = riverHalfWidth(v),
    center = riverX(v)
  for (let i = Math.floor((center - half) / 2.24); i <= (center + half) / 2.24; i++) {
    const z = v + random() * 2.2
    const x = i * 2.24 + random() * 2.2
    const seed = Math.floor(random() * 0xffffff)
    const density = 0.23 + 0.62 * riverPollution(x, z) + 0.18 * Math.sin(x * 0.43 + z * 0.22)
    if (random() > density || Math.abs(x - riverX(z)) > riverHalfWidth(z) - 5.7) continue
    if (mats.some((m) => Math.abs(m.z - z) < 14 && lotDistance(m, x, z) < 1.4)) continue
    const a = Math.floor(x / size),
      b = Math.floor(z / size)
    const id = index(a, b)
    if (!cells.has(id)) cells.set(id, { x: (a + 0.5) * size, z: (b + 0.5) * size, pieces: [] })
    cells.get(id)!.pieces.push({ key: String(i + j * 256), x, z, seed, radius: 0.21 + (seed % 17) * 0.018 })
  }
}
export const riverCells = [...cells.values()]
export function* driftNear(x: number, z: number) {
  const reach = 4.5
  for (let i = Math.floor((x - reach) / size); i <= Math.floor((x + reach) / size); i++)
    for (let j = Math.floor((z - reach) / size); j <= Math.floor((z + reach) / size); j++) {
      const cell = cells.get(index(i, j))
      if (cell) yield* cell.pieces
    }
}

// Signed local offsets at 1/40 m precision fit in one network integer.
export function packDrift(x: number, z: number) {
  return (Math.round(x * 40) + 128) * 256 + Math.round(z * 40) + 128
}
export function unpackDrift(value: number) {
  return { x: ((value >> 8) - 128) / 40, z: ((value & 255) - 128) / 40 }
}
