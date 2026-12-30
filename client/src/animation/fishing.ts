import { Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import type { Player } from "../../../server/state.js"
import { smooth } from "../../../shared/geography.js"
import { mix, pulse, turn } from "./motion.js"

export type ItemPose = Partial<Pick<Player, "held" | "activity" | "floatX" | "floatZ" | "x" | "z">>

export function fishing(p: ItemPose) {
  return p.held === "rod" && (p.activity === "fishing" || p.activity === "bite")
}

export function seatBearing(p: ItemPose, yaw: number) {
  if (p.floatX === undefined || p.floatZ === undefined || p.x === undefined || p.z === undefined) return 0
  return turn(Math.atan2(p.floatX - p.x, p.floatZ - p.z) - yaw)
}

const offset = new Vector3()

// The right hand owns the grip. Keep the left hand on the reel as the
// rod pivots through the backswing, the throw and the tug on the line.
export function rodGrip(
  wrists: Vector3[], leftTurn: Quaternion, rightTurn: Quaternion,
  hips: number, clearance: number, now: number, castAge: number, biteAge: number, bearing = 0,
) {
  const [left, right] = wrists
  const cast = castAge >= 0
  const windup = cast ? pulse(castAge, 0, 0.12, 0.16, 0.33) : 0
  const follow = cast ? pulse(castAge, 0.16, 0.34, 0.38, 0.7) : 0
  const tug = biteAge >= 0 ? 0.5 + 0.5 * Math.cos(biteAge * 22) : 0
  const breath = Math.sin(now * 2.8)
  const twist = Math.max(-1.24, Math.min(1.24, bearing))
  const overShoulder = Math.max(0, -Math.cos(bearing))
  const reach = 0.356 + 0.4 * clearance - 0.081 * windup + 0.073 * follow
  const across = cast ? 0.093 : 0.16
  const height = hips + 0.255 + 0.012 * breath + 0.224 * windup + 0.166 * overShoulder - 0.034 * tug
  right.set(
    across * Math.cos(twist) + reach * Math.sin(twist),
    height,
    reach * Math.cos(twist) - across * Math.sin(twist),
  )
  const tilt = cast ? 1.07 - 1.23 * windup + 0.21 * follow + 0.125 * tug - 0.37 * overShoulder : 0.55
  Quaternion.FromEulerAnglesToRef(tilt + 0.014 * breath, bearing - 0.045, cast ? 0.04 : -0.19, rightTurn)
  offset.set(-0.167, 0.106, 0.067).applyRotationQuaternionInPlace(rightTurn)
  right.addToRef(offset, left)
  Quaternion.FromEulerAnglesToRef(-0.13, twist + 0.37, -0.48, leftTurn)
}

// The socket under the chin follows each outfit's actual head, including
// crouches. Repeat the short nibble only while the button is still down.
export function foodGrip(
  right: Vector3, rightTurn: Quaternion, hips: number, crown: Vector3,
  clearance: number, now: number, eatAge: number,
) {
  const chew = eatAge >= 0 ? 0.5 + 0.5 * Math.sin(17 * eatAge) : 0
  const lift = smooth(0, 0.22, eatAge)
  right.set(
    mix(0.325 + clearance * 0.56, crown.x + 0.237, lift),
    mix(hips + 0.144 + 0.022 * Math.cos(now * 3.6), crown.y - 0.104 + chew * 0.04, lift),
    mix(0.373 + clearance * 0.39, crown.z + 0.202 + 0.052 * (1 - chew), lift),
  )
  Quaternion.FromEulerAnglesToRef(-0.08, 0.14, mix(0.44, 1.46 - 0.1 * chew, lift), rightTurn)
}
