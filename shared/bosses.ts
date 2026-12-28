import type { Position } from "./actions.js"
import { lake } from "./baguio/lake.js"
import { FLOAT_DEPTH, waterLevel } from "./baguio/water.js"
import { centre as highStreet, cityY } from "./bgc/roads.js"
import { OGRE_CLEARING } from "./geography.js"
import { manilaCenter } from "./metro/roads.js"
import { streetHeight } from "./metro/estero.js"
import { elevation } from "./terrain.js"

export const bossKinds = ["ogre", "maiden", "cyborg", "phoenix"] as const
export type BossKind = (typeof bossKinds)[number]
export const bossCooldownMs = 10 * 60 * 1000
export const missileLockDistance = 9.5
export type BossSpec = Position & {
  kind: BossKind
  name: string
  notice: number
  zone: number
  radius: number
  height: number
  maxHealth: number
}
export type BossMove =
  | "idle"
  | "chase"
  | "smash"
  | "leap"
  | "charge"
  | "bolt"
  | "beam"
  | "sweep"
  | "dodge"
  | "barrage"
  | "missile"
  | "pulse"
  | "pierce"
  | "spin"
  | "heatwave"
  | "flame"
  | "summon"
  | "revive"
  | "dead"
export type HazardKind = "missile" | "bullet" | "fire" | "bolt" | "minion"
export type BossEffect = {
  boss: BossKind
  kind: "strike" | "beam" | "blast" | "burn" | "hit" | "death" | "revive" | "rage"
  at: Position
  end?: Position
  radius: number
}

// All positions are in world metres. The anchor stays fixed even when a
// chasing boss moves away from it. Map, server leash and spawn exclusion agree.
const clearing = { x: OGRE_CLEARING.x, z: OGRE_CLEARING.z }
export const bossSpecs: Record<BossKind, BossSpec> = {
  ogre: {
    kind: "ogre",
    name: "Windmill Ogre",
    ...clearing,
    y: elevation(clearing.x, clearing.z),
    notice: 67,
    zone: 115,
    radius: 3.3,
    height: 9,
    maxHealth: 24000,
  },
  maiden: {
    kind: "maiden",
    name: "Maiden of Burnham",
    x: lake.x,
    z: lake.z,
    y: lake.level + 0.18,
    notice: 86,
    zone: 148,
    radius: 2,
    height: 5.5,
    maxHealth: 12000,
  },
  cyborg: {
    kind: "cyborg",
    name: "Cyborg 07",
    ...manilaCenter,
    y: streetHeight,
    notice: 52,
    zone: 93,
    radius: 2.35,
    height: 6,
    maxHealth: 21000,
  },
  phoenix: {
    kind: "phoenix",
    name: "Solar Phoenix",
    ...highStreet,
    y: cityY + 6.5,
    notice: 65,
    zone: 110,
    radius: 3.7,
    height: 6.5,
    maxHealth: 18000,
  },
}

export function inBossZone(spec: BossSpec, point: Pick<Position, "x" | "z">) {
  return (point.x - spec.x) ** 2 + (point.z - spec.z) ** 2 <= spec.zone ** 2
}

export function bossZone(point: Pick<Position, "x" | "z">) {
  return bossKinds.find((key) => inBossZone(bossSpecs[key], point))
}

// Streets and open water participate. A player on a separate rooftop or
// underground floor cannot keep the fight active or shoot it from safety.
export function fighterHeight(site: BossSpec, p: Pick<Position, "x" | "z"> & { lift: number; jump: number }) {
  const terrain = elevation(p.x, p.z)
  const feet = terrain + p.lift + p.jump
  const water = waterLevel(p.x, p.z, feet)
  const y = Math.max(feet, water - FLOAT_DEPTH)
  const ground = Math.max(terrain, water)
  const limit = site.kind === "phoenix" ? 12 : site.kind === "cyborg" ? 8 : 6
  if (y > ground + limit || y < ground - 2) return
  if (site.kind === "cyborg" && Math.abs(y - site.y) > 8) return
  return y
}
