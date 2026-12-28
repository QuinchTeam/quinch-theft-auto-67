import type { Solid } from "../baguio/city.js"
import { plot, worldPoint } from "../plots.js"
import { baySolids } from "./bay.js"
import { manilaLots, manilaTrees } from "./blocks.js"
import { branchAt } from "./chains.js"
import { door, furnish, lobby, stack, stackFootprint, wall } from "./interiors.js"
import { residence, residenceSolids } from "./residences.js"
import { streetProps } from "./street.js"
import { barriers, columns, retainingWalls, roadSignSolids, spans, stationFixtures } from "./transit.js"

export { isManilaDeck, manilaDeck } from "./transit.js"

// All the layered floors are thin slabs. Only foundations, walls, furniture
// and columns belong to roofLevel. A commuter below an arcade stays below it.
export const manilaSolids: Solid[] = [
  ...baySolids,
  ...spans,
  ...barriers,
  ...columns,
  ...retainingWalls,
  ...stationFixtures,
  ...roadSignSolids,
]
for (const lot of manilaLots) {
  const residential = lot.use === "condo"
  if (residential) residenceSolids(lot, manilaSolids)
  const b = residential ? residence(lot).hall : lot
  function part(
    x: number,
    z: number,
    w: number,
    d: number,
    top: number,
    bottom = -Infinity,
    angle = 0,
    climb = false,
  ) {
    const p = worldPoint(b, x, z)
    const solid: Solid = { ...plot(p.x, p.z, w, d, b.angle + angle), y: b.y + top, bottom: b.y + bottom, climb }
    manilaSolids.push(solid)
    return solid
  }
  const w = b.width,
    d = b.depth
  if (!residential) {
    part(0, 0, w, d, b.podium, b.open ? lobby : -Infinity, 0, true).climbBase = b.y
    for (const shaft of stack(b))
      for (const p of stackFootprint(b, shaft)) part(p.x, p.z, p.w, p.d, p.end, p.start, p.angle, true)
  }
  if (!b.open) continue
  if (residential) part(0, -d / 2 + wall / 2, door(b), wall, lobby, 2.7)
  if (branchAt(b)) part(0, -d / 2 + wall / 2, door(b), wall, lobby, 2.65)
  for (const side of [-1, 1]) {
    part(side * (w - wall) * 0.5, 0, wall, d, lobby)
    for (const face of [-1, 1]) {
      if (face === 1 && !b.through) continue
      part(side * (w + door(b)) * 0.25, face * (d - wall) * 0.5, (w - door(b)) * 0.5, wall, lobby)
    }
  }
  if (!b.through) part(0, (d - wall) * 0.5, w, wall, lobby)
  for (const f of furnish(b)) part(f.x, f.z, f.width, f.depth, f.height)
}
for (const p of streetProps) {
  const raised = p.y > 9
  if (p.kind === "canteen") {
    // The open counter is only waist-high. A shot can pass above it.
    const piece = (offset: number, w: number, d: number, base: number, h: number) => {
      const { x, z } = worldPoint(p, 0, offset)
      const solid: Solid = { ...plot(x, z, w, d, p.angle), bottom: p.y + base, y: p.y + base + h }
      manilaSolids.push(solid)
      return solid
    }
    piece(-1.21, p.width, 1.26, 0, 1.08)
    piece(1.85, p.width, 0.58, 0, p.height)
    for (const s of [-1, 1]) {
      const { x, z } = worldPoint(p, s * 3.61, 0)
      manilaSolids.push({ ...plot(x, z, 0.29, p.depth, p.angle), bottom: p.y, y: p.y + p.height })
    }
    const roof = piece(0, p.width, p.depth, 3.37, 1.33)
    roof.climb = true
    roof.climbBase = p.y
    continue
  }
  if (p.kind === "dining" && p.id % 2 === 0) {
    manilaSolids.push({ ...plot(p.x, p.z, 0.08, 0.08), y: p.y + 2.67, bottom: p.y })
    manilaSolids.push({ ...plot(p.x, p.z, 2.86, 2.86), y: p.y + 2.67, bottom: p.y + 2.29 })
  }
  manilaSolids.push({
    ...plot(p.x, p.z, p.width, p.depth, p.angle),
    y: p.y + p.height,
    bottom: raised ? p.y : -Infinity,
  })
  if (p.kind === "stall" || p.kind === "cart")
    manilaSolids.push({
      ...plot(p.x, p.z, p.width + 0.32, p.depth + 0.32, p.angle),
      y: p.y + 2.78,
      bottom: p.y + 2.55,
      climb: p.kind === "stall",
      climbBase: p.y,
    })
}
for (const t of manilaTrees)
  manilaSolids.push({ ...plot(t.x, t.z, 0.92, 0.92), y: t.y + 7.9, bottom: -Infinity })
