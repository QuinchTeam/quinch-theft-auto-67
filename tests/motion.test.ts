import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { createTraveler } from "../client/src/characters/traveler.js"
import { FootPlant, sole } from "../client/src/animation/footwork.js"
import { footPath } from "../client/src/animation/gait.js"
import { cutAngles, facing, fistPoint, Spring, stepCycle, turn } from "../client/src/animation/motion.js"
import { Player } from "../server/state.js"
import { CUT_COUNT, PUNCH_COUNT } from "../shared/actions.js"
import { decks, footing } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { SPAWN } from "../shared/world.js"

test("facing turns through the shortest arc and settles faster during an attack", () => {
  assert.ok(Math.abs(turn(-Math.PI * 2 + 0.1) - 0.1) < 1e-6)
  for (const side of [-1, 1]) {
    const current = side * (Math.PI - 0.1)
    const walk = side * (facing(current, -current, false, 0.05) - current)
    const attack = side * (facing(current, -current, true, 0.05) - current)
    assert.ok(walk > 0 && attack > walk && attack < 0.2)
  }
  const aiming = facing(0, Math.PI, true, 1 / 60)
  assert.ok(aiming > facing(0, Math.PI, false, 1 / 60) && aiming < Math.PI / 4)
})

test("a half turn eases in at the same speed across different frame rates", () => {
  for (const fps of [15, 30, 60, 120]) {
    let angle = 0
    for (let i = 0; i < fps / 5; i++) {
      const next = facing(angle, Math.PI, false, 1 / fps)
      assert.ok(next > angle && next - angle <= 18 / fps + 1e-6)
      angle = next
    }
    assert.ok(Math.abs(angle - facing(0, Math.PI, false, 0.2)) < 1e-6)
    assert.ok(angle > Math.PI * 0.9)
  }
})

test("a crawl or climb holds the contact before reaching for the next one", () => {
  for (const [speed, frequency, support] of [
    [1.25, 1.14, 0.561],
    [1.4, 1, 0.34],
  ]) {
    const step = (t: number) => stepCycle(t * frequency, speed, frequency, support)
    assert.ok(Math.abs(step(0.05).travel - step(0).travel + 0.05 * speed) < 1e-6)
    assert.equal(step(0.05).lift, 0)
    assert.ok(step((1 + support) / 2 / frequency).lift > 0)
  }
})

test("walking and running roll from heel to toe and match ground speed on both sides of a step", () => {
  for (const [speed, frequency, support, jog, sprint] of [
    [2.4, 1.4, 0.54, 0, 0],
    [5, 1.66, 0.316, 1, 0],
    [8.9, 2.06, 0.236, 1, 1],
  ]) {
    const step = (phase: number) => footPath(phase, speed, frequency, support, jog, sprint)
    assert.ok(step(0).pitch < 0)
    assert.equal(step(support / 2).height, 0)
    assert.ok(step(support).pitch > 0.4)
    assert.ok(step((1 + support) / 2).height > 0)
    const dt = 1e-6
    for (const phase of [0, support]) {
      for (const offset of [-dt, dt]) {
        const velocity = (step(phase + frequency * offset).travel - step(phase).travel) / offset
        assert.ok(Math.abs(velocity + speed) < 0.002)
      }
    }
  }
})

test("each cut and punch follows a different path", () => {
  const paths = (count: number, sample: (index: number, t: number) => unknown) =>
    new Set(
      Array.from({ length: count }, (_, i) => JSON.stringify([0.2, 0.42, 0.65].map((t) => sample(i, t)))),
    )
  assert.equal(paths(CUT_COUNT, cutAngles).size, 4)
  assert.equal(paths(PUNCH_COUNT, fistPoint).size, 6)
})

test("the low rig turns with movement, steps forward in its new heading and draws the string to the hand", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const avatar = createTraveler(new Material("test", scene), true)
    const player = new Player({
      ...SPAWN,
      name: "Scout",
      yaw: 0,
      pitch: 0,
      weapon: 0,
      aiming: false,
      sprint: false,
      jump: 0,
      lift: 0,
      climbing: false,
      stance: "stand",
    })
    const ground = elevation(SPAWN.x, SPAWN.z)
    avatar.root.position.set(SPAWN.x, ground, SPAWN.z)
    const feet = scene.meshes.filter((m) => m.name === "boot")
    assert.equal(feet.length, 2)
    const x = (node: typeof avatar.root) =>
      node.computeWorldMatrix(true).getTranslation().x - avatar.root.position.x
    const z = (node: typeof avatar.root) =>
      node.computeWorldMatrix(true).getTranslation().z - avatar.root.position.z
    let now = 1
    function pose(speed: number) {
      now += 1 / 60
      avatar.pose(now, 1 / 60, speed / 60, 0, ground, 0, player)
    }
    for (const stance of ["crouch", "crawl"]) {
      player.stance = stance
      for (const side of [1, -1]) {
        player.yaw = (side * Math.PI) / 2
        const steps: number[] = [],
          reaches: number[] = []
        for (let i = 0; i < 120; i++) {
          pose(side * (stance === "crawl" ? 1.25 : 2.7))
          if (i < 40) continue
          assert.ok(Math.abs(turn(avatar.heading - player.yaw)) < 0.001)
          assert.ok((z(feet[0]) - z(feet[1])) * side > 0.1)
          steps.push(x(feet[0]))
          reaches.push(x(avatar.hands[0]))
        }
        assert.ok(Math.max(...steps) - Math.min(...steps) > 0.22)
        if (stance === "crawl") assert.ok(Math.max(...reaches) - Math.min(...reaches) > 0.25)
      }
    }
    player.stance = "stand"
    player.weapon = 1
    player.aiming = true
    for (let i = 0; i < 100; i++) pose(0)
    const string = scene.getMeshByName("bowstring")!
    const nock = Vector3.TransformCoordinates(new Vector3(0, 0, -0.48), string.computeWorldMatrix(true))
    const hand = avatar.hands[1]
    hand.computeWorldMatrix(true)
    assert.ok(Vector3.Distance(hand.absolutePosition, nock) < 0.1)
    assert.ok(scene.getMeshByName("nocked arrow")?.isVisible)
    player.aiming = false
    pose(0)
    assert.equal(scene.getMeshByName("nocked arrow")?.isVisible, false)
  } finally {
    engine.dispose()
  }
})

test("a planted shoe holds its world position through uneven movement snapshots and a small turn", () => {
  const shoe = new FootPlant()
  const ankle = new Vector3(-0.11, 0.105, 0.29)
  shoe.update(ankle, 0.01, 1, 0, 0, 0)
  let distance = 0
  for (const [index, dz] of [0.043, 0.106, 0.041, 0.081].entries()) {
    const yaw = 0.03 * (index + 1)
    distance += dz
    ankle.set(-0.11, 0.105, 0.29 - 0.07 * (index + 1))
    shoe.update(ankle, 0.16 * (index + 1), 1, 0, dz, yaw)
    assert.ok(Math.abs(ankle.x * Math.cos(yaw) + ankle.z * Math.sin(yaw) + 0.11) < 1e-6)
    assert.ok(Math.abs(distance + ankle.z * Math.cos(yaw) - ankle.x * Math.sin(yaw) - 0.29) < 1e-6)
  }
  ankle.z = -0.28
  shoe.update(ankle, 1.12, 1, 0, 0.3, 0)
  assert.equal(ankle.z, -0.28)
  ankle.z = 0.31
  shoe.update(ankle, 0.03, 1, 0, 0.1, 0)
  assert.equal(ankle.z, 0.31)
})

test("a planted shoe tilts with the hillside and stays level over the edge of the pier", () => {
  const ankle = new Vector3(0, 0.105, 0)
  const hill = new Vector3(5, elevation(5, 12), 12)
  for (const direction of [1, -1]) {
    const pitch = sole(ankle, hill, direction > 0 ? 0 : Math.PI, 0, hill.y, false, 1, 0)
    assert.ok(pitch * direction > 0.2)
    for (const z of [-0.064, 0.192]) {
      const tread = hill.y + ankle.y - 0.105 / Math.cos(pitch) - z * Math.tan(pitch)
      assert.ok(Math.abs(tread - elevation(hill.x, hill.z + direction * z)) < 0.001)
    }
    ankle.set(0, 0.105, 0)
  }
  const pier = decks[1]
  const edge = new Vector3(pier.x, pier.y, pier.z - pier.depth / 2 + 0.02)
  assert.ok(footing(edge.x, edge.z - 0.192) < edge.y - 1)
  assert.equal(sole(ankle, edge, Math.PI, 0, edge.y, true, 1, 0), 0)
  assert.equal(ankle.y, 0.105)
})

test("a trailing shoe follows the slope smoothly when it crosses a quarter metre of rise", () => {
  const hill = new Vector3(5, elevation(5, 12), 12)
  const ankle = new Vector3()
  for (let i = 0; i <= 20; i++) {
    const z = -0.68 - i * 0.01
    const previous = ankle.y
    ankle.set(0, 0.105, z)
    sole(ankle, hill, 0, 0, hill.y, false, 1, 0)
    if (i > 0) assert.ok(Math.abs(ankle.y - previous) < 0.01)
    assert.ok(ankle.y > 0.3)
  }
})

test("landing springs absorb an impulse and settle consistently at different frame rates", () => {
  for (const fps of [15, 30, 60, 120]) {
    const spring = new Spring(20, 0.66)
    spring.velocity = 5.5
    let peak = 0
    for (let frame = 0; frame < fps; frame++) {
      peak = Math.max(peak, spring.follow(0, 1 / fps))
      if (frame + 1 === fps / 3) {
        const once = new Spring(20, 0.66)
        once.velocity = 5.5
        assert.ok(Math.abs(spring.value - once.follow(0, 1 / 3)) < 1e-7)
      }
    }
    assert.ok(peak > 0.12 && peak < 0.15)
    assert.ok(Math.abs(spring.value) < 0.00001)
    assert.ok(Math.abs(spring.velocity) < 0.0001)
  }
})
