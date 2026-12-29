import {
  BOMB_FUSE_MS,
  BOMB_GRAVITY,
  BOMB_SPEED,
  BOMB_THROW_MS,
  SUPER_BOMB_RANGE,
  SUPER_BOMB_SPEED,
  arrowPosition,
  arrowVelocity,
  bombLifetime,
  bombPosition,
  type Bomb,
  type Position,
  type Stance,
} from "../shared/actions.js"
import { attackRunes, type AttackRunes } from "../shared/runes.js"
import { blast, muzzle, opponents, type Battlefield } from "./combat.js"
import { aimPoint, aimedVelocity, barrier, entry, type CombatTarget } from "./sight.js"
import type { Player } from "./state.js"

type Windup = { yaw: number; pitch: number; point?: Position; at: number; runes: AttackRunes }
export type Throw = Windup | { charged: true; eye?: Position; at: number }

export type Grenade = Bomb & {
  runes: AttackRunes
  launched: number
  age: number
  landed?: { at: Position; outside: Position }
}

// The low ballistic arc meets the reticle when it is in range. Beyond it,
// throw for distance. A vertical look still throws straight up or down.
function arc(origin: Position, { yaw, pitch, point }: Windup) {
  if (!point) return arrowVelocity(yaw, pitch, BOMB_SPEED)
  const x = point.x - origin.x,
    z = point.z - origin.z,
    y = point.y - origin.y
  const r = Math.hypot(x, z)
  if (r < 0.001) return arrowVelocity(yaw, pitch, BOMB_SPEED)
  const v2 = BOMB_SPEED ** 2
  const root = v2 ** 2 - BOMB_GRAVITY * (BOMB_GRAVITY * r * r + 2 * y * v2)
  const angle = root < 0 ? Math.max(pitch, Math.PI / 4) : Math.atan2(v2 - Math.sqrt(root), BOMB_GRAVITY * r)
  return arrowVelocity(Math.atan2(x, z), angle, BOMB_SPEED)
}

// Validate the eye against the player at release. A sprint during the
// wind-up can put the old camera beyond the allowed distance at launch.
export function prepareThrow(
  field: Battlefield,
  owner: string,
  p: Player,
  stance: Stance,
  eye: Position | undefined,
  now: number,
): Windup {
  const { yaw, pitch } = p
  const point = aimPoint(muzzle(p, stance), yaw, pitch, 46, eye, opponents(owner, field))
  return { yaw, pitch, point, at: now + BOMB_THROW_MS, runes: attackRunes(p) }
}

export function launch(
  field: Battlefield,
  id: string,
  owner: string,
  p: Player,
  stance: Stance,
  aim: Throw,
): Grenade {
  const origin = muzzle(p, stance)
  const charged = "charged" in aim
  const velocity = charged
    ? aimedVelocity(
        origin,
        p.yaw,
        p.pitch,
        SUPER_BOMB_SPEED,
        SUPER_BOMB_RANGE,
        aim.eye,
        opponents(owner, field),
      )
    : arc(origin, aim)
  const shot: Bomb = { kind: "bomb", id, owner, charged, origin, velocity }
  field.emit(shot)
  return { ...shot, age: 0, launched: aim.at, runes: charged ? attackRunes(p) : aim.runes }
}

function detonate(
  field: Battlefield,
  shot: Grenade,
  at: Position,
  outside: Position,
  targets = opponents(shot.owner, field),
  direct?: CombatTarget,
) {
  const attack = shot.charged ? "superBomb" : "bomb"
  const hit = blast(field, shot.owner, attack, at, outside, shot.runes, targets, direct)
  field.emit({ kind: "impact", id: shot.id, at, attack, hit, age: shot.age })
  return false
}

export function advanceGrenade(shot: Grenade, now: number, field: Battlefield) {
  const age = (now - shot.launched) / 1000
  const limit = bombLifetime(shot)
  const end = Math.min(limit, age)
  const targets = shot.charged ? opponents(shot.owner, field) : []
  // Sweep short chords of the parabola. Normal grenades land on the first
  // solid surface or water. Only a supercharged one detonates on a body.
  while (!shot.landed && shot.age < end) {
    const next = Math.min(end, shot.age + 0.025)
    const from = bombPosition(shot.origin, shot.velocity, shot.age, shot.charged)
    const to = bombPosition(shot.origin, shot.velocity, next, shot.charged)
    const v = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z }
    let contact = barrier(from, v, 0, 1)
    let direct: CombatTarget | undefined
    for (const target of targets) {
      const t = entry(from, v, target, 0, 1, 0.11)
      if (t < contact) {
        contact = t
        direct = target
      }
    }
    if (contact === Infinity && next < limit) {
      shot.age = next
      continue
    }
    contact = Math.min(1, contact)
    shot.age += contact * (next - shot.age)
    const at = arrowPosition(from, v, contact)
    // Offset along the incoming path, so a wall blocks the far side only.
    const outside = bombPosition(shot.origin, shot.velocity, Math.max(0, shot.age - 0.002), shot.charged)
    if (shot.charged) return detonate(field, shot, at, outside, targets, direct)
    shot.landed = { at, outside }
    field.emit({ kind: "fuse", id: shot.id, at, age: shot.age })
  }
  if (shot.landed && (age - shot.age) * 1000 >= BOMB_FUSE_MS)
    return detonate(field, shot, shot.landed.at, shot.landed.outside)
  return true
}
