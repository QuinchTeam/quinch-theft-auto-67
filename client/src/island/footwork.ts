import type { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { elevation, smooth } from "../../../shared/terrain.js"
import { footing } from "../../../shared/surfaces.js"
import { mix } from "./motion.js"

// Keep the support point in world axes relative to the moving root. This
// cancels the distance actually rendered between multiplayer snapshots.
export class FootPlant {
  private x = 0
  private z = 0
  private phase = Infinity

  update(ankle: Vector3, progress: number, strength: number, dx: number, dz: number, yaw: number) {
    if (strength < 0.1 || progress >= 1) {
      this.phase = Infinity
      return
    }
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const x = c * ankle.x + s * ankle.z,
      z = c * ankle.z - s * ankle.x
    this.x -= dx
    this.z -= dz
    const drift = Math.hypot(this.x - x, this.z - z)
    if (progress < this.phase || drift > 0.22) {
      this.x = x
      this.z = z
    }
    this.phase = progress
    const keep = strength * (1 - smooth(0.72, 1, progress)) * (1 - smooth(0.085, 0.22, drift))
    ankle.x = mix(ankle.x, c * this.x - s * this.z, keep)
    ankle.z = mix(ankle.z, c * this.z + s * this.x, keep)
  }
}

// Fit one plane under the whole prone body. Use a metre-wide sample so
// turning on the spot cannot change the slope under the hands and knees.
export function crawlSlope(root: Vector3, yaw: number, amount: number, rotation: Vector3) {
  rotation.x = rotation.z = 0
  if (amount < 0.0001) return
  const { x, z } = root
  const dx = elevation(x + 0.5, z) - elevation(x - 0.5, z)
  const dz = elevation(x, z + 0.5) - elevation(x, z - 0.5)
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const gain = amount / Math.max(1, Math.hypot(dx, dz) / 0.78)
  const forward = (dx * s + dz * c) * gain
  const across = (dx * c - dz * s) * gain
  rotation.x = -Math.atan(forward)
  rotation.z = Math.atan2(across, Math.hypot(1, forward))
}

function supportHeight(offset: number, raised: boolean) {
  // Terrain is continuous. A trailing shoe can be well above the hips
  // on a hillside. A rooftop or pier can instead end in a sheer drop.
  if (raised) return offset * (1 - smooth(0.155, 0.25, Math.abs(offset)))
  return Math.max(-0.31, Math.min(0.31, offset))
}

// Both the heel and the ball of the foot sample the walkable surface.
// Ignore a drop over a roof edge or a step too high for a planted foot.
export function sole(
  ankle: Vector3,
  root: Vector3,
  yaw: number,
  toe: number,
  ground: number,
  raised: boolean,
  contact: number,
  roll: number,
) {
  const soleHeight = 0.105 * Math.cos(roll) + (roll > 0 ? 0.213 : -0.071) * Math.sin(roll)
  ankle.y += soleHeight - 0.105
  if (contact < 0.001) return 0
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const x = root.x + c * ankle.x + s * ankle.z,
    z = root.z + c * ankle.z - s * ankle.x
  const forwardX = Math.sin(yaw + toe),
    forwardZ = Math.cos(yaw + toe)
  const sample = raised ? footing : elevation
  const heel = sample(x - 0.064 * forwardX, z - 0.064 * forwardZ) - ground
  const ball = sample(x + 0.192 * forwardX, z + 0.192 * forwardZ) - ground
  const rear = supportHeight(heel, raised)
  const front = supportHeight(ball, raised)
  const incline = Math.max(-0.49, Math.min(0.49, Math.atan2(rear - front, 0.256))) * contact
  ankle.y += (rear * 0.75 + front * 0.25) * contact + soleHeight * (1 / Math.cos(incline) - 1)
  return incline
}
