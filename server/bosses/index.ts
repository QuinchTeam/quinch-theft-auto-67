import type { Attack, Position } from "../../shared/actions.js"
import { damage } from "../../shared/battle.js"
import { SLOW_MS } from "../../shared/runes.js"
import { bossCooldownMs, bossKinds, bossSpecs, type BossEffect, type BossKind } from "../../shared/bosses.js"
import type { CombatTarget } from "../sight.js"
import { Boss, type WorldState } from "../state.js"
import { Hazards } from "./hazards.js"
import { Moves } from "./moves.js"
import {
  center,
  closest,
  distance,
  fighter,
  heading,
  position,
  visible,
  type Fighter,
  type Site,
} from "./space.js"

type DamageOptions = { dx?: number; dz?: number; stunMs?: number }
export type BossHooks = {
  ready?: (id: string) => boolean
  damage: (kind: BossKind, playerId: string, amount: number, options?: DamageOptions) => void
  defeated: (kind: BossKind, killer: string, until: number) => void
  emit: (effect: BossEffect) => void
}

// Each site has exactly one fight. Only the visible bodies, not timers, hit lists
// or guidance, are replicated. A late arrival sees the current cast in progress.
export class Fight {
  readonly boss: Boss
  readonly hazards: Hazards
  private moves = new Moves()
  private burns = new Map<string, { next: number; ticks: number }>()
  players = new Map<string, Fighter>()
  time = 0
  slowedUntil = 0

  constructor(
    readonly world: WorldState,
    readonly site: Site,
    private hooks: BossHooks,
    until: number,
  ) {
    this.boss = new Boss({ kind: site.kind })
    this.hazards = new Hazards(this)
    this.reset(until)
    world.bosses.set(site.kind, this.boss)
  }

  private clear() {
    this.hazards.clear()
    for (const id of this.burns.keys()) this.extinguish(id)
    this.players.clear()
    this.time = 0
    this.slowedUntil = 0
    this.moves = new Moves()
  }

  private reset(until = 0) {
    this.clear()
    Object.assign(this.boss, position(this.site), {
      yaw: 0,
      health: until ? 0 : this.site.maxHealth,
      respawnAt: until,
      move: until ? "dead" : "idle",
      progress: 0,
      windup: 0,
      radius: 0,
      tx: this.site.x,
      ty: this.site.y,
      tz: this.site.z,
      target: "",
      immune: false,
      enraged: false,
      revived: false,
    })
  }

  effect(kind: BossEffect["kind"], at: Position, radius: number, end?: Position) {
    this.hooks.emit({ boss: this.site.kind, kind, at: position(at), radius, end })
  }

  private extinguish(id: string) {
    this.burns.delete(id)
    const player = this.world.players.get(id)
    if (player) player.burning = false
  }

  hurt(p: Fighter, amount: number, options?: DamageOptions, burn = false) {
    if (!this.players.has(p.id)) return
    this.hooks.damage(this.site.kind, p.id, amount, options)
    const player = this.world.players.get(p.id)
    const next = player && fighter(this.site, p.id, player)
    // Battle may already have restored this player at a beacon or camp.
    // A new life cannot prop up a wiped party or be hit twice on one tick.
    if (!player || !next || next.deaths !== p.deaths) {
      this.players.delete(p.id)
      this.extinguish(p.id)
      return
    }
    // A knockback also changes the contact point for any later impact this tick.
    this.players.set(p.id, next)
    if (burn) {
      const next = this.burns.get(p.id)?.next ?? this.time + 1000
      this.burns.set(p.id, { next, ticks: 4 })
      player.burning = true
    }
  }

  private tickBurns() {
    for (const [id, burn] of this.burns) {
      const p = this.players.get(id)
      if (!p) this.extinguish(id)
      else if (this.time >= burn.next) {
        this.effect("burn", center(p), 0.65)
        this.hurt(p, this.boss.revived ? 28 : 18)
        burn.next += 1000
        if (--burn.ticks === 0) this.extinguish(id)
      }
    }
  }

  blast(at: Position, radius: number, points: number, push = 0, stunMs = 0, burn = false) {
    const from = { ...position(at), y: at.y + 0.65 }
    for (const p of this.players.values()) {
      const d = distance(at, p)
      if (d > radius + p.radius || Math.abs(p.y - at.y) > 3.2 || !visible(from, p)) continue
      const yaw = d > 0.01 ? heading(at, p) : this.boss.yaw
      this.hurt(p, points, { dx: Math.sin(yaw) * push, dz: Math.cos(yaw) * push, stunMs }, burn)
    }
  }

  hit(owner: string, target: CombatTarget, attack: Attack, now: number, amount = damage[attack], slow = false) {
    const b = this.boss
    const player = this.world.players.get(owner)
    if (!player || this.hooks.ready?.(owner) === false || !fighter(this.site, owner, player) || b.respawnAt)
      return 0
    if (target.kind === "minion") return this.hazards.hit(target.id, amount, slow)
    if (target.kind !== "boss" || b.immune || b.health <= 0) return 0
    if (b.move === "idle") {
      b.move = "chase"
      b.target = owner
      b.yaw = heading(b, player)
    }
    const points = Math.min(b.health, amount)
    if (slow) this.slowedUntil = this.time + SLOW_MS
    b.health -= points
    if (b.health > 0) {
      if ((b.kind === "ogre" || b.kind === "cyborg") && !b.enraged && b.health <= this.site.maxHealth / 4) {
        b.enraged = true
        this.effect("rage", b, this.site.radius)
      }
      if (b.kind === "cyborg") this.moves.evade(this)
      this.effect("hit", b, this.site.radius)
    } else if (b.kind === "phoenix" && !b.revived) {
      this.hazards.clear()
      this.moves.revive(this)
    } else {
      this.clear()
      b.move = "dead"
      b.target = ""
      b.progress = b.windup = b.radius = 0
      b.respawnAt = now + bossCooldownMs
      this.effect("death", b, this.site.radius)
      this.hooks.defeated(b.kind, owner, b.respawnAt)
    }
    return points
  }

  step(ms: number, now: number) {
    const b = this.boss
    if (b.respawnAt) {
      if (now < b.respawnAt) return
      this.reset()
    }
    const previous = this.players
    this.players = new Map()
    for (const [id, player] of this.world.players) {
      if (this.hooks.ready?.(id) === false) continue
      const p = fighter(this.site, id, player)
      const prior = previous.get(id)
      if (p && (!prior || p.deaths === prior.deaths)) this.players.set(id, p)
    }
    if (b.move === "idle") {
      const p = closest(b, this.players.values())
      if (!p || distance(b, p) > this.site.notice) return
      b.move = "chase"
      b.target = p.id
    }
    if (!this.players.size) return this.reset()
    this.time += ms
    this.tickBurns()
    if (this.players.size) this.hazards.step(ms)
    if (this.players.size) this.moves.step(this, ms)
    if (!this.players.size) this.reset()
  }
}

export class Encounters {
  private fights = new Map<string, Fight>()
  private now = 0

  constructor(
    private world: WorldState,
    private hooks: BossHooks,
  ) {}

  start(saved: Partial<Record<BossKind, number>>, now: number) {
    this.now = now
    this.world.hazards.clear()
    for (const kind of bossKinds) {
      const until = saved[kind] ?? 0
      this.fights.set(kind, new Fight(this.world, bossSpecs[kind], this.hooks, until > now ? until : 0))
    }
  }

  step(ms: number, now: number) {
    this.now = now
    for (const fight of this.fights.values()) fight.step(ms, now)
  }

  *targets(): Iterable<CombatTarget> {
    for (const { boss, site, hazards } of this.fights.values()) {
      if (boss.health > 0)
        yield { ...position(boss), id: boss.kind, kind: "boss", height: site.height, radius: site.radius }
      yield* hazards.targets()
    }
  }

  hit(owner: string, target: CombatTarget, attack: Attack, amount = damage[attack], slow = false) {
    const kind = target.kind === "minion" ? this.world.hazards.get(target.id)?.boss : target.id
    return (kind && this.fights.get(kind)?.hit(owner, target, attack, this.now, amount, slow)) || 0
  }
}
