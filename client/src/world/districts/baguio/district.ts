import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { properties } from "../../../../../shared/baguio/grade.js"
import { Geometry, PaintedGeometry } from "../../../rendering/geometry.js"
import { propertyGeometry } from "../../buildings/baguio/facades.js"
import { districtDetail, lodRanges, type Detail } from "../../../rendering/lod.js"
import { lakeFeatures } from "./lake.js"
import { highwayFeatures } from "../../infrastructure/highway.js"
import { civicFeatures } from "./civic.js"
import { marketFeatures } from "./market.js"
import { cathedralFeatures } from "../../buildings/baguio/cathedral.js"
import { recreationFeatures } from "./recreation.js"
import { gardenFeatures } from "./gardens.js"
import { streetFeatures } from "./street.js"
import { ridgeFeatures } from "./ridge.js"
import { cottageFeatures } from "./cottages.js"
import { cliffFeatures, type BaguioFeature } from "./crags.js"
import { waysideFeatures } from "./guardrails.js"

export const features: BaguioFeature[] = properties.map((b) => ({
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
  ...cottageFeatures(),
  ...cliffFeatures(),
  ...waysideFeatures(),
)

function model(site: BaguioFeature, detail: Detail, material: Material, stone: Material) {
  const g = site.stone ? new PaintedGeometry() : new Geometry()
  site.draw(g, detail)
  if (!g.indices.length) return
  const mesh = g.mesh("Baguio / " + site.name, site.stone ? stone : material)
  if (!site.stone) {
    mesh.position.set(site.x, site.y, site.z)
    mesh.rotation.y = -site.angle
  }
  mesh.freezeWorldMatrix()
  return mesh
}

// The skyline stays resident. Build rooms and exhibits only when approaching a block.
export function createBaguio(material: Material, software = false, stone = material) {
  const sites = features.map((feature) => ({
    feature,
    skyline: model(feature, 0, material, stone),
    near: undefined as Mesh | undefined,
    level: 0 as Detail,
  }))
  let lastX = Infinity,
    lastZ = Infinity,
    lastY = Infinity
  const ranges = lodRanges("baguio", software)
  return (x: number, z: number, y = 0) => {
    if (Math.abs(x - lastX) + Math.abs(z - lastZ) + Math.abs(y - lastY) < 2.6) return
    lastX = x
    lastZ = z
    lastY = y
    for (const s of sites) {
      const f = s.feature
      const distance = Math.hypot(f.x - x, f.z - z) - f.radius
      const level = districtDetail(ranges, distance, s.level)
      s.skyline?.setEnabled(level === 0 && distance < (y > 166 ? 3000 : 1110))
      if (level === s.level) continue
      s.near?.dispose()
      s.near = level ? model(f, level, material, stone) : undefined
      s.level = level
    }
  }
}
