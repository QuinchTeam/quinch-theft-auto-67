import assert from "node:assert/strict"
import { test, type TestContext } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Scene } from "@babylonjs/core/scene.js"
import { createBosses } from "../client/src/bosses/index.js"
import { warning } from "../client/src/bosses/telegraphs.js"
import { pixelGrain } from "../client/src/rendering/pixels.js"
import { Boss, Hazard, WorldState } from "../server/state.js"
import { bossKinds, bossSpecs, type BossKind, type BossMove } from "../shared/bosses.js"
import { SNIPER_RANGE } from "../shared/runes.js"

function setup(t: TestContext, kind: BossKind, software = false) {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const world = new WorldState()
  const spec = bossSpecs[kind]
  const boss = new Boss({ kind, x: spec.x, y: spec.y, z: spec.z, health: spec.maxHealth })
  world.bosses.set(kind, boss)
  const view = new Vector3(boss.x, boss.y, boss.z + 13)
  const render = createBosses(scene, software)
  let time = 10
  function update(dt = 1 / 60) {
    render.update(world, view, (time += dt), dt)
  }
  function cast(move: BossMove, radius: number, distance: number, progress: number) {
    Object.assign(boss, {
      move,
      radius,
      tx: boss.x,
      ty: spec.y,
      tz: boss.z + distance,
      windup: 0.5,
      progress,
    })
    update()
  }
  const mesh = (name: string) => {
    const found = scene.getMeshByName(name)
    assert.ok(found, name)
    return found
  }
  return { scene, world, boss, view, render, update, cast, mesh }
}

test("distant bosses and their effects allocate nothing, returning releases the rig and keeps shared paint", (t) => {
  const { world, scene, view, render, update, boss } = setup(t, "ogre")
  const distant = new Vector3(9999, 0, 9999)
  render.update(world, distant, 1, 1 / 60)
  render.play({ boss: "ogre", kind: "rage", at: boss, radius: 3.3 })
  assert.equal(scene.meshes.length + scene.materials.length + scene.textures.length, 0)
  update()
  const grain = pixelGrain(scene)
  const count = scene.meshes.length
  assert.ok(count > 10)
  for (let i = 0; i < 2; i++) {
    view.x += 500
    update()
    assert.equal(scene.meshes.length + scene.transformNodes.length + scene.materials.length, 0)
    view.x -= 500
    update()
    assert.equal(scene.meshes.length, count)
    assert.equal(pixelGrain(scene), grain)
  }
  render.dispose()
  assert.equal(scene.meshes.length, 0)
  assert.equal(scene.materials.length, 0)
  assert.ok(grain.getInternalTexture())
})

test("the sniper reveals distant bosses and minions only while scoped in both render modes", (t) => {
  for (const software of [false, true]) {
    const { scene, world, boss, view, render } = setup(t, "phoenix", software)
    // The near side of the boss can be hit before its center is in range.
    view.z = boss.z + SNIPER_RANGE + 2
    world.hazards.set("bird", new Hazard({
      kind: "minion", boss: "phoenix", x: boss.x, y: boss.y, z: boss.z + 3,
    }))
    render.update(world, view, 1, 1 / 60)
    assert.equal(scene.meshes.length, 0)
    render.update(world, view, 2, 1 / 60, true)
    assert.ok(scene.getMeshByName("solar mantle"))
    assert.ok(scene.getMeshByName("sunbird wing"))
    render.play({ boss: "phoenix", kind: "hit", at: boss, radius: 3.7 })
    render.update(world, view, 3, 1 / 60, false)
    assert.equal(scene.meshes.length + scene.transformNodes.length + scene.materials.length, 0)
  }
})

for (const kind of bossKinds) {
  test(kind + " has a large articulated silhouette with finite paint, joints and bounded geometry", (t) => {
    const { scene, boss, update } = setup(t, kind)
    update()
    let min = Infinity,
      max = -Infinity,
      triangles = 0
    for (const mesh of scene.meshes) {
      mesh.computeWorldMatrix(true)
      const bounds = mesh.getBoundingInfo().boundingBox
      if (mesh.isVisible && mesh.name !== "boss shadow") {
        min = Math.min(min, bounds.minimumWorld.y - boss.y)
        max = Math.max(max, bounds.maximumWorld.y - boss.y)
      }
      triangles += mesh.getTotalIndices() / 3
      assert.ok(!mesh.isPickable)
      for (const channel of ["position", "normal", "color"]) {
        const values = mesh.getVerticesData(channel)
        assert.ok(values && values.every(Number.isFinite), mesh.name + " " + channel)
      }
      assert.ok(mesh.getIndices()?.every((i) => i >= 0 && i < mesh.getTotalVertices()))
    }
    assert.ok(max - min > bossSpecs[kind].height * 0.84)
    assert.ok(triangles < 20000 && scene.meshes.length < 22)
    const pose = scene.meshes.map((m) => m.rotation.clone())
    boss.move = "chase"
    boss.z += 0.21
    update(0.08)
    assert.ok(scene.meshes.some((m, i) => m.isVisible && !pose[i].equals(m.rotation)))
    boss.move = "dead"
    boss.respawnAt = Date.now() + 1000
    update()
    assert.equal(scene.meshes.length, 0)
  })
}

test("the ogre raises both fists before impact and the leap marker stays at the committed landing", (t) => {
  const { boss, cast, scene, update, mesh } = setup(t, "ogre")
  update()
  const hands = scene.meshes.filter((m) => m.name === "millstone fist")
  assert.equal(hands.length, 2)
  const height = () => hands.map((m) => m.computeWorldMatrix(true).getTranslation().y)
  const idle = height()
  cast("smash", 5.3, 3.4, 0.33)
  assert.ok(height().every((y, i) => y > idle[i] + 2.4))
  assert.equal(scene.getMeshByName("charged core"), null)
  boss.progress = 0.54
  update()
  assert.ok(height().every((y, i) => y < idle[i]))
  assert.equal(scene.getMeshByName("smash warning"), null)
  cast("leap", 7.2, 27, 0.25)
  const marker = mesh("leap warning")
  marker.computeWorldMatrix(true)
  const box = marker.getBoundingInfo().boundingBox
  assert.ok(Math.abs(box.centerWorld.z - boss.tz) < 0.1, `${box.centerWorld.z} vs ${boss.tz}`)
  assert.ok(Math.abs(box.extendSizeWorld.x - 7.2) < 0.1, `${box.extendSizeWorld.x}`)
  const start = marker.position.clone()
  boss.progress = 0.74
  boss.y += 8
  boss.z += 13
  update()
  assert.ok(marker.position.equals(start))
  const grounded = mesh("boss shadow").computeWorldMatrix(true).getTranslation().y
  assert.ok(grounded < boss.y - 6)
  boss.move = "chase"
  boss.progress = boss.windup = boss.radius = 0
  update()
  assert.ok(marker.isDisposed())
})

test("the charged lake sweep reaches its server endpoint, rotates and drops the immunity veil", (t) => {
  const { boss, cast, mesh, scene, update } = setup(t, "maiden")
  boss.immune = true
  cast("sweep", 0.65, 34, 0.35)
  assert.ok(mesh("sweep warning"))
  assert.ok(mesh("boss aura"))
  boss.progress = 0.74
  boss.yaw = Math.PI / 2
  boss.tx += 34
  boss.tz -= 34
  update()
  const beam = mesh("rotating beam")
  const tip = Vector3.TransformCoordinates(new Vector3(0, 0, 34), beam.computeWorldMatrix(true))
  assert.ok(Math.abs(tip.x - boss.tx) < 0.001 && Math.abs(tip.z - boss.tz) < 0.001)
  assert.ok(Math.abs(tip.y - boss.y - 0.47) < 0.001)
  assert.equal(scene.getMeshByName("sweep warning"), null)
  boss.immune = false
  cast("chase", 0, 0, 1)
  assert.equal(scene.getMeshByName("boss aura"), null)
  assert.ok(beam.isDisposed())
})

test("the veteran folds both guns away, extends blades and marks the full dash width", (t) => {
  const { boss, scene, cast } = setup(t, "cyborg")
  const active = (name: string) => scene.meshes.filter((m) => m.name === name && m.isVisible).length
  cast("barrage", 0.3, 16, 0.38)
  assert.equal(active("rotary cannon"), 2)
  assert.equal(active("plasma blade"), 0)
  cast("pierce", 2.5, 18, 0.48)
  assert.equal(active("rotary cannon"), 0)
  assert.equal(active("plasma blade"), 2)
  const { positions } = warning(boss)
  const xs = positions.filter((_, i) => i % 3 === 0)
  assert.equal(Math.max(...xs), boss.radius)
  assert.equal(Math.min(...xs), -boss.radius)
})

test("the veteran fires from alternating hands, then keeps the blade and electric fields distinct", (t) => {
  const { cast, mesh, scene } = setup(t, "cyborg")
  const flashes = () => scene.meshes.filter((m) => m.name === "barrel flash" && m.isVisible)
  cast("barrage", 0.3, 20, 0.5)
  assert.equal(flashes().length, 1)
  const left = flashes()[0]
  cast("barrage", 0.3, 20, 0.56)
  assert.equal(flashes().length, 1)
  assert.notEqual(flashes()[0], left)
  cast("spin", 7.8, 0, 0.39)
  assert.equal(flashes().length, 0)
  assert.equal(scene.getMeshByName("charged core"), null)
  assert.equal(scene.getMeshByName("blade trails"), null)
  cast("spin", 7.8, 0, 0.63)
  const blades = mesh("blade trails")
  cast("pulse", 7, 0, 0.62)
  assert.ok(blades.isDisposed())
  assert.ok(mesh("electric field"))
})

test("revival retains the phoenix, new birds flap and all projectiles and burst effects expire", (t) => {
  const { world, boss, scene, render, cast, update, mesh } = setup(t, "phoenix")
  boss.health = 0
  boss.immune = true
  cast("revive", 3.7, 0, 0.28)
  const body = mesh("solar mantle")
  const scale = body.scaling.x
  boss.revived = true
  boss.immune = false
  boss.health = bossSpecs.phoenix.maxHealth / 2
  cast("flame", 3.4, 14, 0.33)
  assert.ok(body.scaling.x > scale && !body.isDisposed())
  const base = scene.meshes.length
  for (const kind of ["missile", "bullet", "bolt", "fire", "minion"] as const)
    world.hazards.set(kind, new Hazard({ kind, boss: "phoenix", x: boss.x, y: boss.y, z: boss.z }))
  update()
  const wing = mesh("sunbird wing")
  const angle = wing.rotation.z
  update(0.09)
  assert.notEqual(wing.rotation.z, angle)
  for (const kind of ["strike", "burn", "blast", "revive", "hit", "death", "rage", "beam"] as const)
    render.play({
      boss: "phoenix",
      kind,
      radius: 3.7,
      at: boss,
      end: { x: boss.x, y: boss.y, z: boss.z + 28 },
    })
  assert.ok(scene.meshes.length >= base + 15)
  world.hazards.set("minion", new Hazard({ kind: "fire", boss: "phoenix", x: boss.x, y: boss.y, z: boss.z }))
  update()
  assert.ok(wing.isDisposed())
  assert.equal(scene.meshes.filter((m) => m.name === "hostile fire").length, 2)
  world.hazards.clear()
  update(1)
  assert.equal(scene.meshes.length, base)
  render.dispose()
  assert.equal(scene.meshes.length + scene.transformNodes.length + scene.materials.length, 0)
})
