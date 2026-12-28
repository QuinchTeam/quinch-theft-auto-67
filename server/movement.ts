import type { Player } from "./state.js"
import { canStand, canStep, WALK_SPEED, type Point } from "../shared/world.js"
import { elevation, smooth } from "../shared/terrain.js"
import { deckHeight, footing } from "../shared/surfaces.js"
import { nearbyStructures } from "../shared/passages.js"
import { speedFactor, type Stance } from "../shared/actions.js"
import { afloat, waterLevel } from "../shared/baguio/water.js"
import { inBaguio } from "../shared/baguio/grade.js"
import { downtownEdge } from "../shared/bgc/roads.js"
import { manilaClearance } from "../shared/metro/roads.js"
import { crossingAt } from "../shared/metro/crossings.js"
import { matSolids } from "../shared/smokey/river.js"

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
  player: Point,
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
  const rise =
    feet === undefined
      ? elevation(player.x + direction.x * stride, player.z + direction.z * stride) - height
      : 0
  const depth = waterLevel(player.x, player.z, height) - height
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
    feet !== undefined || city ||
    nearbyStructures(player.x, player.z).some((body) => body.bottom > -Infinity || matSolids.has(body))
  let grounded = stepped && Math.abs(footing(player.x, player.z, undefined, level) - level) < 0.001
  // A swimmer's support stays on the bed. Test floating obstacles at the
  // visible feet without turning buoyancy into a jump or a raised deck.
  const free = (x: number, z: number) =>
    stepped
      ? canStep(x, z, city ? Math.max(level, waterLevel(x, z)) : afloat(x, z, level))
      : deckHeight(x, z) <= height + 0.39 && canStand({ x, z })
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
}

export function push(p: Player, x: number, z: number) {
  if (p.climbing) return
  const y = feet(p)
  const steps = Math.ceil(Math.hypot(x, z) / 0.25)
  for (let i = 0; i < steps; i++) {
    const next = { x: p.x + x / steps, z: p.z + z / steps }
    if (!canStep(next.x, next.z, afloat(next.x, next.z, y))) break
    Object.assign(p, next)
  }
  settle(p, y, p.jump > 0)
}
