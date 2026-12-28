import { ballRadius, pitch, roofY } from "../shared/moa/sky.js"
import { mallX, mallZ } from "../shared/moa/site.js"
import { feet } from "./movement.js"
import type { WorldState } from "./state.js"

// Only the position travels over the wire. A stationary ball leaves the
// room's change queue empty, including when players walk below the pitch.
export class Football {
  private previous = new Map<string, { u: number; v: number }>()
  private du = 0
  private dv = 0
  private dy = 0
  private cooldown = 0
  private resetIn = 0

  step(world: WorldState, dt: number) {
    if (dt <= 0) return
    if (this.resetIn > 0) {
      this.resetIn -= dt
      if (this.resetIn <= 0) {
        world.footballU = world.footballV = world.footballLift = 0
        this.cooldown = 0.37
      }
      return
    }
    this.cooldown = Math.max(0, this.cooldown - dt)
    const { footballU: u, footballV: v, footballLift: h } = world
    for (const id of this.previous.keys()) if (!world.players.has(id)) this.previous.delete(id)
    for (const [id, p] of world.players) {
      const x = p.x - mallX,
        z = p.z - mallZ
      if (
        Math.abs(x - u) > 3 ||
        Math.abs(z - v) > 3 ||
        p.car ||
        p.climbing ||
        Math.abs(feet(p) - roofY) > 0.38
      ) {
        this.previous.delete(id)
        continue
      }
      const last = this.previous.get(id)
      this.previous.set(id, { u: x, v: z })
      if (!last || this.cooldown > 0 || h > 0.68) continue
      // A kick sweeps the last footfall, so a long tick cannot skip the ball.
      const dx = x - last.u,
        dz = z - last.v,
        len = Math.hypot(dx, dz)
      if (len < 0.004 || len > 1.8) continue
      const t = ((u - last.u) * dx + (v - last.v) * dz) / (len * len)
      if (t < 0 || Math.hypot(last.u + dx * Math.min(1, t) - u, last.v + dz * Math.min(1, t) - v) > 0.63)
        continue
      const speed = Math.min(p.sprint ? 26 : 15, 4.5 + (2.31 * len) / dt)
      this.du = (dx * speed) / len
      this.dv = (dz * speed) / len
      this.dy = 0.14 * speed
      this.cooldown = 0.29
    }
    if (!this.du && !this.dv && !this.dy && !h) return

    let nextY = h + this.dy * dt - 4.905 * dt * dt
    this.dy -= 9.81 * dt
    if (nextY < 0) {
      nextY = 0
      this.dy = this.dy < -1.06 ? -this.dy * 0.43 : 0
    }
    const distance = Math.hypot(this.du, this.dv)
    const drag = distance ? Math.max(0, 1 - ((nextY ? 0.65 : 3.66) * dt) / distance) : 0
    const nextU = u + this.du * dt,
      nextV = v + this.dv * dt
    this.du *= drag
    this.dv *= drag
    if (Math.abs(nextV) > pitch.halfLength || Math.abs(nextU) > pitch.halfWidth) {
      const side =
        Math.abs(nextU) > pitch.halfWidth ? (Math.sign(nextU) * pitch.halfWidth - u) / (nextU - u) : Infinity
      const end =
        Math.abs(nextV) > pitch.halfLength
          ? (Math.sign(nextV) * pitch.halfLength - v) / (nextV - v)
          : Infinity
      const fraction = Math.min(side, end)
      const atU = u + (nextU - u) * fraction,
        atV = v + (nextV - v) * fraction
      const goal =
        end < side && Math.abs(atU) < pitch.goal - ballRadius && nextY + 2 * ballRadius < pitch.height
      // Stop short of the stands, or settle in the back net on a goal.
      world.footballU = atU
      world.footballV = goal ? Math.sign(nextV) * (pitch.halfLength + pitch.net - ballRadius) : atV
      world.footballLift = 0
      this.du = this.dv = this.dy = 0
      this.resetIn = goal ? 1.24 : 0.46
      this.previous.clear()
      return
    }
    world.footballU = nextU
    world.footballV = nextV
    world.footballLift = nextY
  }
}
