import { afloat } from "../shared/baguio/water.js"
import {
  adjoiningStorey,
  atWall,
  exposed,
  holdDistance,
  ledge,
  nearbyBlocks,
  reachAt,
  relative,
  wall,
  type Grip,
} from "../shared/climbing.js"
import { footing, radius, roofLevel, wallHeight } from "../shared/surfaces.js"
import { ceiling, headroom, nearbyStructures } from "../shared/passages.js"
import { surfaceOf } from "../shared/baguio/city.js"
import { elevation, smooth } from "../shared/terrain.js"
import { lotDistance, nearbyLots } from "../shared/village.js"
import { blockedByTerrain, canStep, type Point } from "../shared/world.js"

const speed = 3.9
const mantle = 1.35
const epsilon = 0.00001

export type Climb = {
  grip: Grip
  height: number
  pull: number
  rail?: number
}

// Trace the outside of the joined footprints. A protruding neighbor makes an
// inside turn before the end of this wall. A flush neighbor continues straight.
function across(grip: Grip, height: number, distance: number): Grip {
  const sign = Math.sign(distance)
  let left = Math.abs(distance)
  for (let turn = 0; left > epsilon && turn < 4; turn++) {
    const { face, u } = grip
    const start = atWall(grip)
    const allowance = face.block.solid?.climbFace === undefined ? holdDistance : 0
    const toCorner = Math.max(0, face.half + allowance - sign * u)
    let travel = Math.min(left, toCorner)
    let next: Grip | undefined
    for (const block of nearbyBlocks(start.x, start.z, height)) {
      if (block === face.block) continue
      for (let side = 0; side < 4; side++) {
        if (!exposed(block, side)) continue
        const other = wall(block, side)
        const { gap, u: along } = relative(other, start)
        const forward = face.dx * other.dx + face.dz * other.dz
        const toward = sign * (face.dz * other.dx - face.dx * other.dz)
        const flush = forward > 1 - epsilon && Math.abs(gap - holdDistance) < epsilon
        if (!flush && (toward < epsilon || gap < holdDistance - epsilon)) continue
        const hit = flush ? toCorner : Math.max(0, (gap - holdDistance) / toward)
        if (hit > travel + epsilon) continue
        const contact = { face: other, u: along + sign * hit * forward }
        const limit = other.half + holdDistance
        if (Math.abs(contact.u) > limit + epsilon || (flush && contact.u * sign > limit - epsilon)) continue
        if (ledge(contact).y < height - epsilon) continue
        travel = hit
        next = contact
      }
    }
    left -= travel
    if (next) grip = next
    else if (left > epsilon) {
      const around = wall(face.block, face.side + sign)
      if (!exposed(face.block, around.side)) return { face, u: sign * face.half }
      grip = { face: around, u: -sign * (around.half + holdDistance) }
    } else grip = { face, u: u + sign * travel }
  }
  return grip
}

function position(grip: Grip, y: number, top: number) {
  // Project outward around balconies, leaving room for the opposite wall in an eskinita.
  const desired = reachAt(grip, y, top)
  const blocked = (d: number) => {
    const p = atWall(grip, d)
    return roofLevel(p.x, p.z) > y + 0.04
  }
  if (!blocked(desired)) return atWall(grip, desired)
  let clear = radius + 0.001,
    limit = desired
  for (let i = 0; i < 8; i++) {
    const d = (clear + limit) / 2
    if (blocked(d)) limit = d
    else clear = d
  }
  return atWall(grip, clear)
}

function obstacle(p: Point, y: number) {
  const above = y - elevation(p.x, p.z)
  return (
    y + headroom > ceiling(p.x, p.z, y) ||
    blockedByTerrain(p.x, p.z, Math.max(0, above)) ||
    nearbyLots(p.x, p.z).some((b) => {
      const h = wallHeight(b, p.x, p.z)
      return h && h > above
    })
  )
}

// A parapet is a real obstacle. Raise the feet on the outside first, then
// traverse it and lower onto a clear, supported patch inside the rail.
function parapet(grip: Grip) {
  if (!grip.face.block.solid) return 0
  const end = ledge(grip)
  if (!canStep(end.x, end.z, end.y) || Math.abs(footing(end.x, end.z, undefined, end.y) - end.y) > 0.39)
    return Infinity
  const edge = atWall(grip, 0)
  const lip = grip.face.block.solid.climbFace === undefined
    ? edge
    : { x: (edge.x + end.x) / 2, z: (edge.z + end.z) / 2 }
  let high = 0
  for (const s of nearbyStructures(end.x, end.z)) {
    if (s.bottom > end.y + headroom || s === grip.face.block.solid) continue
    if (lotDistance(s, edge.x, edge.z) > 0.42 && lotDistance(s, lip.x, lip.z) > 0.42) continue
    const h = surfaceOf(s, edge.x, edge.z) - end.y
    if (h > 0.04) high = Math.max(high, h)
  }
  if (high > 1.56) return Infinity
  return high
}

// Integrate only input distance, including the final pull over the edge.
// Releasing every key holds the same handhold, even part-way through a mantle.
export function climbStep(climb: Climb, direction: Point, dt: number) {
  const distance = speed * dt
  const steps = Math.max(1, Math.ceil(distance / 0.13))
  const acrossStep = (direction.x * distance) / steps
  const rise = (direction.z * distance) / steps
  let grounded = false
  for (let i = 0; i < steps; i++) {
    if (acrossStep) {
      const next = across(climb.grip, climb.height, acrossStep)
      const top = ledge(next).y
      const pos = position(next, climb.height, top)
      // Once over a lip, sidestep on that roof. Crossing to another wall
      // with the pull still applied would move the player through its corner.
      const followsLip =
        !climb.pull ||
        (next.face.block === climb.grip.face.block &&
          Math.abs(top - climb.height) < 0.15 &&
          !adjoiningStorey(next, true))
      const rail = climb.pull ? parapet(next) : 0
      if (
        followsLip &&
        (!climb.pull || rail === (climb.rail ?? 0)) &&
        top >= climb.height - 0.15 &&
        roofLevel(pos.x, pos.z) <= climb.height + 0.04 &&
        !obstacle(pos, climb.height)
      ) {
        climb.grip = next
        climb.height = climb.pull ? top : Math.min(climb.height, top)
      }
    }
    if (!rise) continue
    let y = climb.height + climb.pull + rise
    let grip = climb.grip
    const { block } = grip.face
    if (rise > 0 && y >= block.level && !climb.pull && (block.upper || block.solid)) {
      grip = adjoiningStorey(grip, true) ?? grip
    } else if (
      rise < 0 &&
      ((block.house && block.rect !== block.house && y < block.level - block.house.floor) ||
        (block.solid && y < (block.solid.climbBase ?? block.solid.bottom)))
    ) {
      grip = adjoiningStorey(grip, false) ?? grip
    }
    const top = ledge(grip).y
    if (rise > 0) {
      const pos = position(grip, y, top)
      if (y + headroom > ceiling(pos.x, pos.z, climb.height)) continue
      if (y > top && !climb.pull) {
        const rail = parapet(grip)
        if (!Number.isFinite(rail)) continue
        climb.rail = rail
      }
    }
    if (rise < 0 && y < climb.height) {
      const pos = position(grip, y, top)
      const floor = afloat(pos.x, pos.z, footing(pos.x, pos.z, undefined, climb.height))
      if (floor > climb.height + 0.04 || obstacle(pos, Math.max(y, floor))) continue
      if (y <= floor + epsilon) {
        y = floor
        grounded = true
      }
    }
    climb.grip = grip
    climb.height = Math.min(top, y)
    climb.pull = Math.max(0, y - top)
    if (grounded || climb.pull >= mantle + 2 * (climb.rail ?? 0)) break
  }
  return grounded || climb.pull >= mantle + 2 * (climb.rail ?? 0)
}

export function climbPose({ grip, height, pull, rail = 0 }: Climb) {
  const end = ledge(grip)
  const p = position(grip, height, end.y)
  const t = smooth(rail, rail + mantle, pull)
  return {
    x: p.x + (end.x - p.x) * t,
    z: p.z + (end.z - p.z) * t,
    y: height + Math.sin(t * Math.PI) * 0.38 + Math.max(0, Math.min(pull, rail, mantle + 2 * rail - pull)),
    yaw: grip.face.yaw,
  }
}
