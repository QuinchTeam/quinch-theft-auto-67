import { arrowPosition, arrowVelocity, type Position } from "../shared/actions.js"
import { waterLevel } from "../shared/baguio/water.js"
import { nearbyStructures } from "../shared/passages.js"
import { lotDistance } from "../shared/plots.js"
import { elevation } from "../shared/terrain.js"
import { blocked } from "../shared/world.js"

// A player's feet and a deployable's base use the same upright contact volume.
export type CombatTarget = Position & {
  kind: "player" | "spawn" | "boss" | "minion"
  id: string
  radius: number
  height: number
}

// Find the exact entry time along a segment, including vertical shots and
// grazing the caps. This works with either a unit vector or a velocity.
export function entry(
  origin: Position,
  v: Position,
  target: CombatTarget,
  start: number,
  end: number,
  margin = 0,
) {
  const x = origin.x - target.x,
    z = origin.z - target.z
  const radial = x * x + z * z - (target.radius + margin) ** 2
  const speed = v.x * v.x + v.z * v.z
  if (speed < 1e-12) {
    if (radial > 0) return Infinity
  } else {
    const inward = -(x * v.x + z * v.z)
    const d = inward * inward - speed * radial
    if (d < 0) return Infinity
    const root = Math.sqrt(d)
    start = Math.max(start, (inward - root) / speed)
    end = Math.min(end, (inward + root) / speed)
  }
  const bottom = target.y - margin - origin.y,
    top = target.y + target.height + margin - origin.y
  if (Math.abs(v.y) < 1e-10) {
    if (bottom > 0 || top < 0) return Infinity
  } else {
    start = Math.max(start, (v.y > 0 ? bottom : top) / v.y)
    end = Math.min(end, (v.y > 0 ? top : bottom) / v.y)
  }
  return start <= end ? start : Infinity
}

// Probe in world units regardless of projectile speed, then refine the first
// contact so splashes and embedded tips stay on the visible surface.
export function barrier(origin: Position, v: Position, start: number, end: number) {
  const scale = 1 / Math.max(1e-9, Math.hypot(v.x, v.y, v.z))
  let stride = 0.09 * scale
  const solid = (t: number) => {
    const x = origin.x + v.x * t,
      z = origin.z + v.z * t,
      y = origin.y + v.y * t
    const ground = elevation(x, z)
    const height = y - ground
    // The index extends 3 m beyond each footprint. Only use fine steps near
    // thin rails and decks, even when shooting down a street under a skyway.
    const close = nearbyStructures(x, z).some(
      (s) =>
        y + 0.65 >= s.bottom &&
        y - 0.65 <= s.y + (s.ridge ?? 0) + Math.abs(s.slope ?? 0) * s.width * 0.5 &&
        lotDistance(s, x, z) < 0.65,
    )
    stride = scale * (close ? 0.09 : height < 0.9 ? 0.22 : 0.59)
    return y <= Math.max(waterLevel(x, z, y), ground) || blocked(x, z, height, ground)
  }
  let low = start
  while (low < end) {
    let high = Math.min(end, low + stride)
    if (!solid(high)) {
      low = high
      continue
    }
    for (let j = 0; j < 9; j++) {
      const mid = (low + high) / 2
      if (solid(mid)) high = mid
      else low = mid
    }
    return high
  }
  return Infinity
}

export function readEye(value: unknown): Position | undefined {
  if (!value || typeof value !== "object") return
  const { x, y, z } = value as Position
  if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) return { x, y, z }
}

// Reconstruct the center line of the unmodified orbit camera. Only its
// offset guides the shot. The server chooses the first surface and still
// checks the full path from the player's own weapon against cover.
export function aimPoint(
  origin: Position,
  yaw: number,
  pitch: number,
  range: number,
  eye?: Position,
  targets: CombatTarget[] = [],
) {
  const forward = arrowVelocity(yaw, pitch, 1)
  if (!eye || Math.hypot(eye.x - origin.x, eye.y - origin.y, eye.z - origin.z) > 16) return
  const depth =
    (origin.x - eye.x) * forward.x + (origin.y - eye.y) * forward.y + (origin.z - eye.z) * forward.z
  const focus = arrowPosition(eye, forward, Math.max(0, depth))
  let distance = range
  for (const target of targets) distance = Math.min(distance, entry(focus, forward, target, 0, distance))
  distance = Math.min(distance, barrier(focus, forward, 0, distance))
  return arrowPosition(focus, forward, distance)
}

export function aimedVelocity(
  origin: Position,
  yaw: number,
  pitch: number,
  speed: number,
  range: number,
  eye?: Position,
  targets: CombatTarget[] = [],
) {
  const point = aimPoint(origin, yaw, pitch, range, eye, targets)
  if (!point) return arrowVelocity(yaw, pitch, speed)
  const x = point.x - origin.x,
    y = point.y - origin.y,
    z = point.z - origin.z
  const length = Math.hypot(x, y, z)
  if (length < 0.001) return arrowVelocity(yaw, pitch, speed)
  const scale = speed / length
  return { x: x * scale, y: y * scale, z: z * scale }
}
