import type { Boss, Player, WorldState } from "../../../server/state.js"
import {
  bossSpecs, bossZone, fighterHeight, missileLockDistance,
  type BossEffect, type BossKind, type BossMove,
} from "../../../shared/bosses.js"
import type { Cue } from "./catalog.js"
import type { Play } from "./mixer.js"

const warnings = {
  smash: "ogre.smash", leap: "ogre.leap", charge: "ogre.charge",
  bolt: "maiden.bolt", beam: "maiden.beam", sweep: "maiden.sweep",
  dodge: "cyborg.dodge", barrage: "cyborg.barrage", missile: "cyborg.missile",
  pulse: "cyborg.pulse", pierce: "cyborg.pierce", spin: "cyborg.spin",
  flame: "phoenix.flame", heatwave: "phoenix.heatwave", summon: "phoenix.summon",
} satisfies Record<Exclude<BossMove, "idle" | "dead" | "revive" | "chase">, Cue>

export function bossTrack(b: Boss) {
  if (b.move === "idle" || b.move === "dead" || b.respawnAt) return
  const second = b.kind === "maiden" ? b.health <= bossSpecs.maiden.maxHealth / 2
    : b.kind === "phoenix" ? b.revived : b.enraged
  return `boss.${b.kind}.${second ? "second" : "first"}`
}

export function bossCue({ kind, boss, radius }: BossEffect): Cue | undefined {
  switch (kind) {
    case "hit":
    case "death":
      return boss === "phoenix" && radius < 1 ? `chick.${kind}` : `${boss}.${kind}`
    case "rage":
      return boss === "ogre" ? "ogre.rage" : "cyborg.rage"
    case "revive":
      return "phoenix.revive"
    case "beam":
      return "maiden.release"
    case "blast":
      return "hazard.blast"
    case "strike":
      if (boss === "cyborg") return radius < 1 ? "hit.ricochet" : "hazard.shock"
      return `${boss}.strike`
    // The player status handles burn onset. Damage ticks stay quiet.
    case "burn":
      return
  }
}

export class EncounterSounds {
  private current?: BossKind
  private move?: BossMove
  private immune = false
  private stepAt = 0
  private flapAt = 0
  private hitAt = 0
  private readonly hazards = new Map<string, boolean>()

  constructor(private readonly play: Play) {}

  effect(event: BossEffect, now: number) {
    const cue = bossCue(event)
    if (!cue) return
    const hit = event.kind === "hit"
    if (hit && this.current === event.boss) {
      if (now < this.hitAt) return
      this.hitAt = now + 300
    }
    const big = event.kind === "death" || event.kind === "revive" || event.kind === "rage"
    const local = big && this.current === event.boss && !cue.startsWith("chick.")
    const level = hit ? 0.48 : cue === "maiden.release" ? 0.48 : big ? 0.81 : 0.72
    this.play(cue, level, local ? undefined : event.at, big ? 122 : 68)
  }

  update(state: WorldState, id: string, me: Player, now: number) {
    const kind = bossZone(me)
    const boss = kind && state.bosses.get(kind)
    const track = boss && bossTrack(boss)
    if (!boss || !track || fighterHeight(bossSpecs[boss.kind], me) === undefined) {
      this.current = this.move = undefined
      this.immune = false
      this.hazards.clear()
      return
    }
    if (this.current !== boss.kind) {
      this.current = boss.kind
      this.play(`${boss.kind}.wake`, boss.kind === "phoenix" ? 0.54 : 0.74)
    }
    if (boss.immune && !this.immune && boss.kind === "maiden") this.play("maiden.guard", 0.58)
    this.immune = boss.immune
    if (boss.move !== this.move) {
      this.move = boss.move
      if (boss.move !== "idle" && boss.move !== "dead" && boss.move !== "revive" && boss.move !== "chase") {
        // Warnings aimed at this player remain audible across the arena.
        this.play(warnings[boss.move], boss.move === "summon" ? 0.54 : 0.82, boss.target === id ? undefined : boss, 130)
      }
    }
    if (boss.kind === "ogre" && boss.move === "chase" && now >= this.stepAt) {
      this.play("ogre.step", 0.52, boss, 46)
      this.stepAt = now + (boss.enraged ? 425 : 615)
    }
    for (const key of this.hazards.keys()) if (!state.hazards.has(key)) this.hazards.delete(key)
    for (const [key, h] of state.hazards) {
      if (h.boss !== boss.kind) continue
      if (!this.hazards.has(key)) {
        this.hazards.set(key, false)
        let cue: Cue
        if (h.kind === "minion") cue = "chick.wake"
        else if (h.kind === "fire") {
          // Both fire sizes travel as the same hazard. Small embers start
          // beside a fledgling, well below the Phoenix's flight path.
          const small = [...state.hazards.values()].some(b =>
            b.kind === "minion" && Math.hypot(b.x - h.x, b.z - h.z, b.y + 0.8 - h.y) < 3.5)
          cue = small ? "hazard.ember" : "hazard.fire"
        } else cue = `hazard.${h.kind}`
        this.play(cue, h.kind === "bullet" ? 0.37 : 0.64, h, 80)
      }
      if (h.kind === "minion" && now >= this.flapAt && Math.hypot(me.x - h.x, me.z - h.z) < 18) {
        this.play("chick.flap", 0.41, h, 24)
        this.flapAt = now + 820
      }
      if (h.kind === "missile" && h.target === id && !this.hazards.get(key) &&
        Math.hypot(me.x - h.x, me.z - h.z) < missileLockDistance) {
        this.hazards.set(key, true)
        this.play("hazard.lock", 0.91)
      }
    }
    return track
  }
}
