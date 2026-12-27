import { lift, paradeDuration } from "../shared/bgc/blocks.js"
import { liftSide, nearbyAttraction, stampFor } from "../shared/bgc/interiors.js"
import { smooth } from "../shared/geography.js"
import { feet } from "./movement.js"
import type { WorldState, Player } from "./state.js"

type Landing = "lobby" | "roof"
const travelTime = 17.4
const doorTime = 0.85
const boarding = 1.25
const stopHeight = (side: Landing) => (side === "roof" ? lift.rise : 0)

// One car shared by every visitor. A call from the other landing dispatches
// the empty car first. Only travelers still at the doors board on arrival.
export class SkyLift {
  private waiting = new Map<string, Landing>()
  private seats = new Map<string, number>()
  private clock = 0
  private from: Landing = "lobby"
  private elapsed = -1
  private pressed = new Map<string, number>()
  constructor(private world: WorldState) {}

  private board(id: string, p: Player) {
    const seat = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find((n) => ![...this.seats.values()].includes(n))
    if (seat === undefined) return
    this.seats.set(id, seat)
    this.waiting.delete(id)
    p.liftCall = false
    p.ridingLift = true
    p.x = lift.x + [0, -1.35, 1.35, -2.65, 2.65][seat % 5]
    p.z = lift.z + (seat < 5 ? -0.55 : 1.1)
    p.lift = this.world.liftHeight
    p.sprint = p.aiming = false
    p.stance = "stand"
    p.jump = 0
    p.yaw = Math.PI
    if (this.elapsed < 0) this.elapsed = 0
  }

  use(id: string, p: Player) {
    if (p.climbing || p.jump || p.car || p.ridingLift || this.clock < (this.pressed.get(id) ?? 0)) return
    this.pressed.set(id, this.clock + 0.38)
    const side = liftSide(p.x, p.z, feet(p))
    if (side) {
      if (side === this.from && this.elapsed < boarding) this.board(id, p)
      else {
        this.waiting.set(id, side)
        p.liftCall = true
        if (this.elapsed < 0) this.elapsed = boarding
      }
      return
    }
    const item = nearbyAttraction(p.x, p.z, feet(p))
    if (!item || item.key === "lens" || item.key === "window") return
    if (item.key === "parade") {
      if (!this.world.paradeTime) this.world.paradeTime = 0.001
      return
    }
    p.stamps |= stampFor(item.key)
    const modes = this.world.installations
    modes.set(item.key, ((modes.get(item.key) ?? 0) + 1) % 3)
  }
  remove(id: string) {
    this.seats.delete(id)
    this.waiting.delete(id)
    this.pressed.delete(id)
  }
  step(dt: number) {
    this.clock += dt
    if (this.world.paradeTime) {
      this.world.paradeTime += dt
      if (this.world.paradeTime >= paradeDuration) this.world.paradeTime = 0
    }
    if (this.elapsed < 0) return
    const w = this.world
    for (const [id, side] of this.waiting) {
      const p = w.players.get(id)
      if (!p || p.car || p.climbing || p.jump || liftSide(p.x, p.z, feet(p)) !== side) {
        if (p) p.liftCall = false
        this.waiting.delete(id)
      }
    }
    this.elapsed += dt
    const t = this.elapsed - boarding
    const direction = this.from === "lobby" ? 1 : -1
    w.liftDoors = 1 - smooth(0, doorTime, t) + smooth(doorTime + travelTime, 2 * doorTime + travelTime, t)
    w.liftMoving = t > 0
    w.liftHeight = stopHeight(this.from) + direction * lift.rise * smooth(doorTime, doorTime + travelTime, t)
    for (const id of this.seats.keys()) {
      const p = w.players.get(id)
      if (p) p.lift = w.liftHeight
    }
    if (t < 2 * doorTime + travelTime) return
    this.from = this.from === "lobby" ? "roof" : "lobby"
    this.elapsed = -1
    w.liftMoving = false
    for (const [id, seat] of this.seats) {
      const p = w.players.get(id)
      if (!p) continue
      p.ridingLift = false
      p.z = lift.landZ + (seat < 5 ? 0 : 1.6)
      p.yaw = this.from === "roof" ? -1.12 : -2.06
    }
    this.seats.clear()
    for (const [id, side] of this.waiting) {
      const p = w.players.get(id)
      if (p && side === this.from) this.board(id, p)
    }
    if (this.waiting.size && this.elapsed < 0) this.elapsed = boarding
  }
}
