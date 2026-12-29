import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { DriftMesh, riverPatches } from "../client/src/world/districts/smokey-mountain/flotsam.js"
import { terrainGeometry } from "../client/src/world/terrain/grid.js"
import { auditDistrictModel } from "../scripts/assets/districts.js"
import { feet } from "../server/movement.js"
import { Simulation } from "../server/simulation.js"
import { Player, WorldState } from "../server/state.js"
import { FORDS, riverX } from "../shared/geography.js"
import { riverLinks } from "../shared/metro/crossings.js"
import { lotDistance, worldPoint } from "../shared/plots.js"
import { mats, riverCells, riverPollution, unpackDrift } from "../shared/smokey/river.js"
import { footing } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { canResume, canStep } from "../shared/world.js"

function swimmer(x: number, z: number) {
  return new Player({
    x,
    z,
    name: "swimmer",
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
}

test("silty runoff follows the Smokey bend and clears the approaches, bridges and fords", () => {
  for (const z of [...FORDS, ...riverLinks.map((s) => s.z), 245, 860]) {
    assert.equal(riverPollution(riverX(z), z), 0)
    assert.ok(mats.every((m) => Math.abs(z - m.z) > 30))
  }
  for (let z = 351; z < 726; z += 1) {
    const x = riverX(z)
    assert.equal(riverPollution(x, z), 1)
    assert.equal(riverPollution(x + 220, z), 0)
    assert.ok(footing(x, z) < -1.5, "centre channel obstructed at " + z)
  }
  const water = terrainGeometry({ x: 200, z: 520, size: 40, stitch: 0 }, 28).water
  assert.ok(water.colors.some((v, i) => i % 4 === 2 && v === -1))
  assert.ok(mats.length > 40 && riverCells.reduce((n, cell) => n + cell.pieces.length, 0) > 5000)
})

test("a swimmer can board, cross and leave each mid-channel raft without jumping", () => {
  for (const mat of mats.filter((m) => !m.bank)) {
    const start = worldPoint(mat, -mat.width / 2 - 3.3, 0)
    const p = swimmer(start.x, start.z)
    const sim = new Simulation(new Map([["guest", p]]), () => {})
    let dry = false
    for (let tick = 0; tick < 160; tick++) {
      sim.input("guest", { action: "move", x: mat.cos, z: mat.sin })
      sim.step(50)
      if (lotDistance(mat, p.x, p.z) < -0.4) {
        assert.ok(canResume(p) && canStep(p.x, p.z, feet(p)))
        assert.ok(Math.abs(feet(p) - mat.y) < 1e-5)
        dry = true
      }
      if (dry && lotDistance(mat, p.x, p.z) > 2.8 && feet(p) < -1.12) break
    }
    assert.ok(dry && feet(p) < -1.12, "could not traverse raft " + mat.seed)
  }
})

test("a swimmer displaces rigid items for all viewers and dormant state expires", () => {
  const cell = riverCells.find((c) => c.z > 460 && Math.abs(c.x - riverX(c.z)) < 11)!
  const piece = cell.pieces.find((a) => Math.abs(a.x - riverX(a.z)) < 4)!
  assert.ok(piece && elevation(piece.x, piece.z) < -1.5)
  const world = new WorldState()
  const p = swimmer(piece.x - 2.6, piece.z)
  world.players.set("guest", p)
  const sim = new Simulation(world.players, () => {}, undefined, world)
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const mesh = new Mesh("viewer", scene)
    const patch = new DriftMesh(cell, 2)
    const animate = patch.animate(mesh)
    const span = patch.spans.find((s) => s.item === piece)!
    let displaced = 0
    for (let tick = 0; tick < 75; tick++) {
      sim.input("guest", { action: "move", x: 1, z: 0 })
      sim.step(50)
      animate(tick / 20, world.drift)
      const packed = world.drift.get(piece.key)
      if (packed === undefined) continue
      const { x, z } = unpackDrift(packed)
      assert.ok(Math.hypot(x, z) <= 2.4)
      displaced = Math.max(displaced, Math.hypot(span.x, span.z))
      const points = mesh.getVerticesData("position")!
      for (const j of [span.first, span.end - 3])
        assert.ok(Math.abs(points[j] - patch.g.positions[j] - span.x) < 1e-5)
    }
    assert.ok(displaced > 0.72)
    assert.ok(p.x > piece.x + 4)
    world.players.clear()
    for (let i = 0; i < 200; i++) sim.step(50)
    assert.equal(world.drift.size, 0)
  } finally {
    engine.dispose()
  }
})

test("river patches have finite geometry inside all three Smokey budgets", () => {
  for (const site of riverPatches) {
    auditDistrictModel("Smokey Mountain", site.name, (d) => [site.model(d).g])
  }
})
