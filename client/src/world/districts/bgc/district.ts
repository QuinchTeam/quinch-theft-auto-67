import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { buildingsBGC, meridian } from "../../../../../shared/bgc/blocks.js"
import { landing } from "../../buildings/bgc/elevator.js"
import { interior } from "../../buildings/bgc/interiors.js"
import { civicArt } from "./plazas.js"
import { paintedLanes } from "../../infrastructure/lanes.js"
import { riverBridges } from "../../infrastructure/river-bridges.js"
import { Geometry } from "../../../rendering/geometry.js"
import type { BlockModel } from "../../sites.js"
import { districtDetail, lodRanges, type Detail } from "../../../rendering/lod.js"
import { towerGeometry } from "../../buildings/bgc/towers.js"
import { streetModels } from "../../infrastructure/bgc-streets.js"

export const metroBlocks: BlockModel[] = buildingsBGC.map((b) => ({
  name: b.name,
  x: b.x,
  y: b.y,
  z: b.z,
  angle: b.angle,
  reach: Math.hypot(b.width, b.depth) / 2,
  dense: false,
  build: (g, d) => {
    towerGeometry(g, b, d)
    if (b.open && d === 2) interior(g, b)
    if (b === meridian && d) {
      const entry = new Geometry()
      landing(entry, false)
      g.append(entry, 17, 0, -26.5)
    }
  },
}))
metroBlocks.push(...streetModels(), ...civicArt(), ...paintedLanes(), ...riverBridges())

function build(b: BlockModel, m: Material, d: Detail) {
  const g = new Geometry()
  b.build(g, d)
  if (g.indices.length === 0) return
  const mesh = g.mesh("Bonifacio / " + b.name, m)
  mesh.position.set(b.x, b.y, b.z)
  mesh.rotation.y = -b.angle
  mesh.freezeWorldMatrix()
  return mesh
}

export function createBGC(m: Material, software: boolean) {
  const ranges = lodRanges("bgc", software)
  const dense = lodRanges("bgcDense", software)
  const blocks = metroBlocks.map((model) => ({
    model,
    distance: Infinity,
    far: model.dense ? undefined : build(model, m, 0),
    mesh: undefined as Mesh | undefined,
    level: 0 as Detail,
  }))
  let oldX = Infinity,
    oldZ = Infinity,
    oldY = Infinity
  return (x: number, z: number, y: number) => {
    if (Math.abs(oldX - x) + Math.abs(oldZ - z) + Math.abs(oldY - y) < 3) return
    oldX = x
    oldZ = z
    oldY = y
    for (const b of blocks) {
      const f = b.model
      const distance = Math.hypot(x - f.x, z - f.z, f.dense ? y - f.y : 0) - f.reach
      b.distance = distance
      const level = districtDetail(f.dense ? dense : ranges, distance, b.level)
      b.far?.setEnabled(level === 0 && distance < (y > 135 ? 3000 : 1780))
      if (b.level === level) continue
      b.mesh?.dispose()
      b.mesh = level ? build(f, m, level) : undefined
      b.level = level
    }
  }
}
