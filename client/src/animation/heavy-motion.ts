import type { Strike } from "../../../shared/actions.js"
import { smooth } from "../../../shared/terrain.js"
import { mix, pulse } from "./motion.js"

type Heavy = "cleave" | "whirl" | "plunge"
export function heavyStrike(kind: Strike): kind is Heavy {
  return kind === "cleave" || kind === "whirl" || kind === "plunge"
}

export function claymoreForm(kind: Heavy, variant: number, t: number) {
  if (kind === "whirl") {
    // No recovery between revolutions. The body turns around a separate
    // pivot, leaving the heading free to follow movement and the camera.
    const pivot = -Math.PI * 2 * t
    const bank = Math.sin(pivot)
    return {
      weight: 1,
      pivot,
      sweep: 1,
      drive: 1,
      coil: 0,
      step: 0,
      advance: 0.054,
      bend: 0.128 + 0.034 * bank,
      lean: 0.283,
      twist: -0.162,
      roll: 0.123 + 0.063 * bank,
      x: 0.026,
      y: 0.355 + 0.063 * bank,
      z: 0.727,
      azimuth: 0,
      elevation: -0.048 + 0.113 * bank,
    }
  }
  if (kind === "plunge") {
    // Gather overhead, bring the shoulders through, then put the point
    // down as both knees fold into the landing.
    const coil = pulse(t, 0, 0.18, 0.28, 0.53)
    const drive = pulse(t, 0.27, 0.59, 0.77, 1)
    const fall = smooth(0.34, 0.68, t)
    const plant = pulse(t, 0.53, 0.7, 0.76, 1)
    return {
      weight: pulse(t, 0, 0.19, 0.76, 1),
      drive,
      coil,
      pivot: 0,
      sweep: 0,
      step: 0.248 * plant,
      advance: 0.116 * drive - 0.06 * coil,
      bend: 0.038 * coil + 0.256 * plant,
      lean: 0.679 * drive - 0.222 * coil,
      twist: 0.14 * coil - 0.117 * drive,
      roll: -0.091 * coil + 0.074 * drive,
      x: 0.071,
      y: mix(1.087, 0.143, fall),
      z: mix(0.255, 0.804, fall),
      azimuth: 0.086 * (1 - fall),
      elevation: mix(2.008, -0.787, fall),
    }
  }
  const side = variant % 2 ? -1 : 1
  const weight = pulse(t, 0, 0.286, 0.764, 1)
  const coil = pulse(t, 0, 0.271, 0.3, 0.51)
  const drive = pulse(t, 0.31, 0.53, 0.606, 0.941)
  const sweep = smooth(0.3, 0.76, t)
  const azimuth = side * mix(1.91, -1.91, sweep)
  const elevation = side > 0 ? mix(0.74, -0.46, sweep) : mix(0.16, -0.17, sweep)
  const turn = azimuth * 0.734
  return {
    weight,
    coil,
    drive,
    azimuth,
    elevation,
    pivot: 0,
    sweep: 0,
    advance: 0.134 * drive - 0.116 * coil,
    bend: 0.13 * coil + 0.158 * drive,
    lean: 0.294 * drive - 0.087 * coil,
    twist: (0.42 * azimuth - 0.071 * side) * weight,
    roll: 0.161 * Math.sin(azimuth) * weight,
    step: 0.272 * weight,
    x: 0.052 + 0.413 * Math.sin(turn),
    y: 0.461 + 0.44 * Math.sin(elevation),
    z: 0.298 + 0.451 * Math.cos(turn),
  }
}

// The throw clock reaches one at the server launch. A supercharged release
// skips the backward motion and goes directly into the follow-through.
export function throwForm(t: number, aiming: number) {
  const throwing = pulse(t, 0, 0.28, 1.1, 1.47)
  const cock = Math.max(aiming, throwing) * (1 - smooth(0.78, 1.016, t))
  const sweep = pulse(t, 0.74, 1, 1.02, 1.39)
  const recover = pulse(t, 1, 1.14, 1.2, 1.47)
  const lift = pulse(t, 0.793, 0.91, 0.932, 1.02)
  return {
    cock,
    sweep,
    recover,
    lift,
    throwing,
    twist: 0.693 * cock - 0.682 * sweep - 0.274 * recover,
    lean: -0.122 * cock + 0.336 * sweep + 0.131 * recover,
    roll: -0.114 * cock + 0.156 * sweep,
  }
}
