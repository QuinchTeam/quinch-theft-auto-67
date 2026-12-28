import { ends } from "./galleries.js"
import { region } from "./plan.js"
import { plaza } from "./site.js"

export const terminalY = plaza + 0.17
export const terminalU = -259
export const terminalCenters = [-200, 200] as const
export const platformY = terminalY + 0.19

export function inTerminal(u: number, v: number) {
  return Math.abs(u - terminalU) <= 53.5 && Math.abs(Math.abs(v) - 200) <= 22
}

export const terminalStops = terminalCenters.map((centerV) => ({
  name: (centerV > 0 ? "North" : "South") + " Transport Terminal",
  floor: 1,
  u: terminalU,
  v: centerV,
}))

// Each pair of stands numbers its northern row first. Vehicles
// on either side open their right doors onto the same passenger island.
const destinations = [
  ["MALIBAY", "PITX", "AYALA", "BACLARAN", "LIBERTAD", "TAFT AVE", "ALABANG", "CUBAO"],
  ["AYALA", "PITX", "BACLARAN", "LIBERTAD", "MALIBAY", "TAFT AVE", "ALABANG", "CUBAO"],
]
export const terminalBays = terminalCenters.flatMap((centerV, index) =>
  destinations[index].map((route, i) => {
    const side = i < 4 ? 1 : -1
    return {
      number: i + 1,
      route,
      centerV,
      side,
      u: terminalU + ((i % 4) - 1.5) * 21,
      v: centerV + side * 8.2,
      angle: (side * Math.PI) / 2,
    }
  }),
)

export type TerminalBay = (typeof terminalBays)[number]
export const shelter = { inner: 4.2, outer: 42, half: 4.86, low: 4.58, high: 5.12, post: 3.67 }
export const roofY = platformY + shelter.high
export const queueRails = [1.34, 3.17, 5]
export const canopyPosts = [shelter.inner + 0.3, 21, shelter.outer - 0.3]

export function benchPlan(bay: TerminalBay) {
  const { u, centerV, side, number } = bay
  const x = u - side * 2.54
  const seed = number + (centerV > 0 ? 0 : 8)
  const seats = seed % 3 === 0 ? [-1.45, 0.77] : [seed % 2 ? -0.66 : 0.58]
  return { x, z: centerV + side * 1.94, seed, seats }
}

const terminal = region()
export const terminalSolids = terminal.solids
const { box } = terminal
const { inner, outer, half, low, high, post } = shelter

for (const v of terminalCenters) {
  box(terminalU, terminalY, v, 89, platformY - terminalY, 10.6)
  for (const end of ends) {
    const x = terminalU + (end * (inner + outer)) / 2
    const board = terminalU + end * (inner + 0.19)
    box(board, platformY + 3.04, v, 0.33, 1.38, 6.45)
    for (const s of ends) {
      // The two-sided route maps flank the central crossing. Keep the
      // middle of the platform open all the way between the kerbs.
      box(board, platformY, v + s * 2.318, 0.28, 2.75, 1.946)
      for (const offset of canopyPosts) {
        const climb = offset === outer - 0.3
        const column = box(terminalU + end * offset, platformY, v + s * post, 0.6, low, 0.66, 0, climb)
        if (climb) column.climbFace = end > 0 ? 1 : 3
      }
      // The roof is continuous except for the central daylight gap.
      // Only the strip above an exposed outer post offers a handhold.
      const panel = box(x, platformY + low, v + s * post, outer - inner, high - low, 0.66, 0, true)
      panel.climbFace = end > 0 ? 1 : 3
      const rim = half - post - 0.33
      box(x, platformY + low, v + s * (half - rim / 2), outer - inner, high - low, rim)
    }
    box(x, platformY + low, v, outer - inner, high - low, 2 * post - 0.66)
  }
}

for (const bay of terminalBays) {
  const { u, centerV, side } = bay
  const { x, z, seats } = benchPlan(bay)
  box(x, platformY, z, 4.61, 1.02, 0.76)
  box(x, platformY + 0.12, z - side * 0.474, 4.74, 2.43, 0.108)
  for (const seat of seats) box(x + seat, platformY, z + side * 0.292, 0.559, 1.456, 0.887)
  for (const offset of queueRails)
    box(u + side * offset, platformY, centerV + side * 2.635, 0.123, 1.052, 2.291)
  box(u, platformY + 3.22, centerV + side * 4.31, 8.18, 1.088, 0.23)
}
