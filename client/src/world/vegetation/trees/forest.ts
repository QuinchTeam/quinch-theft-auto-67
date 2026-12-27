import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { distantForest } from "./impostors.js"
import { treeDetail, type Detail } from "./detail.js"
import { treeGeometry } from "./foliage.js"
import { growRegionalTrees } from "./regional.js"
import { TreePool } from "./pool.js"
import { regionalModels } from "./sites.js"
import { species, woodland, type TreeSite } from "./species.js"

type Tree = TreeSite & { tree: Mesh; near: boolean }

// Only nearby trees need individual animated leaves and camera cutaways.
// Clones share GPU buffers. Return them to a pool when a grove leaves range.
export function growTrees(material: Material, software: boolean) {
  const detail = treeDetail(software)
  const models = species.map((_, i) => treeGeometry(i, "middle"))
  const shapes = [...models, ...regionalModels.map((build) => build("middle"))]
  const buildGrove = distantForest(material.getScene(), shapes, software)
  const regional = growRegionalTrees(material, software, buildGrove)
  function templates(level: Detail) {
    return species.map((_, i) => {
      const shape = level === "middle" ? models[i] : treeGeometry(i, level)
      return new TreePool(shape.mesh("wind tree", material))
    })
  }
  const near = templates(detail.closeMesh),
    middle = templates("middle")
  const groups = new Map<number, TreeSite[]>()
  const width = software ? 42 : 72
  for (const site of woodland) {
    const key = Math.floor(site.x / width) * 128 + Math.floor(site.z / width)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(site)
  }
  const grove = Array.from(groups.values(), (sites) => {
    const distant = buildGrove(sites)
    distant.addLODLevel(software ? 690 : 1010, null)
    const x = (Math.floor(sites[0].x / width) + 0.5) * width,
      z = (Math.floor(sites[0].z / width) + 0.5) * width
    return { x, z, distant, sites, trees: [] as Tree[] }
  })

  function recycle({ tree, type, near: full }: Tree) {
    const pool = (full ? near : middle)[type]
    pool.release(tree)
  }
  function create(site: TreeSite, full: boolean): Tree {
    const { x, y, z, type, scale, width, rotation } = site
    const pool = (full ? near : middle)[type]
    const tree = pool.take()
    tree.position.set(x, y, z)
    tree.scaling.set(width, scale, width)
    tree.rotation.y = rotation
    tree.freezeWorldMatrix()
    return { ...site, tree, near: full }
  }

  let last = "",
    active: (Tree | ReturnType<typeof regional>[number])[] = []
  return (x: number, z: number, y = 0) => {
    const cell = Math.floor(x / 6) + "," + Math.floor(z / 6) + "," + Math.floor(y / 6)
    if (cell === last) return active
    last = cell
    active = regional(x, z, y)
    for (const group of grove) {
      const close = group.trees.length > 0
      if (!detail.individual(Math.hypot(group.x - x, group.z - z), close)) {
        if (close) {
          group.distant.setEnabled(true)
          for (const tree of group.trees) recycle(tree)
          group.trees = []
        }
        continue
      }
      if (!close) group.distant.setEnabled(false)
      for (let i = 0; i < group.sites.length; i++) {
        const site = group.sites[i],
          old = group.trees[i]
        const full = detail.near(Math.hypot(site.x - x, site.z - z), old?.near)
        if (!old || old.near !== full) {
          if (old) recycle(old)
          group.trees[i] = create(site, full)
        }
        active.push(group.trees[i])
      }
    }
    return active
  }
}
