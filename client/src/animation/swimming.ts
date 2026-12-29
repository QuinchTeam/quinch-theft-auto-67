import { smooth } from "../../../shared/terrain.js"
import { damp, mix, pulse } from "./motion.js"

export type SwimContact = "left" | "right" | "both" | "glide"

// One cycle is a breaststroke or a pair of freestyle pulls. Keeping its
// phase through a change of pace avoids restarting either arm mid-reach.
export class SwimStroke {
  private phase = 0
  private effort = 0
  private fast = 0

  sample(speed: number, sprint: boolean, dive: number, dt: number) {
    this.effort = mix(this.effort, smooth(0.2, 2.85, speed), damp(12, dt))
    this.fast = mix(this.fast, sprint ? smooth(0.3, 2.95, speed) : 0, damp(9, dt))
    const effort = Math.max(this.effort, 0.86 * dive)
    const fast = this.fast
    const previous = this.phase
    const next = previous + dt * (0.52 + 0.29 * effort + 0.37 * fast)
    this.phase = next % 1
    const phase = this.phase
    const crosses = (t: number) => (previous < t ? t : t + 1) <= next
    let contact: SwimContact = "glide"
    if (speed > 0.55 && dive < 0.3) {
      if (fast > 0.5) {
        if (crosses(0.48)) contact = "left"
        else if (crosses(0.98)) contact = "right"
      } else if (crosses(0.14)) contact = "both"
    }
    const angle = phase * 2 * Math.PI
    const scull = Math.sin(angle)
    const reach = Math.cos(angle)
    const pull = pulse(phase, 0.075, 0.46, 0.55, 0.815)
    const spread = pulse(phase, 0.05, 0.32, 0.35, 0.57)
    const breath = pulse(phase, 0.18, 0.415, 0.51, 0.76) * smooth(0.53, 0.92, effort) * (1 - dive)
    // Gather the heels after the catch. Turn the feet out and sweep them
    // together as the arms extend into the glide.
    const fold = pulse(phase, 0.25, 0.534, 0.58, 0.79)
    const kick = pulse(phase, 0.46, 0.665, 0.706, 0.9)
    const flutter = Math.sin(3 * angle - 0.42)
    const inhale = pulse(phase, 0.52, 0.705, 0.795, 0.96) * fast * (1 - dive)
    const cruise = (idle: number, breast: number, crawl: number) => mix(mix(idle, breast, effort), crawl, fast)
    const pitch = cruise(0.18, 1.145 - 0.195 * breath, 1.35 - 0.053 * inhale)
    return {
      contact,
      pitch: mix(pitch, mix(1.16, 1.39, effort), dive),
      rise: cruise(-0.039 + 0.012 * scull, 0.004 + 0.054 * breath, 0.014 + 0.014 * flutter),
      roll: -0.343 * fast * scull,
      inhale,
      limb(side: number, hipsY: number) {
        const beat = flutter * side
        // The working hand pulls under the chest. The opposite elbow leads
        // the hand out of the water on the shorter return to full extension.
        const t = (phase + (side < 0 ? 0.5 : 0)) % 1
        const sweep = Math.PI * (smooth(0, 0.58, t) + smooth(0.58, 1, t))
        const catchArm = Math.max(0, Math.sin(sweep))
        const recover = Math.max(0, -Math.sin(sweep))
        return {
          ankleX: side * cruise(0.215 + 0.095 * side * reach, 0.108 + 0.105 * fold + 0.272 * kick, 0.117),
          ankleY: hipsY + cruise(-0.69 + 0.12 * side * scull, -0.257 + 0.227 * fold - 0.061 * kick, -0.146 + 0.169 * beat) + 0.115 * dive,
          ankleZ: cruise(-0.175 - 0.166 * side * reach, -0.863 + 0.417 * fold + 0.073 * kick, -0.88 + 0.029 * beat),
          kneeX: side * cruise(0.595, 0.334 + 0.974 * fold, 0.1),
          kneeY: cruise(-0.13, -0.744, -0.97),
          toe: cruise(0.447 + 0.218 * side * scull, 1.23 - 0.736 * fold, 1.24 + 0.18 * beat),
          toeOut: side * (1 - fast) * effort * (0.58 * fold + 0.27 * kick),
          handX: side * cruise(0.548 + 0.133 * reach, 0.12 + 0.545 * spread, 0.227 + 0.139 * catchArm + 0.267 * recover),
          // Offsets from the animated shoulder in character space.
          handY: cruise(-0.414 + 0.056 * scull, -0.151 - 0.288 * pull, -0.096 - 0.472 * catchArm + 0.237 * recover),
          handZ: cruise(0.242 + 0.174 * scull, 0.65 - 0.605 * pull, 0.658 * Math.cos(sweep)),
          elbowY: cruise(-0.3, 0.23, 0.25 + 0.97 * recover),
          wrist: cruise(-0.115 * reach, 0.25 * spread - 0.065, 0.236 * catchArm - 0.12 * recover),
        }
      },
    }
  }
}
