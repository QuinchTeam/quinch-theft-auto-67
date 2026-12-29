import { Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { foregrip } from "../characters/ranged.js"
import { claymoreTip, secondGrip } from "../characters/heavy.js"
import { armLength } from "../characters/rig.js"
import { mix } from "./motion.js"
import type { claymoreForm, throwForm } from "./heavy-motion.js"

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

function twoHands(p: Grip) {
  const [left, right] = p.wrists
  for (let i = 0; i < 3; i++) {
    limit(right, p.rightShoulder)
    right.addToRef(offset, left)
    limit(left, p.leftShoulder)
    left.subtractToRef(offset, right)
  }
}

export function aimRifle(p: Grip, scoped = false) {
  const {
    wrists: [, right],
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
  // Bring the ocular lens to the shooting eye. The prone pose already
  // shoulders the weapon on its side, keeping the optic clear of the ground.
  const shoulder = scoped ? aim * (1 - crawl) : 0
  right.set(
    mix(0.274 + extra, 0.135 + extra * 0.28, aim) + 0.119 * crawl + 0.64 * brace - 0.032 * shoulder,
    y + aim * 0.079 + 0.025 * swing * (1 - aim) + 0.225 * lift + 0.021 * kick - 0.76 * brace +
      (0.151 - 0.074 * crouch) * shoulder,
    mix(0.314 + extra, 0.239 + extra - 0.052 * lift * lift, aim) + 0.48 * crawl - 1.13 * brace - back +
      0.087 * shoulder,
  )
  Quaternion.FromEulerAnglesToRef(
    mix(0.246 - 0.172 * crawl + 0.069 * swing, -pitch, aim) - 0.046 * kick,
    mix(-0.905, 0, aim),
    -0.181 * (1 - aim) - 0.824 * crawl,
    rightTurn,
  )
  level(rightTurn, p)
  offset.set(...foregrip).applyRotationQuaternionInPlace(rightTurn)
  twoHands(p)
  Quaternion.FromEulerAnglesToRef(0, 0, 1.42, tilt)
  rightTurn.multiplyToRef(tilt, leftTurn)
}

export function braceClaymore(p: Grip, form: ReturnType<typeof claymoreForm> | null) {
  const {
    wrists: [, right],
    rightTurn,
    leftTurn,
    swing,
    crawl,
    crouch,
  } = p
  const weight = form?.weight ?? 0
  const guard = 1 - weight
  // At rest, lean the broad face back over the right shoulder. When prone,
  // bring the pommel forward and keep both wrists clear of the slope.
  right.set(
    (0.197 - 0.23 * p.clearance) * guard + (form?.x ?? 0) * weight,
    p.hips + (0.234 + 0.033 * swing + 0.068 * crouch) * guard + (form?.y ?? 0) * weight - crawl * 0.117,
    (0.406 + 0.51 * p.clearance - 0.036 * swing) * guard + (form?.z ?? 0) * weight + 0.475 * crawl,
  )
  const azimuth = (1.37 - 0.84 * crawl) * guard + (form?.azimuth ?? 0) * weight
  const angle = (0.966 + 0.055 * swing - 0.63 * crawl) * guard + (form?.elevation ?? 0) * weight
  // At the bottom of a plunge, set the point on the floor instead of
  // driving the long blade through the terrain.
  const floor = -Math.min(1, Math.max(0, right.y - 0.055) / claymoreTip)
  const elevation = Math.max(angle, Math.asin(floor))
  Quaternion.FromEulerAnglesToRef(Math.PI / 2 - elevation, azimuth, 0, rightTurn)
  // Roll around the blade's own axis so the cutting edge follows the
  // swing without changing the azimuth used for hit detection.
  Quaternion.FromEulerAnglesToRef(0, 0.713 + 0.337 * guard, 0, tilt)
  rightTurn.multiplyInPlace(tilt)
  offset.set(0, -secondGrip, 0).applyRotationQuaternionInPlace(rightTurn)
  twoHands(p)
  leftTurn.copyFrom(rightTurn)
}

export function aimBomb(p: Grip, form: ReturnType<typeof throwForm>) {
  const {
    wrists: [left, right],
    rightTurn,
    hips,
    swing,
    pitch,
    crawl,
    clearance,
  } = p
  const { cock, sweep, recover, lift, throwing } = form
  const base = mix(hips + 0.21, 0.353 + clearance * 0.52, crawl)
  right.set(
    0.388 + clearance * 0.8 + 0.107 * cock - 0.25 * sweep - 0.341 * recover,
    base +
      0.055 * swing +
      0.561 * cock +
      (0.333 + 0.41 * Math.sin(pitch)) * sweep +
      0.337 * lift -
      0.131 * recover,
    0.278 + 0.417 * crawl - 0.067 * swing - 0.514 * cock + 0.553 * Math.cos(pitch) * sweep,
  )
  const balance = Math.max(cock, throwing)
  left.x = mix(left.x, -0.273 - 0.192 * sweep, balance)
  left.y = mix(left.y, base + 0.209 * cock - 0.139 * sweep, balance)
  left.z = mix(left.z, 0.499 * crawl + 0.608 * cock - 0.223 * sweep, balance)
  Quaternion.FromEulerAnglesToRef(-0.21 - 0.338 * cock + 0.738 * sweep, -0.434 * cock, -0.24, rightTurn)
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
