import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Viewport } from "@babylonjs/core/Maths/math.viewport.js"
import type { Scene } from "@babylonjs/core/scene.js"
import type { Player } from "../../../server/state.js"
import {
  ARROW_RANGE,
  ARROW_SPEED,
  HIT_HEIGHT,
  HIT_RADIUS,
  SHOT_HEIGHT,
  arrowVelocity,
  type Stance,
} from "../../../shared/actions.js"
import { elevation } from "../../../shared/terrain.js"
import { blocked } from "../../../shared/world.js"
import type { WorldConnection } from "../App.js"
import { afloat, waterLevel } from "../../../shared/baguio/water.js"

function feet(p: Player) {
  return afloat(p.x, p.z, elevation(p.x, p.z) + p.lift + p.jump)
}

// Project the arrow's actual path onto the HUD. The shoulder offset must
// never steer the projectile sideways to meet a fixed camera crosshair.
export function createBowSight(scene: Scene, room: WorldConnection) {
  const viewport = new Viewport(0, 0, 1, 1)
  const point = new Vector3()
  let distance = ARROW_RANGE
  let nextTrace = 0
  let lastYaw = NaN

  function trace(me: Player, originY: number, velocity: ReturnType<typeof arrowVelocity>) {
    const targets = []
    for (const [id, p] of room.state.players) {
      if (id === room.sessionId) continue
      const bottom = feet(p)
      targets.push({ x: p.x, z: p.z, bottom, top: bottom + HIT_HEIGHT[p.stance as Stance] })
    }
    for (let d = 0.2; d < ARROW_RANGE; d += 0.2) {
      const t = d / ARROW_SPEED
      const x = me.x + velocity.x * t
      const y = originY + velocity.y * t
      const z = me.z + velocity.z * t
      const ground = elevation(x, z)
      if (y <= Math.max(waterLevel(x, z), ground) || blocked(x, z, y - ground)) return d
      for (const target of targets) {
        if (y >= target.bottom && y <= target.top && Math.hypot(x - target.x, z - target.z) <= HIT_RADIUS)
          return d
      }
    }
    return ARROW_RANGE
  }

  return (sight: HTMLDivElement, me: Player, view: { yaw: number; pitch: number }, now: number) => {
    const yaw = me.yaw
    const relative = yaw - view.yaw
    if (Math.cos(relative) > 0.01) {
      const velocity = arrowVelocity(yaw, view.pitch)
      const y = Math.max(waterLevel(me.x, me.z) + 0.28, feet(me) + SHOT_HEIGHT[me.stance as Stance])
      // Limit world collision checks, but keep the marker following each frame.
      if (now >= nextTrace || Math.abs(lastYaw - yaw) > 0.24) {
        distance = trace(me, y, velocity)
        lastYaw = yaw
        nextTrace = now + 0.065
      }
      const t = distance / ARROW_SPEED
      point.set(me.x + velocity.x * t, y + velocity.y * t, me.z + velocity.z * t)
      const screen = Vector3.Project(point, Matrix.IdentityReadOnly, scene.getTransformMatrix(), viewport)
      if (
        screen.z > 0 &&
        screen.z < 1 &&
        screen.x > 0.04 &&
        screen.x < 0.96 &&
        screen.y > 0.06 &&
        screen.y < 0.94
      ) {
        sight.removeAttribute("data-direction")
        sight.style.removeProperty("--bearing")
        sight.style.left = screen.x * 100 + "%"
        sight.style.top = screen.y * 100 + "%"
        return
      }
    }
    // A backward or side shot can leave the screen. Keep the charge meter
    // visible and replace the target dot with a camera-relative arrow.
    sight.setAttribute("data-direction", "")
    sight.style.setProperty("--bearing", relative + "rad")
    // Leave space on the right for the shooter in the shoulder camera.
    const side = Math.sin(relative)
    sight.style.left = 50 + (side > 0 ? 35 : 24) * side + "%"
    sight.style.top = 50 - 26 * Math.cos(relative) + "%"
  }
}
