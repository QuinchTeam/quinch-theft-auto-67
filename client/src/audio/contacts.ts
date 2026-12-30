import type { Player } from "../../../server/state.js"
import type { createTraveler } from "../characters/traveler.js"
import type { Area } from "./catalog.js"
import type { Mixer } from "./mixer.js"
import { surfaceAt } from "./surfaces.js"

export type Contact = NonNullable<ReturnType<typeof createTraveler>["contactEvent"]>

export function contact(
  mixer: Mixer,
  area: Area,
  local: boolean,
  player: Player,
  floor: number,
  water: number,
  event: Contact,
) {
  if (!mixer.ready || player.car || player.ridingLift || (player.ride && player.rideSeat >= 0)) return
  const { x, z, stance, sprint } = player
  const at = local ? undefined : { x, y: Math.max(floor, water - 1), z }
  if (at && (x - mixer.ear.x) ** 2 + (z - mixer.ear.z) ** 2 > 24 ** 2) return
  const { play } = mixer
  const weight = local ? 1 : 0.72
  if (event === "stroke") return play("water.stroke", 0.36 * weight, at, 22)
  if (event === "climb") return play("move.climb", 0.33 * weight, at, 16)
  if (event === "jump") return play("move.jump", 0.54 * weight, at, 21)
  if (water - floor >= 0.8) return
  if (event === "land" || event === "hard") {
    play(`move.${event}`, (event === "hard" ? 0.7 : 0.4) * weight, at, 24)
    return play(surfaceAt(x, z, floor, area), 0.46 * weight, at, 22, 0.91)
  }
  if (stance === "crawl") return play("move.crawl", weight * 0.22, at, 10)
  const quiet = stance === "crouch"
  const volume = quiet ? 0.18 : sprint ? 0.43 : 0.32
  play(surfaceAt(x, z, floor, area), volume * weight, at, quiet ? 10 : 20, sprint ? 1.07 : 1)
}
