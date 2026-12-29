import assert from "node:assert/strict"
import { test } from "node:test"
import { Constants } from "@babylonjs/core/Engines/constants.js"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { createHorizon } from "../client/src/world/atmosphere/horizon.js"
import { cloudHeight, cloudPixels, cloudWidth } from "../client/src/world/atmosphere/clouds.js"

test("the sky uploads one repeatable pixel texture for all four cloud layers", (t) => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const upload = t.mock.method(engine, "createRawTexture")
    const sky = createHorizon(scene)
    const [clouds] = sky.getActiveTextures()
    assert.equal(clouds.getSize().width, cloudWidth)
    assert.equal(clouds.getSize().height, cloudHeight)
    assert.equal(clouds.wrapU, Constants.TEXTURE_WRAP_ADDRESSMODE)
    assert.equal(clouds.wrapV, Constants.TEXTURE_WRAP_ADDRESSMODE)
    assert.equal(clouds.samplingMode, Constants.TEXTURE_NEAREST_NEAREST_MIPLINEAR)
    assert.ok(clouds.getInternalTexture()?.generateMipMaps)
    assert.equal(upload.mock.callCount(), 1)
    const pixels = upload.mock.calls[0].arguments[0]
    assert.ok(pixels instanceof Uint8Array)
    assert.equal(pixels.length, cloudWidth * cloudHeight * 4)
    assert.deepEqual(pixels, cloudPixels())

    // Leave clear sky between layers, including across the horizon seam.
    const coverage = [0, 0, 0, 0]
    for (let i = 0; i < pixels.length; i++) if (pixels[i]) coverage[i % 4]++
    for (const count of coverage) assert.ok(count > 0 && count < cloudWidth * cloudHeight / 2)
    for (const y of [0, cloudHeight - 1])
      for (let x = 0; x < cloudWidth; x++) assert.equal(pixels[(y * cloudWidth + x) * 4], 0)
  } finally {
    engine.dispose()
  }
})
