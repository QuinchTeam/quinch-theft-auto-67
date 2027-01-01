import assert from "node:assert/strict"
import { test, type TestContext } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Scene } from "@babylonjs/core/scene.js"
import { sightFov } from "../client/src/camera/orbit.js"
import { crystalTip, foregrip, sniperMuzzle } from "../client/src/characters/ranged.js"
import { createTraveler } from "../client/src/characters/traveler.js"
import { createEffects } from "../client/src/effects/combat.js"
import { flashHit } from "../client/src/rendering/hit-flash.js"
import { painted } from "../client/src/rendering/materials/painted.js"
import { Player } from "../server/state.js"
import { ARROW_SPEED, strikeTiming, type Position } from "../shared/actions.js"
import { channelMs, drawMs, MAX_STACKS } from "../shared/runes.js"
import { elevation } from "../shared/terrain.js"
import { SPAWN } from "../shared/world.js"

function rig(t: TestContext, weapon: number) {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const material = new Material("test", scene)
  const avatar = createTraveler(material, true)
  const effects = createEffects(material)
  const player = new Player({
    ...SPAWN, name: "Archer", weapon, stance: "stand", aiming: false, jump: 0, lift: 0,
    yaw: 0, pitch: 0, climbing: false, sprint: false,
  })
  const ground = elevation(player.x, player.z)
  const origin = { ...SPAWN, y: ground + 1.54 }
  avatar.root.position.set(player.x, ground, player.z)
  function pose(now: number, localDraw?: number | null) {
    avatar.pose(now, 1 / 60, 0, 0, ground, 0, player, localDraw)
    if (avatar.focus) effects.charge(avatar)
    effects.update(now)
  }
  for (let i = 0; i < 30; i++) pose(1 + i / 60)
  function endpoint(name: string, expected: Position) {
    const beam = scene.getMeshByName(name)!
    const actual = Vector3.TransformCoordinates(Vector3.Forward(), beam.computeWorldMatrix(true))
    assert.ok(Vector3.Distance(actual, new Vector3(expected.x, expected.y, expected.z)) < 0.0001)
    assert.ok(beam.getVerticesData("position")!.every(Number.isFinite))
    return beam
  }
  return { player, avatar, effects, scene, origin, pose, endpoint }
}

test("hit tints and outline detail stay with their meshes on a shared traveler material", (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const paint = painted(scene, "character")
  const first = createTraveler(paint, false)
  const second = createTraveler(paint, false)
  const pulses: number[] = []
  const parts: number[] = []
  t.mock.method(paint, "getEffect", () => ({
    setFloat(key: string, value: number) {
      if (key === "hitUntil") pulses.push(value)
      else {
        assert.equal(key, "inkPart")
        parts.push(value)
      }
    },
  }))
  const draw = (avatar: typeof first, name: string) => {
    const mesh = avatar.root.getChildMeshes().find((mesh) => mesh.name === name)
    assert.ok(mesh)
    paint.onBindObservable.notifyObservers(mesh)
  }
  flashHit(first.root, 10)
  draw(first, "traveler")
  draw(second, "streetwear")
  flashHit(second.root, 11, true)
  draw(second, "almond eyes")
  paint.onBindObservable.notifyObservers(first.blade)
  assert.deepEqual(pulses, [10.36, 0, -11.36, 10.36])
  assert.deepEqual(parts, [2, 1, 2, 0])
})

test("the sniper magnifies the center pixel by the selected optical factor", () => {
  assert.equal(sightFov(0), 0.8)
  for (const zoom of [2, 4, 8, 16]) {
    const factor = Math.tan(sightFov(0) / 2) / Math.tan(sightFov(zoom) / 2)
    assert.ok(Math.abs(factor - zoom) < 1e-10)
  }
})

test("a borrowed sniper follows both hands, flashes at its muzzle, then reverts to the AK", (t) => {
  const { player, avatar, effects, scene, origin, pose, endpoint } = rig(t, 3)
  const original = avatar.gun
  assert.equal(scene.getMeshByName("Deadeye sniper rifle"), null)
  player.superRune = "jester"
  player.buff = "sharpshooter"
  player.aiming = true
  player.pitch = 0.23
  for (let i = 0; i < 50; i++) pose(2 + i / 60)
  assert.ok(!original.isVisible && avatar.gun.isVisible)
  const grip = Vector3.TransformCoordinates(new Vector3(...foregrip), avatar.gun.computeWorldMatrix(true))
  assert.ok(Vector3.Distance(grip, avatar.hands[0].computeWorldMatrix(true).getTranslation()) < 0.01)
  const base = scene.meshes.length
  const end = { ...origin, y: origin.y + 57, z: origin.z + 244 }
  effects.play({ kind: "beam", style: "sniper", id: "s", owner: "a", origin, end }, avatar, 3)
  pose(3.04)
  const shot = endpoint("sniper", end)
  const muzzle = Vector3.TransformCoordinates(new Vector3(...sniperMuzzle), avatar.gun.computeWorldMatrix(true))
  assert.ok(Vector3.Distance(shot.position, muzzle) < 1e-5)
  assert.equal(scene.getMeshByName("muzzle flare")?.parent, avatar.gun)
  player.buff = ""
  pose(4)
  assert.equal(scene.meshes.length, base)
  assert.ok(original.isVisible && !scene.getMeshByName("Deadeye sniper rifle")?.isVisible)
})

test("Archmage channels on time and its sky strike stays fixed when the caster moves", (t) => {
  const { player, avatar, effects, scene, origin, pose, endpoint } = rig(t, 4)
  const base = scene.meshes.length
  player.superRune = "arcane"
  pose(2 + channelMs(player) / 1000, 2)
  assert.equal(avatar.focus, 1)
  assert.ok(avatar.staff.scaling.z > 1)
  const end = { ...origin, z: origin.z + 30, y: origin.y + 3 }
  const sky = { ...end, y: end.y + 21 }
  for (const style of ["lightning", "storm", "sky"] as const) {
    const from = style === "sky" ? sky : origin
    effects.play({ kind: "beam", style, owner: "a", id: style, origin: from, end }, avatar, 3)
  }
  avatar.root.position.x += 2
  pose(3.085, null)
  for (const style of ["lightning", "storm"] as const) {
    const mesh = endpoint(style, end)
    const tip = Vector3.TransformCoordinates(new Vector3(0, 0, crystalTip), avatar.staff.computeWorldMatrix(true))
    assert.ok(Vector3.Distance(mesh.position, tip) < 1e-5)
  }
  assert.deepEqual(endpoint("sky", end).position.asArray(), [sky.x, sky.y, sky.z])
  player.superRune = ""
  pose(4)
  assert.equal(avatar.staff.scaling.z, 1)
  assert.equal(scene.meshes.length, base)
})

test("Deadeye draws two shafts and both tapped and charged shots keep their blue trails", (t) => {
  const { player, avatar, effects, scene, origin, pose } = rig(t, 1)
  player.superRune = "sharpshooter"
  for (const charged of [false, true]) {
    const start = charged ? 6 : 2
    const shotTime = start + (charged ? drawMs(player) / 1000 + 0.01 : 0.09)
    pose(shotTime, start)
    assert.equal(avatar.focus === 1, charged)
    assert.ok(scene.getMeshByName("blue bow flames"))
    assert.equal(scene.getMeshByName("second ignition")?.parent, avatar.twin)
    assert.ok(scene.getMeshByName("second ice arrow")?.isVisible)
    assert.ok(avatar.nocked.isVisible && !scene.getMeshByName("nocked arrow")?.isVisible)
    for (const side of [-1, 1]) {
      effects.play({
        kind: "arrow", id: String(side), owner: "a", charged, blue: true,
        origin: { ...origin, x: origin.x + side * 0.17 }, velocity: { x: 0, y: 0, z: ARROW_SPEED },
      }, avatar, shotTime)
    }
    pose(shotTime + 0.1, null)
    assert.equal(scene.getMeshByName("second ignition"), null)
    assert.ok(!scene.getMeshByName("second ice arrow")?.isVisible)
    assert.equal(scene.getMeshByName("blue bow flames"), null)
    const arrows = scene.meshes.filter((m) => m.name === "blue-flame arrow")
    assert.equal(arrows.length, 2)
    assert.ok(Math.abs(arrows[1].position.x - arrows[0].position.x - 0.34) < 1e-7)
    for (const arrow of arrows) {
      const trail = arrow.getChildMeshes()[0]
      const colors = trail.getVerticesData("color")!
      assert.ok(colors.every((v, i) => i % 4 || v <= colors[i + 2]))
    }
    pose(start + 3.4)
    assert.equal(scene.getMeshByName("blue-flame arrow"), null)
  }
})

test("an air jump drives the knee again without a false landing or moving the camera anchor", (t) => {
  const { player, avatar, effects, scene, origin, pose } = rig(t, 0)
  const ankle = scene.getTransformNodeByName("right ankle")!
  const height = () => ankle.computeWorldMatrix(true).getTranslation().y
  player.jump = 2
  for (let i = 0; i < 75; i++) pose(2 + i / 60)
  const before = height()
  const anchor = avatar.root.position.clone()
  effects.play({ kind: "burst", id: "a", style: "jump", at: origin, yaw: 0 }, avatar, 3.25)
  for (let i = 0; i < 24; i++) pose(3.25 + i / 60)
  assert.ok(height() > before + 0.12)
  assert.ok(Vector3.Distance(avatar.root.position, anchor) < 0.001)
})

test("Frenzy contact flashes and mobility rings use their own lifetimes", (t) => {
  const { player, avatar, effects, scene, origin, pose } = rig(t, 2)
  player.superRune = "brute"
  const base = scene.meshes.length
  const rate = 1.5
  effects.play({ kind: "cut", id: "a", variant: 0, yaw: 0, rate }, avatar, 2)
  for (const style of ["dash", "jump"] as const)
    effects.play({ kind: "burst", style, id: "a", at: origin, yaw: 0 }, avatar, 2)
  const { seconds, contact } = strikeTiming("cut", 0)
  const impact = 2 + (seconds * contact) / rate
  pose(impact - 0.01)
  assert.equal(scene.getMeshByName("cut edge"), null)
  pose(impact + 0.01)
  assert.ok(scene.getMeshByName("cut edge"))
  assert.ok(scene.getMeshByName("breakthrough") && scene.getMeshByName("updraft"))
  pose(3)
  assert.equal(scene.meshes.length, base)
})

test("Wild Card, max Frenzy and slow share one marker and clear on expiry or boarding", (t) => {
  const { player, avatar, effects, scene } = rig(t, 2)
  const base = scene.meshes.length
  const update = () => effects.status(avatar.root, player, 2)
  player.superRune = "jester"
  player.buff = "brute"
  update()
  const first = scene.getMeshByName("brute")!
  update()
  assert.ok(first && !first.isDisposed())
  player.stacks = MAX_STACKS
  update()
  assert.ok(first.isDisposed() && scene.getMeshByName("frenzy"))
  player.slowMs = 700
  update()
  assert.ok(scene.getMeshByName("slow"))
  assert.equal(scene.meshes.length, base + 1)
  player.car = "test"
  update()
  assert.equal(scene.meshes.length, base)
  player.car = ""
  player.slowMs = player.stacks = 0
  player.buff = "jackpot"
  update()
  assert.ok(scene.getMeshByName("jackpot"))
  player.buff = ""
  update()
  assert.equal(scene.meshes.length, base)
})
