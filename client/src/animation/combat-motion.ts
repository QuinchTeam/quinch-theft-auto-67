import { PUNCHES, spinProgress, sweepStart, type Strike } from "../../../shared/actions.js"
import { smooth } from "../../../shared/terrain.js"
import { cutAngles, fistPoint, mix, pulse } from "./motion.js"
import { claymoreForm, heavyStrike } from "./heavy-motion.js"

export function boxing(variant: number, t: number) {
  const hand = fistPoint(variant, t)
  const { side, coil, extension, weight } = hand
  const { name } = PUNCHES[variant]
  const low = name === "body"
  const hook = name === "hook"
  const high = name === "overhand"
  const upper = name === "uppercut"
  const load = coil * (upper ? 0.18 : high ? 0.115 : 0.065)
  const drop = low ? 0.195 : high ? 0.127 : upper ? -0.014 : 0.047
  const lunge = name === "jab" ? 0.114 : name === "straight" ? 0.183 : hook ? 0.097 : 0.139
  return {
    hand,
    hook,
    upper,
    low,
    high,
    bend: load + extension * drop,
    lean: (low ? 0.379 : high ? 0.322 : upper ? -0.088 : 0.135) * extension + coil * (upper ? 0.33 : 0.07),
    roll: side * ((low ? 0.16 : 0.089) * extension - 0.105 * coil),
    twist: side * (coil * 0.37 - extension * (hook ? 1.04 : upper ? 0.73 : 0.92)),
    shift: side * (coil * 0.089 - extension * 0.042),
    advance: lunge * extension - 0.057 * coil,
    step: weight * lunge,
  }
}

export function swordForm(
  kind: Exclude<Strike, "punch">,
  variant: number,
  t: number,
  sprint: number,
  air: number,
) {
  if (heavyStrike(kind)) return claymoreForm(kind, variant, t)
  let weight = pulse(t, 0, 0.17, 0.69, 1)
  let advance = 0,
    bend = 0,
    lean = 0,
    twist = 0,
    roll = 0,
    pivot = 0
  let x = 0,
    y = 0,
    z = 0,
    azimuth = 0,
    elevation = 0
  let step = 0,
    coil = 0,
    sweep = 0,
    drive = 0
  if (kind === "cut") {
    const blade = cutAngles(variant, t)
    const overhead = variant === 2
    const arm = cutAngles(variant, Math.min(1, t + 0.042))
    drive = pulse(t, 0.164, 0.395, 0.514, 0.854)
    coil = pulse(t, 0, 0.148, 0.16, 0.36)
    azimuth = blade.azimuth
    elevation = blade.elevation + air * (0.37 * coil - 0.44 * drive) - sprint * 0.19 * drive
    const arc = arm.azimuth * 0.83
    x = 0.123 + Math.sin(arc) * 0.566
    y = 0.39 + 0.46 * Math.sin(arm.elevation) + 0.095 * air + 0.076 * sprint
    z = 0.17 + Math.cos(arc) * (0.56 + (overhead ? 0.036 : 0.09) * drive)
    twist = (arm.azimuth * 0.495 - 0.225 * drive) * weight
    advance = drive * (0.13 + 0.082 * sprint) - 0.049 * coil
    bend = drive * (overhead ? 0.134 : 0.084) + 0.065 * coil
    lean = (0.127 + (overhead ? 0.231 : 0.055) + 0.137 * air) * drive - 0.078 * coil
    roll = 0.126 * Math.sin(arm.azimuth) * weight
    step = 0.192 * weight
  } else if (kind === "spin") {
    // Set the rear foot, extend the point, then open the shoulder for one low sweep.
    coil = pulse(t, 0, 0.117, 0.131, 0.243)
    drive = pulse(t, 0.126, 0.246, 0.288, 0.414)
    sweep = pulse(t, 0.286, 0.409, 0.864, 1)
    weight = pulse(t, 0, 0.115, 0.88, 1)
    pivot = -2 * Math.PI * spinProgress(t)
    const bank = Math.sin(Math.PI * spinProgress(t))
    const opening = smooth(0.286, 0.401, t)
    azimuth = mix(1.53 * (1 - drive), sweepStart, opening)
    elevation = 0.21 * coil + 0.06 * drive + (-0.07 + 0.16 * bank) * sweep
    x = 0.398 + 0.401 * sweep - 0.327 * drive
    y = 0.287 + 0.12 * drive + 0.009 * sweep - 0.13 * coil
    z = 0.067 - 0.37 * coil + 0.963 * drive + 0.147 * sweep
    twist = 0.536 * coil - 0.88 * drive - 0.19 * sweep
    bend = 0.178 * coil + 0.128 * drive + (0.16 + bank * 0.096) * sweep
    lean = 0.186 * coil + 0.298 * drive + (0.383 + 0.321 * bank) * sweep
    roll = -0.176 * coil + (0.146 + 0.158 * bank) * sweep
    advance = -0.145 * coil + 0.199 * drive + 0.075 * sweep
    step = 0.23 * weight
  } else {
    const flying = kind === "airDash"
    weight = pulse(t, 0, 0.105, 0.76, 1)
    coil = pulse(t, 0, 0.084, 0.11, 0.221)
    drive = pulse(t, 0.107, 0.238, 0.687, 0.941)
    const finish = pulse(t, 0.609, 0.784, 0.791, 1)
    bend = (flying ? 0.076 : 0.204) * drive + 0.205 * coil + 0.082 * finish
    lean = coil * 0.231 + drive * (flying ? 1.068 : 0.591) + 0.193 * finish
    roll = coil * 0.13 - drive * (flying ? 0.61 : 0.177) + finish * 0.315
    twist = 0.613 * coil - 0.656 * drive + 0.337 * finish
    advance = drive * (flying ? 0.06 : 0.169) - 0.108 * coil
    azimuth = coil * 0.593 - 0.037 * drive + (flying ? -1.187 : 0.63) * finish
    elevation = coil * 0.258 + (flying ? -0.078 : 0.043) * drive - 0.353 * finish
    x = 0.259 + 0.286 * coil - 0.196 * drive + (flying ? -0.63 : 0.28) * finish
    y = 0.369 - 0.116 * coil + (flying ? -0.267 : 0.013) * drive + 0.071 * finish
    z = 0.194 - 0.32 * coil + 0.923 * drive
    step = 0.184 * weight
  }
  return {
    weight,
    advance,
    bend,
    lean,
    twist,
    roll,
    pivot,
    x,
    y,
    z,
    azimuth,
    elevation,
    step,
    coil,
    sweep,
    drive,
  }
}
