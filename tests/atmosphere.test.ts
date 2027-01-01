import assert from "node:assert/strict"
import { test } from "node:test"
import { Constants } from "@babylonjs/core/Engines/constants.js"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { createHorizon } from "../client/src/world/atmosphere/horizon.js"
import { cloudHeight, cloudPixels, cloudWidth } from "../client/src/world/atmosphere/clouds.js"
import { Meteor } from "../client/src/world/atmosphere/sky-effects.js"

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
    // A lit pixel belongs to the bank, and most highlights should resolve
    // into clusters even when a cloud straddles the longitude seam.
    let highlights = 0, isolated = 0
    for (let i = 1; i < pixels.length; i += 4) {
      assert.ok(pixels[i] <= pixels[i - 1], "brightness is premultiplied by coverage")
      if (pixels[i] <= 178) continue
      highlights++
      const x = (i >> 2) % cloudWidth
      const left = x ? i - 4 : i + 4 * (cloudWidth - 1)
      const right = x === cloudWidth - 1 ? i - 4 * (cloudWidth - 1) : i + 4
      if (Math.max(pixels[left], pixels[right], pixels[i - cloudWidth * 4], pixels[i + cloudWidth * 4]) <= 150)
        isolated++
    }
    assert.ok(highlights > 1000 && isolated < highlights * .1)
  } finally {
    engine.dispose()
  }
})

test("meteors fall along a continuous arc and stay in sync across late joins", () => {
  const active = new Meteor()
  const starts: number[] = []
  let last = 0
  for (let i = 0; i < 600 * 30; i++) {
    const seconds = i / 30
    const { head, trail } = active
    const prior = head.clone()
    active.update(seconds)
    if (head.w <= 0) continue
    assert.ok(head.w <= 1)
    assert.ok(head.y > 0 && Math.abs(Math.hypot(head.x, head.y, head.z) - 1) < 1e-6)
    assert.ok(Math.abs(Math.hypot(trail.x, trail.y, trail.z) - 1) < 1e-6)
    assert.ok(Math.abs(head.x * trail.x + head.y * trail.y + head.z * trail.z) < 1e-6)
    assert.ok(trail.w > 0 && trail.w < .3)
    if (prior.w === 0) {
      starts.push(seconds)
      last = seconds
    } else {
      assert.ok(head.y < prior.y)
      assert.ok(seconds - last < 1.5)
      assert.ok(Math.abs(head.w - prior.w) < .59, "smooth entry and exit")
    }
    const late = new Meteor()
    late.update(seconds)
    assert.deepEqual(late.head.asArray(), head.asArray())
    assert.deepEqual(late.trail.asArray(), trail.asArray())
  }
  assert.equal(starts.length, 50)
  assert.ok(starts.every((time,i) => !i || time - starts[i-1] > 2))
  assert.ok(new Set(starts.map(t => Math.floor(t % 12))).size >= 7, "irregular launch times")
})
