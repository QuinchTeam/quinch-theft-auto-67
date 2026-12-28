import { HIT_HEIGHT, HIT_RADIUS, type Position, type Stance } from "../../shared/actions.js"
import { lake, waterLevel } from "../../shared/baguio/water.js"
import { fighterHeight, inBossZone, type BossSpec } from "../../shared/bosses.js"
import { intersectsStructure } from "../../shared/passages.js"
import { footing } from "../../shared/surfaces.js"
import { elevation } from "../../shared/terrain.js"
import { blockedByTerrain, type Point } from "../../shared/world.js"
import { barrier, type CombatTarget } from "../sight.js"
import type { Player } from "../state.js"

export type Site = BossSpec
export type Fighter = CombatTarget & { deaths: number }
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const heading = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z)
export const position = ({ x, y, z }: Position) => ({ x, y, z })
export const forward = (p: Point, yaw: number, length: number) => ({
  x: p.x + Math.sin(yaw) * length,
  z: p.z + Math.cos(yaw) * length,
})
export const delta = (a: Position, b: Position) => ({ x: b.x - a.x, y: b.y - a.y, z: b.z - a.z })

export function fighter(site: Site, id: string, player: Player): Fighter | undefined {
  if (player.health <= 0 || !inBossZone(site, player)) return
  const { x, z, deaths } = player
  const y = fighterHeight(site, player)
  if (y === undefined) return
  const height = HIT_HEIGHT[player.stance as Stance] ?? HIT_HEIGHT.stand
  return { kind: "player", id, x, y, z, deaths, height, radius: HIT_RADIUS }
}

export function center(p: CombatTarget): Position {
  return { x: p.x, y: Math.max(waterLevel(p.x, p.z, p.y) + 0.35, p.y + p.height * 0.58), z: p.z }
}

export function visible(from: Position, victim: Fighter) {
  return barrier(from, delta(from, center(victim)), 0, 1) === Infinity
}

export function closest(from: Point, players: Iterable<Fighter>) {
  let selected: Fighter | undefined
  for (const p of players) if (!selected || distance(from, p) < distance(from, selected)) selected = p
  return selected
}

export function floor(site: Site, p: Point) {
  const surface = footing(p.x, p.z, undefined, site.y)
  return site.kind === "maiden" ? Math.max(lake.level, surface) : surface
}

// Predict the entire rush before announcing its destination. Both the client warning
// and the eventual swept hit use the same straight, unobstructed segment.
export function path(site: Site, from: Position, yaw: number, length: number) {
  let end = position(from)
  const steps = Math.ceil(length / 0.5)
  for (let i = 1; i <= steps; i++) {
    const { x, z } = forward(from, yaw, (length * i) / steps)
    if (!inBossZone(site, { x, z })) break
    let y = site.y
    if (site.kind === "maiden") y = floor(site, { x, z }) + site.y - lake.level
    else if (site.kind !== "phoenix") y = footing(x, z, undefined, end.y)
    if (Math.abs(y - end.y) > 0.8) break
    if (blockedByTerrain(x, z, y - elevation(x, z))) break
    if (intersectsStructure(x, z, y + 0.4, y + site.height - 0.3, site.radius * 0.7)) break
    end = { x, y, z }
  }
  return end
}

// Keep the same shoulder against a wall until there's room to turn back
// toward the player. Picking a fresh side every tick can oscillate at corners.
export class Pursuit {
  private wall?: { yaw: number; side: number }

  advance(site: Site, from: Position, yaw: number, length: number) {
    const look = this.wall ? Math.max(3, length) : length
    const direct = path(site, from, yaw, look)
    if (distance(direct, from) >= look - 0.001) {
      this.wall = undefined
      return look === length ? direct : path(site, from, yaw, length)
    }
    for (let i = 0; i < 12; i++) {
      const side = this.wall?.side ?? (i % 2 ? -1 : 1)
      const turns = this.wall ? i - 3 : 1 + Math.floor(i / 2)
      const angle = (this.wall?.yaw ?? yaw) + (side * turns * Math.PI) / 6
      const next = path(site, from, angle, length)
      if (distance(next, from) < length - 0.001) continue
      this.wall = { yaw: angle, side }
      return next
    }
    this.wall = undefined
    return position(from)
  }
}

export const leapHeight = (t: number) => 40 * t * (1 - t)

// A low fence may be under the arc even when it would stop a charge. Keep
// the jump clear of terrain and taller buildings all the way to the landing.
export function landing(site: Site, from: Position, yaw: number, length: number) {
  const end = forward(from, yaw, length)
  const y = floor(site, end)
  const steps = Math.ceil(length / 0.5)
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const p = forward(from, yaw, t * length)
    const base = from.y + (y - from.y) * t + leapHeight(t)
    const height = base - elevation(p.x, p.z)
    if (
      !inBossZone(site, p) ||
      height < -0.4 ||
      blockedByTerrain(p.x, p.z, height) ||
      intersectsStructure(p.x, p.z, base + 0.4, base + site.height, site.radius * 0.7)
    )
      return path(site, from, yaw, length)
  }
  return { ...end, y }
}
