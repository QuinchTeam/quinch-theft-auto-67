import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Scene } from "@babylonjs/core/scene.js"
import { headlampPairs, lampSpan } from "../client/src/rendering/lighting.js"
import { shader } from "../client/src/rendering/shaders.js"
import { createCars } from "../client/src/vehicles/cars.js"
import { streetLights } from "../client/src/world/infrastructure/lamps.js"
import { bakeLamps, localLights } from "../client/src/world/terrain/lamps.js"
import { Car } from "../server/state.js"
import { streetItems } from "../shared/bgc/streetscape.js"
import { worldPoint } from "../shared/plots.js"

test("street lighting follows the arm over the road and packs the actual deck level", () => {
  const lights = streetLights()
  assert.equal(new Set(lights.map((p) => [p.x, p.floor + p.height, p.z].join(","))).size, lights.length)
  for (const { x, z, floor, height } of lights) {
    assert.ok(Number.isFinite(x) && Number.isFinite(z) && height > 0)
    assert.ok(floor >= -8 && floor <= 247, "deck level fits the light map")
  }
  const post = streetItems.find((p) => p.kind === "lamp")!
  const bulb = worldPoint(post, 0, -2.19)
  assert.ok(lights.some((p) => p.x === bulb.x && p.z === bulb.z && p.floor === post.y))
})

test("a moving light map keeps overlapping streets stable and clears vacated pixels", () => {
  const pixels = new Uint8Array(lampSpan * lampSpan * 4)
  const warm = { x: .5, z: .5, floor: 17.2, height: 7, color: 0xffb464 }
  const cool = { ...warm, x: 9.5, floor: 3, color: 0x67cbff }
  const sample = (x: number, z: number) => {
    const i = ((lampSpan / 2 + z) * lampSpan + lampSpan / 2 + x) * 4
    return [...pixels.subarray(i, i + 4)]
  }
  bakeLamps(pixels, [warm, cool], 0, 0)
  assert.deepEqual(sample(0, 0), [255, 180, 100, 25])
  assert.deepEqual(sample(9, 0), [103, 203, 255, 11])
  const edge = sample(0, 5)
  assert.ok(edge[0] > 0 && edge[0] < 255)
  assert.deepEqual(sample(0, 20), [0, 0, 0, 0])
  bakeLamps(pixels, [warm, cool], 65, -21)
  assert.deepEqual(sample(-65, 26), edge)
  bakeLamps(pixels, [warm, cool], lampSpan, 0)
  assert.ok(pixels.every((v) => !v))
})

test("tall lamps share the halo draw and their shafts end at the surveyed deck", (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  localLights(scene, [])
  const halos = scene.getMeshByName("lamp halos")!
  assert.equal(scene.meshes.length, 1)
  assert.equal(halos.subMeshes.length, 1)
  const positions = halos.getVerticesData("position")!
  const corners = halos.getVerticesData("normal")!
  const colors = halos.getVerticesData("color")!
  let vertex = 0
  for (const lamp of streetLights()) {
    assert.equal(corners[vertex * 3 + 2], 0, "every bulb keeps its halo")
    vertex += 4
    if (lamp.height < 5.5) continue
    for (let i = 0; i < 4; i++, vertex++) {
      const width = corners[vertex * 3 + 2]
      assert.ok(width > 0 && Math.abs(corners[vertex * 3]) === width)
      const y = positions[vertex * 3 + 1] - corners[vertex * 3 + 1] * colors[vertex * 4 + 3]
      assert.ok(Math.abs(y - (lamp.floor + (i < 2 ? lamp.height : 0))) < .001)
    }
  }
  assert.equal(halos.getTotalVertices(), vertex)
  assert.equal(halos.getTotalIndices(), vertex / 4 * 6)
})

test("the night pass reuses one local map and limits headlight beams to the nearest grounded drivers", (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const receiver = shader(scene, "receiver", "", "")
  const arrays = t.mock.method(receiver, "setArray4")
  const illuminate = localLights(scene, [receiver])
  const uploads = t.mock.method(engine, "updateRawTexture")
  const halos = scene.getMeshByName("lamp halos")!
  const beams = arrays.mock.calls.find((call) => call.arguments[0] === "beams")!.arguments[1]
  const hero = Vector3.Zero()
  const showCars = createCars(receiver)
  const fleet = new Map<string, Car>()
  for (const x of [41, 28, 12, 6, 3, 1]) {
    fleet.set(String(x), new Car({
      x, z: 0, yaw: Math.PI / 2, speed: 0, steer: 0, driver: x === 1 ? "" : String(x),
      paint: 0, braking: false, exiting: false, airborne: x === 3,
    }))
  }
  const cars = showCars(0, 0, fleet, 0, 1)
  illuminate(hero, cars, 0)
  assert.equal(uploads.mock.callCount(), 0)
  assert.equal(halos.isVisible, false)
  illuminate(hero, cars, 1)
  assert.equal(uploads.mock.callCount(), 1)
  assert.ok(halos.isVisible)
  assert.equal(beams.length, headlampPairs * 8)
  assert.deepEqual([beams[0], beams[8], beams[16]], [6, 12, 28])
  assert.ok(beams[4] > .99 && Math.abs(beams[5]) < .001)
  hero.x = 64
  illuminate(hero, new Map(), .5)
  assert.equal(uploads.mock.callCount(), 1)
  assert.ok(beams.every((v) => v === 0))
  hero.x = 65
  illuminate(hero, cars, 1)
  assert.equal(uploads.mock.callCount(), 2)
})
