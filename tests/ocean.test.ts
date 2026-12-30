import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Vector4 } from "@babylonjs/core/Maths/math.vector.js"
import { Scene } from "@babylonjs/core/scene.js"
import { waterFog } from "../client/src/rendering/shaders.js"
import { createHorizon } from "../client/src/world/atmosphere/horizon.js"
import { terrainGeometry, terrainResolution } from "../client/src/world/terrain/grid.js"
import { sceneryMaterial } from "../client/src/world/terrain/material.js"
import { surveyTile } from "../client/src/world/terrain/survey.js"
import { createOcean, waterMaterial } from "../client/src/world/water/ocean.js"
import { sampleWaterFog } from "../client/src/world/water/optics.js"
import { marineSites, reefSize, streamReef } from "../client/src/world/water/reef.js"
import { createRockSurf } from "../client/src/world/water/surf.js"
import { auditReef } from "../scripts/assets/reef.js"
import { lake, waterLevel } from "../shared/baguio/water.js"
import { seaStacks } from "../shared/palawan/karst.js"
import { lagoonShelter } from "../shared/palawan/coast.js"
import { resort, tideLine } from "../shared/palawan/survey.js"
import { elevation, inland, riverX } from "../shared/terrain.js"
import { maxSwell, surfaceHeight, waveField } from "../shared/waves.js"

const lagoon = { x: resort.x, z: tideLine + 13 }
const trench = { x: resort.x, z: tideLine + 65 }

test("water reflects the sky's single cloud texture and releases it with its own scene", () => {
  const engine = new NullEngine()
  try {
    const world = new Scene(engine)
    const ocean = createOcean(world)
    const [clouds] = createHorizon(world).getActiveTextures()
    assert.ok(ocean.material.getActiveTextures().includes(clouds))
    assert.equal(world.textures.filter((t) => t.name === clouds.name).length, 1)

    const other = new Scene(engine)
    assert.equal(waterMaterial(other).getActiveTextures().length, 1, "paint audits only need the grain tile")
    const [another] = createHorizon(other).getActiveTextures()
    assert.notEqual(another, clouds)
    assert.ok(createOcean(other, true).material.getActiveTextures().includes(another))
    world.dispose()
    assert.ok(!clouds.getInternalTexture())
    assert.ok(another.getInternalTexture())
  } finally {
    engine.dispose()
  }
})

test("long rollers grow offshore and tangent slopes match the moving surface", () => {
  const { x, z } = trench
  assert.ok(elevation(x, z) < -13)
  const energy = (bottom: number, px = x, pz = z) => {
    let power = 0
    for (let i = 0; i < 1200; i++) {
      const t = i * .05
      const y = surfaceHeight(px, pz, bottom, t) - waterLevel(px, pz, bottom)
      assert.ok(Math.abs(y) <= maxSwell)
      power += y * y
    }
    return power
  }
  assert.ok(energy(-18) > 2 * energy(-4))
  assert.ok(energy(-4) > 3 * energy(-1))
  assert.ok(energy(-1) > 4 * energy(lake.level - 4, lake.x, lake.z))
  for (const time of [0, 1.14, 28.53]) {
    const { dx, y, dz } = waveField(x, z, -18, time)
    const water = (u: number, v: number) => surfaceHeight(x + u, z + v, -18, time)
    assert.equal(water(0, 0), y)
    assert.ok(Math.abs(dx - (water(.001, 0) - water(-.001, 0)) / .002) < 1e-6)
    assert.ok(Math.abs(dz - (water(0, .001) - water(0, -.001)) / .002) < 1e-6)
  }
})

test("the visible sea floor continues below the old two metre cutoff on both terrain paths", () => {
  const tile = { x: 1540, z: -1520, size: 20, stitch: 0 }
  for (const software of [true, false]) {
    const n = terrainResolution(software)
    const survey = surveyTile(tile, n)
    assert.ok(Math.max(...survey.heights) < -5)
    const { ground, water } = terrainGeometry(tile, n, { survey })
    assert.equal(ground.indices.length, 6 * n * n)
    assert.deepEqual(ground.indices, water.indices)
    assert.deepEqual(ground, terrainGeometry(tile, n).ground)
  }
})

test("the limestone rim shelters lagoon hulls and the rendered surface from offshore swell", () => {
  const x = 2113, z = -1171
  const h = elevation(x, z)
  assert.ok(h < -5 && h > -10)
  const lee = lagoonShelter(x, z)
  assert.ok(lee > 0.75)
  const { water } = terrainGeometry({ x, z, size: 20, stitch: 0 }, 28)
  assert.ok(Math.abs(water.colors[0] - lee) < 1 / 255)
  let sheltered = 0, exposed = 0
  for (let i = 0; i < 500; i++) {
    sheltered += surfaceHeight(x, z, h, i * 0.1) ** 2
    exposed += surfaceHeight(trench.x, trench.z, h, i * 0.1) ** 2
  }
  assert.ok(exposed > sheltered * 9)
})

test("the camera enters a darker medium at depth and loses visibility sooner in polluted water", () => {
  function view(x: number, z: number, y: number, daylight = 1) {
    const fog = Vector4.Zero()
    sampleWaterFog(fog, { x, y, z }, 2, daylight)
    return fog
  }
  const surface = view(trench.x, trench.z, 2)
  const shallow = view(trench.x, trench.z, -2)
  const night = view(trench.x, trench.z, -2, 0)
  assert.ok(night.x < shallow.x && night.y < shallow.y && night.z < shallow.z)
  assert.equal(night.w, shallow.w, "darkness changes the light reaching the reef, not water clarity")
  const deep = view(trench.x, trench.z, -14)
  const river = view(riverX(0), 0, -2)
  const polluted = view(riverX(535), 535, -2)
  assert.equal(surface.w, 0)
  assert.ok(shallow.w > 0 && shallow.w < river.w && river.w < polluted.w)
  assert.ok(deep.z < shallow.z * .5)
  assert.equal(view(0, 0, -1).w, 0)
  assert.ok(view(lake.x, lake.z, lake.level - 1).w > 0)
})

test("reef plants, shells and corals stay in their habitats and submerged litter follows runoff", () => {
  assert.deepEqual(auditReef(), { sites: 4, meshes: 12 })
  const patch = (x: number, z: number) => marineSites(Math.floor(x / reefSize), Math.floor(z / reefSize))
  const reef = patch(lagoon.x, lagoon.z)
  const stones = patch(riverX(0), 0)
  const dirty = patch(riverX(535), 535)
  assert.ok(reef.every((p) => p.kind !== "scrap" && p.y === elevation(p.x, p.z)))
  assert.ok(reef.some((p) => p.kind === "coral" && inland(p.x, p.z) < 0))
  assert.ok(stones.some((p) => p.kind === "pebble"))
  assert.ok(stones.every((p) => p.kind === "pebble" || p.kind === "blade"))
  assert.ok(dirty.some((p) => p.kind === "scrap"))
  assert.ok(dirty.every((p) => p.kind !== "coral"))
  assert.deepEqual(patch(0, 0), [])
})

test("seabed batches stream locally, retain a patch and release it on departure", () => {
  const engine = new NullEngine()
  try {
    const preview = new Scene(engine)
    for (const software of [true, false]) {
      const scene = new Scene(engine)
      const material = sceneryMaterial(scene)
      assert.notEqual(waterFog(scene), waterFog(preview))
      const update = streamReef(material, software)
      update(lagoon.x, lagoon.z)
      const patch = scene.getMeshByName("seabed / " + (software ? "light" : "near"))
      assert.ok(patch)
      const count = scene.meshes.length
      assert.ok(count < (software ? 18 : 37))
      update(lagoon.x + 0.15, lagoon.z)
      assert.equal(scene.meshes.length, count)
      assert.ok(!patch.isDisposed())
      update(0, 0)
      assert.ok(patch.isDisposed())
      assert.equal(scene.meshes.length, 0)
      scene.dispose()
    }
    preview.dispose()
  } finally {
    engine.dispose()
  }
})

test("sea stacks throw spray on rising crests with a bounded impact rate", () => {
  const rock = seaStacks[0]
  const hits: number[] = []
  let time = 0
  const surf = createRockSurf({
    splash(x, y, z, power) {
      assert.ok(inland(x, z) < 0 && power > 1 && y > 0)
      assert.equal(y, surfaceHeight(x, z, elevation(x, z), time))
      hits.push(time)
    },
  })
  for (; time < 3; time += 1 / 30) assert.ok(surf(0, 0, 0, time).every((v) => !v))
  assert.equal(hits.length, 0)
  for (; time < 16; time += 1 / 30) assert.ok(surf(rock.x, 1, rock.z, time)[2] > 0)
  assert.ok(hits.length > 2)
  for (let n = 1; n < hits.length; n++) assert.ok(hits[n] - hits[n - 1] >= .26)
  assert.ok(surf(rock.x, 89, rock.z, time).every((v) => !v))
})
