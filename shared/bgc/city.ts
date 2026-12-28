import { plot, worldPoint, type Rectangle } from "../plots.js"
import { elevation } from "../terrain.js"
import type { Solid } from "../baguio/city.js"
import {
  buildingsBGC,
  lift,
  meridian,
  portal,
  rooftopPortal,
  skyDeck,
  skyStage,
  type BuildingBGC,
} from "./blocks.js"
import { doorWidth, lobbyHeight, plans } from "./interiors.js"
import { cityY } from "./roads.js"
import { estateSolids } from "./estates.js"
import { condominium, grandSolids, grandTower } from "./condo.js"
import { fordMarkers, highwayRails, motorwaySigns, ridgeBoards, streetItems } from "./streetscape.js"

export const metroSolids: Solid[] = [...estateSolids]
function solid(r: Rectangle, y: number, bottom = -Infinity, climb = false): Solid {
  const s = { ...r, y, bottom, climb }
  metroSolids.push(s)
  return s
}
function wall(x: number, z: number, w: number, d: number, h: number, base = cityY) {
  return solid(plot(x, z, w, d), base + h, base === cityY ? -Infinity : base)
}

export type Tier = { x: number; z: number; w: number; d: number; start: number; end: number }
export const stacks = new Map<BuildingBGC, Tier[]>()

function tower(b: BuildingBGC) {
  const parts: Tier[] = []
  const add = (x: number, z: number, w: number, d: number, start: number, end: number) => {
    const p = worldPoint(b, x, z)
    solid(plot(p.x, p.z, w, d, b.angle), cityY + end, cityY + start, true)
    parts.push({ x, z, w, d, start, end })
  }
  const w = b.width,
    d = b.depth,
    low = b.podium,
    top = b.height
  if (top === low) return parts
  if (b === condominium) {
    add(grandTower.x, grandTower.z, grandTower.w, grandTower.d, low, top)
  } else if (b === meridian) {
    add(0, 0, 58, 48, low, top - 1)
    add(0, 0, 60, 50, top - 1, top)
  } else if (
    b.form === "steps" ||
    b.form === "terrace" ||
    b.form === "grove" ||
    b.form === "spire" ||
    b.form === "sail"
  ) {
    const count = b.form === "sail" ? 6 : b.form === "spire" ? 4 : 3
    for (let j = 0; j < count; j++) {
      const f = j / count
      const shift = b.form === "sail" ? -0.2 * f : 0
      const scale = 0.89 - (b.form === "sail" ? 0.47 : 0.38) * f
      add(
        w * shift,
        0,
        w * scale,
        d * (b.form === "sail" ? 0.8 : scale),
        low + f * (top - low),
        low + ((j + 1) * (top - low)) / count,
      )
    }
  } else if (b.form === "portal") {
    for (const s of [-1, 1]) add(s * w * 0.322, 0, w * 0.245, d * 0.82, low, top - 8)
    add(0, 0, w * 0.89, d * 0.82, top - 8, top)
  } else {
    add(0, 0, w * 0.78, d * 0.76, low, top)
  }
  return parts
}
export const liftShaft = plot(lift.x, lift.z, 7.8, 6.2)
for (const b of buildingsBGC) {
  stacks.set(b, tower(b))
  if (b === condominium) {
    metroSolids.push(...grandSolids)
    continue
  }
  if (!b.open) {
    solid(b, cityY + b.podium, -Infinity, true)
    continue
  }
  function part(x: number, z: number, w: number, d: number, h: number) {
    const p = worldPoint(b, x, z)
    solid(plot(p.x, p.z, w, d, b.angle), cityY + h)
  }
  const w = b.width,
    d = b.depth
  solid(b, cityY + b.podium, cityY + lobbyHeight, true).climbBase = cityY
  part(0, d / 2 - 0.25, w, 0.5, lobbyHeight)
  for (const s of [-1, 1]) {
    part(s * (w / 2 - 0.25), 0, 0.5, d, lobbyHeight)
    part((s * (w + doorWidth)) / 4, -d / 2 + 0.25, (w - doorWidth) / 2, 0.5, lobbyHeight)
  }
  for (const item of plans.get(b)!) part(item.x, item.z, item.width, item.depth, item.top)
  if (b === meridian) solid(liftShaft, skyDeck.y + 5.2)
}
export const roofBoxes = [
  [0, 24.8, 60, 0.35, 1.48],
  [0, -24.8, 60, 0.35, 1.48],
  [-29.8, 0, 0.35, 50, 1.48],
  [29.8, 0, 0.35, 50, 1.48],
  [-19, 12, 12, 3.6, 1],
  [-19, 7, 9, 1.2, 1.1],
  [13, 12, 9, 1.2, 1.1],
  [13, 8, 12, 3.6, 1],
  [-22, -20, 1.2, 1.2, 1.55],
  [-22, -1, 3.2, 3.2, 1.2],
  [-5, -17, 3.4, 3.4, 1.2],
] as const
for (const [x, z, w, d, h] of roofBoxes) wall(meridian.x + x, meridian.z + z, w, d, h, skyDeck.y)
wall(portal.x, portal.z, 1.5, 7.8, 7.3)
wall(rooftopPortal.x, rooftopPortal.z, 7.8, 1.5, 7.3, skyDeck.y)
wall(skyStage.x, skyStage.z, 4.4, 1.16, 1.42, skyDeck.y)
for (const f of streetItems) {
  solid(f, cityY + f.top)
  if (f.kind === "grove") wall(f.x, f.z, 1, 1, 8)
}
for (const r of highwayRails) solid(r, elevation(r.x, r.z) + 1.08)
for (const p of fordMarkers) wall(p.x, p.z, 0.24, 0.24, 1.85, elevation(p.x, p.z))
for (const p of motorwaySigns) wall(p.x, p.z, 0.38, 0.38, 10.1, elevation(p.x, p.z))
for (const p of ridgeBoards) wall(p.x, p.z, 0.4, 0.4, 4.25, elevation(p.x, p.z))
export const plazaArt = [
  [764, 1045, 10, 10, 9],
  [636, 1375, 6, 6, 9],
  [764, 1595, 9, 6, 12],
  [1460, 935, 14, 12, 5],
  [1316, 1485, 15, 3, 4],
  [1460, 1324.6, 5, 5, 8],
  [1596, 1315.4, 6, 5, 8],
  [507, 1291, 13, 2, 3],
  [507, 1239, 13, 2, 3],
] as const
for (const [x, z, w, d, h] of plazaArt) wall(x, z, w, d, h)
