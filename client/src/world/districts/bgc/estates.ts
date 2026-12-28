import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { estates, type Estate } from "../../../../../shared/bgc/estates.js"
import { Geometry } from "../../../rendering/geometry.js"
import { districtDetail, lodRanges, type Detail } from "../../../rendering/lod.js"
import { studio } from "./estate-style.js"
import { shell } from "./villa-shell.js"
import { court } from "./entry-court.js"
import { planting } from "./estate-planting.js"
import { motorCourt } from "./motor-court.js"
import { salon } from "./salon.js"
import { sunTerrace } from "./sun-terrace.js"

export function estateGeometry(b: Estate, detail: Detail) {
  const g = new Geometry()
  const s = studio(g, b, detail)
  shell(s)
  court(s)
  planting(s)
  sunTerrace(s)
  if (detail) {
    salon(s)
    motorCourt(s)
  }
  return g
}

type Property = { b: Estate; radius: number; distance: number; level: number; target: Detail; mesh?: Mesh }

// One merged draw per property. Local coordinates preserve the texture grain
// as the street turns, and the transform uses the surveyed collision axes.
export function streamEstates(material: Material, software: boolean) {
  const ranges = lodRanges("bgcDense", software)
  const lots: Property[] = estates.map((b) => ({
    b,
    radius: Math.hypot(b.p.width, b.p.depth) * 0.5,
    distance: Infinity,
    level: -1,
    target: 0,
  }))
  let lastX = Infinity,
    lastZ = Infinity,
    lastY = Infinity
  const pending: Property[] = []
  return (x: number, z: number, y: number) => {
    const moved = Math.abs(x - lastX) + Math.abs(z - lastZ) + Math.abs(y - lastY)
    if (moved > 2) {
      lastX = x
      lastZ = z
      lastY = y
      pending.length = 0
      for (const item of lots) {
        const { p } = item.b
        const horizontal = Math.max(0, Math.hypot(x - p.x, z - p.z) - item.radius)
        const distance = Math.hypot(horizontal, Math.max(0, Math.abs(y - p.y) - 13))
        if (distance > (software ? 478 : 746) + (item.level >= 0 ? 24 : 0)) {
          item.mesh?.dispose()
          item.mesh = undefined
          item.level = -1
          continue
        }
        item.distance = distance
        item.target = districtDetail(ranges, distance, item.level)
        if (item.level !== item.target) pending.push(item)
      }
      pending.sort((a, b) => a.distance - b.distance)
    }
    if (!pending.length) return
    const end = performance.now() + (software ? 2 : 3)
    do {
      const item = pending.shift()!
      const { p } = item.b
      const g = estateGeometry(item.b, item.target)
      item.mesh?.dispose()
      const mesh = g.mesh("Skyline Hills / " + p.name, material)
      mesh.position.set(p.x, p.y, p.z)
      mesh.rotation.y = -p.angle
      mesh.freezeWorldMatrix()
      item.mesh = mesh
      item.level = item.target
    } while (pending.length && (performance.now() < end || (moved > 78 && pending[0].distance < 21)))
  }
}
