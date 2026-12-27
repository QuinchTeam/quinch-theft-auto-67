import { smooth } from "../../../shared/terrain.js"
import { mix, Spring } from "./motion.js"

// A jog and sprint shorten the planted part of each stride. A crouch
// takes shorter, quicker steps. Crawling is limited by the hand reach.
export function gaitTiming(
  speed: number,
  jog: number,
  sprint: number,
  lowered: number,
  crawl: number,
  breath: number,
) {
  const pace = jog * (1 - lowered)
  const running = sprint * (1 - lowered)
  const support = mix(0.54 - 0.224 * pace - 0.08 * running, 0.524 - 0.12 * sprint, lowered)
  const cadence = mix(
    0.96 + 0.36 * smooth(0, 2.5, speed) + 0.337 * pace + 0.404 * running,
    mix(1.48 + 0.45 * sprint, 1.12 + 0.41 * sprint, crawl),
    lowered,
  )
  const length = mix(0.93 + 0.095 * pace, 0.846, lowered - crawl)
  const frequency = Math.max(cadence * (1 + 0.015 * breath), speed * mix(support / length, 0.915, crawl))
  return { pace, running, support, frequency }
}

// Shape a reversal of the shoe's travel. The slope at the end is 2.5,
// so the entry and exit velocities can match the planted foot exactly.
function coast(t: number) {
  return t * t * (0.5 + 0.5 * t)
}

export function footPath(
  phase: number,
  speed: number,
  frequency: number,
  support: number,
  jog: number,
  sprint: number,
) {
  const t = phase - Math.floor(phase)
  const progress = t / support
  const length = (speed * support) / frequency
  const touch = length * (0.468 - 0.069 * jog - 0.068 * sprint)
  const heel = -0.214 + 0.048 * jog + 0.064 * sprint
  const push = 0.464 + 0.213 * jog + 0.156 * sprint
  const pivot = (0.063 + 0.046 * jog) * Math.min(1, length)
  if (progress <= 1) {
    const toe = smooth(0.56, 1, progress)
    return {
      progress,
      travel: touch - length * progress + pivot * toe,
      height: 0,
      pitch: heel * (1 - smooth(0, 0.33, progress)) + push * toe,
    }
  }

  // After toe-off the shoe continues back, folds behind the thigh, then
  // reaches past its eventual contact point before sweeping back to land.
  const recover = (t - support) / (1 - support)
  const back = 0.104 + 0.022 * jog
  const reach = 0.894 + 0.005 * jog - 0.061 * sprint
  const slope = (speed * (1 - support)) / (frequency * 2.5)
  const rear = touch - length + pivot - back * slope
  const front = touch + (1 - reach) * slope
  const travel =
    recover < back
      ? rear + back * slope * coast(1 - recover / back)
      : recover > reach
        ? front - (1 - reach) * slope * coast((recover - reach) / (1 - reach))
        : mix(rear, front, smooth(back, reach, recover))
  const peak = 0.41 - 0.08 * jog
  const fold = recover < peak ? recover / peak : (1 - recover) / (1 - peak)
  // Stay long just after push-off and unfold the shin before touchdown.
  const arc = Math.sin(fold * Math.PI * 0.5) * (1 - 0.19 * sprint * Math.sin(fold * Math.PI) ** 2)
  const height = (0.074 + 0.198 * jog + 0.181 * sprint) * arc
  const pitch =
    push +
    (0.143 + 0.329 * jog) * smooth(0, 0.27, recover) -
    (push + 0.143 + 0.329 * jog - heel) * smooth(0.28, 0.9, recover)
  return { progress, travel, height, pitch }
}

// Shoulder, elbow and hand change direction at different times. The upper
// arm drives, the forearm opens on the return and folds as the hand rises.
export class ArmSwing {
  private readonly bend = new Spring(51, 0.84)
  private readonly trail = new Spring(36, 0.86)

  constructor(private readonly side: number) {
    this.bend.value = 0.26
  }

  get wrist() {
    return this.trail.value
  }

  sample(
    angle: number,
    motion: number,
    pace: number,
    sprint: number,
    breath: number,
    dt: number,
    lightStep = 0,
  ) {
    const side = this.side
    const phase = angle + side * 0.045 + 0.041 * breath
    const pump = side * Math.cos(phase) * motion
    const speed = -side * Math.sin(phase) * motion
    const swing = pump * (1 - 0.041 * side + 0.036 * breath)
    const upper =
      -0.137 -
      0.192 * pace +
      (0.327 + 0.292 * pace + 0.107 * sprint - 0.065 * lightStep) * swing -
      0.062 * Math.max(0, -swing) ** 2 * pace
    const flex =
      0.26 +
      0.161 * motion +
      0.929 * pace +
      (0.138 + 0.425 * pace) * swing -
      (0.113 + 0.099 * pace) * speed +
      0.039 * side * motion +
      lightStep * (0.08 + 0.11 * pace * (1 + Math.min(0, swing)) + 0.071 * side * (1 - motion))
    const lower = upper + this.bend.follow(flex, dt)
    this.trail.follow(0.126 * speed - 0.072 * pump, dt)
    return { pump, upper, lower }
  }
}
