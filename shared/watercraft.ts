import { vessels, type Auto, type BoatKind, type CarPose, type Pedals } from "./driving.js"
import { smooth } from "./geography.js"
import { elevation } from "./terrain.js"
import { waveField } from "./waves.js"

type Hull = CarPose & { speed: number; steer: number }

// Take a chord along the waterline. A short chop can lift the bow before
// the stern without tipping the whole boat to the slope of a single crest.
export function hullMotion(c: Hull, kind: BoatKind, time: number) {
  const sin = Math.sin(c.yaw), cos = Math.cos(c.yaw)
  const span = vessels[kind].length * 0.31
  const bed = elevation(c.x, c.z)
  const center = waveField(c.x, c.z, bed, time)
  const bow = waveField(c.x + sin * span, c.z + cos * span, bed, time)
  const stern = waveField(c.x - sin * span, c.z - cos * span, bed, time)
  const grade = (bow.y - stern.y) / (2 * span)
  const beam = cos * center.dx - sin * center.dz
  const plane = kind === "speedboat" ? smooth(2, 13, c.speed) : 0
  const bank = c.steer * (kind === "speedboat" ? 0.26 * plane : 0.045)
  return {
    y: (bow.y + 2 * center.y + stern.y) / 4 + 0.092 * plane,
    pitch: -Math.atan(grade) - 0.06 * plane,
    roll: Math.atan(beam) * (kind === "speedboat" ? 0.64 : 0.85) - bank,
    grade,
  }
}

// Signed surge and rudder response. Paddle strokes can rotate a kayak at
// rest. An outboard needs water moving past its skeg before it can steer.
export function sailStep(c: Auto, kind: BoatKind, input: Pedals, dt: number, grade: number) {
  const kayak = kind === "kayak"
  const speed = Math.abs(c.speed)
  c.steer += (input.steer - c.steer) * (1 - Math.exp(-(kayak ? 5 : 3.9) * dt))
  if (Math.abs(c.steer) < 0.002) c.steer = 0
  c.braking = input.brake || input.throttle * c.speed < 0
  const drag = kayak ? 0.16 + 0.16 * speed ** 2 : 0.34 + 0.0088 * speed ** 2
  const thrust = kayak ? 2.05 : input.throttle < 0 ? 2.9 : 6.12
  const brake = c.braking ? (kayak ? 2.3 : 7.1) : 0
  const coast = Math.max(0, speed - dt * (drag + brake))
  const slope = 4.2 * grade * Math.min(1, coast / 2)
  const drive = c.braking ? 0 : input.throttle * thrust
  const next = Math.sign(c.speed) * coast + (drive - slope) * dt
  c.speed = Math.max(kayak ? -1.4 : -5.25, Math.min(vessels[kind].speed, next))
  const rate = kayak ? 1.18 : 1.1 * smooth(0, 5, speed) / (1 + 0.016 * speed)
  const delta = c.steer * rate * (c.speed < 0 ? -1 : 1) * dt
  const heading = c.yaw + delta * 0.5
  return {
    kind,
    x: c.x + Math.sin(heading) * c.speed * dt,
    z: c.z + Math.cos(heading) * c.speed * dt,
    yaw: c.yaw + delta,
  }
}
