import { ends } from "./galleries.js"
import { region } from "./plan.js"
import { rink } from "./retail.js"
import { levelY } from "./site.js"

export const third = levelY(3)
export const iceY = third + 0.052
export const net = { line: rink.d / 2 - 4, half: 0.93, h: 1.22, depth: 1.19 }
export const cube = { half: 3.22, bottom: third + 4.37, h: 2.65 }
export const stand = { front: 107.2, rows: 5, tread: 1.72, rise: 0.32, aisle: 2.38, landing: 2.44 }
export const landingX = stand.front + stand.rows * stand.tread
export const landingY = third + stand.rows * stand.rise
export const diningPods = [-13.61, -5.39]
export const diningRows = [11.23, 22.96, 37.08]
export const rental = { u: 113.8, v: 35.66, w: 12.63, d: 4.23 }
export const lockerX = 124.94
export const bowl: { v: number; span: number }[] = []
export const glassBoards: { u: number; v: number; length: number; height: number; side: boolean }[] = []
const { box, solids } = region()
export const rinkSolids = solids

// retail.ts owns the ice, kick plates and the existing four gate openings.
// The upper safety glass is one thin sheet per uninterrupted run.
function glass(u: number, v: number, length: number, height: number, side: boolean) {
  glassBoards.push({ u, v, length, height, side })
  box(u, third + 1.08, v, side ? 0.09 : length, height, side ? length : 0.09)
}

export function rowPlan(v: number, span: number, row: number) {
  const x = stand.front + stand.tread * row
  const h = stand.rise * (row + 1)
  const wing = (span - stand.aisle) / 2
  const seat = x + stand.tread - 0.33
  const halves = ends.map((s) => v + (s * (stand.aisle + wing)) / 2)
  return { x, h, seat, halves, wing }
}

box(rink.u, cube.bottom, 0, 2 * cube.half, cube.h, 2 * cube.half)
for (const s of ends) {
  const u = rink.u + s * (rink.w / 2 + 0.2)
  const edge = rink.gate + rink.opening / 2
  glass(u, 0, 2 * rink.gate - rink.opening, 1.53, true)
  for (const end of ends) glass(u, (end * (rink.d / 2 + edge)) / 2, rink.d / 2 - edge, 1.53, true)
  glass(rink.u, s * (rink.d / 2 + 0.16), rink.w + 0.4, 2.17, false)
  box(rink.u, iceY, s * (net.line + net.depth / 2), net.half * 2 + 0.1, net.h + 0.05, net.depth + 0.1)

  // Four separate bleacher blocks keep the gate lanes and centre axis
  // open. Two short stair treads per row lead to a full rear viewing deck.
  for (const [centre, span] of [
    [8.5, 9.32],
    [26.07, 10.57],
  ]) {
    const v = centre * s,
      { tread, rows, rise, aisle, landing } = stand
    bowl.push({ v, span })
    for (let row = 0; row < rows; row++) {
      const { x, h, wing, halves, seat } = rowPlan(v, span, row)
      for (const z of halves) {
        box(x + tread / 2, third, z, tread, h, wing)
        box(seat, third + h, z, 0.58, 0.83, wing - 0.27)
      }
      box(x + tread / 4, third, v, tread / 2, h - rise / 2, aisle)
      box(x + (3 * tread) / 4, third, v, tread / 2, h, aisle)
      for (const edge of ends)
        box(x + tread / 2, third + h, v + edge * (span / 2 - 0.052), tread, 1.04, 0.105)
    }
    box(landingX + landing / 2, third, v, landing, landingY - third, span)
    box(landingX + landing - 0.06, landingY, v, 0.12, 1.07, span)
    for (const edge of ends)
      box(landingX + landing / 2, landingY, v + edge * (span / 2 - 0.052), landing, 1.04, 0.105)
    box(lockerX, third, v, 0.78, 2.28, span - 0.5)
    box(lockerX, third + 2.28, v, 0.78, 0.86, 4.37)
    box(lockerX - 2.76, third, v, 0.61, 0.52, span - 2.14)
  }

  // Open staff access from both ends, with the boot rack at the back.
  const { u: x, v, w, d } = rental
  box(x, third, s * (v + d / 2 - 0.48), w, 1.12, 0.96)
  box(x, third, s * (v - d / 2 + 0.39), w, 3.42, 0.78)
  box(x, third + 3.42, s * v, w + 0.38, 1.31, d + 0.32)
  for (const edge of ends) box(x + edge * (w / 2 - 0.14), third, s * (v + 1.12), 0.21, 3.42, 0.21)

  // These islands sit between the two lines of kiosks. Leave the doorway
  // axes at 16, 30 and 44 and the long hall at u=0 empty on both sides.
  for (const row of diningRows) {
    for (const x of diningPods) {
      box(x, third, s * row, 1.13, 0.83, 3.88)
      for (const side of ends) box(x + side * 1.01, third, s * row, 0.64, 1.04, 3.54)
    }
    box(3.37, third, s * row, 1.22, row === diningRows[0] ? 0.75 : 1.26, row === diningRows[0] ? 1.22 : 2.14)
  }
}
