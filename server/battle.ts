import type { Attack, Effect, Position } from "../shared/actions.js"
import {
  beaconHealth,
  beaconHeight,
  beaconRadius,
  beaconRange,
  healMs,
  inHealingRange,
  maxHealth,
  recallMs,
  summonMs,
  type BattleEvent,
  type BeaconView,
  type SummonSignal,
} from "../shared/battle.js"
import { SLOW_MS, attackRunes, type AttackRunes } from "../shared/runes.js"
import { waterLevel } from "../shared/baguio/water.js"
import { bossSpecs, bossZone, type BossKind } from "../shared/bosses.js"
import type { Encounters } from "./bosses/index.js"
import { canStep, nearFire, spawns } from "../shared/world.js"
import { elevation } from "../shared/terrain.js"
import { footing } from "../shared/surfaces.js"
import { ceiling, headroom } from "../shared/passages.js"
import { insideCar } from "../shared/driving.js"
import type { CombatHooks, CombatTarget } from "./combat.js"
import { feet } from "./movement.js"
import { landedHit, placedSpawn, regeneration, respawnRunes, runeDamage, stepRunes, takeDamage, visitSpawn } from "./runes.js"
import { post } from "./social.js"
import type { Player, WorldState } from "./state.js"
import type { SavedBeacon } from "./store.js"

type Beacon = SavedBeacon & { key: number }
type Cast = Position & { start: number; last: number }
type Send = (session: string, event: BattleEvent) => void

function dryFloor(x: number, y: number, z: number) {
  if (!canStep(x, z, y) || y < waterLevel(x, z, y) || ceiling(x, z, y) < y + headroom) return false
  return Math.abs(footing(x, z, undefined, y) - y) < 0.04
}

function stable(p: Player, y: number) {
  return !p.car && !p.ride && !p.climbing && !p.ridingLift && !p.jump && dryFloor(p.x, y, p.z)
}

function canRecall(p: Player) {
  return !p.stunned && !p.car && !p.ride && !p.ridingLift && !p.climbing && p.health > 0
}

// A beacon is an attack target, never replicated in the public world state.
// A nearby opponent can find its physical model without getting a map pin.
export class Battle implements CombatHooks {
  private beacons = new Map<string, Beacon>()
  private held = new Map<string, Cast>()
  private returning = new Map<string, number>()
  private recovering = new Map<string, number>()
  private lastView = new Map<string, string>()
  private serial = 0
  private checkAt = 0

  constructor(
    private state: WorldState,
    private send: Send,
    private reset: (id: string, point: Position, reason: "recall" | "death") => void,
    private encounters?: Encounters,
    private beaconChanged?: (id: string, beacon?: SavedBeacon) => void,
    private emit?: (effect: Effect) => void,
  ) {}

  restore(id: string, beacon: SavedBeacon) {
    const { x, y, z, health } = beacon
    // A later world update may have removed a floor or added a boss arena.
    if (
      ![x, y, z].every(Number.isFinite) ||
      !Number.isInteger(health) ||
      health <= 0 ||
      health > beaconHealth ||
      !dryFloor(x, y, z) ||
      bossZone(beacon)
    )
      return false
    this.beacons.set(id, { x, y, z, health, key: ++this.serial })
    this.checkAt = 0
    return true
  }

  private saveBeacon(id: string) {
    // Copy the current HP so later hits can't mutate an in-flight autosave.
    const b = this.beacons.get(id)
    this.beaconChanged?.(id, b && { x: b.x, y: b.y, z: b.z, health: b.health })
  }

  *targets(): Iterable<CombatTarget> {
    for (const [id, { x, y, z }] of this.beacons) {
      yield { kind: "spawn", id, x, y, z, radius: beaconRadius, height: beaconHeight }
    }
    if (this.encounters) yield* this.encounters.targets()
  }

  refresh(id: string) {
    this.lastView.delete(id)
    this.sightings(id)
  }

  private updateNearby(now: number) {
    for (const id of this.state.players.keys()) this.sightings(id)
    this.checkAt = now + 150
  }

  private sightings(id: string) {
    const p = this.state.players.get(id)
    if (!p || (!this.beacons.size && !this.lastView.has(id))) return
    const nearby: BeaconView[] = []
    const y = feet(p)
    for (const [owner, beacon] of this.beacons) {
      const mine = owner === id
      if (!mine && Math.hypot(p.x - beacon.x, y - beacon.y, p.z - beacon.z) > beaconRange) continue
      nearby.push({ ...beacon, mine })
    }
    const signature = nearby.map((s) => s.key + "/" + s.health).join(",")
    if (signature === (this.lastView.get(id) ?? "")) return
    if (signature) this.lastView.set(id, signature)
    else this.lastView.delete(id)
    this.send(id, { kind: "beacons", nearby })
  }

  private message(id: string, text: string) {
    this.send(id, { kind: "message", text })
  }

  summon(id: string, phase: unknown, now: number) {
    const p = this.state.players.get(id)
    if (!p) return
    const cast = this.held.get(id)
    // A new press never inherits time from a missed key-up. Only a press
    // can start a cast, so late heartbeats cannot restart a cancelled one.
    if (phase === "start") {
      if (cast) this.endCast(id)
      if (p.stunned) return
      const site = bossZone(p)
      if (site) return this.message(id, "Leave the " + bossSpecs[site].name + " zone to set a spawn point.")
      const y = feet(p)
      if (!stable(p, y)) return this.message(id, "Stand on dry ground to set a spawn point.")
      this.cancelRecall(id, p)
      this.held.set(id, { start: now, last: now, x: p.x, y, z: p.z })
      this.send(id, { kind: "cast", active: true })
      return
    }
    if (cast && (phase === "held" || phase === "release" || phase === "cancel"))
      this.advance(id, p, cast, now, phase)
  }

  private endCast(id: string) {
    if (this.held.delete(id)) this.send(id, { kind: "cast", active: false })
  }

  private advance(id: string, p: Player, cast: Cast, now: number, phase?: Exclude<SummonSignal, "start">) {
    if (phase === "cancel") return this.endCast(id)
    const y = feet(p)
    const moved = Math.hypot(p.x - cast.x, p.z - cast.z, y - cast.y) > 0.22
    const silence = now - cast.last
    if (moved || p.stunned || bossZone(p) || !stable(p, y) || silence >= summonMs) {
      this.endCast(id)
      return this.message(id, "Spawn cancelled. Stand still and hold V.")
    }
    // Ticks can invalidate the cast but never complete it in a sleeping
    // tab. A slow frame may delay a heartbeat past the three-second mark.
    if (!phase) return
    if (phase === "held") cast.last = now
    if (now - cast.start < summonMs) {
      if (phase === "release") this.endCast(id)
      return
    }
    this.endCast(id)
    if (phase === "release" && silence > 650) return
    for (const [owner, b] of this.beacons) {
      if (owner !== id && Math.hypot(b.x - p.x, b.z - p.z, b.y - y) < beaconRadius * 2)
        return this.message(id, "Another spawn point is too close.")
    }
    this.beacons.set(id, { key: ++this.serial, x: p.x, y, z: p.z, health: beaconHealth })
    placedSpawn(p)
    this.saveBeacon(id)
    this.updateNearby(now)
    this.message(id, "Spawn point set. Only you can see it on the map.")
  }

  recall(id: string, now: number) {
    const p = this.state.players.get(id)
    if (!p || !canRecall(p) || this.returning.has(id)) return
    if (!this.beacons.has(id)) return this.message(id, "Hold V to set a spawn point first.")
    this.endCast(id)
    this.returning.set(id, now + recallMs)
    p.recallMs = recallMs
  }

  private cancelRecall(id: string, p: Player) {
    if (!this.returning.delete(id)) return false
    p.recallMs = 0
    return true
  }

  private advanceRecall(id: string, p: Player, until: number, now: number) {
    const home = this.beacons.get(id)
    if (!home || !canRecall(p)) return this.cancelRecall(id, p)
    p.recallMs = Math.max(0, Math.ceil(until - now))
    if (p.recallMs) return
    this.returning.delete(id)
    p.teleports++
    this.relocate(id, p, home, "recall")
    this.message(id, "Returned to your spawn point.")
  }

  private camp(id: string) {
    const free = spawns.find((q) => {
      for (const [who, p] of this.state.players)
        if (who !== id && Math.hypot(p.x - q.x, p.z - q.z) < 1) return false
      for (const car of this.state.cars.values()) if (insideCar(q, car)) return false
      return true
    })
    const point = free ?? spawns[0]
    return { ...point, y: elevation(point.x, point.z) }
  }

  hit(owner: string, target: CombatTarget, attack: Attack, snapshot?: AttackRunes) {
    const { id } = target
    const attacker = this.state.players.get(owner)
    if (!attacker) return
    const beacon = target.kind === "spawn"
    const hit = runeDamage(attacker, attack, snapshot ?? attackRunes(attacker), !beacon)
    const report = (points: number, lethal: boolean) => {
      landedHit(attacker, hit)
      if (hit.sky) {
        // Resolve the bonus against this contact once. A lethal hit must
        // never retarget the player after the immediate respawn.
        const { x, y, z } = target
        this.emit?.({
          kind: "beam", style: "sky", owner, id: "sky-" + ++this.serial,
          origin: { x, y: y + 32, z }, end: { x, y, z },
        })
      }
      this.send(owner, {
        kind: "hit", points, lethal, beacon,
        ...(hit.critical && { critical: true }), ...(hit.sky && { sky: true }),
      })
    }
    if (target.kind === "boss" || target.kind === "minion") {
      const points = this.encounters?.hit(owner, target, attack, hit.amount, hit.slow)
      if (points) {
        const lethal =
          target.kind === "boss" ? this.state.bosses.get(id)?.move === "dead" : !this.state.hazards.has(id)
        report(points, lethal)
      }
      return
    }
    const p = this.state.players.get(id)
    if (id === owner || !p) return
    if (beacon) {
      const body = this.beacons.get(id)
      if (!body) return
      const points = Math.min(body.health, hit.amount)
      body.health -= points
      const lethal = body.health <= 0
      report(points, lethal)
      this.checkAt = 0
      if (lethal) {
        this.beacons.delete(id)
        this.cancelRecall(id, p)
        p.healing = false
        this.send(id, {
          kind: "message",
          destroyed: true,
          text: attacker.name + " destroyed your spawn point. You’ll respawn at camp.",
        })
        this.message(owner, "Spawn point destroyed.")
      }
      this.saveBeacon(id)
      return
    }
    const points = takeDamage(p, hit.amount)
    if (hit.slow) p.slowMs = SLOW_MS
    report(points, p.health <= 0)
    if (p.health <= 0) attacker.kills++
    this.resolve(id, p, attacker.name)
  }

  damageFromBoss(kind: BossKind, id: string, amount: number) {
    const p = this.state.players.get(id)
    if (!p) return false
    if (amount <= 0) return true
    takeDamage(p, amount)
    return this.resolve(id, p, bossSpecs[kind].name)
  }

  // Return true only if this is still the same life. A lethal knockback
  // or stun must not follow the player to their respawn point.
  private resolve(id: string, p: Player, attacker: string) {
    const interrupted = this.cancelRecall(id, p)
    if (p.health > 0) {
      if (interrupted) this.message(id, "Damage interrupted your teleport.")
      return true
    }
    p.deaths++
    post(this.state, attacker, "kill", p.name)
    const home = this.beacons.get(id)
    this.relocate(id, p, home ?? this.camp(id), "death")
    respawnRunes(p)
    p.yaw = p.pitch = 0
    this.message(id, attacker + " killed you. Respawned " + (home ? "at your spawn point." : "at camp."))
    return false
  }

  private relocate(id: string, p: Player, { x, y, z }: Position, reason: "recall" | "death") {
    this.reset(id, { x, y, z }, reason)
    this.recovering.delete(id)
    this.endCast(id)
    Object.assign(p, {
      x,
      z,
      lift: y - elevation(x, z),
      jump: 0,
      dive: 0,
      healing: false,
      stance: "stand",
      climbing: false,
      sprint: false,
      aiming: false,
      stunned: false,
      burning: false,
      spinning: false,
      car: "",
      leavingCar: false,
      ride: "",
      rideSeat: -1,
      ridingLift: false,
      liftCall: false,
    })
    this.checkAt = 0
  }

  private heal(id: string, p: Player, ms: number) {
    if (p.health >= p.maxHealth || p.health <= 0) {
      if (p.healing) p.healing = false
      return
    }
    const home = this.beacons.get(id)
    const fast = !!home && inHealingRange({ x: p.x, y: feet(p), z: p.z }, home)
    // Keep health in half points, including on uneven server ticks. Never
    // spend a partial second of passive regen at the much faster beacon rate.
    // Bank progress towards the next half point, so changing Second Wind's
    // rate doesn't apply the faster rate to time that already elapsed.
    const rate = fast ? (1000 * maxHealth) / healMs : regeneration(p)
    const total = ms * 2 * rate + (fast === p.healing ? (this.recovering.get(id) ?? 0) : 0)
    p.healing = fast
    const halves = Math.floor(total / 1000)
    if (halves) p.health = Math.min(p.maxHealth, p.health + halves / 2)
    if (p.health === p.maxHealth) this.recovering.delete(id)
    else this.recovering.set(id, total - halves * 1000)
  }

  step(ms: number, now: number) {
    for (const [id, p] of this.state.players) {
      stepRunes(p, ms)
      this.heal(id, p, ms)
      const until = this.returning.get(id)
      if (until !== undefined) this.advanceRecall(id, p, until, now)
      const home = this.beacons.get(id)
      visitSpawn(p, home
        ? inHealingRange({ x: p.x, y: feet(p), z: p.z }, home)
        : nearFire(p) && !p.jump && Math.abs(p.lift) < 1)
    }
    for (const [id, cast] of this.held) {
      const p = this.state.players.get(id)
      if (p) this.advance(id, p, cast, now)
    }
    if (now >= this.checkAt && (this.beacons.size || this.lastView.size)) this.updateNearby(now)
  }

  remove(id: string) {
    this.held.delete(id)
    this.returning.delete(id)
    // Only remove the live target. Disconnecting never destroys the saved beacon.
    this.beacons.delete(id)
    this.recovering.delete(id)
    this.lastView.delete(id)
    this.checkAt = 0
  }
}
