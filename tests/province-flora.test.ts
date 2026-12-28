import assert from "node:assert/strict"
import { test } from "node:test"
import { groves } from "../client/src/world/districts/province/groves.js"
import { groveGeometry, provinceFlora } from "../client/src/world/districts/province/flora.js"
import { blossom, foliage } from "../client/src/rendering/frame.js"
import { checkMesh } from "../scripts/assets/mesh.js"
import { fieldAt } from "../shared/province/crops.js"
import { ruralRoad } from "../shared/province/roads.js"
import { farmClearance } from "../shared/province/villages.js"
import { watercourse } from "../shared/province/water.js"
import { elevation, nearby, siteClearance } from "../shared/terrain.js"

const patches = groves()
const plants = patches.flat()

test("Province planting follows the actual roadside, farm and forest clearings", () => {
  assert.equal(provinceFlora.length, patches.length)
  assert.ok(plants.filter((t) => ruralRoad(t.x, t.z).gap < 21).length > 110)
  assert.ok(plants.filter((t) => farmClearance(t.x, t.z) < 20).length > 53)
  for (const { x, z, y } of plants) {
    assert.equal(y, elevation(x, z))
    assert.ok(siteClearance(x, z) > 1.5)
    assert.ok(ruralRoad(x, z).gap > 7)
    assert.equal(fieldAt(x, z), undefined)
    assert.ok((watercourse(x, z)?.edge ?? Infinity) > 9)
    const area = nearby(x, z)
    for (const [u, v] of area.trees) assert.ok(Math.hypot(x - u, z - v) > 1)
    for (const b of area.boulders) assert.ok(Math.hypot(x - b.x, z - b.z) > b.radius + 0.85)
  }
})

test("Tropical clumps retain their painted leaf and flower channels across the detail tiers", () => {
  for (const kind of ["bamboo", "banana", "fern", "orchid", "heliconia"]) {
    const plant = plants.find((p) => p.kind === kind)
    assert.ok(plant)
    let previous = 2500
    for (const d of [2, 1, 0] as const) {
      const build = () => groveGeometry([plant], plant, d)
      previous = checkMesh(kind + " tier " + d, build, previous - 1, "projection")
      const { colors } = build()
      const finishes = new Set<number>()
      for (let j = 3; j < colors.length; j += 4) finishes.add(Math.round(colors[j]))
      assert.ok(finishes.has(foliage))
      if (d && kind !== "bamboo" && kind !== "fern") assert.ok(finishes.has(blossom))
    }
  }
})

test("The heaviest roadside clusters stream inside conservative spatial and geometry limits", () => {
  let largest = 0
  for (const [i, site] of provinceFlora.entries()) {
    assert.equal(site.minDetail, 1)
    assert.ok(patches[i].length <= 7)
    const g = site.model(2)
    const tris = g.indices.length / 3
    largest = Math.max(largest, tris)
    assert.ok(tris <= 14000, site.name + " has " + tris + " triangles")
    for (let j = 0; j < g.positions.length; j += 3) {
      const r = Math.hypot(g.positions[j], g.positions[j + 1], g.positions[j + 2])
      if (!(r < site.radius)) assert.fail(site.name + " geometry escaped stream radius")
    }
  }
  assert.ok(largest > 3500)
})
