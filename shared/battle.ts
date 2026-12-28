import type { Attack, Position } from "./actions.js"

export const maxHealth = 750
export const healthPerSecond = 0.5
export const beaconHealth = 2000
export const summonMs = 3000
export type SummonSignal = "start" | "held" | "release" | "cancel"
export const beaconRadius = 0.54
export const beaconHeight = 1.54
export const beaconRange = 36

// A close-range combo beats sustained rifle fire. A fully drawn arrow
// rewards patience, and the beam can hurt everyone along its line.
export const damage: Record<Attack, number> = {
  punch: 160,
  cut: 215,
  spin: 370,
  dash: 285,
  airDash: 320,
  cleave: 375,
  whirl: 245,
  plunge: 485,
  bomb: 430,
  superBomb: 660,
  arrow: 95,
  fireArrow: 255,
  bullet: 31,
  orb: 130,
  beam: 340,
}

// No character ID is sent with a sighting. Only the owner's beacon may
// appear on a map. Other sightings expire on leaving the immediate area.
export type BeaconView = Position & { key: number; health: number; mine: boolean }
export type BattleEvent =
  | { kind: "beacons"; nearby: BeaconView[] }
  | { kind: "cast"; active: boolean }
  | { kind: "message"; text: string; destroyed?: boolean }
  | { kind: "hit"; points: number; lethal: boolean; beacon: boolean }

export type Score = { id: string; name: string; kills: number; deaths: number }

export function rankings(players: Iterable<[string, Omit<Score, "id">]>): Score[] {
  return Array.from(players, ([id, { name, kills, deaths }]) => ({ id, name, kills, deaths })).sort(
    (a, b) =>
      b.kills - a.kills ||
      a.deaths - b.deaths ||
      a.name.localeCompare(b.name, "en") ||
      a.id.localeCompare(b.id, "en"),
  )
}
