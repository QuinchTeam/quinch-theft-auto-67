import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { districtDetail, lodRanges, type Detail } from "../../../rendering/lod.js"
import { farms, type ProvinceSite } from "./sites.js"
import { provinceFlora } from "./flora.js"
import { wayside } from "./wayside.js"
import { fishing } from "./fishing.js"
import { adornments } from "./adornments.js"
import { basalt } from "./basalt.js"
import { transmission } from "./transmission.js"

export const provinceSites: ProvinceSite[] = [
  ...farms,
  ...provinceFlora,
  ...wayside,
  ...fishing,
  ...adornments,
  ...basalt,
  ...transmission,
]
type Item = { site: ProvinceSite; level: number; next: Detail; distance: number; mesh?: Mesh }

// Build only the patches that changed tier. Hide small objects at distance
// and keep the farm roofs and bridge silhouettes visible across the valley.
export function createProvince(material: Material, software: boolean, stone: Material) {
  const ranges = lodRanges("pantalan", software)
  const sites: Item[] = provinceSites.map((site) => ({ site, level: -1, next: 0, distance: Infinity }))
  const pending: Item[] = []
  let lastX = Infinity,
    lastZ = Infinity,
    lastY = Infinity
  return (x: number, z: number, y: number) => {
    const moved = Math.abs(x - lastX) + Math.abs(z - lastZ) + Math.abs(y - lastY)
    if (moved > 2) {
      lastX = x
      lastZ = z
      lastY = y
      pending.length = 0
      for (const item of sites) {
        const { site, level } = item
        const distance = Math.hypot(x - site.x, z - site.z, y - site.y) - site.radius
        const target = districtDetail(ranges, distance, level)
        if (target < (site.minDetail ?? 0) || distance > (software ? 410 : 669) + (level >= 0 ? 25 : 0)) {
          item.mesh?.dispose()
          item.mesh = undefined
          item.level = -1
        } else if (level !== target) {
          item.distance = distance
          item.next = target
          pending.push(item)
        }
      }
      pending.sort((a, b) => b.distance - a.distance)
    }
    if (!pending.length) return
    const until = performance.now() + (software ? 1.6 : 2.5)
    do {
      const item = pending.pop()!
      const { site, next } = item
      const mesh = site.model(next).mesh(site.name, site.stone ? stone : material)
      // The rock shader shares the terrain's world-space pixel grid.
      if (!site.stone) {
        mesh.position.set(site.x, site.y, site.z)
        mesh.rotation.y = -(site.angle ?? 0)
      }
      mesh.freezeWorldMatrix()
      item.mesh?.dispose()
      item.mesh = mesh
      item.level = next
    } while (pending.length && (performance.now() < until || (moved > 65 && pending.at(-1)!.distance < 18)))
  }
}
