import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { TreeGeometry } from "./branches.js"
import { treeDetail } from "./detail.js"
import type { distantForest } from "./impostors.js"
import { TreePool } from "./pool.js"
import { regionalDesigns, type RegionalSite } from "./sites.js"

type Tree = RegionalSite & { name: string; shared: boolean; tree?: Mesh; pool?: TreePool; near: boolean }
type Cell = {
  x: number
  minY: number
  maxY: number
  z: number
  range: number
  indoor: boolean
  sites: Tree[]
  distant?: Mesh
}

// Keep the survey's unique branch shapes and the seven terrain samples of
// each log. Distant sites share a draw call, nearby trees can hide separately.
export function growRegionalTrees(
  material: Material,
  software: boolean,
  buildGrove: ReturnType<typeof distantForest>,
) {
  const cells = new Map<string, Cell>()
  const levels = treeDetail(software)
  const size = 36
  for (const { group, name, sites } of regionalDesigns) {
    const indoor = group === "Indoor"
    const range = indoor
      ? 49
      : group === "BGC"
        ? software
          ? 126
          : 192
        : group === "Pantalan"
          ? 330
          : software
            ? 310
            : 510
    for (const site of sites) {
      const x = (Math.floor(site.x / size) + 0.5) * size
      const z = (Math.floor(site.z / size) + 0.5) * size
      const key = group + "/" + x + "/" + z
      let cell = cells.get(key)
      if (!cell) {
        cell = { x, z, minY: site.y, maxY: site.y, sites: [], indoor, range }
        cells.set(key, cell)
      }
      cell.minY = Math.min(cell.minY, site.y)
      cell.maxY = Math.max(cell.maxY, site.y)
      cell.sites.push({ ...site, name: group + "/" + name, shared: indoor || group === "BGC", near: false })
    }
  }

  function distant(cell: Cell) {
    if (cell.sites[0].silhouette) {
      return buildGrove(
        cell.sites.map(({ x, y, z, angle, silhouette }) => ({
          x,
          y,
          z,
          rotation: -angle,
          ...silhouette!,
        })),
      )
    }
    const batch = new TreeGeometry()
    for (const site of cell.sites) {
      batch.append(site.build("far"), site.x - cell.x, site.y - cell.minY, site.z - cell.z, site.angle)
    }
    const tree = batch.mesh("distant regional trees", material)
    tree.position.set(cell.x, cell.minY, cell.z)
    tree.freezeWorldMatrix()
    return tree
  }

  // The street trees repeat along entire avenues. Keep a bounded set of
  // templates and share GPU buffers instead of rebuilding a crown per block.
  const close = new Map<RegionalSite["build"], TreePool>()
  const middle = new Map<RegionalSite["build"], TreePool>()
  function release(site: Tree) {
    if (!site.tree) return
    if (site.pool) site.pool.release(site.tree)
    else site.tree.dispose()
    site.tree = undefined
    site.near = false
  }
  function place(site: Tree, near: boolean) {
    const detail = near ? levels.closeMesh : "middle"
    const templates = near ? close : middle
    let tree: Mesh
    if (site.shared) {
      if (!templates.has(site.build))
        templates.set(site.build, new TreePool(site.build(detail).mesh(site.name, material)))
      site.pool = templates.get(site.build)!
      tree = site.pool.take()
    } else {
      tree = site.build(detail).mesh(site.name, material)
    }
    tree.position.set(site.x, site.y, site.z)
    tree.scaling.y = site.scale ?? 1
    tree.rotation.y = -site.angle
    tree.freezeWorldMatrix()
    return tree
  }

  return (x: number, z: number, y: number) => {
    const active: (Tree & { tree: Mesh })[] = []
    for (const cell of cells.values()) {
      // One mountain cell can span more than 60 vertical metres. A player
      // anywhere on that slope is already within the cell's elevation band.
      const vertical = Math.max(0, cell.minY - y, y - cell.maxY)
      const distance = Math.hypot(x - cell.x, z - cell.z, vertical)
      const visible = distance < cell.range + size * 0.71
      const individual = visible && (cell.indoor || levels.individual(distance, !!cell.sites[0].tree))
      if (visible && !individual) {
        cell.distant ??= distant(cell)
        cell.distant.setEnabled(true)
      } else if (!visible && cell.distant) {
        cell.distant.dispose()
        cell.distant = undefined
      } else {
        cell.distant?.setEnabled(false)
      }
      if (!individual && !cell.sites[0].tree) continue
      for (const site of cell.sites) {
        if (!individual) {
          release(site)
          continue
        }
        const near = levels.near(Math.hypot(site.x - x, site.z - z), site.near)
        if (!site.tree || near !== site.near) {
          release(site)
          site.tree = place(site, near)
          site.near = near
        }
        site.tree.isVisible = true
        active.push({ ...site, tree: site.tree })
      }
    }
    return active
  }
}
