import { afloat, swimming, waterLevel } from "../shared/baguio/water.js"
import {
  CUT_COUNT,
  PUNCH_COUNT,
  rushes,
  speedFactor,
  strikeTiming,
  BULLET_PACE,
  BOMB_CHARGE_MS,
  GRAVITY,
  HOLD_MS,
  isWeapon,
  missiles,
  ranged,
  type Effect,
  type Missile,
  type Position,
  type Stance,
  type Strike,
} from "../shared/actions.js"
import {
  DASH_MS,
  SNIPER_MS,
  activeSuper,
  attackRunes,
  bladeRate,
  channelMs,
  drawMs,
  hasMini,
  moveMultiplier,
  type AttackRunes,
} from "../shared/runes.js"
import { rollJester } from "./runes.js"
import { elevation } from "../shared/terrain.js"
import { ceiling, headroom } from "../shared/passages.js"
import {
  advanceStrike,
  advanceMissile,
  blast,
  fireBeam,
  fireMissile,
  opponents,
  pairedArrows,
  type Battlefield,
  type CombatHooks,
  type Flight,
  type Swing,
} from "./combat.js"
import { entry, readEye } from "./sight.js"
import { advanceGrenade, launch, prepareThrow, type Grenade, type Throw } from "./grenades.js"
import { climbTarget, hangDepth } from "../shared/climbing.js"
import { climbPose, climbStep, type Climb } from "./climbing.js"
import { advanceDive, feet, move, push, readDirection, settle } from "./movement.js"
import { RiverDrift } from "./drift.js"
import { Football } from "./football.js"
import { nearbyFerry } from "../shared/palawan/ports.js"
import type { Player, WorldState } from "./state.js"
import { Fleet } from "./driving.js"
import { ParkRides } from "./park-rides.js"
import { SkyLift } from "./elevator.js"
import { insideCar, isBoat, vessels } from "../shared/driving.js"

const inputLifetime = 450
const twinArrowInterval = 160
const lightningInterval = 220
const stormInterval = 300
const burstDistance = 4
const burstDuration = 0.15
type Press = { trigger?: number; start: number; until: number; sniper: boolean }
type Rush = { kind: keyof typeof rushes; yaw: number; elapsed: number; rate: number; runes: AttackRunes }

function controls(yaw = 0) {
  return {
    direction: { x: 0, z: 0 },
    viewYaw: yaw,
    eye: undefined as Position | undefined,
    stance: "stand" as Stance,
    sprint: false,
    until: 0,
    vy: 0,
    climb: null as Climb | null,
    grabUntil: 0,
    press: null as Press | null,
    ready: 0,
    fireAt: 0,
    throwing: null as Throw | null,
    stunUntil: 0,
    repeat: false,
    buffered: null as { kind: Strike; yaw: number; expires: number } | null,
    swing: null as Swing | null,
    cuts: 0,
    cleaves: 0,
    punches: 0,
    velocity: { x: 0, z: 0 },
    movingTime: 0,
    sprintLeap: false,
    airJumped: false,
    burst: null as { yaw: number; remaining: number } | null,
    rush: null as Rush | null,
  }
}
type Input = ReturnType<typeof controls>

function releaseButton(p: Player, c: Input) {
  c.press = null
  p.aiming = p.spinning = false
  if (c.swing?.kind === "whirl") c.swing = null
}

function cancelAttack(p: Player, c: Input) {
  releaseButton(p, c)
  c.throwing = c.buffered = c.swing = c.rush = null
}

function readView(p: Player, c: Input, data: Record<string, unknown>) {
  if (typeof data.yaw === "number" && Number.isFinite(data.yaw)) c.viewYaw = data.yaw % (2 * Math.PI)
  if (typeof data.pitch === "number" && Number.isFinite(data.pitch))
    p.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, data.pitch))
  if ("eye" in data) c.eye = readEye(data.eye)
}

// Strafing changes the feet, never the aim of a held ranged weapon.
function faceMovement(p: Player, c: Input) {
  const { x, z } = c.direction
  if (p.aiming) p.yaw = c.viewYaw
  else if (c.burst) p.yaw = c.burst.yaw
  else if (x || z) p.yaw = Math.atan2(x, z)
}

function placeClimber(p: Player, climb: Climb) {
  const pose = climbPose(climb)
  p.x = pose.x
  p.z = pose.z
  p.yaw = pose.yaw
  p.lift = pose.y - elevation(p.x, p.z)
}

function attach(p: Player, c: Input) {
  if (p.dive) return false
  const current = afloat(p.x, p.z, feet(p))
  const target = climbTarget(p.x, p.z, current, c.viewYaw, !!(p.jump || c.vy))
  if (!target) return false
  const height = target.hang ? target.y - hangDepth : current
  c.climb = { grip: target.grip, height, pull: 0 }
  c.grabUntil = c.vy = c.movingTime = p.jump = 0
  c.direction = { x: 0, z: 0 }
  c.velocity = { x: 0, z: 0 }
  c.sprintLeap = false
  c.stance = p.stance = "stand"
  cancelAttack(p, c)
  c.sprint = p.sprint = false
  placeClimber(p, c.climb)
  p.climbing = true
  return true
}

function release(p: Player, c: Input, y: number, drop: boolean) {
  c.climb = null
  c.direction = { x: 0, z: 0 }
  p.climbing = false
  settle(p, y, drop)
}

export class Simulation {
  private time = 0
  private serial = 0
  private inputs = new Map<string, Input>()
  private flights = new Set<Flight>()
  private grenades = new Set<Grenade>()
  private field: Battlefield
  private fleet?: Fleet
  private park?: ParkRides
  private elevator?: SkyLift
  private drift = new RiverDrift()
  private football = new Football()
  constructor(
    private players: Map<string, Player>,
    private emit: (event: Effect) => void,
    // Read button edges between 50 ms ticks. Tests can drive the same clock with step().
    private buttonTime: () => number = () => this.time,
    private world?: WorldState,
    hooks?: CombatHooks,
  ) {
    this.field = { players, emit, displace: this.displace, hooks }
    if (world) {
      this.fleet = new Fleet(world)
      this.park = new ParkRides(world)
      this.elevator = new SkyLift(world)
    }
  }

  remove(id: string) {
    const p = this.players.get(id)
    const safeExit = p?.ride ? this.park?.remove(id, p) : p?.car && this.fleet?.release(id, p, true)
    this.elevator?.remove(id)
    this.inputs.delete(id)
    for (const flight of this.flights) if (flight.owner === id) this.flights.delete(flight)
    for (const grenade of this.grenades) if (grenade.owner === id) this.grenades.delete(grenade)
    return !!safeExit
  }

  respawn(id: string) {
    this.remove(id)
  }

  recall(id: string) {
    // Leave launched projectiles in flight. Only the player's movement and
    // pending attacks belong to the position they just left.
    this.inputs.delete(id)
    this.elevator?.remove(id)
  }

  traveling(id: string) {
    const c = this.inputs.get(id)
    return !!(c && (c.direction.x || c.direction.z || c.rush || c.burst))
  }

  impact(id: string, { dx = 0, dz = 0, stunMs = 0 }: { dx?: number; dz?: number; stunMs?: number }) {
    const p = this.players.get(id)
    if (!p) return
    if (dx || dz) this.displace(id, p, dx, dz)
    if (!stunMs) return
    const c = this.inputs.get(id) ?? controls(p.yaw)
    this.inputs.set(id, c)
    if (p.car) this.fleet?.input(id, p, { action: "stop" })
    cancelAttack(p, c)
    c.burst = null
    c.grabUntil = c.movingTime = 0
    c.sprintLeap = c.sprint = p.sprint = false
    c.direction = { x: 0, z: 0 }
    c.velocity = { x: 0, z: 0 }
    c.stunUntil = Math.max(c.stunUntil, this.time + stunMs)
    p.stunned = true
  }

  input(id: string, message: unknown) {
    const p = this.players.get(id)
    if (!p || p.stunned || !message || typeof message !== "object") return
    const data = message as Record<string, unknown>
    if (p.ride) {
      if (data.action === "use") this.park?.use(id, p)
      return
    }
    if (p.car) {
      this.fleet?.input(id, p, data)
      return
    }
    if (p.ridingLift) return
    let c = this.inputs.get(id)
    if (!c) {
      c = controls(p.yaw)
      this.inputs.set(id, c)
    }
    if (c.climb) {
      if (data.action === "climb") return release(p, c, feet(p), true)
      if (data.action !== "move" && data.action !== "equip" && data.action !== "stop") return
    } else readView(p, c, data)
    switch (data.action) {
      case "ride":
      case "use": {
        // Entering a vehicle or a lift releases the local attack button.
        // The entrance can move out of reach before this message arrives.
        releaseButton(p, c)
        if (c.rush || c.burst || c.vy || p.jump || p.climbing) return
        if (data.action === "ride") this.fleet?.enter(id, p)
        else {
          // The server picks both ends of the crossing. A stale interaction
          // from a departing player cannot choose an arbitrary destination.
          const ferry = nearbyFerry(p.x, p.z, feet(p))
          if (ferry && !p.recallMs && !p.dive) {
            this.recall(id)
            p.x = ferry.to.x
            p.z = ferry.to.z
            p.lift = ferry.to.y - elevation(p.x, p.z)
            p.stance = "stand"
            p.sprint = false
            p.dive = p.pitch = 0
            p.yaw = ferry.heading
            p.teleports++
            return
          }
          if (!this.park?.use(id, p)) this.elevator?.use(id, p)
        }
        if (p.car || p.ride || p.ridingLift) {
          p.dive = 0
          this.inputs.set(id, controls())
        }
        break
      }
      case "climb": {
        // The client releases its attack button on F, even if no wall is in reach.
        releaseButton(p, c)
        if (c.rush || c.burst) break
        if (attach(p, c)) {
          c.direction = readDirection(data.wall) ?? c.direction
          c.until = this.time + inputLifetime
        } else if (p.jump || c.vy) {
          // Accept an early press during a fast leap, but only grab once in reach.
          c.grabUntil = this.time + 180
        }
        break
      }
      case "equip":
        if (!isWeapon(data.weapon)) return
        p.weapon = data.weapon
        cancelAttack(p, c)
        break
      case "dash":
        if (!hasMini(p, "brute") || p.dashMs || p.climbing || c.rush || c.burst || !Number.isFinite(data.yaw)) break
        c.grabUntil = 0
        p.dashMs = DASH_MS
        p.yaw = c.viewYaw
        c.burst = { yaw: c.viewYaw, remaining: burstDistance }
        this.burstEffect(id, p, "dash")
        break
      case "jump": {
        if (swimming(p.x, p.z, feet(p))) break
        if (p.jump || c.vy) {
          // Two packets before takeoff must not spend the jump in midair.
          if (!p.jump || c.airJumped || c.rush || !hasMini(p, "sharpshooter")) break
          c.airJumped = true
          this.burstEffect(id, p, "jump")
        } else c.airJumped = false
        const sprint = c.sprint && c.stance === "stand" && !!(c.direction.x || c.direction.z)
        c.sprintLeap = sprint
        c.vy = (sprint ? 8.35 : 7.5) * (p.foodBuff === "leap" ? Math.sqrt(1.5) : 1)
        if (sprint) {
          const pace = speedFactor("stand", true) * moveMultiplier(p) * 1.06
          c.velocity.x = c.direction.x * pace
          c.velocity.z = c.direction.z * pace
        }
        break
      }
      case "down": {
        const trigger = data.trigger
        if (data.weapon !== p.weapon) return
        if (c.throwing) return
        if (trigger !== undefined && (typeof trigger !== "number" || !Number.isSafeInteger(trigger) || trigger <= 0))
          return
        if (c.press && (trigger === undefined || c.press.trigger === trigger)) return
        // A turn and a tap can both arrive before the next simulation step.
        rollJester(p)
        const sniper = p.weapon === 3 && activeSuper(p) === "sharpshooter"
        c.press = { trigger, start: this.buttonTime(), until: this.time + inputLifetime, sniper }
        c.repeat = false
        p.aiming = ranged(p.weapon)
        faceMovement(p, c)
        if (p.weapon === 0) this.queue(c, "punch", p.yaw)
        if (p.weapon === 3) this.shoot(sniper ? "sniper" : "bullet", id, p, c)
        if (p.weapon === 2 && c.sprintLeap) {
          this.queue(c, "airDash", p.yaw)
          c.repeat = true
        }
        break
      }
      case "up": {
        const press = c.press
        if (!press || data.trigger !== press.trigger || data.weapon !== p.weapon) return
        if (this.time <= press.until) {
          faceMovement(p, c)
          // Measure at release. The next simulation tick must not turn a tap into a charge.
          const held = this.buttonTime() - press.start
          if (p.weapon === 1) this.shoot("arrow", id, p, c, held >= drawMs(p))
          if (p.weapon === 4 && !c.repeat) this.shoot(held >= channelMs(p) ? "beam" : "orb", id, p, c)
          if (p.weapon === 2 && !c.repeat) this.queue(c, held < HOLD_MS ? "cut" : this.heavy(p, c), p.yaw)
          // A release can arrive just after the hold threshold but before
          // the first whirl tick. Keep that click as a single swing.
          if (p.weapon === 5 && !p.spinning)
            this.queue(c, held < HOLD_MS && c.sprintLeap ? "plunge" : "cleave", p.yaw)
          if (p.weapon === 6) this.throwBomb(id, p, c, held >= BOMB_CHARGE_MS)
        }
        releaseButton(p, c)
        break
      }
      case "cancelAttack":
        cancelAttack(p, c)
        break
      case "stop":
        c.grabUntil = 0
        if (p.dive) c.stance = "stand"
        c.burst = null
        cancelAttack(p, c)
        c.direction = { x: 0, z: 0 }
        c.velocity = { x: 0, z: 0 }
        c.movingTime = 0
        c.sprint = p.sprint = false
        break
      case "move": {
        const direction = readDirection(c.climb ? (data.wall ?? message) : message)
        if (!direction) return
        c.direction = direction
        c.until = this.time + inputLifetime
        if (c.climb) break
        c.stance = data.stance === "crouch" || data.stance === "crawl" ? data.stance : "stand"
        c.sprint = data.sprint === true
        // Movement and firing expire independently. A slow frame can renew
        // the same press, never manufacture a new one from a movement packet.
        const press = c.press
        if (!press) break
        if (data.trigger === 0) {
          releaseButton(p, c)
          break
        }
        if (data.trigger !== press.trigger || (press.trigger !== undefined && data.weapon !== p.weapon)) break
        const resumed = this.time > press.until
        press.until = c.until
        if (resumed && !c.repeat) {
          p.aiming = ranged(p.weapon)
          faceMovement(p, c)
          if (p.weapon === 3 && !press.sniper) {
            // Restart the cadence here, even if we missed a round by just one tick.
            c.fireAt = Math.max(c.fireAt, this.buttonTime())
            this.shoot("bullet", id, p, c)
          }
        }
        break
      }
    }
  }

  private queue(c: Input, kind: Strike, yaw: number) {
    // Buffer a single quick follow-up through the last part of a swing.
    c.buffered = { kind, yaw, expires: this.time + 270 }
  }

  private burstEffect(id: string, p: Player, style: "jump" | "dash") {
    const at = { x: p.x, y: afloat(p.x, p.z, feet(p), p.dive), z: p.z }
    this.emit({ kind: "burst", id, style, at, yaw: p.yaw })
  }

  private advanceBurst(id: string, p: Player, c: Input, dt: number) {
    const burst = c.burst!
    const step = Math.min(burst.remaining, (burstDistance * dt) / burstDuration)
    const v = { x: Math.sin(burst.yaw), y: 0, z: Math.cos(burst.yaw) }
    const floor = afloat(p.x, p.z, feet(p), p.dive)
    const start = { x: p.x, y: floor + 0.7, z: p.z }
    // Stop within striking distance instead of skipping past a moving opponent.
    let distance = step
    for (const target of opponents(id, this.field)) {
      if ((target.x - p.x) * v.x + (target.z - p.z) * v.z <= 0) continue
      distance = Math.min(distance, entry(start, v, target, 0, distance, 0.45))
    }
    // A long server frame can cover more than a car's full width.
    if (this.world) {
      for (const car of this.world.cars.values()) {
        if (Math.abs(car.x - p.x) > 7 || Math.abs(car.z - p.z) > 7) continue
        const keel = isBoat(car) ? -vessels[car.kind].draft : car.y
        if (floor >= car.y + 1.48 || floor + headroom <= keel || insideCar(p, car)) continue
        const steps = Math.ceil(distance / 0.2)
        for (let i = 1; i <= steps; i++) {
          const d = (distance * i) / steps
          if (insideCar({ x: p.x + v.x * d, z: p.z + v.z * d }, car)) {
            distance = (distance * (i - 1)) / steps
            break
          }
        }
      }
    }
    if (distance > 0) push(p, v.x * distance, v.z * distance)
    burst.remaining -= step
    if (burst.remaining < 1e-6) c.burst = null
  }

  private throwBomb(id: string, p: Player, c: Input, charged: boolean) {
    const now = this.buttonTime()
    if (now < c.fireAt || c.throwing) return
    // The pending throw itself owns the lock. Cancelling it must leave
    // the next weapon available without erasing cooldowns of prior shots.
    this.emit({ kind: "throw", id, charged })
    if (charged) this.throwNow(id, p, c, { charged: true, eye: c.eye, at: now })
    else c.throwing = prepareThrow(this.field, id, p, c.stance, c.eye, now)
  }

  private throwNow(id: string, p: Player, c: Input, aim: Throw) {
    this.grenades.add(launch(this.field, String(++this.serial), id, p, c.stance, aim))
    c.throwing = null
  }

  private shoot(kind: Missile["kind"] | "beam" | "sniper", id: string, p: Player, c: Input, charged = false) {
    const now = this.buttonTime()
    if (now + 1e-6 < c.fireAt) return
    // An uninterrupted automatic attack can reach the end of a Wild Card.
    // If the new roll is a sniper, require a fresh press before firing.
    if (kind === "bullet") rollJester(p)
    const power = activeSuper(p)
    if (kind === "bullet" && power === "sharpshooter") {
      if (c.press) c.press.sniper = true
      return
    }
    const serial = String(++this.serial)
    if (kind === "sniper") {
      if (p.sniperMs || power !== "sharpshooter") return
      p.sniperMs = SNIPER_MS
      c.fireAt = now + SNIPER_MS
      fireBeam(serial, id, p, c.stance, this.field, c.eye, "sniper")
      return
    }
    if (kind === "orb" && power === "arcane") {
      c.fireAt = now + lightningInterval
      fireBeam(serial, id, p, c.stance, this.field, c.eye, "lightning")
      return
    }
    if (kind === "beam") {
      c.repeat = true
      p.aiming = false
      c.fireAt = now + (power === "arcane" ? stormInterval : 550)
      fireBeam(serial, id, p, c.stance, this.field, c.eye, power === "arcane" ? "storm" : undefined)
      return
    }
    const shot = fireMissile(kind, serial, id, p, c.stance, charged, c.eye, this.field)
    const twins = shot.kind === "arrow" && power === "sharpshooter"
    const shots = twins ? pairedArrows(shot, String(++this.serial), p.yaw) : [shot]
    const volleyLives = twins ? new Map<string, number>() : undefined
    const runes = attackRunes(p)
    for (const missile of shots) {
      this.flights.add({ ...missile, runes, volleyLives, age: 0, struck: new Set() })
      this.emit(missile)
    }
    // A late tick should not stretch every following shot. Keep the rhythm
    // while held, without banking a burst after a stall or a new button press.
    const repeating = kind === "bullet" && c.fireAt > (c.press?.start ?? now) && now - c.fireAt <= 50
    c.fireAt = (repeating ? c.fireAt : now) + (twins ? twinArrowInterval : missiles[kind].interval)
  }

  private heavy(p: Player, c: Input) {
    if (c.sprintLeap) return "airDash"
    return p.sprint && c.stance === "stand" ? "dash" : "spin"
  }

  private displace = (id: string, target: Player, x: number, z: number) => {
    if (target.car || target.ride || target.ridingLift) return
    push(target, x, z)
    // A player can be knocked off a saved rooftop before their first input.
    if (target.jump && !this.inputs.has(id)) this.inputs.set(id, controls())
  }

  private combat(id: string, p: Player, c: Input) {
    if (c.throwing && this.buttonTime() >= c.throwing.at) this.throwNow(id, p, c, c.throwing)
    const press = c.press && this.time <= c.press.until ? c.press : null
    if (press && !c.repeat) {
      if (p.weapon === 3 && !press.sniper) this.shoot("bullet", id, p, c)
      if (p.weapon === 4 && this.buttonTime() - press.start >= channelMs(p)) this.shoot("beam", id, p, c)
    }
    if (c.swing && !c.rush) {
      const active = advanceStrike(c.swing, this.time, p, this.field)
      if (!active) c.swing = null
    }
    if (this.time < c.ready || c.rush) return
    if (c.buffered && this.time > c.buffered.expires) c.buffered = null
    if (!c.buffered && press && this.buttonTime() - press.start >= HOLD_MS) {
      if (p.weapon === 2) this.queue(c, this.heavy(p, c), p.yaw)
      else if (p.weapon === 5) this.queue(c, "whirl", p.yaw)
      else if (p.weapon === 0) this.queue(c, "punch", p.yaw)
    }
    if (!c.buffered) return
    const { yaw } = c.buffered
    const kind = c.buffered.kind === "plunge" && !c.sprintLeap ? "cleave" : c.buffered.kind
    c.buffered = null
    const variant =
      kind === "cut"
        ? c.cuts++ % CUT_COUNT
        : kind === "cleave"
          ? c.cleaves++ % 2
          : kind === "punch"
            ? c.punches++ % PUNCH_COUNT
            : 0
    const dash = kind === "dash" || kind === "airDash"
    c.repeat = kind === "spin" || dash
    rollJester(p)
    const runes = attackRunes(p)
    const rate = kind === "punch" ? 1 : bladeRate(p)
    const period = (strikeTiming(kind, variant).seconds * 1000) / rate
    c.ready =
      kind === "whirl" ? (p.spinning ? c.ready : this.time) + period : this.time + (dash ? 1050 / rate : period - 35)
    p.spinning = kind === "whirl"
    const event = { kind, id, yaw, variant, ...(rate !== 1 && { rate }) }
    this.emit(event)
    if (dash || kind === "plunge") {
      c.burst = null
      c.rush = { kind, yaw, elapsed: 0, rate, runes }
    }
    if (kind === "plunge") {
      // Arrive on the rig's contact frame on level ground. On a drop,
      // keep falling until there is a real surface for the impact.
      const timing = strikeTiming(kind, variant)
      const duration = (timing.seconds * timing.contact) / rate
      c.vy = GRAVITY * duration * 0.5 - p.jump / duration
      c.sprintLeap = false
      c.swing = null
      return
    }
    c.swing = { ...event, runes, struck: new Set(), start: kind === "whirl" ? c.ready - period : this.time, last: 0 }
  }

  private rush(p: Player, c: Input, dt: number) {
    const rush = c.rush!
    const { windup, duration, distance } = rushes[rush.kind]
    const progress = (seconds: number) => {
      const t = Math.min(1, Math.max(0, (seconds - windup) / duration))
      return t * t * (3 - 2 * t)
    }
    const from = progress(rush.elapsed)
    rush.elapsed += dt * rush.rate
    const to = progress(rush.elapsed)
    const length = (to - from) * distance
    if (length === 0) return
    const steps = Math.ceil(Math.abs(length) / 0.65)
    const dx = (Math.sin(rush.yaw) * length) / steps
    const dz = (Math.cos(rush.yaw) * length) / steps
    // Sweep the reach of the blade before advancing past a nearby target.
    for (let i = 0; i <= steps; i++) {
      if (i) push(p, dx, dz)
      if (c.swing) advanceStrike(c.swing, this.time, p, this.field)
    }
    if (to === 1 && rush.kind !== "plunge") {
      c.rush = null
      c.swing = null
    }
  }

  private travel(p: Player, c: Input, dt: number) {
    const moving = !!(c.direction.x || c.direction.z)
    c.movingTime = moving ? c.movingTime + dt : 0
    // Walk into a jog, accelerate into a sprint and keep momentum through takeoff.
    const submerged = p.dive || (c.stance !== "stand" && swimming(p.x, p.z, feet(p)))
    const pace =
      speedFactor(submerged ? "stand" : c.stance, c.sprint) *
      moveMultiplier(p) *
      (p.activity === "eating" ? 0.35 : 1) *
      (p.weapon === 3 && p.aiming ? BULLET_PACE : 1) *
      (c.stance === "stand" && !c.sprint
        ? 0.6 + 0.4 * Math.min(1, Math.max(0, c.movingTime - 0.34) / 0.64)
        : 1)
    const response = p.jump > 0 ? (moving ? 1.65 : 0.34) : moving ? 14 : 24
    const blend = 1 - Math.exp(-response * dt)
    const v = c.velocity
    v.x += (c.direction.x * pace - v.x) * blend
    v.z += (c.direction.z * pace - v.z) * blend
    if (Math.hypot(v.x, v.z) < 0.008) {
      v.x = v.z = 0
      return
    }
    return move(p, v, dt * 1000, "stand", false, p.lift || p.jump ? feet(p) : undefined)
  }

  step(elapsed: number) {
    const dt = Math.max(0, Math.min(100, elapsed)) / 1000
    this.time += dt * 1000
    this.fleet?.step(dt)
    this.park?.step(dt)
    this.elevator?.step(dt)
    for (const [id, c] of this.inputs) {
      const p = this.players.get(id)
      if (p?.stunned && this.time >= c.stunUntil) p.stunned = false
      if (!p || p.car || p.ride || p.ridingLift) continue
      if (this.time > c.until) {
        c.direction = { x: 0, z: 0 }
        if (!p.jump) c.velocity = { x: 0, z: 0 }
        c.movingTime = 0
        c.sprint = false
      }
      if (c.press && this.time > c.press.until) {
        p.aiming = p.spinning = false
        if (c.swing?.kind === "whirl") c.swing = null
        // An unnumbered press has no identity to match after a timeout.
        if (c.press.trigger === undefined) c.press = null
      }
      if (c.climb) {
        if (!c.direction.x && !c.direction.z) continue
        const done = climbStep(c.climb, c.direction, dt)
        placeClimber(p, c.climb)
        if (done) release(p, c, feet(p), false)
        continue
      }
      p.stance = c.stance
      p.sprint = c.sprint && !!(c.direction.x || c.direction.z)
      faceMovement(p, c)
      this.combat(id, p, c)
      const airborne = !!(p.jump || c.vy)
      const startY = feet(p)
      const startX = p.x,
        startZ = p.z
      let y = airborne ? startY + c.vy * dt - (GRAVITY * dt * dt) / 2 : startY
      if (y > startY) {
        const highest = ceiling(p.x, p.z, startY) - headroom
        if (y > highest) {
          y = Math.max(startY, highest)
          c.vy = 0
        }
      }
      if (airborne) p.jump = Math.max(0, p.jump + y - startY)
      if (c.rush) this.rush(p, c, dt)
      else if (c.burst) this.advanceBurst(id, p, c, dt)
      else {
        const support = this.travel(p, c, dt)
        if (!airborne && support !== undefined) y = support
      }
      settle(p, y, airborne, startY)
      let overhead = Infinity
      if (this.world) {
        const floor = feet(p)
        for (const car of this.world.cars.values()) {
          if (Math.abs(car.x - p.x) > 4 || Math.abs(car.z - p.z) > 4 || !insideCar(p, car)) continue
          // A pedestrian can share a map position with traffic on another
          // deck. Compare absolute heights for parked and flying cars alike.
          if (isBoat(car)) {
            const y = afloat(p.x, p.z, floor, p.dive)
            if (y >= car.y + 1.48) continue
            const keel = -vessels[car.kind].draft
            if (y + headroom <= keel) {
              // A diver can cross below the hull. Keep the head clear of
              // the keel until the swimmer or the boat moves away.
              overhead = Math.min(overhead, keel)
              continue
            }
          } else if (floor >= car.y + 1.48 || floor + headroom <= car.y) continue
          if (!insideCar({ x: startX, z: startZ }, car)) {
            p.x = startX
            p.z = startZ
            settle(p, startY, airborne, startY)
            break
          }
        }
      }
      advanceDive(p, dt, overhead)
      c.vy = p.jump > 0 ? c.vy - GRAVITY * dt : 0
      if (!p.jump && c.rush?.kind === "plunge") {
        const { runes } = c.rush
        c.rush = null
        const at = { x: p.x, y: Math.max(feet(p), waterLevel(p.x, p.z, feet(p))), z: p.z }
        const hit = blast(this.field, id, "plunge", at, { ...at, y: at.y + 0.36 }, runes)
        this.emit({ kind: "impact", id: "", at, hit, attack: "plunge" })
      }
      if (!p.jump) c.sprintLeap = c.airJumped = false
      if (!p.jump || this.time > c.grabUntil) c.grabUntil = 0
      else if (c.grabUntil && !c.rush) attach(p, c)
    }

    for (const flight of this.flights)
      if (!advanceMissile(flight, dt, this.field)) this.flights.delete(flight)
    for (const grenade of this.grenades)
      if (!advanceGrenade(grenade, this.buttonTime(), this.field)) this.grenades.delete(grenade)
    if (this.world) this.drift.step(this.world, dt)
    if (this.world) this.football.step(this.world, dt)
  }
}
