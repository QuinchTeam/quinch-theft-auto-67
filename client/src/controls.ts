import type { Point } from "../../shared/world.js"

// Babylon measures the camera's orbit from +X. The initial view looks toward +Z.
export const INITIAL_ALPHA = -Math.PI / 2
export const INITIAL_BETA = 1.37

// From the default pitched-down exploration view, start with a level bow.
// Preserve deliberate vertical aim, including when two inputs arrive in one frame.
export function bowAngle(beta: number) {
  return Math.abs(beta - INITIAL_BETA) < 0.0001 ? Math.PI / 2 : beta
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
