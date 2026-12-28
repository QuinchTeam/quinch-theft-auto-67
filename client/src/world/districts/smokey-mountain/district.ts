import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { perimeter } from "../../infrastructure/perimeter.js"
import { settlement } from "./settlement.js"
import { spoil } from "./spoil.js"
import { DriftMesh, riverPatches } from "./flotsam.js"
import { roadsidePatches } from "../../infrastructure/haul.js"
import { plateMaterial } from "../../props/signs/smokey-mountain.js"
import type { Patch } from "../../props/smokey-mountain/kit.js"
import { districtDetail, lodRanges, type Detail } from "../../../rendering/lod.js"

export const patches: Patch[] = [...perimeter(), ...settlement(), ...roadsidePatches(), ...spoil(), ...riverPatches]

type Cell = { site: Patch; meshes: Mesh[]; level: number; target: number; distance: number }
export function createSmokey(material: Material, software = false) {
  const ranges = lodRanges("smokey", software)
  const scene = material.getScene()
  const type = plateMaterial(scene)
  const cells: Cell[] = patches.map((site) => ({ site, meshes: [], level: -1, target: -1, distance: 0 }))
  let x0 = Infinity,
    z0 = Infinity,
    y0 = Infinity
  let pending: Cell[] = []
  const moving = new Map<Cell, ReturnType<DriftMesh["animate"]>>()
  function place(c: Cell) {
    const { site } = c
    moving.delete(c)
    for (const m of c.meshes) m.dispose()
    c.level = c.target
    c.meshes = []
    if (c.level < 0) return
    const kit = site.model(c.level as Detail)
    if (kit.g.indices.length) c.meshes.push(kit.g.mesh(site.name, material))
    if (kit instanceof DriftMesh && c.level > 0) moving.set(c, kit.animate(c.meshes[0]))
    if (kit.labels.indices.length) c.meshes.push(kit.labels.mesh(site.name + " • signs", type))
    for (const m of c.meshes) {
      m.position.set(site.x, site.y, site.z)
      m.rotation.y = -(site.angle ?? 0)
      m.freezeWorldMatrix()
    }
  }
  return (x: number, z: number, now: number, y: number, drift: ReadonlyMap<string, number>) => {
    type.setFloat("time", now)
    if (Math.abs(x - x0) + Math.abs(y - y0) + Math.abs(z - z0) > 3.2) {
      for (const c of cells) {
        const f = c.site
        c.distance = Math.hypot(f.x - x, f.z - z, (f.y - y) * 0.76) - f.radius
        const skyline = f.name === "High Point"
        const range = skyline ? 2700 : software ? 310 : 510
        c.target = c.distance < range ? districtDetail(ranges, c.distance, c.level) : -1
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
    for (const [cell, animate] of moving)
      if (cell.distance < 82 && (cell.level === 2 || drift.size)) animate(now, drift)
  }
}
