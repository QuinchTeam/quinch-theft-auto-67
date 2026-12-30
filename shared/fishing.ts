import { lakeEdge, waterLevel } from "./baguio/water.js"
import { basinAt } from "./basins.js"
import { fishSpecies, fishingWaters, type Fish, type FishingWater, type Rarity } from "./fish.js"
import { harborEdge, inland, pondEdge, riverHalfWidth, riverX } from "./geography.js"
import { islandRegion } from "./palawan/survey.js"
import { watercourse } from "./province/water.js"
import { elevation } from "./terrain.js"
import { blocked, insideWorld } from "./world.js"

// Read the same bed and water table used for movement. Artificial pools,
// rice paddies, drains, hot springs and shallow fords are not fishing spots.
export function fishingWater(x: number, z: number): FishingWater | undefined {
  if (!insideWorld(x, z) || basinAt(x, z)) return
  const shore = inland(x, z)
  const level = waterLevel(x, z)
  if (level - elevation(x, z, shore) < 0.42) return
  if (lakeEdge(x, z) < 0) return "burnham"
  if (pondEdge(x, z) < 0) return "pond"
  const course = watercourse(x, z)
  if (course && course.edge < 0) {
    if (course.kind === "Taal") return "taal"
    if (course.kind === "Tinago" || (course.kind === "Pansol" && z < -570)) return "streams"
    return
  }
  if (level !== 0) return
  if (shore >= 0) {
    if (Math.abs(x - riverX(z)) < riverHalfWidth(z)) return "river"
    if (harborEdge(x, z) < 0) return "shore"
    return
  }
  if (shore >= -36) return islandRegion(x, z) ? "reef" : "shore"
  return shore > -240 ? "sea" : "ocean"
}

// Cast along the player's view. Shorten the line at a narrow river, a
// headland or the chart boundary. A building or pier can block the line.
export function castTarget(x: number, y: number, z: number, yaw: number) {
  if (!Number.isFinite(y) || !Number.isFinite(yaw) || !insideWorld(x, z)) return
  const dx = Math.sin(yaw), dz = Math.cos(yaw)
  for (let distance = 12; distance >= 4; distance--) {
    const tx = x + dx * distance, tz = z + dz * distance
    const level = waterLevel(tx, tz)
    if (y > level + 5 || y < level - 1.5 || !fishingWater(tx, tz)) continue
    let clear = true
    for (let i = 1; i <= distance; i++) {
      const u = x + dx * i, v = z + dz * i
      const t = i / distance
      const lineY = (y + 2.1) * (1 - t) + (level + 0.12) * t + 0.8 * Math.sin(Math.PI * t)
      const ground = elevation(u, v)
      if (lineY <= ground || blocked(u, v, lineY - ground, ground)) {
        clear = false
        break
      }
    }
    if (clear) return { x: tx, y: level, z: tz }
  }
}

const catches = new Map<string, Record<Rarity, Fish[]>>()
for (const fish of fishSpecies) {
  const pool = catches.get(fish.habitat) ?? { normal: [], rare: [], legendary: [] }
  pool[fish.rarity].push(fish)
  catches.set(fish.habitat, pool)
}

export function rollFish(x: number, z: number, random: () => number): Fish | undefined {
  const water = fishingWater(x, z)
  if (!water) return
  const pool = catches.get(fishingWaters[water])!
  const roll = random()
  const candidates = roll >= 0.97 && pool.legendary.length ? pool.legendary : roll >= 0.75 ? pool.rare : pool.normal
  return candidates[Math.floor(random() * candidates.length)]
}
