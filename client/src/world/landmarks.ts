import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { randomSequence } from "../../../shared/terrain.js"
import { PaintedGeometry } from "../rendering/geometry.js"
import { drawRock, drawSlab, scatterRocks } from "./rocks/scatter.js"
import { drawDriftwood, drawKelp, drawShell, drawStar, scatterShells } from "./shoreline/shells.js"
import { drawLily, waterLilies } from "./vegetation/flowers/water-lilies.js"
import { treeDetail, type TreeDetail } from "./vegetation/trees/detail.js"
import { ruin } from "./buildings/landmarks/watchtower.js"
import type { DrawScenery, Scenery } from "./terrain/scenery.js"
import { sceneryMaterial } from "./terrain/material.js"
import type { PatchSampler } from "./terrain/grid.js"
import { streamReef } from "./water/reef.js"

export const sceneryBuilders = {
  boulder: drawRock,
  pebble: drawRock,
  slab: drawSlab,
  shell: drawShell,
  star: drawStar,
  driftwood: drawDriftwood,
  kelp: drawKelp,
  pad: drawLily,
  flower: drawLily,
} satisfies Record<Scenery["kind"], DrawScenery>

export function scenerySites() {
  // Start the beach at its original sequence position, independent of
  // changes to the number of stones and clearings inland.
  return [
    ...scatterRocks(randomSequence(2748)),
    ...scatterShells(randomSequence(3826684062)),
    ...waterLilies(),
  ]
}

export function sceneryGeometry(sites: Scenery[], detail: TreeDetail) {
  const g = new PaintedGeometry()
  for (const site of sites) {
    if (detail === "far" && site.kind !== "boulder") continue
    sceneryBuilders[site.kind](g, site, detail)
  }
  return g
}

type Cell = {
  x: number
  z: number
  sites: Scenery[]
  outcrop: boolean
  detail?: TreeDetail
  mesh?: Mesh
}

// Batch by patch, not by object. Tiny beach finds disappear after the middle
// tier. A boulder remains legible against the horizon in a low-poly silhouette.
export function streamScenery(material: Material, software: boolean, placements = scenerySites()) {
  const size = 32
  const levels = treeDetail(software)
  const cells = new Map<number, Cell>()
  let visible = new Set<Cell>()
  const range = software ? 135 : 232
  const reach = Math.ceil((range + 14) / size)
  const key = (i: number, j: number) => i * 256 + j
  for (const site of placements) {
    const i = Math.floor(site.x / size),
      j = Math.floor(site.z / size)
    const id = key(i, j)
    let cell = cells.get(id)
    if (!cell) {
      cell = { x: (i + 0.5) * size, z: (j + 0.5) * size, sites: [], outcrop: false }
      cells.set(id, cell)
    }
    cell.sites.push(site)
    cell.outcrop ||= site.kind === "boulder"
  }
  let lastX = Infinity,
    lastZ = Infinity
  return (x: number, z: number) => {
    if (Math.hypot(x - lastX, z - lastZ) < 1.5) return
    lastX = x
    lastZ = z
    const cx = Math.floor(x / size),
      cz = Math.floor(z / size)
    const next = new Set<Cell>()
    for (let i = cx - reach; i <= cx + reach; i++) {
      for (let j = cz - reach; j <= cz + reach; j++) {
        const cell = cells.get(key(i, j))
        if (!cell) continue
        const d = Math.hypot(
          Math.max(0, Math.abs(x - cell.x) - size / 2),
          Math.max(0, Math.abs(z - cell.z) - size / 2),
        )
        const individual = levels.individual(d, !!cell.mesh && cell.detail !== "far")
        if (!individual && (!cell.outcrop || d > range + (cell.mesh ? 12 : 0))) continue
        next.add(cell)
        const detail = !individual
          ? "far"
          : levels.near(d, cell.detail === levels.closeMesh)
            ? levels.closeMesh
            : "middle"
        if (cell.detail === detail) continue
        const mesh = sceneryGeometry(cell.sites, detail).mesh("shore and stone " + detail, material)
        mesh.freezeWorldMatrix()
        cell.mesh?.dispose()
        cell.mesh = mesh
        cell.detail = detail
      }
    }
    for (const cell of visible) {
      if (next.has(cell)) continue
      cell.mesh?.dispose()
      cell.mesh = undefined
      cell.detail = undefined
    }
    visible = next
  }
}

export function landmarks(stone: Material, housing: Material, software: boolean) {
  ruin(stone, housing)
  const material = sceneryMaterial(stone.getScene())
  const shore = streamScenery(material, software)
  const reef = streamReef(material, software)
  return {
    material,
    update(x: number, z: number, sample?: PatchSampler) {
      shore(x, z)
      reef(x, z, sample)
    },
  }
}
