import type { Attack, Position } from "../shared/actions.js"
import {
  beaconHealth,
  beaconHeight,
  beaconRadius,
  beaconRange,
  damage,
  healthPerSecond,
  maxHealth,
  summonMs,
  type BattleEvent,
  type BeaconView,
  type SummonSignal,
} from "../shared/battle.js"
import { waterLevel } from "../shared/baguio/water.js"
import { insideWorld, spawns } from "../shared/world.js"
import { elevation } from "../shared/terrain.js"
import { footing } from "../shared/surfaces.js"
import { ceiling, headroom } from "../shared/passages.js"
import { insideCar } from "../shared/driving.js"
import type { CombatHooks, CombatTarget } from "./combat.js"
import { feet } from "./movement.js"
import { post } from "./social.js"
import type { Player, WorldState } from "./state.js"

type Beacon = Position & { key: number; health: number }
type Cast = Position & { start: number; last: number }
type Send = (session: string, event: BattleEvent) => void

function stable(p: Player, y: number) {
  if (p.car || p.ride || p.climbing || p.ridingLift || p.jump || !insideWorld(p.x, p.z)) return false
  if (y < waterLevel(p.x, p.z, y) || ceiling(p.x, p.z, y) < y + headroom) return false
  return Math.abs(footing(p.x, p.z, undefined, y) - y) < 0.04
}

// A beacon is an attack target, never replicated in the public world state.
// A nearby opponent can find its physical model without getting a map pin.
export class Battle implements CombatHooks {
  private beacons = new Map<string, Beacon>()
  private held = new Map<string, Cast>()
  private recovering = new Map<string, number>()
  private lastView = new Map<string, string>()
  private serial = 0
  private checkAt = 0

  constructor(
    private state: WorldState,
    private send: Send,
    private reset: (id: string, point: Position) => void,
  ) {}

  *targets(): Iterable<CombatTarget> {
    for (const [id, { x, y, z }] of this.beacons) {
      yield { kind: "spawn", id, x, y, z, radius: beaconRadius, height: beaconHeight }
    }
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
      const y = feet(p)
      if (!stable(p, y)) return this.message(id, "Stand on dry ground to set a spawn point.")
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
    if (moved || !stable(p, y) || silence >= summonMs) {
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
    this.updateNearby(now)
    this.message(id, "Spawn point set. Only you can see it on the map.")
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

  hit(owner: string, target: CombatTarget, attack: Attack) {
    const { id } = target
    const attacker = this.state.players.get(owner)
    const p = this.state.players.get(id)
    if (id === owner || !attacker || !p) return
    const beacon = target.kind === "spawn"
    const body = beacon ? this.beacons.get(id) : p
    if (!body) return
    const points = Math.min(body.health, damage[attack])
    body.health -= points
    const lethal = body.health <= 0
    this.send(owner, { kind: "hit", points, lethal, beacon })
    if (beacon) {
      this.checkAt = 0
      if (lethal) {
        this.beacons.delete(id)
        this.send(id, {
          kind: "message",
          destroyed: true,
          text: attacker.name + " destroyed your spawn point. You’ll respawn at camp.",
        })
        this.message(owner, "Spawn point destroyed.")
      }
      return
    }
    if (!lethal) {
      if (!this.recovering.has(id)) this.recovering.set(id, 0)
      return
    }
    attacker.kills++
    p.deaths++
    post(this.state, attacker.name, "kill", p.name)
    const home = this.beacons.get(id)
    const { x, y, z } = home ?? this.camp(id)
    this.reset(id, { x, y, z })
    this.recovering.delete(id)
    this.endCast(id)
    Object.assign(p, {
      x,
      z,
      lift: y - elevation(x, z),
      jump: 0,
      health: maxHealth,
      yaw: 0,
      pitch: 0,
      stance: "stand",
      climbing: false,
      sprint: false,
      aiming: false,
      car: "",
      ride: "",
      rideSeat: -1,
      ridingLift: false,
      liftCall: false,
    })
    this.checkAt = 0
    this.message(id, attacker.name + " killed you. Respawned " + (home ? "at your spawn point." : "at camp."))
  }

  step(ms: number, now: number) {
    for (const [id, elapsed] of this.recovering) {
      const p = this.state.players.get(id)
      if (!p) continue
      const total = elapsed + ms
      const seconds = Math.floor(total / 1000)
      if (seconds) p.health = Math.min(maxHealth, p.health + seconds * healthPerSecond)
      if (p.health === maxHealth) this.recovering.delete(id)
      else this.recovering.set(id, total - seconds * 1000)
    }
    for (const [id, cast] of this.held) {
      const p = this.state.players.get(id)
      if (p) this.advance(id, p, cast, now)
    }
    if (now >= this.checkAt && (this.beacons.size || this.lastView.size)) this.updateNearby(now)
  }

  remove(id: string) {
    this.held.delete(id)
    this.beacons.delete(id)
    this.recovering.delete(id)
    this.lastView.delete(id)
    this.checkAt = 0
  }
}
