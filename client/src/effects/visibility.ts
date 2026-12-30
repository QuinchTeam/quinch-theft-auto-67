import { bombLifetime, missiles, type Effect, type Position } from "../../../shared/actions.js"
import { SNIPER_RANGE } from "../../../shared/runes.js"

type Point = Pick<Position, "x" | "z">

// Include the full sniper line, camera boom, attack trails and a buffer for
// network interpolation. Measure horizontally so rooftops stay in sight.
const radius = SNIPER_RANGE + 48

export function travelerInRange(eye: Point, player: Point, retained: boolean) {
  const range = radius + (retained ? 32 : 0)
  return (eye.x - player.x) ** 2 + (eye.z - player.z) ** 2 <= range * range
}

export function effectInRange(eye: Point, event: Effect) {
  if ("at" in event) return travelerInRange(eye, event.at, true)
  if (!("origin" in event)) return true // Melee and throw animations need a live actor.
  if (travelerInRange(eye, event.origin, true)) return true

  // A distant caster can fire into view. Include the entire horizontal
  // trajectory, even for a grenade thrown down from the top of a tower.
  const { origin } = event
  const duration = event.kind === "beam" ? 0 : event.kind === "bomb" ? bombLifetime(event)
    : missiles[event.kind].range / missiles[event.kind].speed
  const dx = event.kind === "beam" ? event.end.x - origin.x : duration * event.velocity.x
  const dz = event.kind === "beam" ? event.end.z - origin.z : duration * event.velocity.z
  const distance = dx * dx + dz * dz
  if (!distance) return false
  const t = Math.min(1, Math.max(0, ((eye.x - origin.x) * dx + (eye.z - origin.z) * dz) / distance))
  return travelerInRange(eye, { x: origin.x + dx * t, z: origin.z + dz * t }, true)
}
