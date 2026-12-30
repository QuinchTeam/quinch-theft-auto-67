import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Scene } from "@babylonjs/core/scene.js"
import { cameraReach, climbViewYaw } from "../client/src/camera/collision.js"
import { createVillage } from "../client/src/world/districts/pantalan/district.js"
import { houseGeometry } from "../client/src/world/buildings/pantalan/houses.js"
import { landmarks } from "../client/src/world/districts/pantalan/landmarks.js"
import { Geometry } from "../client/src/rendering/geometry.js"
import { courseNormals, courseSize } from "../client/src/rendering/materials/relief.js"
import { bayMaterial } from "../client/src/world/moa/material.js"
import { hagdan, riverWalk } from "../client/src/world/infrastructure/walkways.js"
import { directory } from "../client/src/world/props/signs/directory.js"
import { shopSigns, signColumns, signRows } from "../client/src/world/props/signs/atlas.js"
import { holdDistance } from "../shared/climbing.js"
import { places } from "../shared/places.js"
import { buildings, elevation } from "../shared/terrain.js"
import { roads } from "../shared/streets.js"
import { walks, worldPoint } from "../shared/village.js"

test("brick bevels and clay rolls follow the staggered paint and average to a flat mip", () => {
  const pixels = courseNormals()
  const half = courseSize / 2
  const at = (x: number, y: number) => (y * courseSize + x) * 4
  assert.equal(pixels.length, courseSize * courseSize * 4)
  assert.ok(pixels[at(0, 3)] < 128 && pixels[at(courseSize - 1, 3)] > 128)
  assert.equal(pixels[at(4, 3)], 128, "the broad brick face stays flat")
  assert.ok(pixels[at(4, 3) + 2] < 128, "the roof curves across the same face")
  for (let y = 0; y < half; y++) {
    for (let x = 0; x < courseSize; x++) {
      const a = at(x, y), b = at((x + half) % courseSize, y + half)
      assert.deepEqual(pixels.subarray(a, a + 4), pixels.subarray(b, b + 4))
    }
  }
  for (let channel = 0; channel < 4; channel++) {
    let sum = 0
    for (let i = channel; i < pixels.length; i += 4) sum += pixels[i] - 128
    assert.equal(sum, 0, "distant surfaces have no directional bias")
  }
})

test("the mall keeps its wall and glass shaders across a complete cluster unload", (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const { material, glazing } = bayMaterial(scene)
  const g = new Geometry()
  g.oval([0, 0, 0], [1, 1, 1], 0xffffff)
  for (const paint of [material, glazing]) {
    // The null renderer has no texture upload to complete.
    for (const texture of paint.getActiveTextures()) t.mock.method(texture, "isReady", () => true)
    const first = g.mesh("first cluster", paint)
    assert.ok(first.isReady(true))
    const program = paint.getEffect()
    assert.ok(program)
    first.dispose()
    engine.endFrame()
    const next = g.mesh("replacement cluster", paint)
    assert.ok(next.isReady(true))
    assert.equal(paint.getEffect(), program)
  }
})

test("Pantalan landmarks are built once on approach, outside the camp startup path", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const visit = createVillage(new Material("test", scene))
    const { garden } = places
    visit(0, 0)
    assert.ok(!scene.getMeshByName(garden.name))
    visit(garden.x, garden.z)
    const model = scene.getMeshByName(garden.name)
    assert.ok(model)
    visit(0, 0)
    visit(garden.x, garden.z)
    assert.ok(scene.getMeshByName(garden.name) === model)
    assert.equal(scene.meshes.filter((mesh) => mesh.name === garden.name).length, 1)
  } finally {
    engine.dispose()
  }
})

test("camera stops before houses and leaves nearby geometry visible", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const visibility = createVillage(new Material("test", scene))
    for (const [i, b] of buildings.entries()) {
      const door = walks[i][0]
      const x = door.x + 2 * b.sin,
        z = door.z - 2 * b.cos
      assert.ok(cameraReach(x, b.y + 1.5, z, -b.sin * 5, 1, b.cos * 5) < 0.4, "house " + b.id)
      if (i % 179) continue
      visibility(x, z)
      const mesh = scene.getMeshByName("pantalan " + b.id)
      assert.ok(mesh)
      const entrance = Vector3.TransformCoordinates(new Vector3(0, 0, -b.depth / 2), mesh.getWorldMatrix())
      assert.ok(Math.hypot(entrance.x - door.x, entrance.z - door.z) < 0.001)
      assert.equal(mesh.isVisible, true)
    }
    visibility(0, 0)
    assert.ok(scene.meshes.every((m) => !m.name.startsWith("pantalan ") && !m.name.startsWith("eskinita ")))
  } finally {
    engine.dispose()
  }
})

test("the camera clears an open gate but stops before the solid wall beside it", () => {
  const b = buildings.find((house) => house.fence === "wall")!
  const lookOut = (u: number) => {
    const { x, z } = worldPoint(b, u, -b.depth / 2 - 0.8)
    return cameraReach(x, elevation(x, z) + 1.35, z, b.sin * b.yard, 0, -b.cos * b.yard)
  }
  assert.equal(lookOut(0), 1)
  const reach = lookOut(2)
  assert.ok(reach > 0 && reach < 1)
})

test("looking across Abaka keeps the lens in front of the painter's easel", () => {
  const painter = buildings.find((b) => roads[b.road].name === "Abaka" && b.household === "paint")!
  const x = painter.width * 0.305 * (painter.seed % 2 ? -1 : 1)
  const start = worldPoint(painter, x, -painter.depth / 2 - 3.3)
  const reach = cameraReach(start.x, painter.y + 1.45, start.z, -painter.sin * 5.9, 0.8, painter.cos * 5.9)
  const gap = 3.3 - reach * 5.9
  assert.ok(gap > 0.78 && gap < 1.48, "wall gap " + gap)
})

test("the climbing camera can look along either side of a tight alley and clear the roof", () => {
  // This pair of houses leaves barely a metre between the two side walls.
  const b = buildings.find((b) => roads[b.road].name === "Liga" && b.household === "drums" && b.x < -160)!
  const { x, z } = worldPoint(b, b.width / 2 + holdDistance, 0)
  const y = b.y + 3.45
  const yaw = Math.atan2(-b.cos, -b.sin)
  const reach = (angle: number) => cameraReach(x, y, z, -3 * Math.sin(angle), 0.9, -3 * Math.cos(angle))
  assert.ok(reach(yaw) < 0.25)
  for (const angle of [yaw - Math.PI / 2, yaw + Math.PI / 2]) {
    const view = climbViewYaw(x, y, z, yaw, angle)
    assert.equal(view, angle)
    assert.equal(reach(view), 1)
  }
  const top = b.y + b.eaves + b.rise + 1.45
  assert.equal(climbViewYaw(x, top, z, yaw, yaw + Math.PI / 2), yaw)
  assert.equal(cameraReach(x, top, z, -5 * b.cos, 0, -5 * b.sin), 1)
  assert.ok(cameraReach(x, top, z, -5 * b.cos, -8, -5 * b.sin) < 1)
})

function checkGeometry(g: Geometry) {
  const n = g.positions.length / 3
  assert.ok(n > 0 && g.positions.every(Number.isFinite))
  assert.equal(g.normals.length, n * 3)
  assert.ok(g.normals.every(Number.isFinite))
  assert.equal(g.colors.length, n * 4)
  assert.ok(g.colors.every(Number.isFinite))
  assert.ok(g.indices.length > 0 && g.indices.length % 3 === 0)
  assert.ok(g.indices.every((i) => i >= 0 && i < n))
}

test("street shops match the directory and each gets its own legible sign slot", () => {
  const shops = buildings.filter((b) => b.kind === "store")
  const merchants = Object.values(directory).flat()
  assert.equal(merchants.length, shops.length)
  assert.equal(new Set(merchants.map((m) => m[1].toUpperCase())).size, merchants.length)
  assert.equal(new Set(shopSigns.values()).size, shops.length)
  for (const b of shops) {
    const board = shopSigns.get(b.id)
    assert.ok(
      board !== undefined && board >= 0 && board < Math.min(256, signRows * signColumns),
      b.household + " on " + roads[b.road].name,
    )
  }
})

test("landmarks, stairways and river spans produce complete geometry", () => {
  for (const build of [...Object.values(landmarks), hagdan, riverWalk]) {
    const g = new Geometry()
    build(g)
    checkGeometry(g)
  }
})

test("house geometry stays finite across all storeys, building types and detail levels", () => {
  const examples = new Map<string, (typeof buildings)[number]>()
  for (const b of buildings)
    examples.set(
      [roads[b.road].area, b.household, b.form, b.storeys, b.fence, b.river, b.stilt, b.veranda].join("-"),
      b,
    )
  for (const b of examples.values())
    for (const [detail, distant] of [
      [false, true],
      [false, false],
      [true, false],
    ]) {
      const g = houseGeometry(b, detail, distant)
      checkGeometry(g)
      assert.ok(g.positions.some((p, i) => i % 3 === 1 && p >= b.eaves + b.rise - 1e-5))
    }
})
