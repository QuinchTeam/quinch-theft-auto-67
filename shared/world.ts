import { ARCH, archPiers } from "./geography.js"
import { nearby, elevation, inland, SWIM_LIMIT, trees, WORLD_SIZE } from "./terrain.js"
import { headroom, intersectsStructure } from "./passages.js"
import { nearbyLots, parkedAt } from "./village.js"
import { deckHeight, footing, roofLevel, wallHeight } from "./surfaces.js"
import { afloat, waterLevel } from "./baguio/water.js"
import { sealedRim } from "./smokey/sites.js"
import { PLAYER_LIMIT } from "./world-info.js"

export { trees, WORLD_SIZE, PLAYER_LIMIT }
export { WORLD_NAME } from "./world-info.js"
export const FIRE_RADIUS = 4
export const spawns = Array.from({ length: PLAYER_LIMIT }, (_, i) => {
  const angle = -0.5 + (i * 2 * Math.PI) / PLAYER_LIMIT
  return { x: 3 * Math.sin(angle), z: -3 * Math.cos(angle) }
})
export const SPAWN = spawns[0]
export const WALK_SPEED = 5

export interface Point {
  x: number
  z: number
}

export type PublicConfig =
  | { auth: "better-auth"; online: number }
  | { url: string; publishableKey: string; online: number }

export function nearFire({ x, z }: Point) {
  return Math.hypot(x, z) <= FIRE_RADIUS
}

export function insideWorld(x: number, z: number) {
  const radius = Math.hypot(x, z)
  return radius <= WORLD_SIZE && radius >= 1.25 && inland(x, z) >= -SWIM_LIMIT
}

export function canStand({ x, z }: Point) {
  return insideWorld(x, z) && !blocked(x, z)
}

export function canStep(x: number, z: number, y: number) {
  if (!insideWorld(x, z) || blockedByTerrain(x, z, 0)) return false
  if (
    roofLevel(x, z) > y + 0.39 ||
    deckHeight(x, z) > y + 0.39 ||
    intersectsStructure(x, z, y + 0.39, y + headroom, 0.24)
  )
    return false
  for (const lot of nearbyLots(x, z)) {
    const h = wallHeight(lot, x, z)
    if (h && elevation(x, z) + h > y) return false
  }
  return true
}

export function canResume(p: Point & { floorY?: number | null }) {
  const { x, z, floorY } = p
  // Terrain and decks can move between releases. Test the floor the room
  // will actually restore, especially beneath elevated roads and palms.
  if (floorY != null && Number.isFinite(floorY))
    return canStep(x, z, footing(x, z, undefined, floorY))
  return canStand(p) || (insideWorld(p.x, p.z) && Number.isFinite(roofLevel(p.x, p.z)))
}

export function blocked(x: number, z: number, height = 0, ground?: number) {
  if (blockedByTerrain(x, z, height)) return true
  if (height === 0 && waterLevel(x, z) > 0) {
    const feet = afloat(x, z, ground ?? elevation(x, z))
    if (intersectsStructure(x, z, feet + 0.39, feet + headroom, 0.24)) return true
  }
  const y = height > 0 ? (ground ?? elevation(x, z)) + height : -Infinity
  if (height > 0 && intersectsStructure(x, z, y, y, 0)) return true
  const roof = roofLevel(x, z)
  if (Number.isFinite(roof) && y <= roof) return true
  if (height > 0 && y <= deckHeight(x, z)) return true
  for (const lot of nearbyLots(x, z)) if (wallHeight(lot, x, z) > height) return true
  return false
}

export function blockedByTerrain(x: number, z: number, height: number) {
  const obstacles = nearby(x, z)
  return (
    (height < 2.56 && parkedAt(x, z)) ||
    sealedRim(x, z, height) ||
    (Math.abs(x - ARCH.x) < 14 && Math.abs(z - ARCH.z) < 4.5 && height > 15 && height < 25) ||
    archPiers.some((m) => height < m.top && (x - m.x) ** 2 + (z - m.z) ** 2 < (m.radius + 0.32) ** 2) ||
    obstacles.boulders.some(
      (r) => height < r.radius * 1.42 && (x - r.x) ** 2 + (z - r.z) ** 2 < (r.radius + 0.22) ** 2,
    ) ||
    (height < 5 && obstacles.trees.some(([tx, tz]) => (tx - x) ** 2 + (tz - z) ** 2 < 0.8 ** 2))
  )
}
