import { headroom, intersectsStructure, nearbyStructures } from "./passages.js"
import { surfaceOf, type Solid } from "./baguio/city.js"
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
// Keep one identity per registered wall for corner turns. Only exterior shells
// and annotated ledges have grips, even in a cell full of columns and furniture.
const publicWalls = new WeakMap<Solid, Block>()
function publicWall(s: Solid) {
  let block = publicWalls.get(s)
  if (!block) {
    block = { ...deckBlock(s), solid: s }
    publicWalls.set(s, block)
  }
  return block
}
const landings = buildings.map((b) => {
  const d = backDeck(b)
  return d && deckBlock(d)
})

export function* nearbyBlocks(x: number, z: number, y: number) {
  for (const s of nearbyStructures(x, z)) {
    if (s.climb && y >= (s.climbBase ?? s.bottom) - 0.39 && lotDistance(s, x, z) < 2.5)
      yield publicWall(s)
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

export function exposed(block: Block, side: number) {
  const only = block.solid?.climbFace
  return only === undefined || side === only
}

// A full building supports the climber at its edge. For a thin facade or
// an open-deck pier, clear the railing and land on the slab behind it.
const deckInset = 1.28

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
  const depth = face.side % 2 ? block.rect.width : block.rect.depth
  const inside = block.solid?.climbFace === undefined ? Math.min(block.solid ? 0.68 : 0.61, depth * 0.5) : deckInset
  const inset = Math.min(inside, half * 0.5)
  const end = atWall({ face, u: Math.max(inset - half, Math.min(half - inset, u)) }, -inside)
  const b = block.house
  const y =
    b && !block.upper
      ? b.y + roofHeight(b, end.x, end.z)
      : block.solid
        ? surfaceOf(block.solid, end.x, end.z)
        : block.level
  return { ...end, y }
}

// A ledge narrower than one safe landing, or a short overhang, has to
// continue onto the next wall. Larger terraces are separate walks and grabs.
function tier(grip: Grip, up: boolean) {
  const from = grip.face
  const s = from.block.solid!
  const seam = up ? s.y : (s.climbBase ?? s.bottom)
  if (!Number.isFinite(seam) || (up && (s.ridge || s.slope))) return
  const start = atWall(grip)
  let best: Grip | undefined
  let score = Infinity
  for (const next of nearbyStructures(start.x, start.z)) {
    if (!next.climb || next === s) continue
    const joint = up ? (next.climbBase ?? next.bottom) : next.y
    if (Math.abs(joint - seam) > 0.04 || (up ? next.y <= seam : next.bottom >= seam)) continue
    const block = publicWall(next)
    for (let side = 0; side < 4; side++) {
      if (!exposed(block, side)) continue
      const face = wall(block, side)
      const parallel = face.dx * from.dx + face.dz * from.dz
      if (parallel < 0.65) continue
      const { u, gap } = relative(face, start)
      const inset = (up ? 1 : -1) * (gap - holdDistance)
      if (inset > 0.96 || inset < -1.35 || Math.abs(u) > face.half + holdDistance) continue
      const cost = Math.abs(inset) + (1 - parallel) * 2
      if (cost >= score) continue
      const p = atWall({ face, u })
      // A rounded shaft is a union of rectangles. Its buried faces must
      // never become handholds at a join, even where two corner chords meet.
      const h = seam + (up ? 0.1 : -0.1)
      if (intersectsStructure(p.x, p.z, h, h, 0.24)) continue
      best = { face, u }
      score = cost
    }
  }
  return best
}

export function adjoiningStorey(grip: Grip, up: boolean): Grip | undefined {
  const { block, side } = grip.face
  if (block.solid) return tier(grip, up)
  const next = up ? block.upper : block.house && houses[block.house.id]
  if (!next || next === block) return
  const face = wall(next, side)
  const { u, gap } = relative(face, atWall(grip))
  if (Math.abs(gap - holdDistance) < 0.001 && Math.abs(u) <= face.half + holdDistance) return { face, u }
}

// Ease out around canopy edges both when climbing up and when moving across.
export function reachAt(grip: Grip, feet: number, top: number) {
  const { face, u } = grip
  const { block, side } = face
  const b = block.house
  if (block.solid) {
    const base = block.solid.climbBase ?? block.solid.bottom
    const out = smooth(top - headroom - 1.35, top - headroom - 0.1, feet)
    const back = Number.isFinite(base) ? 1 - smooth(base, base + 1.35, feet) : 0
    function projection(t: number, up: boolean) {
      const next = t && adjoiningStorey(grip, up)
      return next ? (relative(face, atWall(next)).gap - holdDistance) * t : 0
    }
    return holdDistance + Math.max(0, projection(out, true), projection(back, false))
  }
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
  // Suspended roofs share x/z with the lobby. Match the actual floor under
  // the player's feet, never the highest roof or the ground below it.
  for (const s of nearbyStructures(x, z)) {
    const range = s.climbFace === undefined ? radius : deckInset + radius
    if (s.climb && lotDistance(s, x, z) <= range && Math.abs(surfaceOf(s, x, z) - feet) < 0.015)
      yield publicWall(s)
  }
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
  let best: Target | undefined
  for (const block of roofEdges(x, z, feet)) {
    for (let side = 0; side < 4; side++) {
      if (!exposed(block, side)) continue
      const face = wall(block, side)
      const { u, gap } = relative(face, { x, z })
      const ladder = block.solid === lookDeck
      const depth = block.solid?.climbFace === undefined ? 0.85 : deckInset + radius
      if (gap < -(ladder ? ladderLanding.depth : depth) || gap > radius) continue
      if (Math.abs(u) > (ladder ? ladderLanding.width / 2 : face.half + radius)) continue
      const score = -gap + 0.4 * Math.cos(yaw - face.yaw)
      if (best && best.score <= score) continue
      const grip = { face, u }
      if (adjoiningStorey(grip, true)) continue
      const edge = atWall(grip)
      const y = ledge(grip).y
      const low = y - hangDepth
      if (footing(edge.x, edge.z, undefined, y) >= low - 0.08) continue
      if (intersectsStructure(edge.x, edge.z, low, low + headroom, 0.24)) continue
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
    if (block.solid && lotDistance(block.rect, x, z) <= 0 && feet >= surfaceOf(block.solid, x, z) - 0.015)
      continue
    for (let side = 0; side < 4; side++) {
      if (!exposed(block, side)) continue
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
        const px = x + (edge.x - x) * t
        const pz = z + (edge.z - z) * t
        if (
          roofLevel(px, pz, 0.01) > feet + 0.04 ||
          intersectsStructure(px, pz, feet + 0.39, feet + headroom, 0.01)
        ) {
          clear = false
          break
        }
      }
      if (clear && block.solid) {
        const p = atWall(grip)
        clear = roofLevel(p.x, p.z) <= feet + 0.04 &&
          !intersectsStructure(p.x, p.z, feet + 0.39, feet + headroom, 0.24)
      }
      if (clear) best = { grip, y: end.y, score, hang: false }
    }
  }
  if (airborne) return best
  if (best && Math.cos(yaw - best.grip.face.yaw) > 0) return best
  return edgeTarget(x, z, feet, yaw) ?? best
}
