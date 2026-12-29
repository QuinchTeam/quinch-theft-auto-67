import type { Position } from "../../shared/actions.js"
import type { BossKind, BossMove } from "../../shared/bosses.js"
import { SLOW_FACTOR } from "../../shared/runes.js"
import { entry } from "../sight.js"
import { shots } from "./hazards.js"
import type { Fight } from "./index.js"
import {
  center,
  closest,
  delta,
  distance,
  floor,
  forward,
  heading,
  landing,
  leapHeight,
  path,
  position,
  Pursuit,
  visible,
  type Fighter,
} from "./space.js"

const rotations: Record<BossKind, BossMove[]> = {
  ogre: ["smash", "smash", "charge", "leap"],
  maiden: ["bolt", "beam", "bolt", "sweep"],
  cyborg: ["barrage", "missile", "pierce", "pulse", "spin", "dodge"],
  phoenix: ["flame", "summon", "heatwave", "flame", "heatwave"],
}
const pace = { ogre: 3.2, maiden: 10.8, cyborg: 8.8, phoenix: 11.5 }
const rest = { ogre: 1250, maiden: 1050, cyborg: 680, phoenix: 800 }
// Leave enough time to sprint out after seeing a warning, even in the faster phase.
const minimumWindup: Partial<Record<BossMove, number>> = {
  smash: 1000,
  missile: 750,
  pierce: 650,
  pulse: 800,
  spin: 900,
  heatwave: 1350,
  flame: 750,
}
const reach = { ogre: 4, maiden: 12, cyborg: 4, phoenix: 5 }
const sweepRange = 34
const tau = Math.PI * 2

function speed({ boss }: Fight) {
  if (boss.revived) return 1.55
  if (!boss.enraged) return 1
  return boss.kind === "cyborg" ? 1.85 : 1.45
}

function aimPoint({ boss: b }: Fight) {
  return { x: b.tx, y: b.ty, z: b.tz }
}

function emitter({ boss: b, site }: Fight) {
  const y = b.kind === "maiden" ? b.y + 0.47 : b.y + site.height * 0.65
  return { x: b.x, y, z: b.z }
}

function chase(f: Fight, p: Fighter, ms: number, pursuit: Pursuit) {
  const { boss: b, site } = f
  const d = distance(b, p)
  const covered = d <= reach[b.kind] + 1 && !visible(emitter(f), p)
  const gap = d - (covered ? 0 : reach[b.kind])
  b.target = p.id
  b.yaw = heading(b, p)
  const circle = gap < 1 && (b.kind === "maiden" || b.kind === "phoenix")
  if (!circle && gap < 0.05) return
  const stride = (pace[b.kind] * speed(f) * ms * (f.time < f.slowedUntil ? SLOW_FACTOR : 1)) / 1000
  const length = circle ? stride : Math.min(gap, stride)
  const yaw = circle ? b.yaw + Math.PI / 2 : b.yaw
  Object.assign(b, pursuit.advance(site, b, yaw, length))
}

export class Moves {
  private pursuit = new Pursuit()
  private sequence = 0
  private ready = 550
  private dodgeAt = 0
  private start = 0
  private duration = 0
  private from!: Position
  private yaw = 0
  private hits = new Set<string>()
  private rounds = 0

  private begin(f: Fight, move: BossMove, wind: number, active: number, radius: number, at: Position) {
    const b = f.boss
    this.start = f.time
    const warning = Math.max(minimumWindup[move] ?? 0, wind / speed(f))
    this.duration = warning + active / speed(f)
    this.from = position(b)
    this.yaw = b.yaw
    this.hits.clear()
    this.rounds = 0
    Object.assign(b, {
      move,
      radius,
      progress: 0,
      windup: warning / this.duration,
      tx: at.x,
      ty: at.y,
      tz: at.z,
    })
  }

  revive(f: Fight) {
    const b = f.boss
    b.immune = true
    b.target = ""
    this.begin(f, "revive", 1500, 1000, f.site.radius, { ...position(b), y: floor(f.site, b) })
    f.effect("death", b, f.site.radius)
  }

  evade(f: Fight) {
    const b = f.boss
    if (b.move !== "chase" || f.time < this.dodgeAt) return
    const side = Math.random() < 0.5 ? -1 : 1
    let at = path(f.site, b, b.yaw + (side * Math.PI) / 2, 7)
    if (distance(at, b) < 3) at = path(f.site, b, b.yaw - (side * Math.PI) / 2, 7)
    if (distance(at, b) < 1) return
    this.dodgeAt = f.time + 4100 / speed(f)
    this.begin(f, "dodge", 70, 310, 0, at)
  }

  private choose(f: Fight, p: Fighter) {
    const { boss: b, site } = f
    const pattern = rotations[b.kind]
    let move = pattern[this.sequence++ % pattern.length]
    if (move === "charge") {
      const players = [...f.players.values()]
      p = players[Math.floor(Math.random() * players.length)]
    }
    const d = distance(b, p)
    if (move === "smash" && d > 8) move = "leap"
    if ((move === "pulse" || move === "spin") && d > 10) move = "pierce"
    if (move === "heatwave" && d > 14) move = "flame"
    b.yaw = heading(b, p)
    b.target = p.id
    switch (move) {
      case "smash": {
        const at = forward(b, b.yaw, 3.4)
        return this.begin(f, move, 1150, 600, b.enraged ? 6.3 : 5.3, { ...at, y: floor(site, at) })
      }
      case "leap":
        // At rage speed a full sprint still clears the marked landing.
        // Circling with a rifle held down costs enough speed to risk a hit.
        return this.begin(f, move, 950, 1050, b.enraged ? 8.7 : 7.2, landing(site, b, b.yaw, Math.min(45, d)))
      case "charge": {
        // Vary the lane even against one player, while keeping the chosen
        // victim inside it unless they move during the warning.
        b.yaw += (Math.random() * 2 - 1) * Math.min(Math.PI, 1.5 / Math.max(d, 0.1))
        const at = path(site, b, b.yaw, Math.min(62, d + 22))
        return this.begin(f, move, 1250, Math.max(450, distance(b, at) * 37), b.enraged ? 4.2 : 3.5, at)
      }
      case "bolt":
        return this.begin(f, move, 800, 280, shots.bolt.radius, center(p))
      case "beam":
      case "sweep": {
        const sweep = move === "sweep"
        const end = forward(b, b.yaw, sweep ? sweepRange : Math.max(48, d + 10))
        const at = { ...end, y: emitter(f).y }
        return sweep ? this.begin(f, move, 2400, 3400, 0.65, at) : this.begin(f, move, 1250, 380, 1.35, at)
      }
      case "barrage":
        return this.begin(f, move, 720, 1100, 0.3, center(p))
      case "missile":
        return this.begin(f, move, 1050, 380, shots.missile.splash, { ...position(p), y: p.y + 0.35 })
      case "dodge":
        return this.evade(f)
      case "pierce": {
        const at = path(site, b, b.yaw, Math.min(48, d + 4))
        return this.begin(f, move, 950, Math.max(300, distance(b, at) * 19), 2.5, at)
      }
      case "pulse":
        return this.begin(f, move, 950, 330, 7, b)
      case "spin":
        return this.begin(f, move, 1050, 750, 7.8, b)
      case "heatwave":
        return this.begin(f, move, 1450, 1250, 11, { ...position(b), y: floor(site, b) })
      case "flame":
        return this.begin(f, move, 1050, 350, shots.fire.splash, p)
      case "summon":
        return this.begin(f, move, 1400, 270, 6.5, b)
    }
  }

  private rush(f: Fight, t: number) {
    const b = f.boss
    const last = position(b)
    b.x = this.from.x + (b.tx - this.from.x) * t
    b.z = this.from.z + (b.tz - this.from.z) * t
    if (b.move === "leap") {
      b.y = this.from.y + (b.ty - this.from.y) * t + leapHeight(t)
      if (t === 1) {
        f.effect("strike", b, b.radius)
        f.blast(b, b.radius, b.enraged ? 335 : 285, 5)
      }
      return
    }
    b.y = floor(f.site, b)
    if (b.move === "dodge") return
    const v = delta(last, b)
    for (const p of f.players.values()) {
      if (this.hits.has(p.id) || entry(last, v, p, 0, 1, b.radius) === Infinity) continue
      if (!visible({ x: b.x, y: b.y + 1.4, z: b.z }, p)) continue
      this.hits.add(p.id)
      const push = b.move === "charge" ? 5 : 1.5
      const points = b.move === "pierce" ? 185 : b.enraged ? 275 : 220
      f.hurt(p, points, { dx: Math.sin(b.yaw) * push, dz: Math.cos(b.yaw) * push })
    }
  }

  private sweep(f: Fight, before: number, t: number) {
    const b = f.boss
    const from = emitter(f)
    const middle = this.yaw + (before + t) * Math.PI
    b.yaw = this.yaw + tau * t
    const end = forward(b, b.yaw, sweepRange)
    b.tx = end.x
    b.tz = end.z
    // Sweep a sector between samples. A thin ray at the end of a tick could
    // otherwise skip swimmers near the outer end of the beam.
    for (const p of f.players.values()) {
      const d = distance(b, p)
      if (this.hits.has(p.id) || d > sweepRange + p.radius) continue
      if (p.y + p.height < from.y - b.radius || p.y > from.y + b.radius) continue
      const angle = heading(b, p) - middle
      const width = Math.asin(Math.min(1, (p.radius + b.radius) / d))
      if (Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) > (t - before) * Math.PI + width) continue
      if (!visible(from, p)) continue
      this.hits.add(p.id)
      f.hurt(p, 365)
    }
  }

  private release(f: Fight) {
    const b = f.boss
    const from = emitter(f)
    const at = aimPoint(f)
    switch (b.move) {
      case "smash":
      case "pulse":
      case "spin":
      case "heatwave":
        f.effect("strike", at, b.radius)
        if (b.move === "smash") f.blast(at, b.radius, b.enraged ? 275 : 220, 3)
        if (b.move === "pulse") f.blast(at, b.radius, 75, 0, 1000)
        if (b.move === "spin") f.blast(at, b.radius, 265, 4)
        if (b.move === "heatwave") f.blast(at, b.radius, b.revived ? 220 : 145, 8, 0, true)
        break
      case "beam": {
        f.effect("beam", from, b.radius, at)
        const v = delta(from, at)
        for (const p of f.players.values())
          if (entry(from, v, p, 0, 1, b.radius) !== Infinity && visible(from, p)) f.hurt(p, 255)
        break
      }
      case "bolt":
      case "missile":
        f.hazards.shoot(b.move, from, at, b.target)
        break
      case "flame":
        f.hazards.shoot("fire", from, at, b.target)
        if (b.revived) {
          for (const side of [-1, 1]) {
            const wing = forward(at, b.yaw + (side * Math.PI) / 2, 8)
            f.hazards.shoot("fire", from, { ...wing, y: at.y }, b.target)
          }
        }
        break
      case "summon":
        f.hazards.summon()
        break
    }
  }

  step(f: Fight, ms: number) {
    const b = f.boss
    if (b.kind === "maiden") b.immune = f.time % 8000 >= 6000
    if (b.move === "chase") {
      const p = f.players.get(b.target) ?? closest(b, f.players.values())!
      chase(f, p, ms, this.pursuit)
      if (f.time >= this.ready) {
        // Reacquire only between attacks. A player sheltered behind a wall
        // cannot keep the boss from engaging everyone else in the street.
        const from = emitter(f)
        const target =
          b.kind === "ogre" || visible(from, p)
            ? p
            : closest(
                b,
                [...f.players.values()].filter((other) => other !== p && visible(from, other)),
              )
        if (target) this.choose(f, target)
        else this.ready = f.time + 300
      }
      return
    }
    const before = b.progress
    b.progress = Math.min(1, (f.time - this.start) / this.duration)
    const active = (u: number) => Math.max(0, (u - b.windup) / (1 - b.windup))
    const t = active(b.progress)
    if (b.move === "heatwave" || b.move === "revive") {
      const low = b.ty + 0.8
      const dive = Math.min(1, (b.progress / b.windup) * 1.5)
      b.y = this.from.y + (low - this.from.y) * dive + (f.site.y - low) * Math.max(0, t * 2 - 1)
    }
    if (b.progress < b.windup) return
    if (b.move === "charge" || b.move === "pierce" || b.move === "dodge" || b.move === "leap") this.rush(f, t)
    else if (b.move === "sweep") this.sweep(f, active(before), t)
    else if (b.move === "barrage") {
      while (this.rounds < 9 && this.rounds / 9 <= t) {
        const from = emitter(f)
        const side = forward(from, b.yaw + Math.PI / 2, ++this.rounds % 2 ? -1.35 : 1.35)
        f.hazards.shoot("bullet", { ...side, y: from.y }, aimPoint(f), b.target)
      }
    } else if (before < b.windup) this.release(f)
    if (b.progress < 1) return
    if (b.move === "revive") {
      b.health = f.site.maxHealth / 2
      b.immune = false
      b.revived = true
      f.effect("revive", b, f.site.radius)
    }
    this.ready = f.time + rest[b.kind] / speed(f)
    // The pulse's one-second stun must expire before the next warning starts,
    // even at full rage. Leave a further input window for the escape sprint.
    if (b.move === "pulse") this.ready = Math.max(this.ready, this.start + this.duration * b.windup + 1250)
    b.move = "chase"
    b.progress = b.windup = b.radius = 0
  }
}
