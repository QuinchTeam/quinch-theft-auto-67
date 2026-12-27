import {
  ARROW_SECONDS,
  ARROW_SPEED,
  HIT_HEIGHT,
  HIT_RADIUS,
  PUNCHES,
  SHOT_HEIGHT,
  arrowPosition,
  arrowVelocity,
  spinProgress,
  strikeTiming,
  sweepStart,
  type Effect,
  type Stance,
  type Strike,
} from "../shared/actions.js"
import { elevation } from "../shared/terrain.js"
import { afloat, waterLevel } from "../shared/baguio/water.js"
import { blocked } from "../shared/world.js"
import { feet } from "./movement.js"
import type { Player } from "./state.js"

type Shot = Extract<Effect, { kind: "arrow" }>
type Emit = (effect: Effect) => void
type Displace = (id: string, player: Player, x: number, z: number) => void
type Contacts = { struck: Set<string> }
export type Arrow = Shot & Contacts & { age: number }
export type Swing = Extract<Effect, { kind: Strike }> & Contacts & { start: number; last: number }

export function fireArrow(id: string, owner: string, p: Player, stance: Stance, charged: boolean): Shot {
  return {
    kind: "arrow",
    id,
    owner,
    charged,
    origin: {
      x: p.x,
      y: Math.max(waterLevel(p.x, p.z) + 0.28, afloat(p.x, p.z, feet(p)) + SHOT_HEIGHT[stance]),
      z: p.z,
    },
    velocity: arrowVelocity(p.yaw, p.pitch),
  }
}

export function advanceArrow(
  a: Arrow,
  dt: number,
  players: Map<string, Player>,
  emit: Emit,
  displace: Displace,
) {
  const end = Math.min(ARROW_SECONDS, a.age + dt)
  // Sample at short intervals so a fully drawn shot cannot skip a player or trunk.
  while (a.age < end) {
    a.age = Math.min(end, a.age + 0.2 / ARROW_SPEED)
    const at = arrowPosition(a.origin, a.velocity, a.age)
    const ground = elevation(at.x, at.z)
    if (at.y <= Math.max(waterLevel(at.x, at.z), ground) || blocked(at.x, at.z, at.y - ground)) {
      emit({ kind: "impact", at, id: a.id, hit: false, age: a.age })
      return false
    }
    for (const [id, target] of players) {
      if (id === a.owner || a.struck.has(id) || Math.hypot(target.x - at.x, target.z - at.z) > HIT_RADIUS)
        continue
      const y = at.y - afloat(target.x, target.z, feet(target))
      if (y < 0 || y > HIT_HEIGHT[target.stance as Stance]) continue
      a.struck.add(id)
      displace(id, target, a.velocity.x * 0.03, a.velocity.z * 0.03)
      emit({ kind: "impact", at, id: a.id, hit: true, age: a.age, through: a.charged })
      if (!a.charged) return false
    }
  }
  return a.age < ARROW_SECONDS
}

function clearPath(p: Player, dx: number, dz: number, height: number) {
  const y = feet(p)
  const steps = Math.ceil(Math.hypot(dx, dz) / 0.22)
  for (let i = 1; i < steps; i++) {
    const t = i / steps
    const x = p.x + dx * t,
      z = p.z + dz * t
    if (blocked(x, z, y + (height - y) * t + 0.92 - elevation(x, z))) return false
  }
  return true
}

// The thrust has a narrow reach. During the turn, sweep only the sector crossed
// since the last tick, sharing contacts so the same opponent is never hit twice.
export function advanceStrike(
  swing: Swing,
  now: number,
  p: Player,
  players: Map<string, Player>,
  emit: Emit,
  displace: Displace,
) {
  const { kind, variant, id, struck } = swing
  const timing = strikeTiming(kind, variant)
  const t = (now - swing.start) / (1000 * timing.seconds)
  const before = swing.last
  swing.last = t
  const dash = kind === "dash" || kind === "airDash"
  const sweep = kind === "spin" && t > 0.4
  if (!dash && !sweep && (t < timing.contact || before >= timing.contact)) return true
  const fist = kind === "punch" ? PUNCHES[variant] : null
  const arcStart = spinProgress(before),
    arcEnd = spinProgress(t)
  const yaw = swing.yaw + (sweep ? sweepStart - Math.PI * (arcStart + arcEnd) : 0)
  const x = Math.sin(yaw),
    z = Math.cos(yaw)
  const reach = fist?.reach ?? (sweep ? 2.78 : dash ? 2.65 : 2.38)
  const spread = sweep
    ? Math.cos(Math.min(Math.PI, 0.28 + Math.PI * (arcEnd - arcStart)))
    : kind === "cut"
      ? 0.18
      : fist?.name === "hook"
        ? 0.34
        : 0.59
  for (const [key, other] of players) {
    if (key === id || struck.has(key)) continue
    const dx = other.x - p.x,
      dz = other.z - p.z
    const distance = Math.hypot(dx, dz)
    if (distance > reach || dx * x + dz * z < distance * spread) continue
    const side = Math.abs(dx * z - dz * x)
    if ((dash && side > 1.02) || (kind === "spin" && !sweep && side > 0.68)) continue
    const height = feet(other)
    if (Math.abs(height - feet(p)) > 2.05 || !clearPath(p, dx, dz, height)) continue
    struck.add(key)
    const center = other.stance === "crawl" ? 0.42 : other.stance === "crouch" ? 0.88 : (fist?.height ?? 1.12)
    emit({
      kind: "impact",
      id: "",
      at: { x: other.x, y: Math.max(0, height + center), z: other.z },
      hit: true,
    })
    const power = dash ? 3.6 : kind === "spin" ? 2.1 : fist ? 0.65 : 0.95
    if (sweep && distance) displace(key, other, (dx / distance) * power, (dz / distance) * power)
    else displace(key, other, x * power, z * power)
  }
  return dash || (kind === "spin" && t < 0.88)
}
