import assert from "node:assert/strict"
import test from "node:test"
import { Geometry } from "../client/src/rendering/geometry.js"
import { auditRegionModel } from "../scripts/assets/regions.js"

function triangles(count: number) {
  const mesh = new Geometry()
  mesh.point(0, 0, 0, 0x222222)
  mesh.point(0, 0, 1, 0x444444)
  mesh.point(1, 0, 0, 0x555555)
  for (let n = 0; n < count; n++) mesh.indices.push(0, 1, 2)
  return mesh
}
const site = { name: "Lot", x: 2, y: 7, z: 3, radius: 8 }

test("the regional audit compares every active tier twice, skipping hidden tiers", () => {
  for (const minDetail of [0, 1, 2] as const) {
    const calls = [0, 0, 0]
    const counts = auditRegionModel("Province", {
      ...site,
      minDetail,
      model: (d) => {
        calls[d]++
        return triangles(d + 1)
      },
    })
    assert.deepEqual(calls, [minDetail > 0 ? 0 : 2, minDetail > 1 ? 0 : 2, 2])
    assert.deepEqual(counts, { near: 3, middle: minDetail > 1 ? 0 : 2, far: minDetail > 0 ? 0 : 1 })
  }
})

test("the regional audit catches broken placement, empty silhouettes and LOD regressions", () => {
  const stable = { ...site, model: () => triangles(1) }
  assert.throws(() => auditRegionModel("Province", { ...stable, radius: NaN }), /invalid bounds/)
  assert.throws(
    () => auditRegionModel("Waterfront", { ...site, model: (d) => triangles(d) }),
    /indexed triangles/,
  )
  assert.throws(() => auditRegionModel("Province", { ...site, model: (d) => triangles(3 - d) }), /increases/)
  assert.throws(
    () => auditRegionModel("Skyline Hills", { ...site, model: () => triangles(1901) }),
    /far .*maximum/,
  )
})

test("the regional audit detects unstable vertex paint", () => {
  let colour = 0
  assert.throws(
    () =>
      auditRegionModel("Waterfront", {
        ...site,
        model: () => {
          const mesh = triangles(1)
          mesh.colors[0] = colour++
          return mesh
        },
      }),
    /changed colors/,
  )
})
