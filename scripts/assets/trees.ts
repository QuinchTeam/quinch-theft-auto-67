import assert from "node:assert/strict"
import { treeCatalog } from "../../client/src/world/vegetation/trees/catalog.js"
import { treeDetail } from "../../client/src/world/vegetation/trees/detail.js"
import { atlasLayout } from "../../client/src/world/vegetation/trees/impostors.js"
import { treeMaterial } from "../../client/src/world/vegetation/trees/material.js"
import { regionalDesigns, regionalModels } from "../../client/src/world/vegetation/trees/sites.js"
import { species, woodland } from "../../client/src/world/vegetation/trees/species.js"
import { checkMesh, checkPaint } from "./mesh.js"

type Tree = ReturnType<typeof treeCatalog>[number]
type Budget = { near: number; light: number; middle: number; far: number | "impostor" | "cull" }

// Rounded limits per mesh, leaving room for small edits within each group.
// A numeric far budget requires a separate terrain-following mesh.
const budgets: Record<Tree["group"], Budget> = {
  Woodland: { near: 80_000, light: 30_000, middle: 11_000, far: "impostor" },
  BGC: { near: 20_000, light: 9_000, middle: 3_200, far: "impostor" },
  Pantalan: { near: 80_000, light: 35_000, middle: 11_000, far: "impostor" },
  "Smokey Mountain": { near: 8_000, light: 4_000, middle: 1_200, far: 300 },
  Indoor: { near: 13_000, light: 6_000, middle: 2_000, far: "cull" },
}

export function auditTreeDesign(tree: Tree) {
  const id = `${tree.group}/${tree.name}`
  const budget = budgets[tree.group]
  assert.ok(budget, `${id} needs a triangle budget`)
  assert.equal(tree.impostor, budget.far === "impostor", `${id} has the wrong impostor policy`)
  assert.equal(
    typeof tree.far === "function",
    typeof budget.far === "number",
    `${id} has the wrong far mesh policy`,
  )
  const variants = tree.variants ?? 1
  assert.ok(Number.isInteger(variants) && variants > 0, `${id} needs at least one variant`)
  let meshes = 0
  for (let i = 0; i < variants; i++) {
    let previous = Infinity
    for (const level of ["near", "light", "middle", "far"] as const) {
      const max = budget[level]
      if (typeof max !== "number") continue
      const label = `${id} #${i} ${level}`
      const build = tree[level]
      assert.ok(typeof build === "function", `${label} needs a mesh builder`)
      previous = checkMesh(label, () => build(i), Math.min(previous, max))
      meshes++
    }
  }
  return { variants, meshes }
}

function checkRendering() {
  for (const software of [false, true]) {
    const detail = treeDetail(software)
    const close = software ? 14 : 36
    const individual = software ? 53 : 135
    assert.equal(detail.closeMesh, software ? "light" : "near")
    for (const active of [false, true]) {
      const nearEnd = close + (active ? 6 : 0)
      const middleEnd = individual + (active ? 12 : 0)
      assert.ok(
        detail.near(nearEnd - 0.01, active) && !detail.near(nearEnd, active),
        `Expected near switch at ${nearEnd} m`,
      )
      assert.ok(
        detail.individual(middleEnd, active) && !detail.individual(middleEnd + 0.01, active),
        `Expected distant switch at ${middleEnd} m`,
      )
    }
    const atlas = atlasLayout(species.length + regionalModels.length, software)
    assert.ok(atlas.trianglesPerTree <= (software ? 6 : 18), "Distant tree triangle budget exceeded")
    assert.ok(atlas.capacity >= atlas.slices, "Distant tree atlas overflow")
  }
  checkPaint((scene) => [treeMaterial(scene)])
}

export function auditTrees() {
  checkRendering()
  const catalog = treeCatalog()
  const ids = new Set(catalog.map((tree) => tree.group + "/" + tree.name))
  assert.equal(ids.size, catalog.length, "Duplicate tree design")
  assert.equal(catalog.length, species.length + regionalDesigns.length, "Missing tree design")
  const placements = woodland.length + regionalDesigns.reduce((total, group) => total + group.sites.length, 0)
  assert.equal(
    catalog.reduce((total, tree) => total + tree.placements, 0),
    placements,
    "Tree placement mismatch",
  )
  let variants = 0
  let meshes = 0
  for (const tree of catalog) {
    assert.ok(tree.placements > 0, `${tree.group}/${tree.name} has no placements`)
    const counts = auditTreeDesign(tree)
    variants += counts.variants
    meshes += counts.meshes
  }
  return { designs: catalog.length, variants, meshes }
}
