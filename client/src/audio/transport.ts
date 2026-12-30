import type { Player, WorldState } from "../../../server/state.js"
import { lift } from "../../../shared/bgc/blocks.js"
import { perspective, type Mixer } from "./mixer.js"
import type { Loop } from "./catalog.js"

function travel(p: Player, state: WorldState) {
  const car = p.car ? state.cars.get(p.car) : undefined
  return {
    car: p.car, kind: car?.kind, braking: car?.braking, speed: Math.abs(car?.speed ?? 0),
    airborne: car?.airborne, submerged: car?.submerged, ride: p.ride, seat: p.rideSeat,
    call: p.liftCall, riding: p.ridingLift, doors: state.liftDoors, moving: state.liftMoving,
  }
}

export class TransportSounds {
  private last?: ReturnType<typeof travel>
  private strokeAt = 0
  private crashAt = 0
  private trafficAt = 0

  constructor(private readonly mixer: Mixer) {}

  private traffic(p: Player, state: WorldState, now: number) {
    // One moving engine at most, even in a crowded street. Ignore parked
    // vehicles and never double up the driver's own engine.
    if (p.car) {
      this.mixer.layer("traffic", undefined, 0, 1, 0.3)
      return
    }
    if (now < this.trafficAt) return
    this.trafficAt = now + 140
    let nearest = 0.035
    let pan = 0
    let rate = 1
    let loop: "loop.engine" | "loop.propeller" | undefined
    for (const car of state.cars.values()) {
      if (!car.driver || car.submerged || car.kind === "kayak" || Math.abs(car.speed) < 1) continue
      const position = perspective(this.mixer.ear, car, 46)
      if (position.gain <= nearest) continue
      nearest = position.gain
      pan = position.pan
      rate = 0.8 + 0.68 * Math.min(Math.abs(car.speed) / 38, 1)
      loop = car.kind === "car" ? "loop.engine" : "loop.propeller"
    }
    this.mixer.layer("traffic", loop, nearest * 0.38, rate, 0.48, 0, pan)
  }

  update(p: Player, state: WorldState, now: number) {
    const prev = this.last
    const s = this.last = travel(p, state)
    const { play, ear } = this.mixer
    this.traffic(p, state, now)
    const cabin = { x: lift.x, z: lift.z, y: lift.base + state.liftHeight }
    const near = perspective(ear, cabin, 22).gain
    if (prev) {
      if (s.car !== prev.car) {
        if (prev.car) play(prev.kind === "car" ? "car.door" : "boat.board", 0.53)
        if (s.car) {
          play(s.kind === "car" ? "car.door" : "boat.board", 0.62)
          if (s.kind === "car" && s.speed < 1) play("car.start", 0.45)
        }
      } else if (s.car) {
        if (s.kind === "car") {
          if (s.braking && !prev.braking && prev.speed > 8) play("car.brake", 0.51)
          if (prev.airborne && !s.airborne && !s.submerged) play("car.land", 0.64)
          if (s.submerged && !prev.submerged) play("car.water", 0.8)
          if (!s.submerged && prev.speed - s.speed > 7 && now > this.crashAt) {
            play("car.crash", 0.78)
            this.crashAt = now + 650
          }
        } else if (s.speed > 3 && prev.speed <= 3) play("boat.wake", 0.5)
      }
      if (!s.ride && prev.ride) play("ride.exit", 0.48)
      if (s.ride && (s.ride !== prev.ride || s.seat !== prev.seat)) play(s.seat < 0 ? "ride.queue" : "ride.seat", 0.55)
      if ((s.call && !prev.call) || (s.riding && !prev.riding && !prev.call)) play("lift.call", 0.58)
      if ((s.doors < 1 && prev.doors === 1) || (s.doors > 0 && prev.doors === 0)) play("lift.doors", 0.54, cabin, 22)
      if (prev.moving && !s.moving) play("lift.arrive", 0.64, cabin, 26)
    }
    let loop: Loop | undefined
    let level = 0.68
    let rate = 1
    if (s.car && !s.submerged) {
      if (s.kind === "kayak") {
        if (s.speed > 0.8 && now >= this.strokeAt) {
          play("water.paddle", 0.41)
          this.strokeAt = now + 900 - Math.min(360, s.speed * 45)
        }
      } else {
        loop = s.kind === "car" ? "engine" : "propeller"
        const load = Math.min(s.speed / 38, 1)
        rate = 0.8 + 0.68 * load
        level = 0.4 + 0.32 * load
      }
    } else if (s.ride && s.seat >= 0) loop = s.ride
    this.mixer.layer("vehicle", loop && "loop." + loop, level, rate, 0.38)
    this.mixer.layer("lift", s.moving && near > 0.04 ? "loop.lift" : undefined, near * 0.66, 1, 0.4)
  }
}
