import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { townMask } from "../client/src/rendering/lighting.js"
import { canopyShade } from "../client/src/world/terrain/masks.js"
import { stampTreeShadows } from "../client/src/world/vegetation/trees/shade.js"
import { woodland } from "../client/src/world/vegetation/trees/species.js"
import { buildingsBGC } from "../shared/bgc/blocks.js"
import { LAND_RADIUS } from "../shared/geography.js"
import { buildings } from "../shared/terrain.js"

test("tree stems stay rooted as the sun moves the canopy west, south and east", () => {
  const tree = woodland[0]
  for (const side of [-1, 0, 1] as const) {
    let count = 0
    stampTreeShadows((x, z, radius, strength, dx, dz) => {
      if (++count === 1) {
        assert.deepEqual([x, z], [tree.x, tree.z])
        assert.equal(Math.sign(dx), side)
        assert.ok(dz < 0)
      }
      if (count === 2) {
        assert.equal(Math.sign(x + dx / 2 - tree.x), side)
        assert.ok(z + dz / 2 < tree.z)
        assert.ok(radius > tree.radius && strength > 0)
      }
    }, side)
    assert.ok(count >= 2 * woodland.length)
  }
})

test("both shadow maps follow the surveyed roofs and preserve the road and trail masks", (t) => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const upload = t.mock.method(engine, "createRawTexture")
    t.mock.getter(engine, "needPOTTextures", () => false)
    const { shade, shadows } = canopyShade(scene)
    assert.equal(shade.getSize().width, 3072)
    assert.equal(shadows.getSize().width, shade.getSize().width / 2)
    assert.equal(shadows.getSize().height, shadows.getSize().width)
    assert.ok(shadows.getInternalTexture()?.generateMipMaps)
    assert.equal(upload.mock.calls.length, 2)
    const country = { x: 0, z: 0, radius: LAND_RADIUS }
    function sample(x: number, z: number, channel: number, map = shade, area = country) {
      const size = map.getSize().width
      const data = upload.mock.calls.find(({ arguments: args }) => args[1] === size)!.arguments[0]
      assert.ok(data instanceof Uint8Array)
      const i = Math.floor((0.5 + (x - area.x) / (2 * area.radius)) * size)
      const j = Math.floor((0.5 + (z - area.z) / (2 * area.radius)) * size)
      return data[4 * (j * size + i) + channel]
    }
    // Both buildings have clear ground to the east and west at the end
    // of the cast. Pantalan's narrow lots use the denser local map.
    const tower = buildingsBGC.find((b) => b.name === "Golden Gate")!
    const house = buildings[318]
    for (const [{ x, z }, h, area] of [
      [tower, tower.height, country],
      [house, house.eaves, townMask],
    ] as const) {
      const ch = area === country ? 0 : 2
      const read = (u: number, v: number) => [
        sample(u, v, ch, shadows, area),
        sample(u, v, ch + 1, shadows, area),
        sample(u, v, ch, shade, area),
      ]
      assert.ok(read(x, z).every((value) => value >= 210))
      for (const side of [-1, 0, 1]) {
        for (let offset = 1; offset < h; offset++)
          assert.ok(read(x + side * 0.76 * offset, z - 0.53 * offset)[side + 1] >= 210)
        const cast = read(x + side * 0.76 * h, z - 0.53 * h)
        assert.ok(cast[side + 1] >= 210)
        if (side < 0) assert.ok(cast[2] < 80)
        if (side > 0) assert.ok(cast[0] < 80)
      }
    }
    assert.equal(sample(51, -596, 1, shade, townMask), 255)
    assert.equal(sample(-3, 2, 3), 255)
  } finally {
    engine.dispose()
  }
})
