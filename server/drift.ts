import { driftNear, northLimit, packDrift, riverPollution, southLimit } from "../shared/smokey/river.js"
import { feet } from "./movement.js"
import type { WorldState } from "./state.js"

type Float = { x: number; z: number; vx: number; vz: number }
const rest = packDrift(0, 0)

// Only disturbed pieces travel over the wire. The current draws them back
// into the eddy after the swimmer passes, then their network entry expires.
export class RiverDrift {
  private moving = new Map<string, Float>()
  private last = new Map<string, { x: number; z: number }>()

  step(world: WorldState, dt: number) {
    if (dt <= 0) return
    const wet = new Set<string>()
    for (const [id, p] of world.players) {
      if (
        p.car ||
        p.climbing ||
        p.dive >= 0.4 ||
        p.z < southLimit ||
        p.z > northLimit ||
        !riverPollution(p.x, p.z) ||
        feet(p) >= 0
      )
        continue
      wet.add(id)
      const previous = this.last.get(id) ?? p
      const dx = p.x - previous.x,
        dz = p.z - previous.z
      const speed = Math.min(5, Math.hypot(dx, dz) / dt)
      this.last.set(id, { x: p.x, z: p.z })
      for (const item of driftNear(p.x, p.z)) {
        const body = this.moving.get(item.key)
        const x = item.x + (body?.x ?? 0) - p.x,
          z = item.z + (body?.z ?? 0) - p.z
        const distance = Math.hypot(x, z)
        const reach = item.radius + 0.79 + speed * 0.14
        if (distance > reach) continue
        if (!body && this.moving.size >= 128) continue
        const f = body ?? { x: 0, z: 0, vx: 0, vz: 0 }
        const nx = distance > 0.001 ? x / distance : item.seed % 2 ? 1 : -1
        const nz = distance > 0.001 ? z / distance : 0
        const force = (reach - distance) * (14 + speed * 4.6) * dt
        const sideways = (item.seed % 2 ? 1 : -1) * 0.29
        f.vx += (nx - sideways * nz) * force
        f.vz += (nz + sideways * nx) * force
        this.moving.set(item.key, f)
      }
    }
    for (const id of this.last.keys()) if (!wet.has(id)) this.last.delete(id)
    const drag = Math.exp(-2.48 * dt)
    for (const [key, f] of this.moving) {
      f.vx = (f.vx - f.x * 1.54 * dt) * drag
      f.vz = (f.vz - f.z * 1.54 * dt) * drag
      f.x += f.vx * dt
      f.z += f.vz * dt
      const r = Math.hypot(f.x, f.z)
      if (r > 2.37) {
        f.x *= 2.37 / r
        f.z *= 2.37 / r
        f.vx = f.vz = 0
      }
      const offset = packDrift(f.x, f.z)
      if (offset === rest && Math.hypot(f.vx, f.vz) < 0.03) {
        this.moving.delete(key)
        world.drift.delete(key)
      } else if (world.drift.get(key) !== offset) world.drift.set(key, offset)
    }
  }
}
