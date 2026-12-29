import {
  BEAM_RANGE,
  BLAST_RADIUS,
  BOMB_RADIUS,
  PLUNGE_RADIUS,
  HIT_HEIGHT,
  HIT_RADIUS,
  PUNCHES,
  SHOT_HEIGHT,
  arrowPosition,
  missiles,
  spinProgress,
  strikeTiming,
  sweepStart,
  type Attack,
  type Effect,
  type Missile,
  type Position,
  type Stance,
  type Strike,
} from "../shared/actions.js"
import { afloat, FLOAT_DEPTH, waterLevel } from "../shared/baguio/water.js"
import { beaconRange } from "../shared/battle.js"
import { SNIPER_RANGE, attackRunes, type AttackRunes } from "../shared/runes.js"
import { feet } from "./movement.js"
import { aimedVelocity, barrier, entry, type CombatTarget } from "./sight.js"
import type { Player } from "./state.js"

export type { CombatTarget }
export type CombatHooks = {
  targets: () => Iterable<CombatTarget>
  hit: (owner: string, target: CombatTarget, attack: Attack, runes?: AttackRunes) => void
}

export type Battlefield = {
  players: Map<string, Player>
  emit: (effect: Effect) => void
  displace: (id: string, player: Player, x: number, z: number) => void
  hooks?: CombatHooks
}
// Keep launch-time modifiers on the server, separate from the public visual effects.
type Contacts = { struck: Set<string>; runes?: AttackRunes }
export type Flight = Missile & Contacts & { age: number; volleyLives?: Map<string, number> }
export type Swing = Extract<Effect, { kind: Strike }> & Contacts & { start: number; last: number }
const arrowOffset = 0.17
const beams = {
  beam: { range: BEAM_RANGE, margin: 0.16, piercing: true, push: 1.2 },
  lightning: { range: BEAM_RANGE, margin: 0.24, piercing: false, push: 0.5 },
  storm: { range: BEAM_RANGE, margin: 0.42, piercing: true, push: 1.2 },
  sniper: { range: SNIPER_RANGE, margin: 0, piercing: false, push: 0 },
}

export function opponents(owner: string, { players, hooks }: Battlefield, volleyLives?: ReadonlyMap<string, number>) {
  const targets: CombatTarget[] = []
  // A blast, beam or melee contact can destroy the victim's beacon as
  // it kills them. Resolve that destruction before picking their respawn.
  if (hooks)
    for (const target of hooks.targets())
      if (target.kind !== "spawn" || target.id !== owner) targets.push(target)
  for (const [id, p] of players) {
    if (id === owner) continue
    const life = volleyLives?.get(id)
    if (life !== undefined && life !== p.deaths) continue
    targets.push({
      kind: "player",
      id,
      x: p.x,
      y: afloat(p.x, p.z, feet(p), p.dive),
      z: p.z,
      height: HIT_HEIGHT[p.stance as Stance],
      radius: HIT_RADIUS,
    })
  }
  return targets
}

function key(target: CombatTarget) {
  return target.kind + ":" + target.id
}

function hit(
  field: Battlefield,
  owner: string,
  target: CombatTarget,
  attack: Attack,
  runes: AttackRunes | undefined,
  dx = 0,
  dz = 0,
) {
  const player = target.kind === "player" && field.players.get(target.id)
  // Apply impulse before resolving a defeat. A respawn must stay at its own foothold.
  if (player && (dx || dz)) field.displace(target.id, player, dx, dz)
  field.hooks?.hit(owner, target, attack, runes)
}

export function muzzle(p: Player, stance: Stance) {
  const floor = feet(p)
  return {
    x: p.x,
    y: p.dive
      ? afloat(p.x, p.z, floor, p.dive) + FLOAT_DEPTH
      : Math.max(waterLevel(p.x, p.z, floor) + 0.28, afloat(p.x, p.z, floor) + SHOT_HEIGHT[stance]),
    z: p.z,
  }
}

export function fireMissile(
  kind: Missile["kind"],
  id: string,
  owner: string,
  p: Player,
  stance: Stance,
  charged: boolean,
  eye?: Position,
  field?: Battlefield,
): Missile {
  const origin = muzzle(p, stance)
  const { speed, range } = missiles[kind]
  const targets = eye && field ? opponents(owner, field) : undefined
  const velocity = aimedVelocity(origin, p.yaw, p.pitch, speed, range, eye, targets)
  const shot = { id, owner, origin, velocity }
  return kind === "arrow" ? { kind, charged, ...shot } : { kind, ...shot }
}

export function pairedArrows(shot: Extract<Missile, { kind: "arrow" }>, secondId: string, yaw: number) {
  // Keep the two trajectories parallel to the center ray at every distance.
  // Tight cover can force either arrow back into the middle of the bow.
  function offset(side: number) {
    const v = { x: Math.cos(yaw) * side, y: 0, z: -Math.sin(yaw) * side }
    return barrier(shot.origin, v, 0, 1) === Infinity ? arrowPosition(shot.origin, v, 1) : shot.origin
  }
  return [
    { ...shot, blue: true, origin: offset(-arrowOffset) },
    { ...shot, blue: true, origin: offset(arrowOffset), id: secondId },
  ]
}

function contacts(
  targets: CombatTarget[],
  origin: Position,
  v: Position,
  start: number,
  end: number,
  margin: number,
) {
  const found: { target: CombatTarget; t: number }[] = []
  for (const target of targets) {
    const t = entry(origin, v, target, start, end, margin)
    if (t !== Infinity) found.push({ target, t })
  }
  return found
}

export function fireBeam(
  id: string,
  owner: string,
  p: Player,
  stance: Stance,
  field: Battlefield,
  eye?: Position,
  style?: "lightning" | "storm" | "sniper",
) {
  const origin = muzzle(p, stance)
  const attack = style ?? "beam"
  const { range, margin, piercing, push } = beams[attack]
  let targets = opponents(owner, field)
  if (!piercing) {
    // A private beacon outside sight must not absorb a sniper or lightning
    // shot aimed at a visible body behind it.
    const y = feet(p)
    targets = targets.filter((t) => t.kind !== "spawn" || Math.hypot(p.x - t.x, y - t.y, p.z - t.z) <= beaconRange)
  }
  const v = aimedVelocity(origin, p.yaw, p.pitch, 1, range, eye, targets)
  const hits = contacts(targets, origin, v, 0, range, margin)
  // Sky lightning goes to the first body along the ray. A piercing beam
  // must still resolve beacon destruction before any resulting respawns.
  hits.sort((a, b) => {
    const priority = piercing ? Number(b.target.kind === "spawn") - Number(a.target.kind === "spawn") : 0
    return priority || a.t - b.t
  })
  const reach = piercing ? range : (hits[0]?.t ?? range)
  const wall = barrier(origin, v, 0, reach)
  const distance = Math.min(wall, reach)
  const end = arrowPosition(origin, v, distance)
  field.emit({ kind: "beam", id, owner, origin, end, ...(style && { style }) })
  const runes = attackRunes(p)
  for (const { target, t } of hits) {
    if (t >= wall) continue
    hit(field, owner, target, attack, runes, v.x * push, v.z * push)
    field.emit({
      kind: "impact",
      attack,
      id,
      at: arrowPosition(origin, v, t),
      hit: true,
      through: piercing,
    })
    if (!piercing) break
  }
  if (wall !== Infinity) field.emit({ kind: "impact", attack, id, at: end, hit: false })
}

export function blast(
  field: Battlefield,
  owner: string,
  attack: "orb" | "plunge" | "bomb" | "superBomb",
  at: Position,
  from: Position,
  runes: AttackRunes | undefined,
  targets = opponents(owner, field),
  direct?: CombatTarget,
) {
  const reach = attack === "orb" ? BLAST_RADIUS : attack === "plunge" ? PLUNGE_RADIUS : BOMB_RADIUS
  const push = attack === "orb" ? 1.25 : attack === "superBomb" ? 4.5 : 2.8
  let found = false
  for (const target of targets) {
    const dx = target.x - at.x,
      dz = target.z - at.z
    const dy = Math.max(0, target.y - at.y, at.y - target.y - target.height)
    const radius = Math.hypot(dx, dz)
    if (target !== direct) {
      if (Math.hypot(Math.max(0, radius - target.radius), dy) > reach) continue
      const y = Math.max(target.y + target.height / 2, waterLevel(target.x, target.z, target.y) + 0.12)
      const delta = { x: target.x - from.x, y: y - from.y, z: target.z - from.z }
      if (barrier(from, delta, 0, 1) !== Infinity) continue
    }
    const power = push / Math.max(0.3, radius)
    hit(field, owner, target, attack, runes, dx * power, dz * power)
    found = true
  }
  return found
}

function explode(
  field: Battlefield,
  a: Flight,
  at: Position,
  targets: CombatTarget[],
  direct?: CombatTarget,
) {
  // Start just outside the impacted surface. A blast against a wall must hurt
  // nearby players on this side without reaching anyone in the next room.
  const from = arrowPosition(a.origin, a.velocity, Math.max(0, a.age - 0.002))
  blast(field, a.owner, "orb", at, from, a.runes, targets, direct)
}

export function advanceMissile(a: Flight, dt: number, field: Battlefield) {
  const { range, speed } = missiles[a.kind]
  const life = range / speed
  const end = Math.min(life, a.age + dt)
  const targets = opponents(a.owner, field, a.volleyLives)
  const piercing = a.kind === "arrow" && a.charged
  const blue = a.kind === "arrow" && a.blue
  const attack = blue ? (piercing ? "frostFireArrow" : "frostArrow") : piercing ? "fireArrow" : a.kind
  const margin = a.kind === "orb" ? 0.145 : blue ? arrowOffset : 0
  const hits = contacts(targets, a.origin, a.velocity, a.age, end, margin)
  // Only travelling projectiles reach different targets at different times.
  hits.sort((a, b) => a.t - b.t)
  const wall = barrier(a.origin, a.velocity, a.age, piercing ? end : (hits[0]?.t ?? end))
  for (const { target, t } of hits) {
    if (t >= wall || a.struck.has(key(target))) continue
    a.struck.add(key(target))
    const at = arrowPosition(a.origin, a.velocity, t)
    a.age = t
    if (a.kind === "orb") explode(field, a, at, targets, target)
    else {
      // Both arrows may hit this life. Record it before hit() can immediately
      // put the victim back on the same spot with a full health bar.
      if (a.volleyLives && target.kind === "player") {
        const victim = field.players.get(target.id)
        if (victim) a.volleyLives.set(target.id, victim.deaths)
      }
      const power = a.kind === "bullet" ? 0 : 0.03
      hit(field, a.owner, target, attack, a.runes, a.velocity.x * power, a.velocity.z * power)
    }
    field.emit({ kind: "impact", attack, at, id: a.id, hit: true, age: t, through: piercing })
    if (!piercing) return false
  }
  a.age = Math.min(wall, end)
  if (wall !== Infinity) {
    const at = arrowPosition(a.origin, a.velocity, wall)
    if (a.kind === "orb") explode(field, a, at, targets)
    field.emit({ kind: "impact", attack, at, id: a.id, hit: false, age: wall })
    return false
  }
  return a.age < life
}

function clearPath(p: Player, target: CombatTarget, dx: number, dz: number) {
  // A swimmer's feet may be several metres above the riverbed. Check the
  // strike at the visible torso, just above the surface for both swimmers.
  const base = afloat(p.x, p.z, feet(p), p.dive)
  const large = target.kind === "boss" || target.kind === "minion"
  if (target.y - base > 2.05 || base - target.y > (large ? target.height : 2.05)) return false
  const y = Math.max(base + 0.92, waterLevel(p.x, p.z, base) + 0.16)
  const end = Math.max(
    large ? Math.min(target.y + target.height, Math.max(y, target.y + 0.92)) : target.y + 0.92,
    waterLevel(target.x, target.z, target.y) + 0.16,
  )
  return barrier({ x: p.x, y, z: p.z }, { x: dx, y: end - y, z: dz }, 0, 0.97) === Infinity
}

// The thrust has a narrow reach. During the turn, sweep only the sector crossed
// since the last tick, sharing contacts so the same opponent is never hit twice.
export function advanceStrike(swing: Swing, now: number, p: Player, field: Battlefield) {
  const { kind, variant, id, struck } = swing
  const timing = strikeTiming(kind, variant)
  const t = ((now - swing.start) * (swing.rate ?? 1)) / (1000 * timing.seconds)
  const before = swing.last
  swing.last = t
  const dash = kind === "dash" || kind === "airDash"
  const whirl = kind === "whirl"
  const sweep = whirl || (kind === "spin" && t > 0.4)
  if (!dash && !sweep && (t < timing.contact || before >= timing.contact)) return true
  const fist = kind === "punch" ? PUNCHES[variant] : null
  const arcStart = whirl ? before : spinProgress(before),
    arcEnd = whirl ? Math.min(1, t) : spinProgress(t)
  const yaw = swing.yaw + (sweep ? (whirl ? 0 : sweepStart) - Math.PI * (arcStart + arcEnd) : 0)
  const x = Math.sin(yaw),
    z = Math.cos(yaw)
  const reach = fist?.reach ?? (whirl || kind === "cleave" ? 3.65 : sweep ? 2.78 : dash ? 2.65 : 2.38)
  const spread = sweep
    ? Math.cos(Math.min(Math.PI, 0.28 + Math.PI * (arcEnd - arcStart)))
    : kind === "cleave" ? -0.08 : kind === "cut"
      ? 0.18
      : fist?.name === "hook"
        ? 0.34
        : 0.59
  for (const other of opponents(id, field)) {
    if (struck.has(key(other))) continue
    const dx = other.x - p.x,
      dz = other.z - p.z
    const distance = Math.hypot(dx, dz)
    const extra = other.kind === "player" ? 0 : other.radius
    if (distance > reach + extra || dx * x + dz * z + extra < distance * spread) continue
    const side = Math.abs(dx * z - dz * x)
    if ((dash && side > 1.02 + extra) || (kind === "spin" && !sweep && side > 0.68 + extra)) continue
    if (!clearPath(p, other, dx, dz)) continue
    struck.add(key(other))
    const center = Math.min(other.height * 0.8, fist?.height ?? 1.12)
    field.emit({
      kind: "impact",
      attack: kind,
      id: "",
      at: { x: other.x, y: Math.max(waterLevel(other.x, other.z, other.y), other.y + center), z: other.z },
      hit: true,
    })
    const power = dash
      ? 3.6
      : kind === "cleave"
        ? 2.5
        : whirl
          ? 0.75
          : kind === "spin"
            ? 2.1
            : fist
              ? 0.65
              : 0.95
    if (sweep && distance) hit(field, id, other, kind, swing.runes, (dx / distance) * power, (dz / distance) * power)
    else hit(field, id, other, kind, swing.runes, x * power, z * power)
  }
  return dash || (whirl && t < 1) || (kind === "spin" && t < 0.88)
}
