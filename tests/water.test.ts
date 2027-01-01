import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { auditWater, auditWaterSite } from "../scripts/assets/water.js"
import { createCars } from "../client/src/vehicles/cars.js"
import { openSea, seaHorizon, waterSites } from "../client/src/world/water/catalog.js"
import { createOcean, waterMaterial } from "../client/src/world/water/ocean.js"
import { WaterContacts, splashLife, splashSlots } from "../client/src/world/water/splashes.js"
import { surfaceHeight } from "../client/src/world/water/waves.js"
import { climbPose, climbStep } from "../server/climbing.js"
import { advanceMissile } from "../server/combat.js"
import { ARROW_SPEED } from "../shared/actions.js"
import { basins, dyePools, raisedPools, steppingStones, upperBowls } from "../shared/basins.js"
import { afloat, FLOAT_DEPTH, lake, waterLevel } from "../shared/baguio/water.js"
import { climbTarget, holdDistance } from "../shared/climbing.js"
import type { Auto } from "../shared/driving.js"
import { LAND_RADIUS, SEA_EAST } from "../shared/geography.js"
import { linkCenter, riverLinks } from "../shared/metro/crossings.js"
import { canalZ, floodway, streetHeight } from "../shared/metro/estero.js"
import { footing } from "../shared/surfaces.js"
import { elevation, POND, riverX } from "../shared/terrain.js"
import { falls } from "../shared/province/water.js"
import { canResume, canStep } from "../shared/world.js"

test("the sea meets the coast and reaches past the haze at every map edge on four quads", () => {
  const sea = openSea()
  assert.equal(sea.indices.length, 4 * 6)
  for (let i = 0; i < 12; i += 3) {
    const [x, y, z] = sea.positions.slice(i, i + 3)
    const [outerX, outerY, outerZ] = sea.positions.slice(i + 12, i + 15)
    assert.equal(x, x > 0 ? SEA_EAST : -LAND_RADIUS)
    assert.equal(Math.abs(z), LAND_RADIUS)
    assert.equal(y, 0)
    assert.equal(outerY, y)
    assert.ok((outerX - x) * Math.sign(x) >= seaHorizon)
    assert.ok((outerZ - z) * Math.sign(z) >= seaHorizon)
  }
})

test("water budgets cover every level, the reflection, coastal grid and both spray profiles", () => {
  const result = auditWater()
  const tidalTiles = 8 + 4 + falls.length
  assert.equal(result.sites, waterSites.length + tidalTiles + 1)
  assert.equal(
    result.meshes,
    waterSites.reduce((n, s) => n + (s.jets.length ? 6 : 3), 2 + 2 * (tidalTiles + 1)),
  )
})

test("water checks catch dry pools, missing streams, escaped jets and excessive geometry", () => {
  const fountain = waterSites.find((s) => s.id === "plaza")!
  const p = fountain.pools[0]
  assert.throws(() => auditWaterSite({ ...fountain, pools: [] }), /needs a pool/)
  assert.throws(
    () => auditWaterSite({ ...fountain, pools: [{ ...p, bed: p.level }] }),
    /positive area and depth/,
  )
  assert.throws(() => auditWaterSite({ ...fountain, pools: [{ ...p, level: p.level + 0.01 }] }), /waterline/)
  assert.throws(() => auditWaterSite({ ...fountain, jets: [] }), /jet policy/)
  assert.throws(
    () =>
      auditWaterSite({
        ...fountain,
        jets: [{ ...fountain.jets[0], to: [p.x + p.rx + 1, p.level, p.z] }],
      }),
    /escaped its pool/,
  )
  assert.throws(
    () => auditWaterSite({ ...fountain, jets: [...fountain.jets, ...fountain.jets] }),
    /triangles/,
  )
})

test("the stone basins have a submerged floor and a walkable exit across the rim", () => {
  for (const [name, pool] of Object.entries(basins)) {
    const { z, level, rx } = pool
    // The Balete's east root crosses the spring at 60% of its radius.
    const x = pool.x + rx * (name === "spring" ? 0.7 : 0.6)
    const feet = footing(x, z)
    assert.equal(waterLevel(x, z), level, name)
    if (name === "amihan" || name === "habagat") {
      assert.ok(level - feet > FLOAT_DEPTH, name)
      assert.equal(afloat(x, z, feet), level - FLOAT_DEPTH, name)
      for (let u = x; u <= pool.x + rx; u += 0.2) {
        assert.ok(canStep(u + 0.2, z, footing(u, z)), name)
        assert.ok(footing(u + 0.2, z) - footing(u, z) < 0.39, name)
      }
      assert.equal(waterLevel(pool.x + rx + 0.001, z), 0, name)
      assert.notEqual(surfaceHeight(x, z, feet, 0), surfaceHeight(x, z, feet, 1), name)
      continue
    }
    assert.ok(feet < level && level - feet < FLOAT_DEPTH, name)
    assert.equal(afloat(x, z, feet), feet, name)
    assert.ok(canResume({ x, z }) && canStep(x + 0.1, z, feet), name)
    assert.ok(footing(pool.x + rx + 0.2, z) - feet < 0.39, name)
    assert.ok(waterLevel(pool.x + rx + 0.001, z) < level, name + " flooded its surroundings")
    assert.notEqual(surfaceHeight(x, z, feet, 0), surfaceHeight(x, z, feet, 1), name)
  }
  const contacts = new WaterContacts()
  for (const { x, z } of steppingStones) {
    assert.ok(footing(x, z) > waterLevel(x, z))
    assert.equal(contacts.impact({ x, y: waterLevel(x, z), z }), false)
  }
})

test("the Balete supports feet above its roots and keeps the water between them reachable", () => {
  const { x, z, level, rx } = basins.spring
  const contacts = new WaterContacts()
  const gap = footing(x, z + 2)
  assert.ok(gap < level && canStep(x, z + 2, gap))
  assert.ok(contacts.impact({ x, z: z + 2, y: level }))
  for (const [px, pz] of [
    [x + rx * 0.6, z],
    [x + 1.4, z + 2],
  ]) {
    const top = footing(px, pz)
    assert.ok(top > level + 0.3 && top < level + 0.8)
    assert.ok(!canStep(px, pz, gap))
    assert.ok(canStep(px, pz, top))
    assert.equal(contacts.impact({ x: px, z: pz, y: level }), false)
  }
})

test("pond, river, sea and raised lake share the same buoyancy and animated wave model", () => {
  for (const { x, z } of [POND, lake, { x: riverX(0), z: 0 }, { x: 0, z: 1999 }]) {
    const ground = elevation(x, z)
    const level = waterLevel(x, z)
    assert.equal(afloat(x, z, ground), level - FLOAT_DEPTH)
    assert.notEqual(surfaceHeight(x, z, ground, 0.5), surfaceHeight(x, z, ground, 0.7))
    assert.ok(Math.abs(surfaceHeight(x, z, ground, 0.5) - level) < 0.51)
  }
})

test("water moves and splashes under the Manila bridges, sewer roof and flood bypass", () => {
  for (const [x, z] of [
    ...riverLinks.map((link) => [linkCenter, link.z]),
    [-365, canalZ],
    [-1000, canalZ],
    [floodway.west, canalZ + 25],
    [floodway.east, floodway.z],
    [(floodway.west + floodway.east) / 2, floodway.z],
  ]) {
    const ground = elevation(x, z)
    assert.equal(afloat(x, z, ground), -FLOAT_DEPTH)
    assert.notEqual(surfaceHeight(x, z, ground, 0.5), surfaceHeight(x, z, ground, 0.7))
    const contacts = new WaterContacts()
    contacts.begin(0)
    assert.equal(contacts.impact({ x, y: 0, z }), true)
    assert.equal(contacts.impact({ x, y: streetHeight, z }), false)
    assert.equal(contacts.finish(), 1)
  }
})

test("upper fountain bowls and dye baths catch impacts at the right height without lifting people below", () => {
  for (const p of [...raisedPools, ...dyePools]) {
    const contacts = new WaterContacts()
    const x = p.x + p.rx * (p.rx > 3 ? 0.75 : 0.3),
      z = p.z
    const ground = elevation(x, z)
    assert.equal(footing(x, z, ground, p.level), p.bed)
    assert.equal(waterLevel(x, z, p.bed), p.level)
    assert.ok(canStep(x, z, p.bed))
    if (raisedPools.includes(p)) {
      assert.ok(waterLevel(x, z) < p.bed)
      assert.equal(afloat(x, z, ground), ground)
    }
    const flying = advanceMissile(
      {
        kind: "arrow",
        id: "shot",
        owner: "archer",
        charged: false,
        age: 0,
        struck: new Set(),
        origin: { x, y: p.level + 0.21, z },
        velocity: { x: 0, y: -ARROW_SPEED, z: 0 },
      },
      0.1,
      {
        players: new Map(),
        emit(event) {
          if (event.kind !== "impact") assert.fail("Missing water impact")
          assert.ok(event.at.y <= p.level && event.at.y >= p.level - 0.2)
          assert.ok(contacts.impact(event.at))
        },
        displace() {},
      },
    )
    assert.ok(!flying)
    assert.equal(contacts.finish(), 1)
    assert.ok(Math.abs(contacts.impacts[1] - p.level) < 0.03)
  }
})

test("climbing a spillway lands on the floor of the next water bowl", () => {
  for (const id of ["roses", "plaza"] as const) {
    let lower = basins[id]
    for (const bowl of upperBowls[id]) {
      const x = bowl.x,
        z = bowl.z - bowl.rz - holdDistance
      const height = footing(x, z, undefined, lower.bed)
      assert.equal(height, lower.bed)
      const target = climbTarget(x, z, height, 0)
      assert.ok(target)
      const climb = { grip: target.grip, height, pull: 0 }
      let done = false
      for (let i = 0; i < 60 && !done; i++) done = climbStep(climb, { x: 0, z: 1 }, 0.05)
      assert.ok(done)
      const at = climbPose(climb)
      assert.equal(footing(at.x, at.z, undefined, at.y), bowl.bed)
      assert.ok(at.y < waterLevel(at.x, at.z, at.y))
      lower = bowl
    }
  }
})

test("wading, landing and shots trigger bounded ripples that expire after departure", () => {
  const contacts = new WaterContacts()
  const { x, z, level } = basins.wright
  contacts.begin(0)
  contacts.touch("swimmer", x, z, level, false, 0, 3)
  assert.equal(contacts.finish(), 0)
  contacts.begin(0.1)
  contacts.touch("swimmer", x, z, level, true, 0, 3)
  assert.equal(contacts.finish(), 1)
  assert.deepEqual(contacts.wakes.slice(0, 3), [x, level, z])
  contacts.begin(0.12)
  contacts.touch("swimmer", x, z, level, true, 0, 0, true)
  assert.equal(contacts.impact({ x, y: level, z }), true)
  assert.equal(contacts.impact({ x, y: level + 1, z }), false)
  assert.equal(contacts.impact({ x: 0, y: 0, z: 0 }), false)
  assert.equal(contacts.finish(), 3)
  for (let i = 0; i < 100; i++) contacts.splash(x + i, level, z, 1)
  assert.equal(contacts.finish(), splashSlots)
  assert.equal(contacts.impacts[0], x + 100 - splashSlots)
  contacts.begin(splashLife + 1)
  assert.equal(contacts.finish(), 0)
  assert.ok(contacts.wakes.every((value) => value === 0))
  assert.ok(contacts.impacts.every((value) => value === -1))
})

test("tires spray only at visible contact, even when the server already reports a sunken car", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const cars = createCars(waterMaterial(scene))
    const contacts = new WaterContacts()
    const { x, z, level } = lake
    const car: Auto = {
      x,
      z,
      y: level + 3,
      vy: -8,
      speed: 5,
      yaw: 0,
      steer: 0,
      driver: "driver",
      paint: 0,
      airborne: true,
      submerged: false,
      braking: false,
      exiting: false,
    }
    const view = cars(x, z, new Map([["test", car]]), 0, 1).get("test")!
    const draw = (time: number) => {
      contacts.begin(time)
      contacts.vehicle("test", view, car)
      return contacts.finish()
    }
    assert.equal(draw(0), 0)
    car.y = elevation(x, z)
    car.airborne = false
    car.submerged = true
    car.driver = ""
    car.speed = 0
    assert.equal(draw(0.16), 0)
    assert.ok(contacts.wakes.every((v) => v === 0))
    view.root.position.y = level + 0.09
    view.root.rotation.set(0, 0, 0.32)
    assert.equal(draw(0.2), 2, "only the lower side is touching")
    assert.ok(contacts.impacts[0] < x)
    assert.ok(contacts.impacts[4] < x)
    assert.ok(Math.abs(contacts.impacts[1] - level) < 0.06)
    view.flying = false
    view.root.position.y = car.y
    assert.equal(draw(0.3), 2)
    assert.ok(
      contacts.wakes.every((v) => v === 0),
      "vacant car kept its wake slot",
    )
    assert.equal(draw(1.2), 0)

    car.driver = "driver"
    car.airborne = true
    car.submerged = false
    car.speed = 4
    view.root.position.y = level + 1
    view.root.rotation.set(0, 0, 0)
    assert.equal(draw(1.4), 0)
    view.root.position.y = level - 0.11
    assert.equal(draw(1.5), 4, "all four tires hit the lake before landing on the bed")
    assert.equal(draw(1.56), 4)
    assert.equal(draw(1.65), 8)
  } finally {
    engine.dispose()
  }
})

test("rendering reuses each pool inside its tier and releases local water when its district disappears", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const water = createOcean(scene, true)
    const { x, level, z } = basins.highStreet
    water.contacts.begin(0)
    water.update(x, level, z, 0, 0)
    const pad = scene.getMeshByName("water / highStreet")!
    assert.equal(pad.material, water.material)
    assert.ok(scene.getMeshByName("jets / highStreet"))
    const spray = scene.getMeshByName("surface impacts")!
    assert.ok(!spray.isEnabled())
    water.contacts.begin(0.1)
    water.contacts.splash(x, level, z, 1)
    water.update(x + 1, level, z, 0.1, 2)
    assert.equal(scene.getMeshByName("water / highStreet"), pad)
    assert.ok(spray.isEnabled())
    water.contacts.begin(1.5)
    water.update(0, 0, 0, 1.5, 0)
    assert.ok(!spray.isEnabled())
    assert.ok(pad.isDisposed())
    assert.equal(scene.getMeshByName("jets / highStreet"), null)
    assert.equal(scene.getMeshByName("water / lake")?.material, water.material)
  } finally {
    engine.dispose()
  }
})
