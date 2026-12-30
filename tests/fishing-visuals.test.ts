import assert from "node:assert/strict"
import { test, type TestContext } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Scene } from "@babylonjs/core/scene.js"
import { biteRate, biteSamples, FishingSounds } from "../client/src/audio/fishing.js"
import { floatBeta, INITIAL_ALPHA, orbitFrame } from "../client/src/camera/orbit.js"
import { catchModel, fishingRod } from "../client/src/characters/tackle.js"
import { createTraveler } from "../client/src/characters/traveler.js"
import { Player } from "../server/state.js"
import { characters } from "../shared/characters.js"
import { vessels } from "../shared/driving.js"
import { fishSpecies } from "../shared/fish.js"
import { elevation } from "../shared/terrain.js"
import { surfaceHeight } from "../shared/waves.js"

function angler(t: TestContext) {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const avatar = createTraveler(new Material("test", scene), true)
  const player = new Player({
    x: 0, z: 1986, name: "Angler", yaw: 0, pitch: 0, stance: "stand", sprint: false,
    climbing: false, jump: 0, lift: 0, weapon: 0, aiming: false, held: "rod", floatX: 0, floatY: 0, floatZ: 1998,
  })
  const ground = elevation(player.x, player.z)
  avatar.root.position.set(player.x, ground, player.z)
  function pose(now: number, land = ground) {
    avatar.pose(now, 1 / 60, 0, 0, land, 0, player)
    avatar.updateFloat(player, now, now)
  }
  const mesh = (name: string) => scene.getMeshByName(name)!
  return { scene, avatar, player, pose, mesh }
}

test("at every zoom the float lands above the nameplate on a bank or in a boat", () => {
  for (const [radius, fov, height, distance] of [
    [3.5, 0.8, 0.2, 12], [5.9, 0.8, 0.2, 12], [12, 0.8, 0.2, 12],
    [5.9, 0.8, 3.8, 12], [5.9, 0.8, 0.4, 4], [8.3, 0.89, 0, 12], [10.4, 0.89, 0, 12],
  ]) {
    const player = { x: 0, y: height, z: 2200 }
    const float = { floatX: 0, floatY: 0, floatZ: player.z + distance }
    const beta = floatBeta(player, float, { radius, fov })
    const camera = { alpha: INITIAL_ALPHA, radius, beta }
    const { eye, target } = orbitFrame(player, camera, 0, 1, 16, 0, radius * 0.18)
    const pitch = Math.atan2(eye.y - target.y, target.z - eye.z)
    const angle = Math.atan2(eye.y - float.floatY, float.floatZ - eye.z)
    const screenY = 0.5 - Math.tan(pitch - angle) / (2 * Math.tan(fov / 2))
    assert.ok(screenY > 0.2 && screenY < 0.39)
    assert.ok(eye.x > player.x + 0.5)
  }
})

test("the rod and each raw and cooked catch use finite, bounded models", () => {
  for (const g of [fishingRod(), ...fishSpecies.flatMap((f) => [catchModel(f, true), catchModel(f, false)])]) {
    assert.ok(g.indices.length > 0 && g.indices.length / 3 < 1100)
    assert.ok(g.positions.every(Number.isFinite) && g.normals.every(Number.isFinite))
    assert.equal(g.colors.length * 3, g.positions.length * 4)
    assert.ok(g.indices.every((i) => i >= 0 && i < g.positions.length / 3))
  }
})

test("the float follows the waves, bubbles close in, and a bite pulls the float under", (t) => {
  const { avatar, player, pose, mesh, scene } = angler(t)
  pose(1)
  assert.ok(mesh("Fishing rod").isVisible)
  assert.ok(!mesh("Fishing float"))
  player.activity = "fishing"
  pose(2)
  pose(2.32)
  const float = mesh("Fishing float"), line = mesh("Fishing line"), trail = mesh("Approaching bubbles")
  assert.ok(float.position.z > player.z && float.position.z < player.floatZ)
  pose(3)
  assert.ok(float.isVisible && line.isVisible && !trail.isVisible)
  const height = (time: number) => surfaceHeight(player.floatX, player.floatZ, elevation(player.floatX, player.floatZ), time)
  assert.ok(Math.abs(float.position.y - height(3)) < 0.07)
  assert.equal(float.position.z, player.floatZ)
  player.approach = 0.14
  pose(4)
  assert.ok(trail.isVisible)
  const range = () => Vector3.Distance(trail.position, float.position)
  const first = range()
  player.approach = 0.93
  pose(5.8)
  assert.ok(first > 3 && range() < 0.7)
  player.activity = "bite"
  pose(6)
  assert.ok(float.position.y < height(6) - 0.2 && trail.isVisible)
  for (const object of [trail, line]) assert.ok(object.getVerticesData("position")?.every(Number.isFinite))
  player.activity = ""
  pose(7)
  assert.ok(!float.isVisible && !trail.isVisible && !line.isVisible)
  pose(8, -4)
  assert.ok(!mesh("Fishing rod").isVisible)
  avatar.root.dispose()
  assert.equal(scene.meshes.length, 0)
})

test("all travelers can cast from both types of boat and raise a held fish to their mouths", (t) => {
  const { avatar, player, pose, mesh } = angler(t)
  let time = 1
  for (const character of characters) {
    player.character = character
    player.held = "rod"
    player.activity = "fishing"
    for (const kind of ["speedboat", "kayak"] as const) {
      const boat = vessels[kind]
      for (const seat of boat.seats) {
        avatar.root.rotation.set(0.15, seat.x > 0 ? 1.6 : -2.7, -0.08)
        avatar.sit(time, 1 / 60, player, seat.x, seat.z, 0, boat.seatLift)
        avatar.updateFloat(player, time + 0.9, time)
        assert.ok(mesh("Fishing rod").isVisible && mesh("Fishing float").isVisible)
        const tip = Vector3.TransformCoordinates(new Vector3(0, 2.36, 0.105), mesh("Fishing rod").computeWorldMatrix(true))
        assert.ok(Vector3.Distance(tip, mesh("Fishing line").position) < 0.001)
        time += 1
      }
    }
    player.activity = ""
    player.held = "cooked:trout"
    avatar.root.rotation.setAll(0)
    for (let i = 0; i < 20; i++) pose(time += 1 / 60)
    const meal = mesh("Held fish")
    const gap = () => Vector3.Distance(
      Vector3.TransformCoordinates(new Vector3(0, 0.24, 0), meal.computeWorldMatrix(true)),
      avatar.head.computeWorldMatrix(true).getTranslation(),
    )
    const low = gap()
    player.activity = "eating"
    for (let i = 0; i < 20; i++) pose(time += 1 / 60)
    assert.ok(gap() < 0.4 && gap() < low, character + " takes a bite")
    player.held = player.activity = ""
    pose(time += 1 / 60)
    assert.ok(meal.isDisposed() && !mesh("Fishing rod").isVisible)
  }
})

test("one local cue per approaching school and distinct single, double and triple bite sounds", () => {
  const events: string[] = []
  const sounds = new FishingSounds({
    warm() {},
    play(cue) { events.push(cue) },
    bite(rarity) { events.push(rarity) },
  })
  for (const [index, rarity] of (["normal", "rare", "legendary"] as const).entries()) {
    events.length = 0
    for (const time of [0, 500, 1000, 2000, 3000])
      sounds.update({ activity: "fishing", approach: time < 2000 ? 0 : 0.5, biteRarity: "" }, time)
    for (const time of [4000, 4100, 4200])
      sounds.update({ activity: "bite", approach: 1, biteRarity: rarity }, time)
    assert.deepEqual(events, ["water.enter", "water.rise", rarity])
    const wave = biteSamples(rarity)
    assert.ok(wave.every((n) => Number.isFinite(n) && Math.abs(n) < 1))
    let strikes = 0, last = -Infinity
    for (let i = 0; i < wave.length; i++) {
      if (Math.abs(wave[i]) < 0.22) continue
      if (i - last > biteRate * 0.06) strikes++
      last = i
    }
    assert.equal(strikes, index + 1, rarity)
  }
})
