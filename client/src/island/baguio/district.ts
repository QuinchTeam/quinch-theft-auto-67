import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { properties } from "../../../../shared/baguio/grade.js"
import { Geometry } from "../geometry.js"
import { propertyGeometry } from "./facades.js"
import type { Detail } from "./details.js"
import { lakeFeatures } from "./lake.js"
import { highwayFeatures } from "./highway.js"
import { civicFeatures } from "./civic.js"
import { marketFeatures } from "./market.js"
import { cathedralFeatures } from "./cathedral.js"
import { recreationFeatures } from "./recreation.js"
import { gardenFeatures } from "./gardens.js"
import { streetFeatures } from "./street.js"
import { ridgeFeatures } from "./ridge.js"

export type Feature = {
  name: string
  x: number
  y: number
  z: number
  angle: number
  radius: number
  draw: (g: Geometry, detail: Detail) => void
}
export const features: Feature[] = properties.map((b) => ({
  name: b.name,
  x: b.x,
  y: b.y,
  z: b.z,
  angle: b.angle,
  radius: Math.hypot(b.width, b.depth) * 0.5,
  draw: (g, detail) => propertyGeometry(g, b, detail),
}))
features.push(
  ...lakeFeatures(),
  ...streetFeatures(),
  ...gardenFeatures(),
  ...recreationFeatures(),
  ...cathedralFeatures(),
  ...marketFeatures(),
  ...civicFeatures(),
  ...highwayFeatures(),
  ...ridgeFeatures(),
)

function model(site: Feature, detail: Detail, material: Material) {
  const g = new Geometry()
  site.draw(g, detail)
  if (!g.indices.length) return
  const mesh = g.mesh("Baguio / " + site.name, material)
  mesh.position.set(site.x, site.y, site.z)
  mesh.rotation.y = -site.angle
  mesh.freezeWorldMatrix()
  return mesh
}

// The skyline stays resident. Build rooms and exhibits only when approaching a block.
export function createBaguio(material: Material, software = false) {
  const sites = features.map((feature) => ({
    feature,
    skyline: model(feature, 0, material),
    near: undefined as Mesh | undefined,
    level: 0 as Detail,
  }))
  let lastX = Infinity,
    lastZ = Infinity,
    lastY = Infinity
  const near = software ? 49 : 76,
    middle = software ? 177 : 240
  return (x: number, z: number, y = 0) => {
    if (Math.abs(x - lastX) + Math.abs(z - lastZ) + Math.abs(y - lastY) < 2.6) return
    lastX = x
    lastZ = z
    lastY = y
    for (const s of sites) {
      const f = s.feature
      const distance = Math.hypot(f.x - x, f.z - z) - f.radius
      const level =
        distance < near + (s.level === 2 ? 9 : 0) ? 2 : distance < middle + (s.level ? 16 : 0) ? 1 : 0
      s.skyline?.setEnabled(level === 0 && distance < (y > 166 ? 3000 : 1110))
      if (level === s.level) continue
      s.near?.dispose()
      s.near = level ? model(f, level, material) : undefined
      s.level = level
    }
  }
}
