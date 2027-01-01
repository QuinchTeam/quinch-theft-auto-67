import assert from "node:assert/strict"
import { test } from "node:test"
import { createCanvas } from "@napi-rs/canvas"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { createBayCity } from "../client/src/world/moa/district.js"
import { mallInRange, mallSkyline } from "../client/src/world/moa/far.js"
import { imaxDome } from "../shared/moa/cinema.js"
import { globe, levelY, mallX, mallZ, plaza } from "../shared/moa/site.js"
import { glass } from "../client/src/rendering/frame.js"

test("a single opaque skyline covers both wings, the cinema dome and the globe without the lettering sheet", () => {
  const g = mallSkyline()
  const points = Array.from({ length: g.positions.length / 3 }, (_, i) => g.positions.slice(i * 3, i * 3 + 3))
  const top = (u: number, v: number) =>
    Math.max(...points.filter(([x, , z]) => Math.hypot(u - x, v - z) < 32).map(([, y]) => y))
  assert.ok(top(globe.x - mallX, 0) > plaza + 33)
  for (const end of [-1, 1]) assert.ok(top(124, end * 263) >= levelY(7))
  assert.equal(top(imaxDome.u, imaxDome.v), imaxDome.base + imaxDome.height)
  assert.ok(g.colors.every((finish, i) => i % 4 !== 3 || (finish !== glass && finish < 30)))
})

test("each approach retains a band for turns and stops loading rooms far from Bay City", () => {
  for (const software of [true, false]) {
    const reach = software ? 310 : 445
    for (const [dx, dz] of [
      [0, 1],
      [0, -1],
      [-1, 0],
      [1, 0],
      [-1, 1],
    ]) {
      const edgeX = dx < 0 ? 1669 : dx > 0 ? 2481 : mallX
      const edgeZ = mallZ + dz * 349
      const seesRooms = (d: number, active: boolean) =>
        mallInRange(edgeX + dx * d, edgeZ + dz * d, software, active)
      assert.ok(seesRooms(reach - 1, false))
      assert.equal(seesRooms(reach + 5, false), false)
      assert.ok(seesRooms(reach + 5, true))
      assert.equal(seesRooms(reach + 61, true), false)
    }
  }
})

test("the streamer hands off the whole mall at once, even on a quick reversal", (t) => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  const original = Object.getOwnPropertyDescriptor(globalThis, "document")
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "document", original)
    else Reflect.deleteProperty(globalThis, "document")
    scene.dispose()
    engine.dispose()
  })
  t.mock.method(engine, "updateTextureData", () => {})
  let clock = 0
  t.mock.method(performance, "now", () => (clock += 10))
  const city = createBayCity(scene, true)
  const skyline = scene.getMeshByName("MOA distant painted silhouette")!
  const visible = () => scene.meshes.filter((mesh) => mesh !== skyline && mesh.isEnabled())
  city.update(0, 0, 8)
  assert.ok(skyline.isEnabled())
  assert.equal(scene.meshes.length, 1)
  const samplers = city.material.options.samplers.slice()
  assert.ok(samplers.includes("signSheet"), "compile the lettering sampler on the first skyline view")
  assert.equal(
    scene.textures.some((t) => t.name === "Bay City lettering"),
    false,
  )
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { createElement: () => createCanvas(1, 1) },
  })
  const near = () => city.update(mallX, mallZ - 640, 10)
  const far = () => city.update(mallX, mallZ - 900, 10)
  near()
  assert.ok(skyline.isEnabled())
  assert.equal(visible().length, 0)
  far()
  for (let i = 0; i < 250 && skyline.isEnabled(); i++) {
    assert.equal(visible().length, 0)
    near()
  }
  assert.equal(skyline.isEnabled(), false)
  assert.deepEqual(city.material.options.samplers, samplers)
  assert.ok(city.material.getActiveTextures().some((t) => t.name === "Bay City lettering"))
  const count = visible().length
  assert.ok(count > 10)
  far()
  assert.ok(skyline.isEnabled())
  assert.equal(visible().length, 0)
  for (let i = 0; i < 250 && skyline.isEnabled(); i++) near()
  assert.equal(visible().length, count)
  assert.equal(skyline.isEnabled(), false)
  for (let i = 0; i < 250; i++) far()
  assert.equal(scene.meshes.length, 1)
  assert.ok(skyline.isEnabled())
})
