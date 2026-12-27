import assert from "node:assert/strict"
import { test } from "node:test"
import { Geometry } from "../client/src/rendering/geometry.js"
import { auditDistrictModel } from "../scripts/assets/districts.js"

function triangle() {
  const g = new Geometry()
  g.point(0, 0, 0, 0)
  g.point(1, 0, 0, 0)
  g.point(0, 0, 1, 0)
  g.indices.push(0, 1, 2)
  return g
}

test("district models require valid close geometry even for culled sites", () => {
  assert.throws(() => auditDistrictModel("Smokey Mountain", "Loose scraps", () => [], 2), /near is empty/)
  const mesh = triangle()
  mesh.indices[2] = 3
  assert.throws(() => auditDistrictModel("Pantalan", "house", () => [mesh]), /near has invalid index/)
  mesh.indices[2] = 2
  mesh.normals[0] = NaN
  assert.throws(() => auditDistrictModel("BGC", "tower", () => [mesh]), /non-finite geometry/)
})

test("only declared tiers can be missing, regardless of the display name", () => {
  const nearOnly = (detail: number) => (detail === 2 ? [triangle()] : [])
  assert.throws(() => auditDistrictModel("Baguio", "Museum", nearOnly), /middle is empty/)
  assert.throws(() => auditDistrictModel("Baguio", "Street -5 6", nearOnly), /middle is empty/)
  assert.throws(() => auditDistrictModel("Smokey Mountain", "Landfill", nearOnly, 1), /middle is empty/)
  assert.throws(() => auditDistrictModel("BGC", "tower", (d) => (d ? [triangle()] : [])), /far is empty/)
  assert.throws(() => auditDistrictModel("Baguio", "Fence", () => [triangle()], 1), /below its minimum/)
  assert.deepEqual(auditDistrictModel("Baguio", "Renamed stand", nearOnly, 2), { near: 1, middle: 0, far: 0 })
  assert.deepEqual(
    auditDistrictModel("Baguio", "Renamed bed", (d) => (d ? [triangle()] : []), 1),
    {
      near: 1,
      middle: 1,
      far: 0,
    },
  )
  const dense = auditDistrictModel("BGC dense", "bench", (detail) => {
    assert.notEqual(detail, 0)
    return [triangle()]
  })
  assert.deepEqual(dense, { near: 1, middle: 1, far: 0 })
})

test("district budgets include labels and reject increasing detail at distance", () => {
  const g = triangle()
  assert.throws(
    () => auditDistrictModel("Smokey Mountain", "sign", (d) => (d === 1 ? [g, g] : [g])),
    /middle increases from 1 to 2/,
  )
  assert.throws(
    () => auditDistrictModel("BGC", "tower", () => Array(1_501).fill(g)),
    /far has 1501 triangles/,
  )
})
