import type { Player } from "../../../server/state.js"
import type { BattleEvent } from "../../../shared/battle.js"
import { MAX_STACKS } from "../../../shared/runes.js"
import { swimming } from "../../../shared/baguio/water.js"
import type { Cue } from "./catalog.js"
import type { Play } from "./mixer.js"

// Colyseus mutates Player in place. Keep a value snapshot of edges only.
function snapshot(p: Player, floor: number) {
  return {
    hits: p.hitsTaken, deaths: p.deaths, teleports: p.teleports, recalling: p.recallMs > 0,
    shield: p.shield, healing: p.healing, low: p.health <= p.maxHealth / 4,
    full: p.health === p.maxHealth, buff: p.buff, stacks: p.stacks, slow: p.slowMs > 0,
    stun: p.stunned, burn: p.burning, sky: p.skyMs > 0, dash: p.dashMs > 0, sniper: p.sniperMs > 0,
    weapon: p.weapon, aiming: p.aiming, skin: p.skin, character: p.character, stamps: p.stamps,
    mini: p.mini, superRune: p.superRune, extra: p.extra,
    stance: p.stance, climbing: p.climbing, riding: !!(p.car || p.ride || p.ridingLift),
    diving: p.dive > 0.38, swimming: !p.climbing && swimming(p.x, p.z, floor + p.jump),
    x: p.x, z: p.z,
  }
}

export function drawCue(weapon: number): Cue | undefined {
  if (weapon === 1) return "bow.draw"
  if (weapon === 4) return "wand.draw"
  if (weapon === 6) return "bomb.draw"
}

export class PlayerSounds {
  private last?: ReturnType<typeof snapshot>
  private casting = false
  private canceledAt = 0
  private respawnAt = 0
  private beacon?: number
  private firstSight = true
  private lastHurt = -Infinity
  private swam = 0
  private exchange = -Infinity
  duelUntil = 0

  constructor(private readonly play: Play) {}

  private fight(now: number) {
    if (now - this.exchange < 3500) this.duelUntil = now + 8500
    this.exchange = now
  }

  battle(event: BattleEvent, now: number) {
    const play = this.play
    switch (event.kind) {
      case "hit":
        if (!event.beacon) this.fight(now)
        if (event.beacon) play("beacon.hit", 0.6)
        else if (event.critical) play("status.critical", 0.76)
        else if (!event.lethal) play("status.confirm", 0.34)
        if (event.lethal && !event.beacon) play("status.kill", 0.75)
        break
      case "cast":
        if (event.active) {
          play("beacon.cast", 0.65)
          this.canceledAt = 0
        } else if (this.casting) {
          // Server ends the cast before broadcasting the new beacon.
          this.canceledAt = now + 300
        }
        this.casting = event.active
        break
      case "beacons": {
        const mine = event.nearby.find(b => b.mine)?.key
        if (mine !== undefined && mine !== this.beacon && (!this.firstSight || this.canceledAt)) {
          this.canceledAt = 0
          play("beacon.place", 0.67)
        }
        this.firstSight = false
        this.beacon = mine
        break
      }
      case "message":
        if (event.destroyed) play("beacon.lost", 0.83)
        break
    }
  }

  update(p: Player, floor: number, now: number) {
    const prev = this.last
    const s = this.last = snapshot(p, floor)
    const play = this.play
    if (!prev) return
    if (this.canceledAt && now >= this.canceledAt) {
      play("beacon.cancel", 0.48)
      this.canceledAt = 0
    }
    if (this.respawnAt && now >= this.respawnAt) {
      if (now - this.respawnAt < 500) play("status.respawn", 0.6)
      this.respawnAt = 0
    }
    if (s.deaths !== prev.deaths || s.teleports !== prev.teleports) {
      this.duelUntil = this.swam = this.canceledAt = 0
      this.exchange = -Infinity
      if (s.deaths !== prev.deaths) {
        play("status.death", 0.78)
        this.respawnAt = now + 700
      } else play(prev.recalling ? "beacon.arrive" : "boat.ferry", 0.67)
      return
    }
    if (s.recalling !== prev.recalling) play(s.recalling ? "beacon.recall" : "beacon.interrupt", 0.63)
    if (s.hits !== prev.hits) {
      // A second fire tick on its own should never launch the duel score.
      const direct = !s.burn || !prev.burn || p.shieldHit
      if (direct) this.fight(now)
      if (prev.shield > 0 && !s.shield) play("status.break", 0.86)
      else if (now - this.lastHurt >= 300 && direct) {
        play(p.shieldHit ? "status.shield" : "status.hurt", 0.68)
        this.lastHurt = now
      }
      if (s.low && !prev.low) play("status.low", 0.73)
    }
    if (s.shield > 0 && !prev.shield) play("status.restore", 0.56)
    if (s.healing && !prev.healing && !s.full) play("status.heal", 0.48)
    if (s.full && !prev.full && prev.healing) play("status.full", 0.45)
    if (s.mini !== prev.mini || s.superRune !== prev.superRune || s.extra !== prev.extra) play("rune.apply", 0.55)
    if (s.buff !== prev.buff) {
      if (s.buff) {
        play("rune.roll", 0.34)
        play(`rune.${s.buff}`, 0.64)
      } else play("status.expire", 0.46)
    }
    if (s.stacks > prev.stacks) play(s.stacks === MAX_STACKS ? "status.max" : prev.stacks ? "status.stack" : "status.buff", 0.44)
    if (s.stun && !prev.stun) play("status.stun", 0.7)
    if (s.slow && !prev.slow) play("status.slow", 0.51)
    if (s.burn && !prev.burn) play("status.burn", 0.55)
    if ((prev.stun || prev.slow || prev.burn) && !s.stun && !s.slow && !s.burn) play("status.clear", 0.39)
    if ((prev.sky && !s.sky) || (prev.dash && !s.dash)) play("status.ready", 0.23)
    if (prev.sniper && !s.sniper && s.weapon === 3) play("gun.reload", 0.41)
    if (s.character !== prev.character || s.skin !== prev.skin) play("ui.switch", 0.5)
    if (s.stamps !== prev.stamps && s.stamps) play("ui.stamp", 0.48)
    if (s.weapon !== prev.weapon) play(s.weapon === 3 ? "gun.reload" : "ui.equip", 0.42)
    if (s.aiming && !prev.aiming) {
      const cue = drawCue(s.weapon)
      if (cue) play(cue, 0.49)
    }
    if (s.riding || prev.riding) return
    if (s.climbing !== prev.climbing) play(s.climbing ? "move.grip" : "move.drop", 0.46)
    if (s.swimming && !prev.swimming) play("water.enter", 0.53)
    if (!s.swimming && !s.climbing && s.stance !== prev.stance) play("move.stance", 0.3)
    if (s.diving !== prev.diving) play(s.diving ? "water.dive" : "water.rise", 0.5)
    if (s.diving) {
      this.swam += Math.hypot(s.x - prev.x, s.z - prev.z)
      if (this.swam > 2.8) {
        this.swam = 0
        play("water.fin", 0.42)
      }
    } else this.swam = 0
  }
}
