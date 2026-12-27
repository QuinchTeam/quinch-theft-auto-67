import { PUNCHES } from "../../../shared/actions.js"
import { smooth } from "../../../shared/terrain.js"

export const mix = (a: number, b: number, w: number) => a + (b - a) * w
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)
export const turn = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))

export function facing(current: number, heading: number, aiming: boolean, dt: number) {
  const error = turn(heading - current)
  // Limit the first step of a reversal, then ease into the new heading.
  // Split a frame at the changeover so low and high frame rates agree.
  const rate = aiming ? 30 : 17
  const maxSpeed = aiming ? 34 : 18
  const time = Math.min(dt, Math.max(0, Math.abs(error) / maxSpeed - 1 / rate))
  const step = Math.sign(error) * maxSpeed * time
  return current + step + (error - step) * damp(rate, dt - time)
}

// For crawling and climbing, hold a palm or toe in place and lift it
// clear of the surface while reaching for the next contact.
export function stepCycle(phase: number, speed: number, frequency: number, support: number) {
  const t = phase - Math.floor(phase)
  const reach = Math.min(0.49, (speed * support) / (2 * frequency))
  const recovery = Math.max(0, (t - support) / (1 - support))
  const swing = Math.sin(recovery * Math.PI)
  // Match ground velocity at both ends of the swing instead of snapping
  // from a moving foot to a stationary one at toe-off and heel strike.
  const coast = (2 * (1 - support)) / support
  const glide = coast * recovery * (1 - recovery)
  const travel =
    t < support
      ? 1 - (2 * t) / support
      : 2 * smooth(0, 1, recovery) - 1 - (glide * (1 - 2 * recovery)) / (1 + 2.15 * glide)
  return {
    progress: t / support,
    travel: reach * travel,
    lift: swing * (1.36 - 0.76 * recovery),
  }
}

// Exact damped harmonic motion stays stable across a slow frame or a pause.
// An impulse changes velocity immediately and displacement builds over time.
export class Spring {
  value = 0
  velocity = 0

  constructor(
    private readonly frequency: number,
    private readonly damping = 0.72,
  ) {}

  follow(target: number, dt: number) {
    const w = this.frequency
    const a = w * this.damping
    const b = Math.sqrt(w * w - a * a)
    const offset = this.value - target
    const velocity = this.velocity
    const decay = Math.exp(-a * dt)
    const c = Math.cos(b * dt),
      s = Math.sin(b * dt) / b
    this.value = target + decay * (offset * c + (velocity + a * offset) * s)
    this.velocity = decay * (velocity * c - (a * velocity + w * w * offset) * s)
    return this.value
  }
}

// Right-to-left diagonal, low return, overhead chop and a rising backhand.
// Azimuth is measured from forward, elevation from the horizontal.
const cuts = [
  [1.64, 0.83, -1.42, -0.47],
  [-1.62, 0.03, 1.53, 0.17],
  [0.23, 1.46, -0.22, -0.71],
  [-1.45, -0.46, 1.16, 1.01],
]

export function cutAngles(variant: number, t: number) {
  const [a, b, c, d] = cuts[variant]
  const u = smooth(0.16, 0.68, t)
  return { azimuth: mix(a, c, u), elevation: mix(b, d, u) }
}

export function pulse(t: number, start: number, peak: number, hold: number, end: number) {
  return smooth(start, peak, t) * (1 - smooth(hold, end, t))
}

// The first point loads the shoulder, the second makes contact and the third
// follows the strike through. The wrist returns to guard between punches.
const paths = [
  [
    [-0.2, 1.47, 0.29],
    [-0.056, 1.55, 1.036],
    [-0.042, 1.53, 0.987],
  ],
  [
    [0.24, 1.44, 0.104],
    [0.032, 1.51, 1.14],
    [-0.03, 1.47, 1.064],
  ],
  [
    [-0.53, 1.365, 0.23],
    [-0.067, 1.49, 0.794],
    [0.314, 1.424, 0.473],
  ],
  [
    [0.254, 0.955, 0.214],
    [0.087, 1.44, 0.732],
    [0.035, 1.746, 0.462],
  ],
  [
    [-0.224, 1.167, 0.23],
    [-0.056, 1.04, 1.085],
    [0.047, 1.011, 0.956],
  ],
  [
    [0.519, 1.808, 0.162],
    [0.056, 1.42, 1.094],
    [-0.131, 1.105, 0.689],
  ],
]
export function fistPoint(variant: number, t: number) {
  const { side, contact, name } = PUNCHES[variant]
  const [load, hit, follow] = paths[variant]
  const start = contact * 0.41
  const drive = smooth(start, contact, t)
  const finish = smooth(contact, contact + 0.185, t)
  const weight = pulse(t, 0, start, contact + 0.142, 0.98)
  const extension = pulse(t, start, contact, contact + 0.052, 0.93)
  const coil = pulse(t, 0, start, start, contact)
  const arc = Math.sin(Math.PI * drive)
  const point = (axis: number) => mix(mix(load[axis], hit[axis], drive), follow[axis], finish)
  return {
    side,
    weight,
    extension,
    coil,
    x: point(0) + (name === "hook" ? -0.207 : name === "overhand" ? 0.052 : 0) * arc,
    y: point(1) + (name === "overhand" ? 0.245 : name === "uppercut" ? -0.057 : 0) * arc,
    z: point(2) + (name === "hook" ? 0.225 : name === "uppercut" ? 0.105 : 0) * arc,
  }
}
