import { PUNCHES, type Attack, type Effect, type Strike } from "../../../shared/actions.js"
import type { Player } from "../../../server/state.js"
import type { Cue } from "./catalog.js"
import type { Play } from "./mixer.js"

const cuts = ["sword.cut", "sword.back", "sword.up", "sword.down"] as const
export function swingCue(strike: Strike, variant: number): Cue {
  if (strike === "punch") return `punch.${(PUNCHES[variant] ?? PUNCHES[0]).name}`
  if (strike === "cut") return cuts[variant] ?? cuts[0]
  return `sword.${strike}`
}

export function impactCue(attack: Attack, hit: boolean): Cue {
  switch (attack) {
    case "bomb":
    case "superBomb":
    case "plunge":
    case "punch":
    case "orb":
      return `hit.${attack}`
    case "bullet":
    case "sniper":
      return hit ? "hit.bullet" : "hit.ricochet"
    case "arrow":
    case "fireArrow":
    case "frostArrow":
    case "frostFireArrow":
      return hit ? "hit.arrow" : "hit.wall"
    case "beam":
    case "storm":
    case "lightning":
      return "hit.beam"
    case "cut":
    case "cleave":
    case "spin":
    case "whirl":
    case "dash":
    case "airDash":
      return "hit.blade"
  }
}

export function playAction(play: Play, event: Effect, player: (id: string) => Player | undefined) {
  switch (event.kind) {
    case "impact": {
      if (!event.attack) return
      const blast = event.attack === "bomb" || event.attack === "superBomb"
      const cue = impactCue(event.attack, event.hit)
      play(cue, blast ? 0.95 : cue === "hit.bullet" ? 0.42 : 0.68, event.at, blast ? 90 : 34)
      return
    }
    case "burst":
      return event.style === "dash" ? play("move.dash", 0.78, event.at) : play("move.double", 0.47, event.at)
    case "throw":
      return fromPlayer(event.id, "bomb.throw", 0.65)
    case "fuse":
      return play("bomb.fuse", 0.82, event.at, 25)
    case "bomb":
      return play(event.charged ? "bomb.super" : "bomb.launch", 0.75, event.origin, 52)
    case "arrow": {
      const cue = event.blue
        ? event.charged ? "bow.frostFireArrow" : "bow.frostArrow"
        : event.charged ? "bow.fireArrow" : "bow.arrow"
      // Paired blue projectiles share the same release transient.
      return play(cue, 0.94, event.origin, 48)
    }
    case "bullet":
      return play("gun.bullet", 0.56, event.origin, 78)
    case "orb":
      return play("wand.orb", 0.8, event.origin, 52)
    case "beam":
      if (event.style === "sky") return play("wand.sky", 0.93, event.end, 75)
      if (event.style === "sniper") return play("gun.sniper", 0.9, event.origin, 100)
      return play(`wand.${event.style ?? "beam"}`, 0.82, event.origin, 65)
    default:
      return fromPlayer(event.id, swingCue(event.kind, event.variant), event.kind === "punch" ? 0.63 : 0.82,
        Math.min(1.2, event.rate ?? 1))
  }

  function fromPlayer(id: string, cue: Cue, gain: number, speed = 1) {
    const at = player(id)
    if (at) play(cue, gain, at, 36, speed)
  }
}
