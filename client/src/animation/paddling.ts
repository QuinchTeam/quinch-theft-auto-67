import { smooth } from "../../../shared/geography.js"

// Local to a seated paddler. The mesh and both IK targets share the same
// shaft, so the paddle never slides through the hands during the recovery.
export function paddleStroke(time: number, speed: number, steer: number, seat: number) {
  const effort = Math.max(smooth(0.05, 1.45, Math.abs(speed)), Math.abs(steer))
  const phase = time * 3.45 + seat * 0.15
  const side = Math.sin(phase), sweep = Math.cos(phase)
  return {
    y: 0.919 + effort * (0.064 - 0.069 * side ** 2),
    z: 0.504 + effort * (0.019 + 0.025 * Math.sin(phase * 2)),
    roll: 0.87 * side * effort,
    yaw: (speed < 0 ? -1 : 1) * 0.498 * sweep * effort,
  }
}
export type PaddleStroke = ReturnType<typeof paddleStroke>
