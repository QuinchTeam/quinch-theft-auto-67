import { plot, localPoint, lotDistance } from "./plots.js"
import { canStand, type Point } from "./world.js"
import { elevation } from "./terrain.js"
import { deckHeight } from "./surfaces.js"

export type CarPose = Point & { yaw: number }
export type Auto = CarPose & {
  speed: number
  steer: number
  driver: string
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
export const carPaint = [0xff6332, 0x00afb9, 0xf6c32a, 0x9971eb, 0xe84562, 0x4987ff]
export const carBody = (c: CarPose, padding = 0) =>
  plot(c.x, c.z, bodyWidth + padding * 2, bodyLength + padding * 2, -c.yaw)
export function nearestCar<T extends Auto>(cars: Iterable<T>, p: Point, reach = 2.75) {
  let best: T | undefined
  for (const c of cars) {
    if (c.driver || Math.abs(c.x - p.x) > 6 || Math.abs(c.z - p.z) > 6) continue
    const d = lotDistance(carBody(c), p.x, p.z)
    if (d < reach) {
      best = c
      reach = d
    }
  }
  return best
}

export function insideCar(p: Point, c: CarPose, padding = 0.24) {
  const pos = localPoint(carBody(c), p.x, p.z)
  return Math.abs(pos.x) < bodyWidth / 2 + padding && Math.abs(pos.z) < bodyLength / 2 + padding
}
export function chassisY(x: number, z: number) {
  const ground = elevation(x, z)
  const deck = deckHeight(x, z)
  return deck <= ground + 6 ? Math.max(ground, deck) : ground
}
export function boardingCar<T extends Auto>(
  cars: Iterable<T>,
  p: Point & { jump: number; climbing: boolean; ridingLift: boolean; car: string; lift: number },
) {
  if (p.jump || p.climbing || p.ridingLift || p.car) return
  const c = nearestCar(cars, p)
  if (!c || Math.abs(chassisY(c.x, c.z) - elevation(p.x, p.z) - p.lift) > 1.45) return
  for (const t of [0.2, 0.4, 0.6, 0.8])
    if (!canStand({ x: p.x + (c.x - p.x) * t, z: p.z + (c.z - p.z) * t })) return
  return c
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
  const drag = (paved ? 0.21 : 1.35) + (paved ? 0.00086 : 0.013) * speed * speed
  const slope = (9.81 * grade) / Math.hypot(1, grade)
  if (c.braking) {
    c.speed = toward(c.speed, 0, dt * ((p.brake ? 12.4 : 7.2) + drag + Math.sign(c.speed) * slope))
  } else if (!p.throttle && speed < 0.08) {
    c.speed = 0
  } else {
    const power =
      p.throttle * (p.throttle < 0 ? 3.8 : 6.6) * (1 - 0.73 * (Math.min(speed, limit) / limit) ** 1.65)
    let v = toward(c.speed, 0, drag * dt) + (power - slope) * dt
    if (!p.throttle && v * c.speed < 0) v = 0
    c.speed = Math.max(-10, Math.min(topSpeed, v))
  }
  const yawRate = (c.speed * Math.tan(c.steer)) / wheelbase
  const yaw = c.yaw + yawRate * dt
  const arc = c.yaw + yawRate * dt * 0.5
  const travel = (c.speed * dt) / Math.hypot(1, grade)
  return { x: c.x + Math.sin(arc) * travel, z: c.z + Math.cos(arc) * travel, yaw }
}
