import assert from "node:assert/strict"
import { test } from "node:test"
import { Geometry } from "../client/src/rendering/geometry.js"
import { metroDestinations, metroAddress } from "../client/src/ui/map/bgc-map.js"
import { metroBlocks } from "../client/src/world/districts/bgc/district.js"
import { displayGlass } from "../client/src/rendering/materials/fenestration.js"
import { waterSites } from "../client/src/world/water/catalog.js"
import { surfaceHeight } from "../client/src/world/water/waves.js"
import { auditDistrictModel } from "../scripts/assets/districts.js"
import { feet } from "../server/movement.js"
import { Simulation } from "../server/simulation.js"
import { Player, WorldState } from "../server/state.js"
import { afloat, FLOAT_DEPTH, waterLevel } from "../shared/baguio/water.js"
import { buildingsBGC } from "../shared/bgc/blocks.js"
import { condominium as b, grandPool as pool, grandStair, terraceRails } from "../shared/bgc/condo.js"
import { footing } from "../shared/surfaces.js"
import { canResume, canStep } from "../shared/world.js"

const deck = b.y + b.podium

test("the Bonifacio Grand pin leads through the lobby and up the pool stairs in both directions", () => {
  const entry = metroDestinations.get("Bonifacio Grand pool")!
  const world = new WorldState()
  const sim = new Simulation(world.players, () => {}, undefined, world)
  const p = new Player({
    ...entry,
    name: "guest",
    yaw: 0,
    pitch: 0,
    jump: 0,
    lift: 0,
    stance: "stand",
    climbing: false,
    weapon: 0,
    aiming: false,
    sprint: false,
  })
  world.players.set("guest", p)
  function walk(axis: "x" | "z", goal: number) {
    const direction = Math.sign(goal - p[axis])
    for (let i = 0; i < 300 && direction * (goal - p[axis]) > 0.1; i++) {
      sim.input("guest", { action: "move", x: 0, z: 0, [axis]: direction })
      sim.step(50)
      assert.equal(p.jump, 0, "unexpected fall at " + [p.x, p.z, feet(p)])
    }
    assert.ok(Math.abs(p[axis] - goal) < 0.4, "stuck at " + [p.x, p.z, feet(p)] + " targeting " + goal)
  }
  walk("z", b.z + grandStair.to + 2)
  assert.equal(feet(p), deck)
  walk("x", pool.x)
  walk("z", pool.z)
  assert.equal(feet(p), pool.bed)
  assert.equal(afloat(p.x, p.z, feet(p)), pool.level - FLOAT_DEPTH)
  assert.equal(metroAddress(p.x, p.z, p.lift)?.detail, "Pool terrace")
  assert.ok(canResume(p))
  walk("z", b.z + grandStair.to + 2)
  walk("x", b.x)
  walk("z", entry.z)
  assert.equal(feet(p), b.y)
})

test("the lap pool shares its animated waterline, six submerged steps and guardrails with collision", () => {
  assert.equal(waterSites.find((s) => s.id === "grandPool")!.pools[0], pool)
  assert.notEqual(surfaceHeight(pool.x, pool.z, pool.bed, 0), surfaceHeight(pool.x, pool.z, pool.bed, 1))
  for (const [dx, dz] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ]) {
    const edge = dx ? pool.rx : pool.rz
    let height = pool.bed
    const levels = new Set([height])
    for (let i = 1; i <= (edge + 0.8) * 10; i++) {
      const x = pool.x + (dx * i) / 10,
        z = pool.z + (dz * i) / 10
      assert.equal(waterLevel(x, z), i / 10 <= edge ? pool.level : 0)
      assert.ok(canStep(x, z, height))
      const next = footing(x, z, undefined, height)
      assert.ok(next >= height && next - height < 0.39)
      levels.add(next)
      height = next
    }
    assert.equal(height, deck)
    assert.equal(levels.size, 7)
  }
  for (const [x, z] of terraceRails) assert.equal(canStep(b.x + x, b.z + z, deck), false)
})

test("every BGC block retains room coordinates at all three tiers and a real display at street level", () => {
  for (const building of buildingsBGC) {
    const model = metroBlocks.find((m) => m.name === building.name)!
    auditDistrictModel("BGC", building.name, (detail) => {
      const g = new Geometry()
      model.build(g, detail)
      const faces = new Set<string>()
      let display = 0
      for (let i = 0; i < g.colors.length / 4; i++) {
        const finish = g.colors[i * 4 + 3]
        if (finish >= 60) faces.add([Math.round(g.normals[3 * i]), Math.round(g.normals[3 * i + 2])].join())
        if (finish === displayGlass && g.positions[3 * i + 1] < 6.7) display++
      }
      assert.equal(faces.size, 4, building.name)
      if (detail === 2) assert.ok(display >= 16, building.name)
      return [g]
    })
  }
})
