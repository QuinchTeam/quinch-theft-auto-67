import type { Point } from "../../../shared/world.js"
import type { Position } from "../../../shared/actions.js"
import { waterLevel } from "../../../shared/baguio/water.js"
import { smooth } from "../../../shared/terrain.js"
import { cameraReach } from "./collision.js"

// Babylon measures the camera's orbit from +X. The initial view looks toward +Z.
export const INITIAL_ALPHA = -Math.PI / 2
export const INITIAL_BETA = 1.37

// The scope magnifies the image around the same center ray, including near cover.
// Dividing the FOV itself would give a different scale at each magnification.
export function sightFov(zoom: number) {
  return zoom > 1 ? 2 * Math.atan(Math.tan(0.8 / 2) / zoom) : 0.8
}

// The center pixel follows the orbit's forward axis. Equipping, drawing and
// releasing ranged weapons all preserve the current angle, zoom and FOV.
export function viewAngles(alpha: number, beta: number) {
  return { yaw: INITIAL_ALPHA - alpha, pitch: beta - Math.PI / 2 }
}

export function walkDirection(right: number, forward: number, alpha: number): Point {
  const yaw = INITIAL_ALPHA - alpha
  const sin = Math.sin(yaw)
  const cos = Math.cos(yaw)
  const x = right * cos + forward * sin
  const z = forward * cos - right * sin
  const length = Math.max(1, Math.hypot(x, z))
  return { x: x / length, z: z / length }
}

// At ground level keep the camera behind the character and tilt its aim up
// instead of continuing the orbit underground.
export function followOrbit(radius: number, beta: number) {
  const height = Math.min(2.25, radius * 0.34)
  const minimumY = 0.6
  const y = height + radius * Math.cos(beta)
  const horizontal = radius * Math.sin(beta)
  const distance = y < minimumY ? Math.sqrt(radius ** 2 - (height - minimumY) ** 2) : horizontal
  return {
    height: height + Math.max(0, minimumY - y),
    back: distance - horizontal,
    distance,
    eyeY: Math.max(y, minimumY),
  }
}

// Let the float settle near the upper third of the frame. Account for the
// height of the bank and for a short cast across a stream. The eye moves on
// an arc as we tilt, so include the radius when solving the sight triangle.
export function floatBeta(
  player: Position,
  float: { floatX: number; floatY: number; floatZ: number },
  { radius, fov }: { radius: number; fov: number },
) {
  const span = Math.hypot(float.floatX - player.x, float.floatZ - player.z)
  const height = Math.min(2.25, radius * 0.34) + player.y - float.floatY
  const angle = Math.atan(0.36 * Math.tan(fov / 2))
  const arc = Math.asin(Math.min(1, radius * Math.sin(angle) / Math.max(1, Math.hypot(span, height))))
  return Math.max(0.36, Math.min(1.39, Math.PI / 2 - angle - Math.atan2(height, span) - arc))
}

// Rendering and button edges use the same geometry. A mouse turn can arrive
// between frames, when Babylon's last rendered eye still faces the old way.
export function orbitFrame(
  player: Position,
  { radius, alpha, beta }: { radius: number; alpha: number; beta: number },
  stanceDrop: number,
  previousReach: number,
  elapsedMs: number,
  dive = 0,
  shoulder = 0,
) {
  const orbit = followOrbit(radius, beta)
  const floor = Math.max(
    waterLevel(player.x, player.z) - 0.6,
    player.y - Math.min(stanceDrop, Math.max(0, orbit.eyeY - 0.6)),
  )
  // Ease through the surface toward the diver's shoulders. Continue to
  // shorten the boom against the bed, cave walls and low overhangs.
  const immersed = smooth(0, 1.5, dive)
  const pivotY = (floor + 1.45) * (1 - immersed) + (player.y + 1.14) * immersed
  const x = Math.cos(alpha),
    z = Math.sin(alpha)
  const dx = x * orbit.distance - z * shoulder,
    dy = (orbit.height - 1.45) * (1 - immersed) + radius * Math.cos(beta),
    dz = z * orbit.distance + x * shoulder
  // Retract immediately at a wall, then ease back out to the user's zoom.
  const limit = cameraReach(player.x, pivotY, player.z, dx, dy, dz, dive > 0)
  const reach = Math.min(limit, 1 - (1 - previousReach) * Math.exp(-elapsedMs / 115))
  // Look over the character's head when the alley is too narrow for a full view.
  const lift = 1.08 * (1 - smooth(0.65, 3.35, reach * Math.hypot(dx, dy, dz)))
  const boom = { x: dx * reach, y: dy * reach + lift, z: dz * reach }
  // Lifting changes the aim of the boom. A low ceiling or an escalator
  // can now cross it even though the original ray was clear.
  if (lift > 0) {
    const clear = cameraReach(player.x, pivotY, player.z, boom.x, boom.y, boom.z, dive > 0)
    boom.x *= clear
    boom.y *= clear
    boom.z *= clear
  }
  const eye = { x: player.x + boom.x, y: pivotY + boom.y, z: player.z + boom.z }
  const behind = orbit.back - orbit.distance
  const target = { x: eye.x + x * behind, y: eye.y - radius * Math.cos(beta), z: eye.z + z * behind }
  return { reach, pivotY, boom, eye, target }
}
