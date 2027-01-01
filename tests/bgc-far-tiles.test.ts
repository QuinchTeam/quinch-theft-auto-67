import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer.js"
import { Scene } from "@babylonjs/core/scene.js"
import { Geometry } from "../client/src/rendering/geometry.js"
import { createBGC, metroBlocks } from "../client/src/world/districts/bgc/district.js"

test("BGC far silhouettes stream by tile and retain baked world placement", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    let ready = false
    const update = createBGC(new Material("BGC test", scene), false, () => ready)
    const tiles = scene.meshes.filter((mesh) => mesh.name.startsWith("Bonifacio far tile "))
    const standalone = metroBlocks.filter((building) => !building.dense)
    assert.ok(tiles.length > 0 && tiles.length < standalone.length)
    assert.ok(tiles.every((mesh) => !mesh.isEnabled()))

    update(-4000, -4000, 20)
    assert.equal(tiles.filter((mesh) => mesh.isEnabled()).length, 0)

    const building = standalone.find((model) => Math.abs(Math.sin(model.angle)) > 0.99)!
    const here = () => update(building.x, building.z, building.y + 2)
    here()
    const active = tiles.filter((mesh) => mesh.isEnabled())
    assert.ok(active.length > 0 && active.length < standalone.length)
    const tile = active.find(
      (mesh) => Math.abs(mesh.position.x - building.x) < 100 && Math.abs(mesh.position.z - building.z) < 100,
    )!
    const positions = tile.getVerticesData(VertexBuffer.PositionKind)!
    const world = tile.getWorldMatrix()
    const part = new Geometry()
    building.build(part, 0)
    const rotation = Matrix.RotationY(-building.angle)
    const expected = Vector3.TransformCoordinates(Vector3.FromArray(part.positions), rotation)
    expected.addInPlaceFromFloats(building.x, building.y, building.z)
    let offset = -1
    for (let i = 0; i < positions.length; i += 3) {
      const point = Vector3.TransformCoordinates(Vector3.FromArray(positions, i), world)
      if (Vector3.Distance(point, expected) < 0.001) {
        offset = i / 3
        break
      }
    }
    assert.ok(offset >= 0, "the baked corner keeps its original rotation and position")
    const visible = () => tile.isEnabled() && tile.getIndices()!.includes(offset + part.indices[0])
    assert.ok(visible(), "a pending replacement keeps the old silhouette visible")
    ready = true
    for (let i = 0; i < 16 && visible(); i++) here()
    assert.ok(!visible(), "loading a closer block removes precisely its far indices")
    assert.ok(scene.meshes.some((mesh) => mesh.name === "Bonifacio / " + building.name))
    update(building.x - 1100, building.z, building.y + 2)
    assert.ok(visible(), "backing away restores that silhouette")

    update(-4000, -4000, 20)
    assert.ok(
      tiles.every((mesh) => !mesh.isEnabled()),
      "leaving the district culls every far tile",
    )
  } finally {
    engine.dispose()
  }
})
