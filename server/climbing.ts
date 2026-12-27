import { afloat } from "../shared/baguio/water.js"
import {
  adjoiningStorey,
  atWall,
  holdDistance,
  ledge,
  nearbyBlocks,
  reachAt,
  relative,
  wall,
  type Grip,
} from "../shared/climbing.js"
import { footing, radius, roofLevel, wallHeight } from "../shared/surfaces.js"
import { ceiling, headroom } from "../shared/passages.js"
import { elevation, smooth } from "../shared/terrain.js"
import { nearbyLots } from "../shared/village.js"
import { blockedByTerrain, type Point } from "../shared/world.js"

const speed = 3.9
const mantle = 1.35
const epsilon = 0.00001

export type Climb = {
  grip: Grip
  height: number
  pull: number
}

// Trace the outside of the joined footprints. A protruding neighbor makes an
// inside turn before the end of this wall. A flush neighbor continues straight.
function across(grip: Grip, height: number, distance: number): Grip {
  const sign = Math.sign(distance)
  let left = Math.abs(distance)
  for (let turn = 0; left > epsilon && turn < 4; turn++) {
    const { face, u } = grip
    const start = atWall(grip)
    const toCorner = Math.max(0, face.half + holdDistance - sign * u)
    let travel = Math.min(left, toCorner)
    let next: Grip | undefined
    for (const block of nearbyBlocks(start.x, start.z, height)) {
      if (block === face.block) continue
      for (let side = 0; side < 4; side++) {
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
      if (
        followsLip &&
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
    const { block } = climb.grip.face
    if (rise > 0 && y >= block.level && block.upper) {
      const upper = adjoiningStorey(climb.grip, true)
      if (upper) climb.grip = upper
    } else if (rise < 0 && block.house && block.rect !== block.house && y < block.level - block.house.floor) {
      const lower = adjoiningStorey(climb.grip, false)
      if (lower) climb.grip = lower
    }
    const top = ledge(climb.grip).y
    if (rise > 0) {
      const pos = position(climb.grip, y, top)
      if (y + headroom > ceiling(pos.x, pos.z, climb.height)) continue
    }
    if (rise < 0 && y < climb.height) {
      const pos = position(climb.grip, y, top)
      const floor = afloat(pos.x, pos.z, footing(pos.x, pos.z, undefined, climb.height))
      if (floor > climb.height + 0.04 || obstacle(pos, Math.max(y, floor))) continue
      if (y <= floor + epsilon) {
        y = floor
        grounded = true
      }
    }
    climb.height = Math.min(top, y)
    climb.pull = Math.max(0, y - top)
    if (grounded || climb.pull >= mantle) break
  }
  return grounded || climb.pull >= mantle
}

export function climbPose({ grip, height, pull }: Climb) {
  const end = ledge(grip)
  const p = position(grip, height, end.y)
  const t = smooth(0, mantle, pull)
  return {
    x: p.x + (end.x - p.x) * t,
    z: p.z + (end.z - p.z) * t,
    y: height + Math.sin(t * Math.PI) * 0.38,
    yaw: grip.face.yaw,
  }
}
