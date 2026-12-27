import { Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { foregrip } from "../characters/ranged.js"
import { armLength } from "../characters/rig.js"
import { mix } from "./motion.js"

type Grip = {
  wrists: Vector3[]
  leftShoulder: Vector3
  rightShoulder: Vector3
  leftTurn: Quaternion
  rightTurn: Quaternion
  hips: number
  clearance: number
  aim: number
  pitch: number
  kick: number
  swing: number
  crawl: number
  crouch: number
  slope: Vector3
}

const offset = new Vector3()
const tilt = Quaternion.Identity()

function level(rotation: Quaternion, { slope, crawl, aim }: Grip) {
  if (crawl * aim < 0.0001) return
  Quaternion.FromEulerAnglesToRef(slope.x * aim, 0, slope.z * aim, tilt)
  tilt.conjugateInPlace()
  tilt.multiplyToRef(rotation, rotation)
}

// Constrain the rigid two-hand grip to the intersection of the arms' reach.
// The supporting hand must stay on the wood even while crawling on a slope.
function limit(wrist: Vector3, shoulder: Vector3) {
  const reach = armLength * 1.985
  const distance = Vector3.Distance(wrist, shoulder)
  if (distance > reach) Vector3.LerpToRef(shoulder, wrist, reach / distance, wrist)
}

export function aimRifle(p: Grip) {
  const {
    wrists: [left, right],
    rightTurn,
    leftTurn,
    aim,
    pitch,
    kick,
    swing,
    crawl,
    crouch,
    clearance,
  } = p
  const extra = clearance * 0.53
  // Keep the stock beside the cheek for broad shoulders in a prone hold.
  const brace = Math.max(0, clearance - 0.07) * crawl * aim
  const y = mix(p.hips + 0.263 - 0.032 * crouch, 0.191 + clearance * 0.32, crawl)
  const back = 0.058 * kick
  const lift = aim * Math.sin(pitch)
  right.set(
    mix(0.274 + extra, 0.135 + extra * 0.28, aim) + 0.119 * crawl + 0.64 * brace,
    y + aim * 0.079 + 0.025 * swing * (1 - aim) + 0.225 * lift + 0.021 * kick - 0.76 * brace,
    mix(0.314 + extra, 0.239 + extra - 0.052 * lift * lift, aim) + 0.48 * crawl - 1.13 * brace - back,
  )
  Quaternion.FromEulerAnglesToRef(
    mix(0.246 - 0.172 * crawl + 0.069 * swing, -pitch, aim) - 0.046 * kick,
    mix(-0.905, 0, aim),
    -0.181 * (1 - aim) - 0.824 * crawl,
    rightTurn,
  )
  level(rightTurn, p)
  offset.set(...foregrip).applyRotationQuaternionInPlace(rightTurn)
  for (let i = 0; i < 3; i++) {
    limit(right, p.rightShoulder)
    right.addToRef(offset, left)
    limit(left, p.leftShoulder)
    left.subtractToRef(offset, right)
  }
  Quaternion.FromEulerAnglesToRef(0, 0, 1.42, tilt)
  rightTurn.multiplyToRef(tilt, leftTurn)
}

export function aimWand(p: Grip) {
  const {
    wrists: [left, right],
    rightTurn,
    aim,
    pitch,
    kick,
    swing,
    crawl,
    crouch,
    clearance,
  } = p
  const base = mix(p.hips + 0.227 + crouch * 0.062, 0.358 + 0.364 * clearance, crawl)
  const extent = 0.582 - kick * 0.162
  right.set(
    mix(0.39 + clearance * 0.74, 0.238 + clearance * 0.56, aim),
    base + mix(0.085 * swing, 0.153 + 0.46 * Math.sin(pitch) + kick * 0.056, aim),
    0.423 * crawl + mix(0.291 - 0.088 * swing, extent * Math.cos(pitch), aim),
  )
  Quaternion.FromEulerAnglesToRef(
    mix(-0.983 - 0.111 * swing + 0.535 * crawl, -pitch, aim) - 0.119 * kick,
    0.251 * (1 - aim),
    0.124 + aim * 1.369,
    rightTurn,
  )
  level(rightTurn, p)
  // Open the other palm beside the crystal as the charge gathers.
  left.x = mix(left.x, -0.325 - clearance * 0.6 - 0.16 * kick, aim)
  left.y = mix(left.y, base + 0.18 + 0.18 * Math.sin(pitch), aim)
  left.z = mix(left.z, 0.375 + 0.324 * crawl - 0.48 * kick, aim)
}
