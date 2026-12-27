import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { distantForest } from "./woodland.js"
import { treeGeometry, type Detail } from "./foliage.js"
import { species, woodland, type TreeSite } from "./trees.js"

type Tree = TreeSite & { tree: Mesh; near: boolean }

// Only nearby trees need individual animated leaves and camera cutaways.
// Clones share GPU buffers. Return them to a pool when a grove leaves range.
export function growTrees(material: Material, software: boolean) {
  const models = species.map((_, i) => treeGeometry(i, "middle"))
  const buildGrove = distantForest(material.getScene(), models, software)
  function templates(level: Detail) {
    return species.map((_, i) => {
      const mesh = (level === "middle" ? models[i] : treeGeometry(i, level)).mesh("canopy", material)
      mesh.setEnabled(false)
      return { mesh, spare: [] as Mesh[] }
    })
  }
  const near = templates(software ? "light" : "near"),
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
    tree.setEnabled(false)
    const pool = (full ? near : middle)[type]
    pool.spare.push(tree)
  }
  function create(site: TreeSite, full: boolean): Tree {
    const { x, y, z, type, scale, width, rotation } = site
    const pool = (full ? near : middle)[type]
    const tree = pool.spare.pop() ?? pool.mesh.clone("wind tree")
    tree.unfreezeWorldMatrix()
    tree.position.set(x, y, z)
    tree.scaling.set(width, scale, width)
    tree.rotation.y = rotation
    tree.freezeWorldMatrix()
    tree.isVisible = true
    tree.setEnabled(true)
    return { ...site, tree, near: full }
  }

  let last = "",
    active: Tree[] = []
  return (x: number, z: number) => {
    const cell = Math.floor(x / 6) + "," + Math.floor(z / 6)
    if (cell === last) return active
    last = cell
    active = []
    for (const group of grove) {
      const close = group.trees.length > 0
      if (Math.hypot(group.x - x, group.z - z) > (software ? 53 : 135) + (close ? 12 : 0)) {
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
        const full = Math.hypot(site.x - x, site.z - z) < (software ? 14 : 36) + (old?.near ? 6 : 0)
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
