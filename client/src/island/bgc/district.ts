import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { buildingsBGC, meridian } from "../../../../shared/bgc/blocks.js"
import { landing } from "./elevator.js"
import { interior } from "./interiors.js"
import { civicArt } from "./plazas.js"
import { paintedLanes } from "./lanes.js"
import { Geometry } from "../geometry.js"
import type { Detail } from "../baguio/details.js"
import { towerGeometry } from "./towers.js"
import { streetModels } from "./streets.js"

export type BlockModel = {
  name: string
  x: number
  y: number
  z: number
  angle: number
  reach: number
  dense: boolean
  build: (g: Geometry, d: Detail) => void
}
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
metroBlocks.push(...streetModels(), ...civicArt(), ...paintedLanes())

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
      const near = (software ? 51 : 80) + (b.level === 2 ? 11 : 0)
      const mid = (f.dense ? (software ? 126 : 192) : software ? 195 : 315) + (b.level ? 24 : 0)
      const level: Detail = distance < near ? 2 : distance < mid ? 1 : 0
      b.far?.setEnabled(level === 0 && distance < (y > 135 ? 3000 : 1780))
      if (b.level === level) continue
      b.mesh?.dispose()
      b.mesh = level ? build(f, m, level) : undefined
      b.level = level
    }
  }
}
