import { bowlLedges, nearbyStructures, structures } from "./passages.js"
import { citySolids, surfaceOf, type Solid } from "./baguio/city.js"
import { ladderLanding, lookDeck } from "./smokey/sites.js"
import { backDeck, decks, footing, radius, roofLevel, type Deck } from "./surfaces.js"
import { buildings, smooth, type Building } from "./terrain.js"
import {
  gallery,
  lotDistance,
  nearbyLots,
  roofHeight,
  upperFloor,
  worldPoint,
  type Rectangle,
} from "./village.js"
import type { Site } from "./streets.js"

export const holdDistance = 0.46
const grabReach = 0.86
export type Block = {
  rect: Rectangle
  level: number
  solid?: Solid
  house?: Building
  upper?: Block
}

function houseBlock(b: Building): Block {
  const base: Block = { rect: b, level: b.y + b.eaves, house: b }
  if (b.terrace) {
    const upper = upperFloor(b)
    const rect = { ...upper, ...worldPoint(b, upper.x, upper.z), cos: b.cos, sin: b.sin }
    base.upper = { rect, level: base.level, house: b }
    base.level -= b.floor
  }
  return base
}

const deckBlock = (d: Deck): Block => ({ rect: d, level: d.y })
const houses = buildings.map(houseBlock)
const piers = decks.map(deckBlock)
const publicWalls = new Map<Solid, Block>(
  [...(structures as Solid[]), ...citySolids, ...bowlLedges, lookDeck]
    .filter((s) => s.climb || (s.bottom === -Infinity && Math.min(s.width, s.depth) > 0.5))
    .map((s) => [s, { ...deckBlock(s), solid: s }]),
)
const landings = buildings.map((b) => {
  const d = backDeck(b)
  return d && deckBlock(d)
})

export function* nearbyBlocks(x: number, z: number, y: number) {
  for (const s of nearbyStructures(x, z)) {
    const block = publicWalls.get(s)
    if (block && lotDistance(s, x, z) < 2.5) yield block
  }
  for (const pier of piers) if (lotDistance(pier.rect, x, z) < 2.5) yield pier
  for (const lot of nearbyLots(x, z)) {
    const landing = landings[lot.id]
    if (landing && lotDistance(landing.rect, x, z) < 2.5) yield landing
    if (lotDistance(lot, x, z) > 2.5) continue
    const house = houses[lot.id]
    yield house.upper && y >= house.level - 0.001 ? house.upper : house
  }
}

// Walls run clockwise from the street door. The tangent is the climber's right,
// so up/down stays vertical regardless of camera orbit or building rotation.
export function wall(block: Block, side: number) {
  side = (side + 4) % 4
  const { rect } = block
  const sign = side < 2 ? 1 : -1
  const dx = sign * (side % 2 ? -rect.sin : rect.cos)
  const dz = sign * (side % 2 ? rect.cos : rect.sin)
  const depth = (side % 2 ? rect.width : rect.depth) / 2
  return {
    block,
    side,
    dx,
    dz,
    yaw: Math.atan2(-dz, dx),
    x: rect.x + dz * depth,
    z: rect.z - dx * depth,
    half: (side % 2 ? rect.depth : rect.width) / 2,
  }
}
export type Wall = ReturnType<typeof wall>
export type Grip = { face: Wall; u: number }

export function relative(face: Wall, p: Site) {
  const x = p.x - face.x,
    z = p.z - face.z
  return { u: x * face.dx + z * face.dz, gap: x * face.dz - z * face.dx }
}

export function atWall({ face, u }: Grip, gap = holdDistance) {
  return { x: face.x + face.dx * u + face.dz * gap, z: face.z + face.dz * u - face.dx * gap }
}

export function ledge({ face, u }: Grip) {
  const { block, half } = face
  const inside = Math.min(0.61, half * 0.5)
  const end = atWall({ face, u: Math.max(inside - half, Math.min(half - inside, u)) }, -inside)
  const b = block.house
  const y =
    b && !block.upper
      ? b.y + roofHeight(b, end.x, end.z)
      : block.solid
        ? surfaceOf(block.solid, end.x, end.z)
        : block.level
  return { ...end, y }
}

// At a flush upper storey the same handhold continues across the floor seam.
export function adjoiningStorey(grip: Grip, up: boolean): Grip | undefined {
  const { block, side } = grip.face
  const next = up ? block.upper : block.house && houses[block.house.id]
  if (!next || next === block) return
  const face = wall(next, side)
  const { u, gap } = relative(face, atWall(grip))
  if (Math.abs(gap - holdDistance) < 0.001 && Math.abs(u) <= face.half + holdDistance) return { face, u }
}

// Ease out around canopy edges both when climbing up and when moving across.
export function reachAt({ face, u }: Grip, feet: number, top: number) {
  const { block, side } = face
  const b = block.house
  if (!b) return holdDistance
  let reach = holdDistance
  function around(bottom: number, high: number, depth: number, edge: number) {
    const out = smooth(bottom - 3.22, bottom - 1.97, feet)
    const back = smooth(high + 0.08, high + 1.2, feet)
    const across = 1 - smooth(0.04, 1.35, edge)
    // Inside turns start one handhold before the building's corner.
    const corner = 1 - smooth(face.half - holdDistance - 1.36, face.half - holdDistance, Math.abs(u))
    reach = Math.max(reach, holdDistance + depth * out * (1 - back) * across * corner)
  }
  if (side === 0 && block.rect === b) {
    if (b.kind !== "home" && b.kind !== "chapel")
      around(b.y + 2.24, b.y + 2.92, 1.19, Math.abs(u - b.width * 0.16) - Math.min(4.7, b.width * 0.58) / 2)
    if (b.kind === "home" && b.storeys === 1 && !b.river)
      around(b.y + 2.98, b.y + 3.46, 1.41, Math.abs(u) - 2.1)
    for (let i = 1; i < b.storeys; i++) {
      const balcony = gallery(b, i)
      if (!balcony) continue
      const y = b.y + 0.32 + b.floor * i
      around(y - 0.27, y + 1.08, balcony.depth + 0.05, Math.abs(u - balcony.center) - balcony.span / 2)
    }
  }
  if (b.rise && !block.upper) around(top - 0.51, top, b.river ? 0.42 : 0.52, Math.abs(u) - face.half)
  return reach
}

type Target = { grip: Grip; y: number; score: number; hang: boolean }
export const hangDepth = 1.42

function* roofEdges(x: number, z: number, feet: number) {
  // The lookout has ladders on all four faces. Its exposed roof needs a
  // return grip, while the district's reinforced fence stays out of reach.
  if (lotDistance(lookDeck, x, z) <= radius && Math.abs(lookDeck.y - feet) < 0.015)
    yield publicWalls.get(lookDeck)!
  for (const lot of nearbyLots(x, z)) {
    const house = houses[lot.id]
    const block = house.upper && feet >= house.upper.level - 0.01 ? house.upper : house
    if (
      lotDistance(block.rect, x, z) <= radius &&
      Math.abs(buildings[lot.id].y + roofHeight(lot, x, z) - feet) <= 0.015
    )
      yield block
  }
}

// Step over a roof edge only if there is room to hang below it. Joined walls
// and the flush side of an upper floor must never become a way inside a house.
function edgeTarget(x: number, z: number, feet: number, yaw: number) {
  if (Math.abs(roofLevel(x, z) - feet) > 0.015) return
  let best: Target | undefined
  for (const block of roofEdges(x, z, feet)) {
    for (let side = 0; side < 4; side++) {
      const face = wall(block, side)
      const { u, gap } = relative(face, { x, z })
      const ladder = block.solid === lookDeck
      if (gap < -(ladder ? ladderLanding.depth : 0.85)) continue
      if (Math.abs(u) > (ladder ? ladderLanding.width / 2 : face.half + radius)) continue
      const score = -gap + 0.4 * Math.cos(yaw - face.yaw)
      if (best && best.score <= score) continue
      const grip = { face, u }
      if (adjoiningStorey(grip, true)) continue
      const edge = atWall(grip)
      const y = ledge(grip).y
      if (footing(edge.x, edge.z) >= y - hangDepth - 0.08) continue
      best = { grip, y, score, hang: true }
    }
  }
  return best
}

export function climbTarget(x: number, z: number, feet: number, yaw: number, airborne = false) {
  let best: Target | undefined
  for (const block of nearbyBlocks(x, z, feet)) {
    if (!airborne && block.house && feet >= block.level - 0.01 && lotDistance(block.rect, x, z) <= radius)
      continue
    for (let side = 0; side < 4; side++) {
      const face = wall(block, side)
      const { u, gap } = relative(face, { x, z })
      const extra = Math.max(0, Math.abs(u) - face.half)
      if (block.solid === lookDeck && Math.abs(u) > ladderLanding.width / 2) continue
      if (gap < -0.03 || extra > holdDistance || gap > 2.2) continue
      const score = Math.hypot(gap, extra) - 0.56 * Math.cos(yaw - face.yaw)
      if (best && best.score <= score) continue
      const grip = { face, u }
      const end = ledge(grip)
      // Measure reach from the handhold, including the outer edge of a balcony.
      if (end.y <= feet + 0.02 || gap > reachAt(grip, feet, end.y) + grabReach) continue
      // A wall behind a different building is never within reach.
      const edge = atWall(grip, 0.04)
      let clear = true
      for (const t of [0.25, 0.5, 0.75, 1]) {
        if (roofLevel(x + (edge.x - x) * t, z + (edge.z - z) * t, 0.01) > feet + 0.04) clear = false
      }
      if (clear) best = { grip, y: end.y, score, hang: false }
    }
  }
  return best ?? (airborne ? undefined : edgeTarget(x, z, feet, yaw))
}
