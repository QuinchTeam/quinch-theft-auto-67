import { boardingGroup, parkDeck, rideGate, ridePose, rideStations } from "../shared/by-the-bay/rides.js"
import { insideCar } from "../shared/driving.js"
import { elevation } from "../shared/terrain.js"
import { feet } from "./movement.js"
import type { Player, WorldState } from "./state.js"

// A ticket reserves a place at the gate until a cabin or train arrives.
// Never attach a rider to a train mid-course, even after a late network tick.
export class ParkRides {
  private until = new Map<string, number>()
  constructor(private world: WorldState) {}

  use(id: string, p: Player) {
    if (p.ride) {
      // Resolve on the next tick so the room saves the return to the gate.
      this.until.set(id, 0)
      return true
    }
    if (p.climbing || p.jump || p.car || p.ridingLift) return false
    const gate = rideGate(p.x, p.z, feet(p))
    if (!gate) return false
    p.ride = gate.key
    p.rideSeat = -1
    p.aiming = p.sprint = false
    p.stance = "stand"
    this.until.set(id, Infinity)
    this.board(id, p)
    return true
  }

  private board(id: string, p: Player) {
    if (!p.ride) return
    const group = boardingGroup(p.ride, this.world.parkTime)
    if (!group) return
    const taken = new Set<number>()
    for (const rider of this.world.players.values()) if (rider.ride === p.ride) taken.add(rider.rideSeat)
    for (let i = group.first; i < group.first + group.count; i++) {
      if (taken.has(i)) continue
      p.rideSeat = i
      this.until.set(id, group.until)
      this.position(p)
      break
    }
  }

  private position(p: Player) {
    if (!p.ride) return
    const pose = ridePose(p.ride, p.rideSeat, this.world.parkTime)
    p.x = pose.x
    p.z = pose.z
    p.lift = pose.y - elevation(p.x, p.z)
    p.yaw = pose.yaw
  }

  private clear(x: number, z: number, self: Player) {
    for (const p of this.world.players.values()) {
      if (p !== self && Math.hypot(x - p.x, z - p.z) < 0.8 && Math.abs(feet(p) - parkDeck) < 2) return false
    }
    for (const c of this.world.cars.values())
      if (Math.abs(c.y - parkDeck) < 2 && insideCar({ x, z }, c, 0.45)) return false
    return true
  }

  remove(id: string, p: Player) {
    if (!p.ride) return false
    const gate = rideStations.find((g) => g.key === p.ride)!
    // The paved exit apron is reserved on the street side of each gate.
    for (const dx of [1.6, 2.7, 3.8, 4.9, 6]) {
      for (const dz of [0, 1, -1, 2, -2, 3, -3]) {
        const x = gate.x - dx,
          z = gate.z + dz
        if (!this.clear(x, z, p)) continue
        this.until.delete(id)
        p.ride = ""
        p.rideSeat = -1
        p.x = x
        p.z = z
        p.yaw = -Math.PI / 2
        p.lift = parkDeck - elevation(x, z)
        return true
      }
    }
    return false
  }

  step(dt: number) {
    // Do not stream an animation clock across the whole island when nobody
    // can see the park. Admission also wakes it on the first simulation tick.
    if (!this.until.size) {
      let nearby = false
      for (const p of this.world.players.values()) {
        if (p.x > 1350 && Math.abs(p.z - 1320) < 1200) {
          nearby = true
          break
        }
      }
      if (!nearby) return
    }
    this.world.parkTime += dt
    for (const [id, end] of this.until) {
      const p = this.world.players.get(id)
      if (!p?.ride) {
        this.until.delete(id)
        continue
      }
      const exiting = end <= this.world.parkTime
      if (exiting && this.remove(id, p)) continue
      // Remain attached if a crowd blocks every exit. Retry next tick.
      if (p.rideSeat >= 0) this.position(p)
      else if (!exiting) this.board(id, p)
    }
  }
}
