import assert from "node:assert/strict"
import { test } from "node:test"
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Scene } from "@babylonjs/core/scene.js"
import { light } from "../client/src/rendering/frame.js"
import { reflectLake } from "../client/src/world/districts/baguio/reflection.js"
import { streetLights } from "../client/src/world/infrastructure/lamps.js"
import { createOcean } from "../client/src/world/water/ocean.js"
import { landmarks } from "../shared/baguio/grade.js"
import { lake } from "../shared/baguio/lake.js"

test("the lake uses one reusable reflection pass only when visible from above", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const camera = new FreeCamera("view", Vector3.Zero(), scene)
    const water = createOcean(scene).material
    const other = new RenderTargetTexture("unrelated", 16, scene)
    scene.customRenderTargets.push(other)
    reflectLake(water)
    const { x, z, rz, level } = lake
    const frame = () => scene.onBeforeRenderObservable.notifyObservers(scene)
    function view(distance: number, height: number, away = false) {
      camera.position.set(x, level + height, z - rz - distance)
      camera.setTarget(new Vector3(x, level, away ? camera.position.z - 50 : z))
      camera.getViewMatrix(true)
      camera.getProjectionMatrix(true)
      frame()
    }
    const textures = scene.textures.length
    view(300, 4)
    view(10, 4, true)
    view(-20, -1)
    assert.equal(scene.textures.length, textures)
    assert.deepEqual(scene.customRenderTargets, [other])

    view(10, 4)
    // Construction yields between batches on slower machines.
    for (let i = 0; i < 600 && scene.customRenderTargets.length === 1; i++) frame()
    const target = scene.customRenderTargets[1]
    assert.ok(target)
    assert.ok(water.getActiveTextures().includes(target))
    assert.equal(target.renderList?.length, 1)
    const shore = target.renderList?.[0]
    assert.ok(shore)
    assert.equal(shore.layerMask & camera.layerMask, 0)
    assert.ok(shore.isEnabled())
    assert.ok(shore.getTotalIndices() > 0)
    assert.ok(target.getRenderWidth() * target.getRenderHeight() <= 320 * 192)
    // The four reflected light sources sit on the same posts as the deck lighting.
    const { pavilion } = landmarks
    const lanterns = streetLights().filter((p) => Math.hypot(p.x - pavilion.x, p.z - pavilion.z) < 10)
    assert.equal(lanterns.length, 4)
    const colors = shore.getVerticesData("color")!
    const positions = shore.getVerticesData("position")!
    for (const lamp of lanterns) {
      let nearest = Infinity
      for (let i = 0; i < positions.length / 3; i++) {
        if (colors[i * 4 + 3] !== light) continue
        const distance = Math.hypot(
          positions[i * 3] - lamp.x,
          positions[i * 3 + 1] - lamp.floor - lamp.height,
          positions[i * 3 + 2] - lamp.z,
        )
        nearest = Math.min(nearest, distance)
      }
      assert.ok(nearest < .5)
    }
    frame()
    assert.deepEqual(scene.customRenderTargets, [other, target])

    for (const leave of [() => view(-20, -1), () => view(10, 4, true), () => view(190, 2)]) {
      leave()
      assert.deepEqual(scene.customRenderTargets, [other])
      assert.ok(!shore.isEnabled())
      view(10, 4)
      assert.deepEqual(scene.customRenderTargets, [other, target])
      assert.ok(shore.isEnabled())
    }
    scene.dispose()
    assert.ok(shore.isDisposed())
    assert.ok(!target.getInternalTexture())
  } finally {
    engine.dispose()
  }
})
