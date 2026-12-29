import type { Player } from "./state.js"
import { canStand, canStep, WALK_SPEED, type Point } from "../shared/world.js"
import { elevation, smooth } from "../shared/terrain.js"
import { deckHeight, footing } from "../shared/surfaces.js"
import { ceiling, headroom, nearbyStructures, upperSupport } from "../shared/passages.js"
import { speedFactor, type Stance } from "../shared/actions.js"
import { afloat, FLOAT_DEPTH, waterLevel } from "../shared/baguio/water.js"
import { inBaguio } from "../shared/baguio/grade.js"
import { downtownEdge } from "../shared/bgc/roads.js"
import { manilaClearance } from "../shared/metro/roads.js"
import { crossingAt } from "../shared/metro/crossings.js"
import { matSolids } from "../shared/smokey/river.js"

const diveClearance = headroom + 0.03

export function readDirection(value: unknown): Point | undefined {
  if (!value || typeof value !== "object" || !("x" in value) || !("z" in value)) return
  const { x, z } = value
  if (
    typeof x !== "number" ||
    typeof z !== "number" ||
    !Number.isFinite(x) ||
    !Number.isFinite(z) ||
    Math.abs(x) > 1 ||
    Math.abs(z) > 1
  )
    return
  const length = Math.max(1, Math.hypot(x, z))
  return { x: x / length, z: z / length }
}

export function move(
  player: Point & { dive?: number },
  direction: Point,
  elapsedMs: number,
  stance: Stance = "stand",
  sprint = false,
  feet?: number,
) {
  const length = Math.hypot(direction.x, direction.z)
  if (!length) return
  const height = feet ?? elevation(player.x, player.z)
  const stride = (WALK_SPEED * speedFactor(stance, sprint) * Math.min(elapsedMs, 100)) / 1000
  const depth = waterLevel(player.x, player.z, height) - height
  const rise =
    feet === undefined && depth < FLOAT_DEPTH
      ? elevation(player.x + direction.x * stride, player.z + direction.z * stride) - height
      : 0
  const step = (stride * (1 - 0.48 * smooth(0, 1.25, depth))) / Math.hypot(1, rise / (stride * length || 1))
  let level = height
  // A first riser can start on bare ground. Swimmers board from the waterline.
  const city =
    inBaguio(player.x, player.z) ||
    downtownEdge(player.x, player.z) < 0 ||
    manilaClearance(player.x, player.z) < 0 ||
    !!crossingAt(player.x, player.z, 2)
  // A rural structure or hillside house can start in a dry grass cell.
  // Test the first footfall against its actual slabs, just as the later
  // footfalls are checked once the player has a non-zero lift.
  const stepped =
    feet !== undefined || city || depth >= FLOAT_DEPTH ||
    nearbyStructures(player.x, player.z).some((body) => body.bottom > -Infinity || matSolids.has(body))
  let grounded = stepped && Math.abs(footing(player.x, player.z, undefined, level) - level) < 0.001
  // A swimmer's support stays on the bed. Test floating obstacles at the
  // visible feet without turning buoyancy into a jump or a raised deck.
  const free = (x: number, z: number) => {
    if (player.dive) {
      const y = -FLOAT_DEPTH - player.dive
      const bed = elevation(x, z)
      if (bed > y + 0.39) return false
      if (canStep(x, z, Math.max(y, bed))) return true
      // Buoyancy can pin the swimmer to one slab of a submerged arch.
      // Follow a small drop to the next slab, never the lip at the entrance
      // or a vertical wall. advanceDive applies the new depth after the move.
      const next = ceiling(x, z, y) - diveClearance
      return next < y && y - next <= 0.56 && next >= bed + 0.16 &&
        ceiling(player.x, player.z, y) < 0 && canStep(x, z, next)
    }
    return stepped
      ? canStep(x, z, city ? Math.max(level, waterLevel(x, z)) : afloat(x, z, level))
      : deckHeight(x, z) <= height + 0.39 && canStand({ x, z })
  }
  const steps = Math.ceil((length * step) / 0.22)
  for (let i = 0; i < steps; i++) {
    const x = player.x + (direction.x * step) / steps
    const z = player.z + (direction.z * step) / steps
    if (free(x, player.z)) player.x = x
    if (free(player.x, z)) player.z = z
    // Measure each short rise from the last foothold, even on a long network tick.
    if (grounded) {
      const next = footing(player.x, player.z, undefined, level)
      if (Math.abs(next - level) <= 0.39) level = next
      else grounded = false
    }
  }
  return level
}

export function feet(p: Player) {
  return elevation(p.x, p.z) + (p.lift ?? 0) + p.jump
}

export function settle(p: Player, y: number, airborne: boolean, lastY = y) {
  const ground = elevation(p.x, p.z)
  const floor = footing(p.x, p.z, ground, Math.max(y, lastY))
  p.lift = floor - ground
  p.jump = airborne || y - floor > 0.42 ? Math.max(0, y - floor) : 0
  // Dropping over a reef edge changes the seabed, not the swimmer's altitude.
  if (p.jump && y <= waterLevel(p.x, p.z, y) - FLOAT_DEPTH) p.jump = 0
}

// The collision support and saved position stay on the bed. Replicate the
// offset from the floating pose so every viewer sees the same dive depth.
export function advanceDive(p: Player, dt: number, overhead = Infinity) {
  if (!p.dive && p.stance !== "crawl") return
  const { x, z } = p
  const bed = feet(p)
  if (p.jump || bed >= -FLOAT_DEPTH || waterLevel(x, z, bed) !== 0) {
    p.dive = 0
    return
  }
  const y = -FLOAT_DEPTH - p.dive
  const floor = Math.max(bed, upperSupport(x, z, y))
  const deepest = Math.max(0, -FLOAT_DEPTH - floor - 0.16)
  const roof = Math.min(overhead, ceiling(x, z, y))
  const shallowest = Math.max(0, -FLOAT_DEPTH + diveClearance - roof)
  // Z descends, C holds the current level and standing restores buoyancy.
  const rate = p.stance === "crawl" ? (p.sprint ? 3.6 : 2.4) : p.stance === "crouch" ? 0 : -3.2
  p.dive = Math.min(deepest, Math.max(shallowest, p.dive + rate * dt))
}

export function push(p: Player, x: number, z: number) {
  if (p.climbing) return
  const y = feet(p)
  const steps = Math.ceil(Math.hypot(x, z) / 0.25)
  for (let i = 0; i < steps; i++) {
    const next = { x: p.x + x / steps, z: p.z + z / steps }
    if (!canStep(next.x, next.z, afloat(next.x, next.z, y, p.dive))) break
    Object.assign(p, next)
  }
  settle(p, y, p.jump > 0)
}
