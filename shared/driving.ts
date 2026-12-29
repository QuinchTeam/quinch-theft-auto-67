import { plot, localPoint, lotDistance } from "./plots.js"
import { canStand, canStep, type Point } from "./world.js"
import { elevation } from "./terrain.js"
import { deckHeight, streetDeck } from "./surfaces.js"
import { afloat, waterLevel } from "./baguio/water.js"

export type BoatKind = "speedboat" | "kayak"
export type VehicleKind = "car" | BoatKind
export type CarPose = Point & { yaw: number; kind?: VehicleKind }
export type Auto = CarPose & {
  y: number
  vy: number
  airborne: boolean
  submerged: boolean
  speed: number
  steer: number
  driver: string
  frontRight?: string
  rearLeft?: string
  rearRight?: string
  paint: number
  braking: boolean
  exiting: boolean
}
export type Pedals = { throttle: number; steer: number; brake: boolean }
export const freeRoll: Pedals = { throttle: 0, steer: 0, brake: false }
export const footBrake: Pedals = { ...freeRoll, brake: true }
export const wheelbase = 2.76
export const bodyWidth = 1.98
export const bodyLength = 4.62
export const topSpeed = 42
const boardingReach = 2.75
// The first empty seat is assigned on the server. Keep the same local
// offsets for occupants, hit targets and the animated cabin.
export const carSeats = [
  { key: "driver", x: -0.39, z: 0.13 },
  { key: "frontRight", x: 0.39, z: 0.13 },
  { key: "rearLeft", x: -0.39, z: -0.69 },
  { key: "rearRight", x: 0.39, z: -0.69 },
] as const
export type CarSeat = { key: (typeof carSeats)[number]["key"]; x: number; z: number }

// The same Colyseus seat fields carry all three vehicles. A tandem uses
// only the driver and first passenger slots, placed in line along the keel.
export const vessels = {
  speedboat: {
    width: 2.36, length: 5.9, draft: 0.52, speed: 25, seatLift: 0.11,
    seats: [
      { key: "driver", x: -0.485, z: 0.21 },
      { key: "frontRight", x: 0.485, z: 0.21 },
      { key: "rearLeft", x: -0.485, z: -0.89 },
      { key: "rearRight", x: 0.485, z: -0.89 },
    ],
  },
  kayak: {
    width: 0.91, length: 4.5, draft: 0.22, speed: 3.3, seatLift: -0.22,
    seats: [
      { key: "driver", x: 0, z: -0.74 },
      { key: "frontRight", x: 0, z: 0.63 },
    ],
  },
} as const
export function isBoat(c: { kind?: VehicleKind }): c is { kind: BoatKind } {
  return c.kind === "speedboat" || c.kind === "kayak"
}
export function vehicleSeats(c: { kind?: VehicleKind }): readonly CarSeat[] {
  return isBoat(c) ? vessels[c.kind].seats : carSeats
}
export function seatCount(c: Auto) {
  return vehicleSeats(c).reduce((count, seat) => count + Number(!!c[seat.key]), 0)
}
export function vacantSeat(c: Auto) {
  return vehicleSeats(c).find((seat) => !c[seat.key])
}
export const carPaint = [0xff6332, 0x00afb9, 0xf6c32a, 0x9971eb, 0xe84562, 0x4987ff]
export function carBody(c: CarPose, padding = 0) {
  const hull = isBoat(c) ? vessels[c.kind] : undefined
  return plot(c.x, c.z, (hull?.width ?? bodyWidth) + padding * 2, (hull?.length ?? bodyLength) + padding * 2, -c.yaw)
}

export function availableCar(c: Auto) {
  return !c.driver && !c.submerged && !c.airborne
}

export function nearestCar<T extends Auto>(
  cars: Iterable<T>,
  p: Point,
  reach = boardingReach,
  reachable?: (car: T) => boolean,
  includeFull = false,
) {
  let best: T | undefined
  let full: T | undefined
  let fullReach = reach
  for (const c of cars) {
    if (Math.abs(c.x - p.x) > 6 || Math.abs(c.z - p.z) > 6) continue
    if (c.airborne || c.submerged || c.exiting || Math.abs(c.speed) > 2) continue
    const d = lotDistance(carBody(c), p.x, p.z)
    if (d < reach && (!reachable || reachable(c))) {
      // A full car can explain a missing prompt, but cannot hide an open one.
      if (!vacantSeat(c)) {
        if (includeFull && d < fullReach) {
          full = c
          fullReach = d
        }
        continue
      }
      best = c
      reach = d
    }
  }
  return best ?? full
}

export function insideCar(p: Point, c: CarPose, padding = 0.24) {
  const body = carBody(c)
  const pos = localPoint(body, p.x, p.z)
  return Math.abs(pos.x) < body.width / 2 + padding && Math.abs(pos.z) < body.depth / 2 + padding
}
export function chassisY(x: number, z: number, feet?: number) {
  const ground = elevation(x, z)
  const deck = deckHeight(x, z)
  return Math.max(ground, deck <= ground + 6 ? deck : -Infinity, streetDeck(x, z, feet))
}
// A swimmer's stored support is the seabed. Test their actual reach
// at the surface, including a step down from a jetty or low dock.
export function boardingPath(c: Point, p: Point, floor: number) {
  const level = waterLevel(c.x, c.z)
  const feet = afloat(p.x, p.z, floor)
  if (Math.abs(feet - level) > 1.65) return false
  const height = Math.max(feet, level)
  for (const t of [0.2, 0.4, 0.6, 0.8]) {
    const x = p.x + (c.x - p.x) * t, z = p.z + (c.z - p.z) * t
    if (elevation(x, z) > height + 0.39 || !canStep(x, z, height)) return false
  }
  return true
}
export function boardingCar<T extends Auto>(
  cars: Iterable<T>,
  p: Point & { jump: number; climbing: boolean; ridingLift: boolean; car: string; lift: number; ride?: string; dive?: number },
  includeFull = false,
) {
  if (p.jump || p.climbing || p.ridingLift || p.car || p.ride || (p.dive ?? 0) > 0.45) return
  const y = elevation(p.x, p.z) + p.lift
  // A closer car behind a wall or on an overlapping skyway must not
  // mask a reachable car on this road.
  return nearestCar(cars, p, boardingReach, (c) => {
    if (isBoat(c)) return boardingPath(c, p, y)
    if (Math.abs(chassisY(c.x, c.z, c.y) - y) > 1.45) return false
    let step = y
    for (const t of [0.2, 0.4, 0.6, 0.8]) {
      const x = p.x + (c.x - p.x) * t,
        z = p.z + (c.z - p.z) * t
      const deck = streetDeck(x, z, step)
      if (deck > -Infinity ? !canStep(x, z, step) : !canStand({ x, z })) return false
      // A door across the steep Araw turn can be half a metre higher than
      // the player's feet. Follow the ramp one stride at a time.
      if (Math.abs(deck - step) < 0.39) step = deck
    }
    return true
  }, includeFull)
}
function toward(current: number, target: number, step: number) {
  return current + Math.max(-step, Math.min(step, target - current))
}

// Bicycle steering. Throttle, aerodynamic drag, rolling resistance and gravity
// act on signed velocity. A direction change has to brake through zero first.
export function driveStep(c: Auto, p: Pedals, dt: number, grade: number, paved: boolean) {
  const speed = Math.abs(c.speed)
  const opposing = p.throttle * c.speed < 0
  const limit = p.throttle < 0 ? 10 : topSpeed
  const angle = 0.565 / (1 + speed * speed * 0.011)
  c.steer = toward(c.steer, p.steer * angle, (p.steer === 0 ? 2.15 : 1.65) * dt)
  c.braking = p.brake || opposing
  const drag = (paved ? 0.21 : 0.52) + (paved ? 0.00086 : 0.0032) * speed * speed
  const slope = (9.81 * grade) / Math.hypot(1, grade)
  if (c.braking) {
    c.speed = toward(c.speed, 0, dt * Math.max(2, (p.brake ? 12.4 : 7.2) + drag + Math.sign(c.speed) * slope))
  } else if (!p.throttle && speed < 0.08) {
    c.speed = 0
  } else {
    const power =
      p.throttle * (p.throttle < 0 ? 3.8 : 6.6) * (1 - 0.73 * (Math.min(speed, limit) / limit) ** 1.65)
    // Low gear supplies the torque to pull away uphill in either direction.
    const assist = p.throttle * slope > 0 ? Math.abs(p.throttle) * Math.max(0, 1 - speed / 7) : 0
    let v = toward(c.speed, 0, drag * dt) + (power - slope * (1 - assist)) * dt
    if (!p.throttle && v * c.speed < 0) v = 0
    c.speed = Math.max(-10, Math.min(topSpeed, v))
  }
  const yawRate = (c.speed * Math.tan(c.steer)) / wheelbase
  const yaw = c.yaw + yawRate * dt
  const arc = c.yaw + yawRate * dt * 0.5
  const travel = (c.speed * dt) / Math.hypot(1, grade)
  return { x: c.x + Math.sin(arc) * travel, z: c.z + Math.cos(arc) * travel, yaw }
}
