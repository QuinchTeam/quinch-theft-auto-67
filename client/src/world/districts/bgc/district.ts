import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { buildingsBGC, meridian } from "../../../../../shared/bgc/blocks.js"
import { landing } from "../../buildings/bgc/elevator.js"
import { interior } from "../../buildings/bgc/interiors.js"
import { civicArt } from "./plazas.js"
import { paintedLanes } from "../../infrastructure/lanes.js"
import { riverBridges } from "../../infrastructure/river-bridges.js"
import { Geometry, silhouetteBatches, uploadMesh, type MeshBuffers } from "../../../rendering/geometry.js"
import type { CityBlock, CityStream } from "../city-stream.js"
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

function build(b: BlockModel, m: Material, d: Detail, buffers?: MeshBuffers) {
  if (!buffers) {
    const g = new Geometry()
    b.build(g, d)
    buffers = g.buffers()
  }
  if (!buffers.indices.length) return
  const mesh = uploadMesh("Bonifacio / " + b.name, m, buffers)
  mesh.position.set(b.x, b.y, b.z)
  mesh.rotation.y = -b.angle
  mesh.freezeWorldMatrix()
  return mesh
}

type Block = CityBlock & {
  model: BlockModel
  level: Detail
  target: Detail
  showFar?: (visible: boolean) => void
  mesh?: Mesh
}

// Bank the low-detail silhouettes in local tiles. Only their index lists
// change when a tower is replaced by a closer model, never the vertex data.
const farTileSize = 200
function distantTiles(blocks: Block[], material: Material) {
  const tiles = silhouetteBatches()
  const groups = new Map<string, { x: number; z: number; blocks: Block[] }>()
  for (const block of blocks) {
    if (block.model.dense) continue
    const tx = Math.floor(block.model.x / farTileSize)
    const tz = Math.floor(block.model.z / farTileSize)
    const key = tx + ":" + tz
    let group = groups.get(key)
    if (!group) {
      group = { x: (tx + 0.5) * farTileSize, z: (tz + 0.5) * farTileSize, blocks: [] }
      groups.set(key, group)
    }
    group.blocks.push(block)
  }
  for (const [key, group] of groups) {
    const geometry = new Geometry()
    const counts: number[] = []
    for (const block of group.blocks) {
      const model = block.model
      const part = new Geometry()
      model.build(part, 0)
      // Geometry.append rotates in x/z. Babylon rotation.y uses the opposite sign.
      geometry.append(part, model.x - group.x, model.y, model.z - group.z, model.angle)
      counts.push(part.indices.length)
    }
    if (!geometry.indices.length) continue
    const buffers = geometry.buffers()
    const mesh = uploadMesh("Bonifacio far tile " + key, material, buffers)
    mesh.position.set(group.x, 0, group.z)
    mesh.freezeWorldMatrix()
    const show = tiles.add(mesh, counts)
    group.blocks.forEach((block, i) => { block.showFar = show[i] })
  }
  return tiles
}

export function createBGC(m: Material, software: boolean, cities?: CityStream) {
  const ranges = lodRanges("bgc", software)
  const dense = lodRanges("bgcDense", software)
  const blocks: Block[] = metroBlocks.map((model, index) => ({
    model, index,
    distance: Infinity,
    level: 0, target: 0,
  }))
  const far = distantTiles(blocks, m)
  const pending: Block[] = []
  let oldX = Infinity,
    oldZ = Infinity,
    oldY = Infinity
  return (x: number, z: number, y: number) => {
    const moved = Math.abs(oldX - x) + Math.abs(oldZ - z) + Math.abs(oldY - y)
    if (moved >= 3) {
      oldX = x
      oldZ = z
      oldY = y
      pending.length = 0
      for (const b of blocks) {
        const f = b.model
        b.distance = Math.hypot(x - f.x, z - f.z, f.dense ? y - f.y : 0) - f.reach
        b.target = districtDetail(f.dense ? dense : ranges, b.distance, b.level)
        if (b.job && b.target !== b.job.detail) b.job = undefined
        if (!b.target && b.level) {
          b.mesh?.dispose()
          b.mesh = undefined
          b.level = 0
        }
        b.showFar?.(!b.level && b.distance < (y > 135 ? 3000 : 1780))
        if (b.target !== b.level) pending.push(b)
      }
      pending.sort((a, b) => a.distance - b.distance)
    }
    if (!pending.length) {
      far.flush()
      return
    }
    const jump = moved > 80
    const end = performance.now() + (software ? 2 : 3)
    while (pending.length) {
      if (cities && !cities("bgc", pending, jump)) break
      const b = pending.shift()!
      const mesh = build(b.model, m, b.target, b.job?.buffers)
      b.job = undefined
      b.mesh?.dispose()
      b.mesh = mesh
      b.level = b.target
      b.showFar?.(false)
      if (performance.now() > end && (!jump || !pending.length || pending[0].distance > 32)) break
    }
    far.flush()
  }
}
