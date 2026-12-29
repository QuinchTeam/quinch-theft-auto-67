import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { lake, waterLevel } from "../../../../shared/baguio/water.js"
import { noise } from "../../../../shared/erosion.js"
import { palawanWater } from "../../../../shared/palawan/survey.js"
import { watercourse } from "../../../../shared/province/water.js"
import { elevation, inland, randomSequence } from "../../../../shared/terrain.js"
import { PaintedGeometry, TAU } from "../../rendering/geometry.js"
import { districtDetail, lodRanges } from "../../rendering/lod.js"
import type { PatchSampler } from "../terrain/grid.js"
import type { Detail } from "../vegetation/trees/detail.js"
import { drawMarine, type MarineKind, type MarineSite } from "./marine.js"
import { suspendedSilt } from "./optics.js"

export const reefSize = 16
type Bed = (x: number, z: number) => number

function habitat(x: number, y: number, z: number) {
  // Raised rivers and lakes have beds above the sea. Leave constructed
  // fountains, roof decks and flooded rice fields to their own catalogs.
  if (y < -0.17) return -y
  if (x < -357 && z < 480) {
    const course = watercourse(x, z)
    if (course && course.edge < 0) return course.level - y
  }
  if (Math.abs(x - lake.x) < lake.rx && Math.abs(z - lake.z) < lake.rz) return waterLevel(x, z) - y
  return 0
}

// Each patch has its own sequence. A change to the depth near one river
// bend must never move a coral colony, even within the same patch.
export function marineSites(i: number, j: number, bed: Bed = elevation) {
  const sites: MarineSite[] = []
  const random = randomSequence((Math.imul(i, 625183) ^ Math.imul(j, 5379173)) + 18581)
  for (let slot = 0; slot < 36; slot++) {
    const x = reefSize * (i + ((slot % 6) + 0.09 + random() * 0.82) / 6)
    const z = reefSize * (j + (Math.floor(slot / 6) + 0.09 + random() * 0.82) / 6)
    const seed = Math.floor(random() * 0xffffff)
    const scale = random(), angle = random() * TAU, roll = random(), chance = random()
    const y = bed(x, z)
    const depth = habitat(x, y, z)
    if (depth < 0.18 || depth > 24) continue
    const sea = inland(x, z) < 2 && y < 0
    const silt = sea ? 0 : suspendedSilt(x, z)
    const colony = noise(x, z, 8.5) + 0.43 * noise(z, x, 3.6)
    const density = (sea ? 0.49 + 0.24 * palawanWater(x, z) : 0.76) + 0.37 * colony
    if (chance > density * (depth > 12 ? 0.15 : 1)) continue
    let kind: MarineKind, r: number
    if (silt > 0.12 && roll < 0.59 * silt) {
      kind = "scrap"
      r = seed % 5 === 0 ? 0.32 + 0.13 * scale : 0.16 + 0.12 * scale
    } else if (!sea || depth > 12) {
      kind = roll > 0.76 && depth < 5 && silt < 0.4 ? "blade" : "pebble"
      r = kind === "blade" ? 0.41 + 0.6 * scale : 0.1 + 0.42 * scale ** 2
    } else if (depth > 0.78 && roll < 0.32 + 0.14 * colony) {
      kind = "coral"
      r = 0.38 + 0.74 * scale
    } else if (roll > 0.74 && depth < 6) {
      kind = "blade"
      r = 0.39 + 0.64 * scale
    } else if (roll < 0.53 || depth > 7) {
      kind = "pebble"
      r = 0.14 + 0.58 * scale ** 2
    } else {
      kind = seed % 3 === 0 ? "clam" : seed % 3 === 1 ? "star" : "shell"
      r = (kind === "clam" ? 0.39 : 0.24) * (0.72 + scale * 0.73)
    }
    const radius = Math.min(r, depth * 0.82)
    sites.push({ x, z, y, radius, kind, seed, angle })
  }
  return sites
}

export function reefGeometry(sites: MarineSite[], detail: Detail) {
  const g = new PaintedGeometry()
  for (const site of sites) {
    if (detail === "middle" && site.radius < 0.21) continue
    drawMarine(g, site, detail)
  }
  return g
}

type Patch = { sites: MarineSite[]; level: number; mesh?: Mesh }

// A small moving window keeps even a long sea crossing bounded. Remember
// empty cells as well, so dry city streets don't run a survey every frame.
export function streamReef(material: Material, software: boolean) {
  const ranges = lodRanges("meadow", software)
  const reach = Math.ceil((ranges.middle + ranges.retain.middle) / reefSize)
  let cells = new Map<number, Patch>()
  let lastX = Infinity, lastZ = Infinity
  return (x: number, z: number, sample?: PatchSampler) => {
    if (Math.hypot(x - lastX, z - lastZ) < 1.5) return
    lastX = x
    lastZ = z
    const next = new Map<number, Patch>()
    const u = Math.floor(x / reefSize), v = Math.floor(z / reefSize)
    for (let i = u - reach; i <= u + reach; i++) {
      for (let j = v - reach; j <= v + reach; j++) {
        const key = i * 512 + j
        const cx = (i + 0.5) * reefSize, cz = (j + 0.5) * reefSize
        const distance = Math.hypot(Math.max(0, Math.abs(x - cx) - reefSize / 2), Math.max(0, Math.abs(z - cz) - reefSize / 2))
        let cell = cells.get(key)
        const level = districtDetail(ranges, distance, cell?.level ?? 0)
        if (!level) continue
        if (!cell) cell = { sites: marineSites(i, j, sample?.(cx, cz, reefSize / 2)), level: 0 }
        next.set(key, cell)
        if (cell.level === level) continue
        cell.level = level
        cell.mesh?.dispose()
        cell.mesh = undefined
        if (!cell.sites.length) continue
        const detail = level === 1 ? "middle" : software ? "light" : "near"
        const g = reefGeometry(cell.sites, detail)
        if (!g.indices.length) continue
        cell.mesh = g.mesh("seabed / " + detail, material)
        cell.mesh.freezeWorldMatrix()
      }
    }
    for (const [key, cell] of cells) if (!next.has(key)) cell.mesh?.dispose()
    cells = next
  }
}
