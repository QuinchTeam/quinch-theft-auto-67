import { Bone } from "@babylonjs/core/Bones/bone.js"
import { Skeleton } from "@babylonjs/core/Bones/skeleton.js"
import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import { smooth } from "../../../shared/terrain.js"
import { Spring } from "../animation/motion.js"

export const armLength = 0.354
export const legLength = 0.462
const down = new Vector3(0, -1, 0)
const axis = new Vector3()
const bend = new Vector3()
const first = new Vector3()
const second = new Vector3()
const inverse = Quaternion.Identity()
const delta = Quaternion.Identity()
const local = new Vector3()
const previous = new Vector3()
const center = new Vector3()
const elbow = new Vector3()
const correction = new Vector3()

// Pose in character space, store local rotations on the hierarchy. The same
// joints drive the deforming fabric, rigid accessories and gameplay effects.
export class Joint {
  readonly node: TransformNode
  readonly bone: Bone
  readonly index: number
  readonly bind: Vector3
  readonly position = new Vector3()
  readonly orientation = Quaternion.Identity()
  private readonly local = Quaternion.Identity()

  constructor(skeleton: Skeleton, parent: Joint | TransformNode, name: string, x: number, y: number, z = 0) {
    const previous = parent instanceof Joint ? parent : null
    this.node = new TransformNode(name, skeleton.getScene())
    this.node.parent = parent instanceof Joint ? parent.node : parent
    this.node.position.set(x, y, z)
    this.node.rotationQuaternion = this.local
    this.bind = this.node.position.clone()
    if (previous) this.bind.addInPlace(previous.bind)
    this.index = skeleton.bones.length
    this.bone = new Bone(name, skeleton, previous?.bone ?? null, Matrix.Translation(x, y, z))
    this.bone.linkTransformNode(this.node)
  }

  // Use the fixed bind offset even during extreme reaches. Moving the endpoint
  // independently would pull weapons, hands and shoes away from their sockets.
  locate(parent: Joint) {
    this.position
      .copyFrom(this.node.position)
      .applyRotationQuaternionInPlace(parent.orientation)
      .addInPlace(parent.position)
  }

  orient(parent: Joint, absolute: Quaternion) {
    this.orientation.copyFrom(absolute)
    parent.orientation.conjugateToRef(inverse)
    inverse.multiplyToRef(absolute, this.local)
  }

  rotate(parent: Joint | null, x: number, y: number, z: number) {
    Quaternion.FromEulerAnglesToRef(x, y, z, this.local)
    if (parent) {
      this.locate(parent)
      parent.orientation.multiplyToRef(this.local, this.orientation)
    } else {
      this.position.copyFrom(this.node.position)
      this.orientation.copyFrom(this.local)
    }
  }
}

// Approximate the jacket by an elliptical capsule aligned to the chest.
// Pick a tangent on the arm's own side. A hand crossing the centre line
// then passes in front of the chest, even during a fast change of heading.
function clearChest(point: Vector3, chest: Joint, side: number, weight: number) {
  const padding = 0.059
  point.subtractToRef(chest.position, local)
  local.applyRotationQuaternionInPlace(chest.orientation.conjugateToRef(inverse))
  const height = Math.max(0, local.y - 0.174, -0.206 - local.y) / (0.098 + padding)
  if (height >= 1) return false
  const x = side * local.x,
    z = local.z
  const angle = (smooth(-0.074, 0.244, Math.max(0, x) - z) * Math.PI) / 2
  const lateral = Math.sin(angle),
    forward = Math.cos(angle)
  const radius = Math.hypot((0.237 + padding) * lateral, (0.157 + padding) * forward)
  const depth = Math.sqrt(1 - height * height) * radius - lateral * x - forward * z
  if (depth <= 0) return false
  correction.set(side * lateral * depth, 0, forward * depth).applyRotationQuaternionInPlace(chest.orientation)
  correction.scaleAndAddToRef(weight, point)
  return true
}

// The elbow moves on a circle perpendicular to the shoulder-wrist line.
// Clip that circle against the side of the jacket and take the nearest
// feasible bend. This preserves both bone lengths and the contact point.
function clearElbow(chest: Joint, side: number, radius: number, distance: number, width: number) {
  chest.orientation.conjugateToRef(inverse)
  center.subtractToRef(chest.position, local)
  center.addToRef(bend, elbow)
  elbow.subtractInPlace(chest.position).applyRotationQuaternionInPlace(inverse)
  second.copyFrom(local)
  axis.scaleAndAddToRef(distance * 0.5, second)
  second.applyRotationQuaternionInPlace(inverse)
  const y = Math.max(0, elbow.y - 0.17, -0.202 - elbow.y)
  if (y >= 0.16) return
  const outward = Math.max(0.105, side * (elbow.x * 0.62 + second.x * 0.38))
  const forward = Math.max(-0.11, elbow.z * 0.62 + second.z * 0.38)
  const angle = Math.atan2(forward, outward)
  const x = side * Math.cos(angle),
    z = Math.sin(angle)
  const shell = Math.hypot(x * width, z * 0.238) * Math.sqrt(1 - (y / 0.16) ** 2)
  const plane = shell + Math.min(0.052, Math.max(0, shell - x * second.x - z * second.z))
  if (x * elbow.x + z * elbow.z >= plane) return
  correction.set(x, 0, z).applyRotationQuaternionInPlace(chest.orientation)
  const gap = plane - Vector3.Dot(correction, local)
  axis.scaleAndAddToRef(-Vector3.Dot(axis, correction), correction)
  const scale = correction.length()
  if (scale < 0.00001) return
  correction.scaleInPlace(1 / scale)
  const offset = Math.min(radius, Math.max(-radius, gap / scale))
  correction.scaleAndAddToRef(-Vector3.Dot(correction, bend), bend)
  if (bend.lengthSquared() < 1e-10) Vector3.CrossToRef(axis, correction, bend)
  bend.normalize().scaleInPlace(Math.sqrt(Math.max(0, radius * radius - offset * offset)))
  correction.scaleAndAddToRef(offset, bend)
}

class Chain {
  readonly upper: Joint
  readonly lower: Joint
  readonly end: Joint
  readonly fold: Joint
  readonly length: number
  private readonly minReach: number
  private readonly parent: Joint
  private readonly side: number
  private readonly swivel = new Spring(76, 0.86)
  private readonly lastBend = new Vector3()

  constructor(skeleton: Skeleton, parent: Joint, side: number, arm: boolean) {
    const prefix = side < 0 ? "left " : "right "
    const length = arm ? armLength : legLength
    this.parent = parent
    this.side = side
    this.length = length
    this.minReach = length * (arm ? 0.53 : 0.58)
    this.upper = new Joint(
      skeleton,
      parent,
      prefix + (arm ? "shoulder" : "hip"),
      side * (arm ? 0.16 : 0.106),
      0,
    )
    this.lower = new Joint(skeleton, this.upper, prefix + (arm ? "elbow" : "knee"), 0, -length)
    this.end = new Joint(skeleton, this.lower, prefix + (arm ? "wrist" : "ankle"), 0, -length)
    this.fold = new Joint(skeleton, this.upper, prefix + (arm ? "sleeve fold" : "knee fold"), 0, -length)
  }

  // Each segment points along local -Y. Solve an equal-length two-bone
  // chain in character space, using the pole to choose the knee or elbow side.
  solve(goal: Vector3, pole: Vector3, dt: number, chest?: Joint, lock = 0, elbowInset = 0) {
    const { upper, lower, end, length, parent, fold } = this
    upper.locate(parent)
    if (chest && lock < 1) clearChest(goal, chest, this.side, 1 - lock)
    goal.subtractToRef(upper.position, axis)
    // Near full reach a millimetre of wrist or ankle travel can move the
    // elbow or knee several centimetres. Ease into the stop without changing
    // bone lengths. Preserve exact hand placement on the bowstring.
    const maxReach = length * 1.998
    const reach = Math.max(this.minReach, axis.length())
    const ease = length * 0.068 * (1 - lock)
    const distance =
      Math.abs(reach - maxReach) < ease
        ? maxReach - (maxReach + ease - reach) ** 2 / (4 * ease)
        : Math.min(reach, maxReach)
    if (axis.lengthSquared() < 1e-8) axis.copyFrom(down)
    axis.normalize()
    bend.copyFrom(pole)
    axis.scaleAndAddToRef(-Vector3.Dot(axis, pole), bend)
    if (bend.lengthSquared() < 0.00001) {
      Vector3.CrossToRef(axis, Math.abs(axis.z) > 0.9 ? down : Vector3.Forward(), bend)
    }
    const radius = Math.sqrt(length * length - distance * distance * 0.25)
    bend.normalize()
    // Dampen swivel about the reach axis. Near a straight arm or leg the
    // pole can pass through that axis without flipping a joint by 180°.
    previous.copyFrom(this.lastBend)
    axis.scaleAndAddToRef(-Vector3.Dot(previous, axis), previous)
    if (previous.lengthSquared() > 0.0001) {
      previous.normalize()
      Vector3.CrossToRef(previous, bend, first)
      const error = Math.atan2(Vector3.Dot(first, axis), Vector3.Dot(previous, bend))
      this.swivel.value = 0
      const limit = dt * 24
      const angle = Math.max(-limit, Math.min(limit, this.swivel.follow(error, dt)))
      Quaternion.RotationAxisToRef(axis, angle, delta)
      bend.copyFrom(previous).applyRotationQuaternionInPlace(delta)
    }
    bend.scaleInPlace(radius)
    if (chest) {
      center.copyFrom(upper.position)
      axis.scaleAndAddToRef(distance * 0.5, center)
      clearElbow(chest, this.side, radius, distance, 0.312 - elbowInset)
    }
    this.lastBend.copyFrom(bend).normalize()
    axis.scaleToRef(0.5 * distance, first)
    first.subtractToRef(bend, second)
    first.addInPlace(bend).normalize()
    second.normalize()
    Quaternion.FromUnitVectorsToRef(down, first, upper.orientation)
    upper.orient(parent, upper.orientation)
    lower.locate(upper)
    // Carry the upper bone's twist down the chain. A half-angle helper keeps
    // the fabric round where linear blending would pinch a tightly bent joint.
    Quaternion.FromUnitVectorsToRef(first, second, delta)
    delta.multiplyToRef(upper.orientation, lower.orientation)
    lower.orient(upper, lower.orientation)
    Quaternion.SlerpToRef(upper.orientation, lower.orientation, 0.5, fold.orientation)
    fold.orient(upper, fold.orientation)
    end.locate(lower)
  }

  point(rotation: Quaternion) {
    this.end.orient(this.lower, rotation)
  }
}

export function createRig(pivot: TransformNode) {
  const scene = pivot.getScene()
  const skeleton = new Skeleton("traveler", "traveler-" + pivot.uniqueId, scene)
  skeleton.useTextureToStoreBoneMatrices = false
  pivot.onDisposeObservable.addOnce(() => skeleton.dispose())
  const hips = new Joint(skeleton, pivot, "hips", 0, 0)
  const spine = new Joint(skeleton, hips, "spine", 0, 0.112)
  const chest = new Joint(skeleton, spine, "chest", 0, 0.168)
  const neck = new Joint(skeleton, chest, "neck", 0, 0.318)
  const crown = new Joint(skeleton, neck, "head", 0, 0.16)
  const hair = new Joint(skeleton, chest, "hair", 0, 0.38, -0.103)
  const nod = new Spring(28, 0.83)
  const glance = new Spring(30, 0.84)
  const tilt = new Spring(26, 0.85)
  const torso = new TransformNode("chest accessories", scene)
  torso.parent = chest.node
  torso.position.y = -chest.bind.y
  const sides = [-1, 1].map((side) => {
    const collar = new Joint(skeleton, chest, (side < 0 ? "left" : "right") + " clavicle", side * 0.063, 0.19)
    const arm = new Chain(skeleton, collar, side, true)
    const leg = new Chain(skeleton, hips, side, false)
    const hem = new Joint(skeleton, hips, (side < 0 ? "left" : "right") + " hem", 0, 0)
    return { side, collar, arm, leg, hem }
  })

  function bendSpine(torsoRotation: Vector3) {
    Quaternion.FromEulerAnglesToRef(torsoRotation.x, torsoRotation.y, torsoRotation.z, chest.orientation)
    Quaternion.SlerpToRef(hips.orientation, chest.orientation, 0.55, spine.orientation)
    spine.locate(hips)
    spine.orient(hips, spine.orientation)
    chest.locate(spine)
    chest.orient(spine, chest.orientation)
  }
  // Distribute head motion over the neck and skull. The neck absorbs
  // weight changes while the eyes stay on the intended line of sight.
  function look(pitch: number, yaw: number, roll: number, dt: number) {
    neck.rotate(
      chest,
      nod.follow(0.53 * pitch, dt),
      glance.follow(0.57 * yaw, dt),
      tilt.follow(0.5 * roll, dt),
    )
    Quaternion.FromEulerAnglesToRef(pitch, yaw, roll, delta)
    neck.node.rotationQuaternion!.conjugateToRef(inverse)
    inverse.multiplyToRef(delta, crown.node.rotationQuaternion!)
    crown.locate(neck)
    neck.orientation.multiplyToRef(crown.node.rotationQuaternion!, crown.orientation)
  }
  return { pivot, skeleton, hips, spine, chest, neck, crown, hair, torso, sides, bendSpine, look }
}

export type TravelerRig = ReturnType<typeof createRig>
