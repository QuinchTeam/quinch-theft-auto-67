import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { parkDeck } from "../../../../../shared/by-the-bay/layout.js"
import { districtDetail, lodRanges, type Detail } from "../../../rendering/lod.js"
import { ferrisWheel, skylineEye } from "./eye.js"
import { rollerCoaster } from "./coaster.js"
import { carousel, flyingChairs, ship } from "./midway.js"
import { promenades } from "./grounds.js"
import type { Part } from "./kit.js"

export const parkShows = [ferrisWheel, rollerCoaster, carousel, flyingChairs, ship, ...promenades]

// All moving parts sample the same interpolated clock as the seated rigs.
// Keep the skyline visible from the mall, and build the stalls by block.
export function createByTheBay(material: Material, software: boolean) {
  const ranges = lodRanges("bgcDense", software)
  const shows = parkShows.map((site) => ({
    site,
    level: -1 as Detail | -1 | "skyline",
    parts: [] as { mesh: Mesh; animate?: Part["animate"] }[],
  }))
  return (x: number, z: number, y: number, time: number) => {
    for (const show of shows) {
      const { site } = show
      const distance = Math.hypot(x - site.x, z - site.z, y - parkDeck) - site.radius
      const limit = site === ferrisWheel || site === rollerCoaster ? 880 : 410
      const edge = limit * (software ? 0.78 : 1)
      const level = distance <= edge
        ? districtDetail(ranges, distance, show.level === "skyline" ? 0 : show.level)
        : site === ferrisWheel && distance < 2450 ? "skyline" : -1
      if (level !== show.level) {
        for (const { mesh } of show.parts) mesh.dispose()
        show.parts.length = 0
        show.level = level
        if (level === -1) continue
        const parts = level === "skyline" ? [skylineEye()] : site.draw(level)
        for (const { g, name, animate } of parts) {
          if (!g.indices.length) continue
          const mesh = g.mesh(name, material)
          mesh.position.set(site.x, parkDeck, site.z)
          if (!animate) mesh.freezeWorldMatrix()
          show.parts.push({ mesh, animate })
        }
      }
      for (const { mesh, animate } of show.parts) animate?.(mesh, time)
    }
  }
}
