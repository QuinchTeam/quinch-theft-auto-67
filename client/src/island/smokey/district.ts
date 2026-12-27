import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { summitDistance } from "../../../../shared/smokey/route.js"
import { perimeter } from "./perimeter.js"
import { settlement } from "./settlement.js"
import { spoil } from "./spoil.js"
import { weather } from "./weather.js"
import { roadsidePatches } from "./haul.js"
import { plateMaterial } from "./lettering.js"
import type { Patch, Detail } from "./fabrication.js"

export const patches: Patch[] = [...perimeter(), ...settlement(), ...roadsidePatches(), ...spoil()]

type Cell = { site: Patch; meshes: Mesh[]; level: number; target: number; distance: number }
export function createSmokey(material: Material, software = false) {
  const scene = material.getScene()
  const type = plateMaterial(scene)
  const animate = weather(scene, software)
  const cells: Cell[] = patches.map((site) => ({ site, meshes: [], level: -1, target: -1, distance: 0 }))
  let x0 = Infinity,
    z0 = Infinity,
    y0 = Infinity
  let pending: Cell[] = []
  function place(c: Cell) {
    const { site } = c
    for (const m of c.meshes) m.dispose()
    c.level = c.target
    c.meshes = []
    if (c.level < 0) return
    const kit = site.model(c.level as Detail)
    if (kit.g.indices.length) c.meshes.push(kit.g.mesh(site.name, material))
    if (kit.labels.indices.length) c.meshes.push(kit.labels.mesh(site.name + " • signs", type))
    for (const m of c.meshes) {
      m.position.set(site.x, site.y, site.z)
      m.rotation.y = -(site.angle ?? 0)
      m.freezeWorldMatrix()
    }
  }
  return (x: number, z: number, now: number, y: number) => {
    const distance = summitDistance(x, z)
    animate(distance, y, now)
    if (Math.abs(x - x0) + Math.abs(y - y0) + Math.abs(z - z0) > 3.2) {
      const near = software ? 24 : 38,
        mid = software ? 59 : 89
      for (const c of cells) {
        const f = c.site
        c.distance = Math.hypot(f.x - x, f.z - z, (f.y - y) * 0.76) - f.radius
        const skyline = f.name === "High Point"
        const range = skyline ? 2700 : software ? 310 : 510
        c.target =
          c.distance < near + (c.level === 2 ? 6 : 0)
            ? 2
            : c.distance < mid + (c.level >= 1 ? 12 : 0)
              ? 1
              : c.distance < range
                ? 0
                : -1
      }
      pending = cells.filter((c) => c.target !== c.level).sort((a, b) => b.distance - a.distance)
      x0 = x
      z0 = z
      y0 = y
    }
    const end = performance.now() + 2.8
    while (pending.length) {
      place(pending.pop()!)
      if (performance.now() > end) break
    }
    if (distance < 655) type.setFloat("time", now)
  }
}
