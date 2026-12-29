import { arrowPosition, arrowVelocity, type Position } from "../../shared/actions.js"
import { inBossZone, missileLockDistance, type HazardKind } from "../../shared/bosses.js"
import { intersectsStructure } from "../../shared/passages.js"
import { SLOW_FACTOR, SLOW_MS } from "../../shared/runes.js"
import { barrier, entry, type CombatTarget } from "../sight.js"
import { Hazard } from "../state.js"
import type { Fight } from "./index.js"
import { center, closest, distance, floor, forward, heading, position, type Fighter } from "./space.js"

type Projectile = Exclude<HazardKind, "minion">
export const shots = {
  bullet: { speed: 78, radius: 0.09, splash: 0, points: 21 },
  bolt: { speed: 27, radius: 0.57, splash: 0, points: 175 },
  missile: { speed: 19, radius: 0.32, splash: 2.4, points: 210 },
  fire: { speed: 23, radius: 0.55, splash: 3.4, points: 160 },
}
const ember = { speed: 14, radius: 0.26, splash: 1.15, points: 36 }
type Shot = { body: Hazard; stats: typeof ember; life: number; guided: boolean }
type Minion = { body: Hazard; next: number; slowedUntil: number }

function aim(body: Hazard, point: Position) {
  body.yaw = heading(body, point)
  body.pitch = Math.atan2(point.y - body.y, distance(body, point))
}

export class Hazards {
  private serial = 0
  private flights = new Map<string, Shot>()
  private flock = new Map<string, Minion>()

  constructor(private fight: Fight) {}

  clear() {
    for (const id of this.flights.keys()) this.fight.world.hazards.delete(id)
    for (const id of this.flock.keys()) this.fight.world.hazards.delete(id)
    this.flights.clear()
    this.flock.clear()
  }

  private add(body: Hazard) {
    const id = body.boss + "-" + ++this.serial
    this.fight.world.hazards.set(id, body)
    return id
  }

  *targets(): Iterable<CombatTarget> {
    for (const [id, { body }] of this.flock)
      yield { ...position(body), id, kind: "minion", height: 1.6, radius: 0.85 }
  }

  hit(id: string, amount: number, slow = false) {
    const minion = this.flock.get(id)
    if (!minion) return 0
    if (slow) minion.slowedUntil = this.fight.time + SLOW_MS
    const bird = minion.body
    const points = Math.min(bird.health, amount)
    bird.health -= points
    this.fight.effect(bird.health > 0 ? "hit" : "death", bird, 0.85)
    if (!bird.health) {
      this.flock.delete(id)
      this.fight.world.hazards.delete(id)
    }
    return points
  }

  shoot(kind: Projectile, from: Position, to: Position, target: string, small = false) {
    const stats = small ? ember : shots[kind]
    const body = new Hazard({ ...position(from), kind, boss: this.fight.site.kind, target })
    aim(body, to)
    this.flights.set(this.add(body), {
      body,
      stats,
      life: 160 / stats.speed,
      guided: kind === "missile",
    })
  }

  private advance(shot: Shot, dt: number) {
    const { body, stats } = shot
    const { site, players } = this.fight
    if (shot.guided) {
      const target = players.get(body.target)
      // The final ~0.5 s is ballistic. A sidestep or dash then beats the lock,
      // and a departed target can never redirect a missile onto a newcomer.
      if (!target || distance(body, target) < missileLockDistance) shot.guided = false
      else aim(body, { x: target.x, y: target.y + 0.35, z: target.z })
    }
    const v = arrowVelocity(body.yaw, body.pitch, stats.speed)
    let impact = barrier(body, v, 0, dt)
    let victim: Fighter | undefined
    for (const p of players.values()) {
      const t = entry(body, v, p, 0, dt, stats.radius)
      if (t < impact) {
        impact = t
        victim = p
      }
    }
    if (impact !== Infinity) {
      const at = arrowPosition(body, v, Math.max(0, impact - 0.002))
      this.fight.effect(stats.splash ? "blast" : "strike", at, stats.splash || stats.radius)
      if (stats.splash)
        this.fight.blast(
          at,
          stats.splash,
          stats.points,
          body.kind === "missile" ? 3 : 0,
          0,
          stats === shots.fire,
        )
      else if (victim) this.fight.hurt(victim, stats.points)
      return false
    }
    Object.assign(body, arrowPosition(body, v, dt))
    shot.life -= dt
    return shot.life > 0 && inBossZone(site, body)
  }

  summon() {
    const { boss, site, players, time } = this.fight
    const count = boss.revived ? 5 : 3
    const targets = [...players.values()]
    for (let i = 0; i < count && this.flock.size < count; i++) {
      const p = forward(boss, boss.yaw + (2 * Math.PI * i) / count, boss.radius)
      const y = floor(site, p) + 1.4
      if (!inBossZone(site, p) || y > site.y || intersectsStructure(p.x, p.z, y, y + 1.6, 0.85)) continue
      const target = targets[i % targets.length]
      const body = new Hazard({
        ...p,
        y,
        boss: boss.kind,
        kind: "minion",
        health: 275,
        target: target.id,
        yaw: heading(p, target),
      })
      this.flock.set(this.add(body), { body, next: time + 1000 + i * 350, slowedUntil: 0 })
    }
  }

  private fly(bird: Minion, dt: number) {
    const { boss, players, site, time } = this.fight
    const { body } = bird
    const p = players.get(body.target) ?? closest(body, players.values())
    if (!p) return
    body.target = p.id
    body.yaw = heading(body, p)
    const range = distance(body, p)
    const yaw = body.yaw + (range < 8 ? Math.PI / 2 : 0)
    const speed = (boss.revived ? 8.5 : 5.7) * (time < bird.slowedUntil ? SLOW_FACTOR : 1)
    const next = forward(body, yaw, dt * speed)
    const y = floor(site, next) + 1.4
    if (inBossZone(site, next) && y < site.y && !intersectsStructure(next.x, next.z, y, y + 1.6, 0.85))
      Object.assign(body, next, { y })
    if (time >= bird.next && range < 32) {
      this.shoot("fire", { ...position(body), y: body.y + 0.8 }, center(p), p.id, true)
      bird.next = time + (boss.revived ? 1900 : 2800)
    }
  }

  step(ms: number) {
    for (const [id, shot] of this.flights) {
      if (!this.advance(shot, ms / 1000)) {
        this.flights.delete(id)
        this.fight.world.hazards.delete(id)
      }
    }
    for (const bird of this.flock.values()) this.fly(bird, ms / 1000)
  }
}
