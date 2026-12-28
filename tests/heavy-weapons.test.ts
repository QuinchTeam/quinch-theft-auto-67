import assert from "node:assert/strict"
import { test } from "node:test"
import { orbitFrame } from "../client/src/camera/orbit.js"
import type { CombatTarget } from "../server/combat.js"
import { feet } from "../server/movement.js"
import { Simulation } from "../server/simulation.js"
import { Player } from "../server/state.js"
import {
  BOMB_CHARGE_MS,
  BOMB_FUSE_MS,
  BOMB_SPEED,
  BOMB_THROW_MS,
  HOLD_MS,
  SUPER_BOMB_SPEED,
  bombPosition,
  strikeTiming,
  type Attack,
  type Effect,
} from "../shared/actions.js"
import { damage } from "../shared/battle.js"
import { bossSpecs } from "../shared/bosses.js"
import { elevation } from "../shared/terrain.js"

function range(weapon: 5 | 6) {
  const { x, z } = bossSpecs.ogre
  const p = new Player({
    name: "Alon",
    x,
    z,
    jump: 0,
    lift: 0,
    stance: "stand",
    sprint: false,
    climbing: false,
    weapon,
    aiming: false,
    yaw: 0,
    pitch: 0,
  })
  let now = 0
  const targets: CombatTarget[] = []
  const hits: [string, Attack][] = []
  const events: Effect[] = []
  const players = new Map([["me", p]])
  const simulation = new Simulation(
    players,
    (e) => events.push(e),
    () => now,
    undefined,
    {
      targets: () => targets,
      hit: (owner, t, a) => {
        assert.equal(owner, "me")
        hits.push([t.id, a])
      },
    },
  )
  function input(action: string, extra = {}) {
    simulation.input("me", { action, weapon, trigger: 1, yaw: 0, ...extra })
  }
  function step(ms: number, keep?: object, frame = 50) {
    while (ms > 0) {
      if (keep) input("move", { x: 0, z: 0, ...keep })
      const dt = Math.min(ms, frame)
      now += dt
      simulation.step(dt)
      ms -= dt
    }
  }
  function body(id: string, dx: number, dz: number, radius = 0.35) {
    const target: CombatTarget = {
      x: x + dx,
      y: elevation(x + dx, z + dz),
      z: z + dz,
      id,
      radius,
      kind: "boss",
      height: 2,
    }
    targets.push(target)
    return target
  }
  function release(ms = 0, aim = {}) {
    input("down", aim)
    step(ms, aim)
    input("up", aim)
  }
  return { p, input, step, hits, events, body, release, simulation, x, z }
}

test("the claymore winds up, sweeps wider and hits harder than a sword cut", () => {
  const { input, step, hits, body, release, events, p } = range(5)
  for (const weapon of [7, -1, 3.1, "2", null, NaN]) input("equip", { weapon })
  assert.equal(p.weapon, 5)
  assert.ok(strikeTiming("cleave", 0).seconds > strikeTiming("cut", 0).seconds)
  assert.ok(damage.cleave > damage.cut)
  body("front", 0, 3)
  body("near side", -3.2, 0.7)
  body("back", 0, -2)
  body("giant", 0, 6.4, 3.3)
  release(60)
  step(470)
  assert.equal(events[0]?.kind, "cleave")
  assert.equal(hits.length, 0)
  step(1000)
  assert.deepEqual(hits, [
    ["front", "cleave"],
    ["near side", "cleave"],
    ["giant", "cleave"],
  ])
})

test("whirl covers all directions once a turn, runs as long as held, and releases immediately", () => {
  const { input, step, p, hits, events, body, z } = range(5)
  for (let i = 0; i < 4; i++)
    body(String(i), 3 * Math.cos((i * Math.PI) / 2), 3 * Math.sin((i * Math.PI) / 2))
  input("down")
  step(HOLD_MS - 1, {})
  assert.ok(!p.spinning && !events.length)
  step(1, {})
  assert.ok(p.spinning)
  step(620 * 4, {}, 31)
  for (let i = 0; i < 4; i++)
    assert.equal(hits.filter(([id, kind]) => id === String(i) && kind === "whirl").length, 4)
  step(600, { z: 1 })
  const walk = p.z - z
  step(600, { z: 1, sprint: true })
  assert.ok(p.sprint && p.spinning && p.z - z - walk > walk)
  step(12000, {}, 70)
  const count = events.filter((e) => e.kind === "whirl").length
  assert.ok(count > 23)
  input("up")
  assert.ok(!p.spinning)
  step(2000, {})
  assert.equal(events.filter((e) => e.kind === "whirl").length, count)
})

test("a sprint jump tap launches forward, then hits once at the real landing position", () => {
  const { input, step, events, body, hits, p, z } = range(5)
  body("launch", 0, 1)
  body("landing", -1.8, 12.6)
  body("edge", 3.5, 12.6)
  body("far", 8, 12.6)
  input("move", { x: 0, z: 1, sprint: true })
  input("jump")
  step(130)
  input("down")
  input("up")
  step(250)
  assert.ok(p.jump && p.z > z + 4)
  assert.equal(events[0]?.kind, "plunge")
  assert.equal(hits.length, 0)
  step(500)
  assert.equal(p.jump, 0)
  assert.ok(p.z > z + 11)
  assert.deepEqual(hits, [
    ["landing", "plunge"],
    ["edge", "plunge"],
  ])
  const shocks = events.filter((e) => e.kind === "impact" && e.attack === "plunge")
  assert.equal(shocks.length, 1)
  assert.ok(shocks[0]?.kind === "impact" && Math.abs(shocks[0].at.y - feet(p)) < 0.45)
})

test("a standing jump and a running ground attack both stay basic cleaves", () => {
  for (const jump of [false, true]) {
    const { input, step, release, events } = range(5)
    if (jump) input("jump")
    else input("move", { x: 0, z: 1, sprint: true })
    step(100)
    release()
    step(1000)
    assert.equal(events[0].kind, "cleave")
  }
})

test("a normal bomb takes 1000 ms to throw and only starts its 1000 ms fuse at landing", () => {
  const { release, step, hits, events, body, x, z } = range(6)
  const aim = { pitch: -0.15 }
  release(BOMB_CHARGE_MS - 1, aim)
  assert.deepEqual(events, [{ kind: "throw", id: "me", charged: false }])
  step(BOMB_THROW_MS - 1)
  assert.equal(events.length, 1)
  step(1)
  const grenade = events.find((e) => e.kind === "bomb")
  assert.ok(grenade && !grenade.charged)
  const v = grenade.velocity
  assert.ok(Math.abs(Math.hypot(v.x, v.y, v.z) - BOMB_SPEED) < 1e-5)
  step(500)
  const fuse = events.find((e) => e.kind === "fuse")
  assert.ok(fuse && fuse.id === grenade.id)
  assert.ok(fuse.age > 0 && fuse.age < 0.5)
  const visual = bombPosition(grenade.origin, v, fuse.age, false)
  assert.ok(Math.abs(fuse.at.y - visual.y) < 0.002)
  body("center", fuse.at.x - x, fuse.at.z - z)
  body("near", 5, fuse.at.z - z)
  body("outside", 9, fuse.at.z - z)
  step(Math.ceil(fuse.age * 1000) + BOMB_FUSE_MS - 501, undefined, 77)
  assert.equal(hits.length, 0)
  step(1)
  assert.deepEqual(hits, [
    ["center", "bomb"],
    ["near", "bomb"],
  ])
  assert.ok(events.some((e) => e.kind === "impact" && e.attack === "bomb" && e.id === grenade.id))
  assert.ok(damage.bomb > damage.beam && damage.superBomb > damage.bomb)
})

test("sprinting through the wind-up preserves the release reticle across camera zooms", () => {
  for (const radius of [7.9, 9, 12]) {
    const { p, release, step, events } = range(6)
    const { x, z } = bossSpecs.phoenix
    Object.assign(p, { x, z })
    const pitch = -0.08
    const { eye } = orbitFrame(
      { x, z, y: feet(p) },
      { radius, alpha: -Math.PI / 2, beta: Math.PI / 2 + pitch },
      0,
      1,
      16,
    )
    release(0, { eye, pitch })
    step(2500, { z: 1, sprint: true })
    const shot = events.find((e) => e.kind === "bomb")
    const fuse = events.find((e) => e.kind === "fuse")
    assert.ok(shot && shot.origin.z > z + 7)
    assert.ok(fuse && Math.abs(fuse.at.z - z - 2.25 / Math.tan(-pitch)) < 0.05, JSON.stringify(fuse))
  }
})

test("repeated taps cannot shorten or restart a one-second throw", () => {
  const { release, step, events } = range(6)
  const count = () => events.filter((e) => e.kind === "bomb").length
  for (let i = 0; i < 3; i++) {
    release()
    for (let frame = 0; frame < 9; frame++) {
      step(100)
      release()
    }
    step(99)
    assert.equal(count(), i)
    step(1)
    assert.equal(count(), i + 1)
  }
})

test("a full three seconds produces an instant release and a fast swept impact without a fuse", () => {
  const { input, step, hits, events, body } = range(6)
  body("first", 0, 3.1)
  body("second", -2, 4)
  body("far", 0, 11)
  input("down")
  step(BOMB_CHARGE_MS, {})
  assert.equal(events.length, 0)
  input("up")
  const shot = events.find((e) => e.kind === "bomb")
  assert.ok(shot?.charged && shot.velocity.z === SUPER_BOMB_SPEED)
  step(80)
  assert.deepEqual(hits, [
    ["first", "superBomb"],
    ["second", "superBomb"],
  ])
  step(3000)
  assert.deepEqual(
    events.map((e) => e.kind),
    ["throw", "bomb", "impact"],
  )
})

test("stun cuts off attacks, blocks movement and releases controls one second later", () => {
  const { input, step, p, simulation, events, z } = range(5)
  input("down")
  step(350, {})
  assert.ok(p.spinning)
  simulation.impact("me", { stunMs: 1000 })
  assert.ok(!p.spinning && p.stunned)
  input("jump")
  input("down")
  input("equip", { weapon: 6 })
  step(999, { z: 1, sprint: true })
  assert.equal(p.z, z)
  assert.ok(!p.jump && p.stunned && !p.spinning && p.weapon === 5)
  step(1)
  assert.ok(!p.stunned)
  step(100, { z: 1 })
  assert.ok(p.z > z)
  assert.equal(events.filter((e) => e.kind === "whirl").length, 1)
})

test("switching weapons, death and input timeouts cannot leak an attack", () => {
  for (const cancel of ["equip", "stop", "removed", "stun"]) {
    const { input, step, release, simulation, events } = range(6)
    release()
    step(900)
    if (cancel === "removed") simulation.remove("me")
    else if (cancel === "stun") simulation.impact("me", { stunMs: 1000 })
    else input(cancel, { weapon: 5 })
    step(3000)
    assert.equal(events.length, 1)
  }
  const { input, step, p } = range(5)
  input("down")
  step(330)
  assert.ok(p.spinning)
  step(150)
  assert.ok(!p.spinning)
})

test("cancelling a wind-up leaves the next weapon ready for its first click", () => {
  const { input, step, release, events } = range(6)
  release()
  step(50)
  input("stop")
  for (const action of ["equip", "down", "up"]) input(action, { weapon: 3 })
  assert.deepEqual(
    events.map((e) => e.kind),
    ["throw", "bullet"],
  )
  step(2000)
  assert.ok(!events.some((e) => e.kind === "bomb"))
})

test("a high throw keeps falling for as long as it takes to land", () => {
  const { p, step, release, events } = range(6)
  // Start high enough to throw past the five-second mark before landing.
  p.jump = 285
  release(0, { pitch: Math.PI / 2 })
  step(BOMB_THROW_MS + 5000)
  assert.equal(
    events.some((e) => e.kind === "fuse"),
    false,
  )
  step(5000)
  const fuse = events.find((e) => e.kind === "fuse")
  assert.ok(fuse && fuse.age > 5)
  assert.ok(Math.abs(fuse.at.y - elevation(fuse.at.x, fuse.at.z)) < 0.01)
  assert.equal(events.filter((e) => e.kind === "impact").length, 1)
})
