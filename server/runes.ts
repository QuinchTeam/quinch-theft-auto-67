import type { Attack } from "../shared/actions.js"
import { damage, healthPerSecond } from "../shared/battle.js"
import {
  ARCANE_SHIELD,
  BUFF_MS,
  EDIT_MS,
  GOLEM_SHIELD,
  MAX_STACKS,
  SKY_DAMAGE,
  SKY_MS,
  STACK_MS,
  activeSuper,
  hasMini,
  healthCapacity,
  readRunes,
  type AttackRunes,
  type RuneBuff,
} from "../shared/runes.js"
import type { Player } from "./state.js"

// Remember each source even while unequipped. Removing and reselecting Ward
// away from spawn must never replace lost shield points.
type Guard = { ward: number; golem: number; home: boolean; returning: boolean }
const guards = new WeakMap<Player, Guard>()
function guardFor(p: Player) {
  let guard = guards.get(p)
  if (!guard) {
    guard = { ward: ARCANE_SHIELD, golem: GOLEM_SHIELD, home: true, returning: false }
    guards.set(p, guard)
  }
  return guard
}

function activeWard(p: Player, guard: Guard) {
  return hasMini(p, "arcane") && p.health === p.maxHealth ? guard.ward : 0
}

function updateShield(p: Player, guard: Guard) {
  p.shield = activeWard(p, guard) + (activeSuper(p) === "behemoth" ? guard.golem : 0)
}

// Setting a new beacon underfoot is not a return trip.
export function placedSpawn(p: Player) {
  const guard = guards.get(p)
  if (guard) {
    guard.home = true
    guard.returning = false
  }
}

export function visitSpawn(p: Player, home: boolean) {
  const guard = guards.get(p)
  if (!guard) return
  // An air jump can briefly leave the beacon's vertical healing range.
  // Only a change of foothold should count as a trip out of the area.
  if (!p.jump && !p.climbing) {
    if (home && !guard.home) guard.returning = true
    guard.home = home
  }
  if (guard.returning && home && guard.home && p.health === p.maxHealth) {
    guard.ward = ARCANE_SHIELD
    guard.golem = GOLEM_SHIELD
    guard.returning = false
  }
  updateShield(p, guard)
}

function refreshStats(p: Player) {
  const capacity = healthCapacity(p)
  if (p.maxHealth !== capacity) {
    // Preserve the health fraction through a respec or a temporary roll.
    // Rounding can neither kill a living player nor grant Ward early.
    const scaled = Math.round(2 * capacity * p.health / p.maxHealth) / 2
    p.health = p.health === p.maxHealth ? capacity : Math.max(0.5, Math.min(capacity - 0.5, scaled))
    p.maxHealth = capacity
  }
  if (activeSuper(p) !== "brute") p.stacks = p.stackMs = 0
  updateShield(p, guardFor(p))
}

export function equipRunes(p: Player, value: unknown) {
  const selection = readRunes(value)
  if (!selection || p.editMs > 0 || p.buffMs > 0 || p.health <= 0) return false
  Object.assign(p, selection)
  refreshStats(p)
  return true
}

const rolls: RuneBuff[] = ["arcane", "behemoth", "sharpshooter", "brute", "jackpot"]

export function rollJester(p: Player, random = Math.random) {
  if (p.superRune !== "jester" || p.buffMs > 0) return
  p.buff = rolls[Math.floor(random() * rolls.length)]
  p.buffMs = BUFF_MS
  if (p.buff === "behemoth") guardFor(p).golem = GOLEM_SHIELD
  refreshStats(p)
}

export function stepRunes(p: Player, ms: number) {
  if (p.foodBuffMs > 0) {
    p.foodBuffMs = Math.max(0, p.foodBuffMs - ms)
    if (!p.foodBuffMs) p.foodBuff = ""
  }
  if (p.buffMs > 0) {
    p.buffMs = Math.max(0, p.buffMs - ms)
    if (!p.buffMs) {
      p.buff = ""
      refreshStats(p)
    }
  }
  if (p.stackMs > 0) {
    p.stackMs = Math.max(0, p.stackMs - ms)
    if (!p.stackMs) p.stacks = 0
  }
  if (p.slowMs > 0) p.slowMs = Math.max(0, p.slowMs - ms)
  if (p.editMs > 0) p.editMs = Math.max(0, p.editMs - ms)
  if (p.skyMs > 0) p.skyMs = Math.max(0, p.skyMs - ms)
  if (p.sniperMs > 0) p.sniperMs = Math.max(0, p.sniperMs - ms)
  if (p.dashMs > 0) p.dashMs = Math.max(0, p.dashMs - ms)
}

export function respawnRunes(p: Player) {
  p.foodBuff = ""
  p.foodBuffMs = 0
  p.health = p.maxHealth
  p.slowMs = p.stacks = p.stackMs = p.editMs = 0
  guards.delete(p)
  if (hasMini(p, "arcane") || activeSuper(p) === "behemoth") updateShield(p, guardFor(p))
}

export function regeneration(p: Player) {
  const extra = p.foodBuff === "regen" ? 10 : 0
  if (!hasMini(p, "behemoth")) return healthPerSecond + extra
  return extra + (p.health < p.maxHealth / 4 ? 8 : p.health <= p.maxHealth / 2 ? 4 : 2)
}

export function takeDamage(p: Player, amount: number) {
  if (p.foodBuff === "guard") amount = Math.round(amount * 1.5) / 2
  const absorbed = Math.min(p.shield, amount)
  if (absorbed) {
    const guard = guardFor(p)
    const ward = Math.min(activeWard(p, guard), absorbed)
    guard.ward -= ward
    guard.golem -= absorbed - ward
    p.shield -= absorbed
  }
  const lost = Math.min(p.health, amount - absorbed)
  p.health -= lost
  p.hitsTaken++
  p.shieldHit = !lost
  p.editMs = EDIT_MS
  return lost + absorbed
}

const blades = new Set<Attack>(["cut", "spin", "dash", "airDash", "cleave", "whirl", "plunge"])

export function runeDamage(p: Player, attack: Attack, runes: AttackRunes, enemy: boolean, random = Math.random) {
  const critical = runes.canCrit && random() < 0.5
  const sky = enemy && runes.power === "arcane" && !p.skyMs
  const frenzy = enemy && runes.power === "brute" && blades.has(attack)
  const multiplier = runes.power === "jackpot" ? 1.5 : frenzy ? 1 + 0.12 * runes.stacks : 1
  const base = damage[attack] * multiplier * (runes.strength ? 1.2 : 1)
  const amount = Math.round(base * (critical ? 2 : 1)) + (sky ? SKY_DAMAGE : 0)
  return { amount, critical, sky, frenzy, slow: enemy && runes.power === "behemoth" }
}

// An immune boss, vanished minion or invalid target can't spend a cooldown.
export function landedHit(p: Player, hit: ReturnType<typeof runeDamage>) {
  p.editMs = EDIT_MS
  if (hit.sky) p.skyMs = SKY_MS
  if (hit.frenzy && activeSuper(p) === "brute") {
    p.stacks = Math.min(MAX_STACKS, p.stacks + 1)
    p.stackMs = STACK_MS
  }
}
