import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import { Scene } from "@babylonjs/core/scene.js"
import { treeGeometry } from "../client/src/island/foliage.js"
import { growTrees } from "../client/src/island/forest.js"
import { fruitTree, species, treeBlocksCamera, woodland } from "../client/src/island/trees.js"
import { trees } from "../shared/terrain.js"

test("each collision trunk has one matching tree and all species grow on the island", () => {
  assert.deepEqual(
    woodland.map(({ x, z }) => [x, z]),
    trees,
  )
  assert.equal(new Set(woodland.map((site) => site.type)).size, species.length)
  assert.ok(woodland.some((site) => site.height > 25))
  assert.ok(woodland.some((site) => Math.hypot(site.x, site.z) < 35 && fruitTree(species[site.type])))
})

test("tree meshes retain bark, leaves and the same crop across detail levels", () => {
  for (const [type, tree] of species.entries()) {
    let nearHeight = 0
    for (const detail of ["near", "light", "middle"] as const) {
      const g = treeGeometry(type, detail)
      const count = g.positions.length / 3
      assert.equal(g.uvs.length, count * 2)
      assert.equal(g.colors.length, count * 4)
      assert.equal(g.normals.length, count * 3)
      for (const attribute of [g.positions, g.normals, g.colors, g.uvs]) {
        assert.ok(attribute.every(Number.isFinite), tree.name)
      }
      assert.ok(g.indices.length > 0 && g.indices.length % 3 === 0)
      assert.ok(g.indices.every((i) => Number.isInteger(i) && i >= 0 && i < count))
      const weights = g.colors.filter((_, i) => i % 4 === 3)
      assert.ok(
        weights.some((w) => w < 0),
        tree.name,
      )
      assert.ok(
        weights.some((w) => w > 0 && w <= 1),
        tree.name,
      )
      assert.equal(weights.includes(2), fruitTree(tree) || tree.name === "palm", tree.name)
      const top = g.positions.reduce((max, n, i) => (i % 3 === 1 ? Math.max(max, n) : max), 0)
      if (detail === "near") nearHeight = top
      assert.ok(Math.abs(top - nearHeight) < 0.5, tree.name)
    }
  }
})

test("the camera clears a trunk or overhead crown but can look below the boughs", () => {
  const oak = woodland.find((t) => species[t.type].name === "oak")!
  const blocks = (dx: number, dy: number, dz: number) =>
    treeBlocksCamera(oak, oak.x - 3, oak.y + 1.45, oak.z, dx, dy, dz)
  assert.equal(blocks(6, 0, 0), true)
  assert.equal(blocks(0, 10, 0), true)
  assert.equal(blocks(0, 0, 6), false)
  assert.equal(blocks(-6, 0, 0), false)
  assert.equal(blocks(1, 0, 0), false)
})

test("returning to a grove reuses meshes and resets the camera cutaway", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const grove = growTrees(new Material("test", scene), false)
    function travel() {
      const camp = grove(0, 0)
      assert.ok(camp.length > 0 && camp.some((t) => t.near))
      assert.ok(camp.every((t) => t.tree.isVisible && t.tree.isEnabled()))
      assert.equal(new Set(camp.map((t) => t.tree)).size, camp.length)
      for (const { tree } of camp) tree.isVisible = false
      const hills = grove(350, 400)
      assert.ok(hills.some((t) => t.near))
      assert.ok(hills.every((t) => t.tree.isVisible && t.tree.isEnabled()))
    }
    travel()
    travel()
    const size = scene.meshes.length
    travel()
    assert.equal(scene.meshes.length, size)
  } finally {
    engine.dispose()
  }
})
