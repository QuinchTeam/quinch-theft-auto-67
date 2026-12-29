import assert from "node:assert/strict"
import { test } from "node:test"
import { Decoder, Encoder } from "@colyseus/schema"
import { SwimStroke, type SwimContact } from "../client/src/animation/swimming.js"
import { cameraReach } from "../client/src/camera/collision.js"
import { INITIAL_BETA, orbitFrame } from "../client/src/camera/orbit.js"
import { WaterContacts } from "../client/src/world/water/splashes.js"
import { muzzle, opponents } from "../server/combat.js"
import { feet } from "../server/movement.js"
import { Simulation } from "../server/simulation.js"
import { Player, WorldState } from "../server/state.js"
import type { Stance } from "../shared/actions.js"
import { afloat, FLOAT_DEPTH, lake } from "../shared/baguio/water.js"
import { caves } from "../shared/palawan/caves.js"
import { ceiling, headroom } from "../shared/passages.js"
import { localPoint, worldPoint } from "../shared/plots.js"
import { elevation } from "../shared/terrain.js"
import type { Point } from "../shared/world.js"

function swimmer({ x, z }: Point) {
  const player = new Player({
    x, z, name: "Diver", stance: "stand", weapon: 0, aiming: false, sprint: false,
    yaw: 0, pitch: 0, jump: 0, lift: 0, climbing: false,
  })
  const players = new Map([["diver", player]])
  const sim = new Simulation(players, () => {})
  const y = () => afloat(player.x, player.z, feet(player), player.dive)
  function swim(stance: Stance, steps: number, direction = { x: 0, z: 0 }, sprint = false, ms = 50) {
    for (let i = 0; i < steps; i++) {
      sim.input("diver", { action: "move", ...direction, stance, sprint })
      sim.step(ms)
      assert.equal(player.jump, 0, "a change in bed height launched the swimmer")
    }
  }
  return { player, players, sim, swim, y }
}

for (const cave of caves) {
  test(cave.name + " keeps a full camera view from a six metre dive at either entrance", () => {
    for (const side of [-1, 1]) {
      const p = worldPoint(cave, side * (cave.width / 2 + 4), 0)
      const camera = { radius: 5.9, alpha: cave.angle + (side < 0 ? Math.PI : 0), beta: 1.47 }
      const frame = orbitFrame({ ...p, y: -FLOAT_DEPTH - 6 }, camera, 0, 1, 16, 6)
      assert.equal(frame.reach, 1)
      assert.ok(frame.eye.y > elevation(frame.eye.x, frame.eye.z) + 0.32)
    }
  })

  test(cave.name + " requires a dive and can be crossed in either direction", () => {
    for (const side of [-1, 1]) {
      const { player, swim, y } = swimmer(worldPoint(cave, -side * (cave.width / 2 + 2), 0))
      const progress = () => side * localPoint(cave, player.x, player.z).x
      const heading = { x: side * cave.cos, z: side * cave.sin }
      swim("stand", 40, heading)
      assert.ok(progress() < -cave.width / 2 && progress() > -cave.width / 2 - 0.6)
      swim("crawl", 52)
      const depth = player.dive
      assert.ok(depth > 6 && depth < 6.5)
      for (let i = 0; i < 500 && progress() <= cave.width / 2 + 1; i++) {
        swim("crouch", 1, heading, true)
        assert.equal(player.dive, depth)
        assert.ok(y() + headroom <= ceiling(player.x, player.z, y()))
      }
      assert.ok(progress() > cave.width / 2 + 1, "blocked before reaching the far pool")
      swim("stand", 60)
      assert.equal(player.dive, 0)
      assert.equal(y(), -FLOAT_DEPTH)
    }
  })

  test(cave.name + " can be crossed by holding the touch dive control", () => {
    for (const side of [-1, 1]) {
      const { player, swim, y } = swimmer(worldPoint(cave, -side * (cave.width / 2 + 4), 0))
      const heading = { x: side * cave.cos, z: side * cave.sin }
      const progress = () => side * localPoint(cave, player.x, player.z).x
      for (let i = 0; i < 520 && progress() <= cave.width / 2 + 2; i++) {
        swim("crawl", 1, heading, true)
        assert.ok(y() >= feet(player))
        assert.ok(y() + headroom <= ceiling(player.x, player.z, y()))
      }
      assert.ok(progress() > cave.width / 2 + 2, "blocked at " + progress())
      swim("stand", 80)
      assert.equal(player.dive, 0)
    }
  })

  test(cave.name + " lets a diver rise early and follow the roof out", () => {
    for (const side of [-1, 1]) {
      const { player, swim, y } = swimmer(worldPoint(cave, -side * (cave.width / 2 - 2), 0))
      const progress = () => side * localPoint(cave, player.x, player.z).x
      const heading = { x: side * cave.cos, z: side * cave.sin }
      player.dive = 6
      for (let i = 0; i < 520 && progress() < cave.width / 2 + 3; i++) {
        swim("stand", 1, heading, true)
        assert.ok(y() + headroom <= ceiling(player.x, player.z, y()))
      }
      assert.ok(progress() >= cave.width / 2 + 3, "blocked at " + progress())
      swim("stand", 40)
      assert.equal(player.dive, 0)
    }
  })

  test(cave.name + " stops the diver and camera at the roof and walls", () => {
    const { player, swim, y } = swimmer(worldPoint(cave, 0, 0))
    player.dive = 6.5
    swim("stand", 80)
    const roof = ceiling(player.x, player.z, y())
    assert.ok(roof < -2 && y() + headroom <= roof && y() + headroom > roof - 0.1)
    const camera = { radius: 6.65, alpha: cave.angle, beta: INITIAL_BETA }
    const frame = orbitFrame({ x: player.x, z: player.z, y: y() }, camera, 0, 1, 16, player.dive)
    const { eye, pivotY, boom } = frame
    assert.ok(eye.y < ceiling(eye.x, eye.z, eye.y) && eye.y > elevation(eye.x, eye.z))
    assert.equal(cameraReach(player.x, pivotY, player.z, boom.x, boom.y, boom.z, true), 1)
    swim("crawl", 20)
    swim("crouch", 80, { x: -cave.sin, z: cave.cos }, true)
    const across = localPoint(cave, player.x, player.z).z
    assert.ok(across > 2 && across < cave.depth / 2)
  })
}

test("depth is authoritative, bounded by the bed and carried into multiplayer contacts", () => {
  const { player, players, sim, swim, y } = swimmer({ x: 1030, z: -1520 })
  sim.input("diver", { action: "move", x: 0, z: 0, dive: 500 })
  sim.step(50)
  assert.equal(player.dive, 0)
  swim("crawl", 200, undefined, false, 100)
  assert.ok(player.dive > 20)
  assert.ok(y() >= feet(player) && y() < feet(player) + 0.2)
  const deep = player.dive
  swim("crouch", 30)
  assert.equal(player.dive, deep)
  assert.equal(opponents("observer", { players, emit() {}, displace() {} })[0].y, y())
  assert.ok(muzzle(player, "crouch").y < -19)
  sim.input("diver", { action: "stop" })
  sim.step(100)
  assert.ok(player.dive < deep)
  swim("stand", 160, undefined, false, 100)
  assert.equal(player.dive, 0)
  assert.equal(y(), -FLOAT_DEPTH)
  const raised = swimmer(lake)
  raised.swim("crawl", 20)
  assert.equal(raised.player.dive, 0)
})

test("a sprint accelerates both surface swimming and underwater travel", () => {
  for (const stance of ["stand", "crawl", "crouch"] as const) {
    function distance(fast: boolean) {
      const { player, swim } = swimmer({ x: 1030, z: -1520 })
      if (stance !== "stand") swim("crawl", 40)
      swim(stance, 50, { x: 1, z: 0 }, fast)
      return player.x - 1030
    }
    const normal = distance(false)
    assert.ok(normal > 5 && distance(true) > normal * 1.65)
  }
})

test("remote players receive dive depth and sprint changes without a jump or artificial lift", () => {
  const { player, swim } = swimmer({ x: 1030, z: -1520 })
  const room = new WorldState()
  room.players.set("diver", player)
  const view = new WorldState()
  const encoder = new Encoder(room)
  const decoder = new Decoder(view)
  decoder.decode(encoder.encodeAll())
  const remote = view.players.get("diver")!
  assert.equal(remote.dive, 0)
  for (const stance of ["crawl", "crouch", "stand"] as const) {
    encoder.discardChanges()
    swim(stance, 30, { x: 0, z: 1 }, stance === "crawl")
    decoder.decode(encoder.encode())
    assert.equal(remote.stance, stance)
    assert.equal(remote.sprint, stance === "crawl")
    assert.ok(Math.abs(remote.dive - player.dive) < 1e-5)
    assert.equal(remote.jump, 0)
    assert.equal(remote.lift, 0)
  }
})

test("hand entries make paired ripples or alternate, with no splashing while gliding or submerged", () => {
  for (const fps of [20, 60, 120]) {
    const stroke = new SwimStroke()
    const entries = (speed: number, dive: number) => {
      const observed: SwimContact[] = []
      for (let frame = 0; frame < 4 * fps; frame++) {
        const { contact } = stroke.sample(speed, speed > 4, dive, 1 / fps)
        if (frame >= fps && contact !== "glide") observed.push(contact)
      }
      return observed
    }
    assert.deepEqual(entries(0, 0), [])
    const paired = entries(2.6, 0)
    assert.ok(paired.length >= 2 && paired.every((side) => side === "both"))
    const fast = entries(4.63, 0)
    assert.ok(fast.length >= 6 && fast.every((side, i) => side !== "both" && side !== fast[i - 1]))
    assert.deepEqual(entries(4.63, 1), [])
  }
  const contacts = new WaterContacts()
  const touch = (time: number, stroke: SwimContact, wet = true) => {
    contacts.begin(time)
    contacts.touch("diver", 0, 0, 0, wet, 0, 4.63, false, stroke)
    return contacts.finish()
  }
  assert.equal(touch(0, "glide"), 0)
  assert.ok(contacts.wakes[3] < 0.3)
  assert.equal(contacts.propWash[1], 1)
  assert.ok(contacts.propWash[2] > 1 && contacts.propWash[3] > contacts.wakes[3])
  assert.equal(touch(1, "glide"), 0)
  assert.equal(touch(2, "both"), 2)
  assert.ok(contacts.impacts[0] > 0 && contacts.impacts[4] < 0)
  assert.equal(touch(3, "left"), 1)
  assert.ok(contacts.impacts[0] < 0 && contacts.impacts[2] > 1)
  assert.equal(touch(4, "right"), 1)
  assert.ok(contacts.impacts[0] > 0 && contacts.impacts[2] > 1)
  assert.equal(touch(5, "both", false), 0)
  assert.ok(contacts.propWash.every((value) => value === 0))
})
