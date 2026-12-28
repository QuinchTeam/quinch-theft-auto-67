import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import { Scene } from "@babylonjs/core/scene.js"
import { createTraveler } from "../client/src/characters/traveler.js"
import { createRanged } from "../client/src/effects/ranged.js"
import { Simulation } from "../server/simulation.js"
import { Player } from "../server/state.js"
import { barrier, entry } from "../server/sight.js"
import type { CombatTarget } from "../server/combat.js"
import {
  BULLET_PACE,
  BOMB_CHARGE_MS,
  CHANNEL_MS,
  DRAW_MS,
  type Attack,
  type Effect,
  type Position,
} from "../shared/actions.js"
import { elevation, riverX, trees } from "../shared/terrain.js"
import { veranda } from "../shared/passages.js"

function traveler(x: number, z: number) {
  return new Player({
    name: "Scout",
    x,
    z,
    stance: "stand",
    sprint: false,
    jump: 0,
    lift: 0,
    climbing: false,
    weapon: 0,
    aiming: false,
    yaw: Math.PI,
    pitch: 0,
  })
}

function range(weapon: number, buttonTime?: () => number) {
  const me = traveler(-2, -3)
  const players = new Map([["me", me]])
  const spawns: CombatTarget[] = []
  const events: Effect[] = []
  const hits: { owner: string; target: CombatTarget; attack: Attack }[] = []
  const sim = new Simulation(players, (event) => events.push(event), buttonTime, undefined, {
    targets: () => spawns,
    hit: (owner, target, attack) => hits.push({ owner, target, attack }),
  })
  function send(action: string, data = {}) {
    sim.input("me", { action, weapon, yaw: 0, ...data })
  }
  function tick(frames = 1, keep?: object) {
    for (let i = 0; i < frames; i++) {
      if (keep) send("move", { x: 0, z: 0, ...keep })
      sim.step(50)
    }
  }
  send("equip")
  return { sim, send, tick, me, players, spawns, hits, events }
}

function view(eye: Position, point: Position) {
  const x = point.x - eye.x,
    z = point.z - eye.z
  return {
    eye,
    yaw: Math.atan2(x, z),
    pitch: Math.atan2(point.y - eye.y, Math.hypot(x, z)),
  }
}

test("the first hit coincides with the centered view ray at different zooms and stances", () => {
  for (const weapon of [1, 3]) {
    for (const stance of ["stand", "crouch", "crawl"]) {
      for (const distance of [0.74, 3.5, 5.9, 12]) {
        const { send, me, tick, players, events } = range(weapon)
        const target = traveler(-1.63, 3.4)
        players.set("target", target)
        const eye = { x: me.x + 0.08, y: 26 + distance * 0.2, z: me.z - distance }
        const point = { x: target.x, y: elevation(target.x, target.z) + 1.09, z: target.z }
        const aim = view(eye, point)
        send("move", { x: -1, z: 0, stance, ...aim })
        send("down", aim)
        send("up", aim)
        assert.ok(Math.abs(me.yaw - aim.yaw) < 1e-8)
        tick(4)
        const hit = events.find((e) => e.kind === "impact")
        assert.ok(hit?.hit)
        const ray = view(eye, hit.at)
        assert.ok(Math.abs(ray.yaw - aim.yaw) < 1e-7)
        assert.ok(Math.abs(ray.pitch - aim.pitch) < 1e-7)
      }
    }
  }
})

test("looking down makes a low archer place the arrow on the exact reticle ground point", () => {
  const { me, send, tick, events } = range(1)
  const point = { x: -2, y: elevation(-2, 0.5), z: 0.5 }
  const aim = view({ x: me.x, y: 28, z: me.z - 4 }, point)
  send("move", { x: 0, z: 0, stance: "crawl" })
  send("down", aim)
  send("up", aim)
  tick(6)
  const impact = events.find((e) => e.kind === "impact")
  assert.ok(impact && !impact.hit)
  assert.ok(Math.hypot(impact.at.z - point.z, impact.at.y - point.y) < 0.015)
})

test("vertical shots hit cylinder caps and grazing rounds cannot step through a target", () => {
  const target = { id: "p", kind: "player", x: 0, z: 0, y: 2, radius: 0.44, height: 2 } as const
  assert.equal(entry({ x: 0, y: 6, z: 0 }, { x: 0, y: -10, z: 0 }, target, 0, 1), 0.2)
  assert.equal(entry({ x: 0, y: 0, z: 0 }, { x: 0, y: 8, z: 0 }, target, 0, 1), 0.25)
  assert.equal(entry({ x: 0.45, y: 6, z: 0 }, { x: 0, y: -10, z: 0 }, target, 0, 1), Infinity)
  assert.ok(entry({ x: -1, y: 3, z: 0.4399 }, { x: 165, y: 0, z: 0 }, target, 0, 0.05) < 1 / 165)
})

test("invalid eye positions cannot move a weapon or contaminate a shot", () => {
  for (const eye of [
    { x: 0, y: 99_000, z: 0 },
    { x: Infinity, y: NaN, z: 3 },
    { x: "2", y: 24, z: 4 },
    null,
  ]) {
    const { me, send, events } = range(3)
    send("down", { eye, pitch: NaN })
    const shot = events[0]
    assert.ok(shot.kind === "bullet")
    assert.deepEqual(shot.origin, { x: me.x, z: me.z, y: elevation(me.x, me.z) + 1.54 })
    assert.ok(shot.velocity.z > 0 && shot.velocity.x === 0 && shot.velocity.y === 0)
  }
})

test("AK taps fire once, automatic fire tracks the view and slows the player only while held", () => {
  const tap = range(3)
  tap.players.set("near", traveler(-2, 0))
  tap.players.set("far", traveler(-2, 2))
  tap.send("down")
  tap.send("up")
  tap.tick(10)
  assert.deepEqual(
    tap.hits.map((h) => [h.owner, h.target.id, h.attack]),
    [["me", "near", "bullet"]],
  )
  assert.equal(tap.events.filter((e) => e.kind === "bullet").length, 1)
  const held = range(3),
    free = range(3)
  held.send("down")
  const move = { x: 0, z: 1, yaw: Math.PI / 2 }
  held.tick(19, move)
  free.tick(19, move)
  const shots = held.events.filter((e) => e.kind === "bullet")
  assert.equal(shots.length, 10)
  assert.ok(shots[0].velocity.z > 160 && shots[9].velocity.x > 160)
  assert.ok(Math.abs((held.me.z + 3) / (free.me.z + 3) - BULLET_PACE) < 0.001)
  held.send("up")
  held.tick(15, move)
  assert.equal(held.events.filter((e) => e.kind === "bullet").length, 10)
  assert.equal(held.me.aiming, false)
})

test("a slightly late server tick does not slow every subsequent automatic shot", () => {
  let now = 0
  const { send, tick, events } = range(3, () => now)
  const count = () => events.filter((e) => e.kind === "bullet").length
  send("down")
  for (now of [49, 99, 149, 201, 249, 299, 349, 401]) tick(1, {})
  assert.equal(count(), 5)
  now += 800
  tick(4, {})
  assert.equal(count(), 6)
})

test("a slow AK hold stops after 450 ms, resumes on its own trigger and never banks shots", () => {
  const { send, tick, events, me } = range(3)
  const shots = () => events.filter((e) => e.kind === "bullet")
  send("move", { x: 0, z: 1, trigger: 0 })
  send("down", { trigger: 7 })
  tick(8)
  send("move", { x: 0, z: 1, trigger: 7 })
  tick(10)
  const stopped = me.z
  assert.equal(shots().length, 9)
  assert.equal(me.aiming, false)
  tick(14)
  assert.equal(me.z, stopped)
  assert.equal(shots().length, 9)
  send("move", { x: 0, z: 0, trigger: 7, yaw: Math.PI / 2 })
  tick()
  assert.equal(me.aiming, true)
  assert.equal(shots().length, 10)
  assert.ok(shots()[9].velocity.x > 160)
  tick(8)
  assert.equal(shots().length, 14)
  tick(15)
  assert.equal(shots().length, 14)
  send("move", { x: 0, z: 0, trigger: 7 })
  tick()
  assert.equal(shots().length, 15)
  send("up", { trigger: 7 })
  tick(15, { trigger: 7 })
  assert.equal(shots().length, 15)
})

test("movement cannot extend a shot or restore an interrupted press by itself", () => {
  for (const cancel of ["release", "stop", "equip", "ride", "use", "climb", "respawn", "no-trigger"]) {
    const { me, send, sim, tick, events } = range(3)
    send("down", { trigger: 1 })
    tick(24, {})
    const count = () => events.filter((e) => e.kind === "bullet").length
    assert.equal(count(), 5)
    tick(2, { trigger: 2 })
    tick(2, { trigger: 1, weapon: 4 })
    assert.equal(count(), 5)
    if (cancel === "respawn") {
      me.deaths++
      sim.respawn("me")
    } else if (cancel === "release") send("up", { trigger: 1 })
    else if (cancel === "no-trigger") send("move", { x: 0, z: 0, trigger: 0 })
    else send(cancel)
    tick(20, { trigger: 1, life: 0 })
    assert.equal(count(), 5, cancel)
    assert.equal(me.aiming, false)
  }
})

test("an AK resuming one tick after its missed shot starts a fresh 100 ms interval", () => {
  const { send, tick, events } = range(3)
  const shots = () => events.filter((e) => e.kind === "bullet").length
  send("down", { trigger: 1 })
  tick(11)
  assert.equal(shots(), 5)
  send("move", { x: 0, z: 0, trigger: 1 })
  assert.equal(shots(), 6)
  tick()
  assert.equal(shots(), 6)
  tick()
  assert.equal(shots(), 7)
})

test("a resumed draw keeps its charge and a resumed channel spends only one beam", () => {
  for (const weapon of [1, 4]) {
    const { send, tick, events, me } = range(weapon)
    send("down", { trigger: 5 })
    tick(24)
    assert.equal(events.length, 0)
    assert.equal(me.aiming, false)
    tick(1, { trigger: 5 })
    assert.equal(me.aiming, weapon === 1)
    assert.equal(events.length, weapon === 1 ? 0 : 1)
    tick(24)
    tick(1, { trigger: 5 })
    assert.equal(me.aiming, weapon === 1)
    send("up", { trigger: 5 })
    tick(25, { trigger: 5 })
    const shots = events.filter((e) => "owner" in e)
    assert.equal(shots.length, 1)
    if (weapon === 1) assert.ok(shots[0].kind === "arrow" && shots[0].charged)
    else assert.equal(shots[0].kind, "beam")
  }
})

test("a stale release cannot shoot, and a new tap cannot inherit an old draw or channel", () => {
  for (const weapon of [1, 4])
    for (const dropped of [true, false]) {
      const { send, tick, events } = range(weapon)
      send("down", { trigger: 2 })
      tick(24)
      if (!dropped) send("up", { trigger: 2 })
      assert.equal(events.length, 0)
      send("down", { trigger: 3 })
      send("up", { trigger: 2 })
      assert.equal(events.length, 0)
      send("up", { trigger: 3 })
      assert.equal(events.length, 1)
      if (weapon === 1) assert.ok(events[0].kind === "arrow" && !events[0].charged)
      else assert.equal(events[0].kind, "orb")
    }
})

test("a full-speed bullet finds the thin veranda railing within a single tick", () => {
  const origin = { x: veranda.x, y: veranda.y + 0.55, z: veranda.z - 4 }
  const velocity = { x: 0, y: 0, z: 165 }
  const contact = barrier(origin, velocity, 0, 0.05)
  assert.ok(Math.abs(contact * velocity.z - (4 - 1.615 - 0.07)) < 0.002)
})

test("wand tap splashes once on contact and reaches only unshielded bodies in its radius", () => {
  const { players, spawns, send, tick, events, hits } = range(4)
  players.set("front", traveler(-2, 1))
  players.set("nearby", traveler(-4, 1))
  players.set("outside", traveler(-7, 1))
  spawns.push({ id: "me", kind: "spawn", x: -2, y: 24, z: 0, radius: 0.4, height: 2 })
  spawns.push({ id: "nearby", kind: "spawn", x: -1, y: 24, z: 1, radius: 0.4, height: 2 })
  send("down")
  tick(6, {})
  assert.equal(events.length, 0)
  send("up")
  assert.equal(events[0].kind, "orb")
  assert.equal(hits.length, 0)
  tick(6)
  assert.deepEqual(
    hits.map(({ target: t, attack }) => [t.kind, t.id, attack]),
    [
      ["spawn", "nearby", "orb"],
      ["player", "front", "orb"],
      ["player", "nearby", "orb"],
    ],
  )
  assert.equal(events.filter((e) => e.kind === "impact").length, 1)
})

test("one second of channeling emits a single beam through aligned players and spawnpoints", () => {
  const { players, spawns, send, tick, events, hits, me } = range(4)
  players.set("other", traveler(-2, 1))
  players.set("off-axis", traveler(-1, 1))
  spawns.push({ id: "other", kind: "spawn", x: -2, y: 24, z: 4, radius: 0.46, height: 2 })
  spawns.push({ id: "me", kind: "spawn", x: -2, y: 24, z: -1, radius: 0.46, height: 2 })
  send("down")
  tick(19, {})
  assert.equal(events.length, 0)
  assert.ok(me.aiming)
  tick(1, {})
  assert.equal(events[0].kind, "beam")
  assert.deepEqual(
    hits.map(({ target, attack }) => [target.kind, target.id, attack]),
    [
      ["spawn", "other", "beam"],
      ["player", "other", "beam"],
    ],
  )
  tick(28, {})
  send("up")
  assert.equal(events.filter((e) => e.kind === "beam").length, 1)
  assert.ok(!events.some((e) => e.kind === "orb"))
  assert.equal(me.aiming, false)
})

test("wand release between simulation ticks resolves on the correct side of the one second threshold", () => {
  for (const hold of [CHANNEL_MS - 1, CHANNEL_MS, CHANNEL_MS + 17]) {
    let clock = 110
    const { send, events } = range(4, () => clock)
    send("down")
    clock += hold
    send("up")
    assert.equal(events[0].kind, hold >= CHANNEL_MS ? "beam" : "orb")
  }
})

test("solid cover stops fire arrows, bullets, orb blasts, beams and supercharged bombs", () => {
  for (const [weapon, held] of [
    [1, DRAW_MS],
    [3, 0],
    [4, 0],
    [4, CHANNEL_MS],
    [6, BOMB_CHARGE_MS],
  ]) {
    let clock = 10
    const { send, tick, me, players, hits, events } = range(weapon, () => clock)
    const [x, z] = trees[0]
    me.x = x
    me.z = z - 3
    players.set("hidden", traveler(x, z + 1.3))
    send("down")
    clock += held
    send("up")
    clock += 300
    tick(6)
    assert.equal(hits.length, 0)
    const impact = events.find((e) => e.kind === "impact")
    assert.ok(impact && !impact.hit && impact.at.z < z)
  }
})

test("a deployable and its owner can each take one hit from the same piercing shot or spin", () => {
  for (const weapon of [1, 2]) {
    const { send, players, spawns, tick, hits } = range(weapon)
    players.set("rival", traveler(-2, -1.3))
    spawns.push({ id: "rival", kind: "spawn", x: -2, y: 24, z: -2, radius: 0.4, height: 2 })
    send("down")
    tick(19, {})
    send("up")
    tick(16)
    assert.deepEqual(hits.map(({ target: t }) => t.kind).sort(), ["player", "spawn"])
    assert.ok(hits.every(({ attack }) => attack === (weapon === 1 ? "fireArrow" : "spin")))
  }
})

test("a simultaneous strike resolves the beacon first, while a piercing arrow keeps travel order", () => {
  for (const weapon of [0, 1, 2]) {
    const { me, send, players, spawns, tick, hits } = range(weapon)
    me.yaw = 0
    players.set("rival", traveler(-2, -1.9))
    spawns.push({ id: "rival", kind: "spawn", x: -2, y: 24, z: -1.25, radius: 0.4, height: 2 })
    send("down")
    if (weapon === 1) tick(19, {})
    send("up")
    tick(8)
    assert.deepEqual(
      hits.map(({ target }) => target.kind),
      weapon === 1 ? ["player", "spawn"] : ["spawn", "player"],
    )
  }
})

test("respawning clears flights and trails but preserves confirmed contacts", (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const material = new Material("test", scene)
  const actor = createTraveler(material, true)
  const impacts: string[] = []
  const ranged = createRanged(material, material, (event) => {
    impacts.push(event.id)
    return false
  })
  const shot = { owner: "me", origin: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 31 } }
  ranged.play({ kind: "orb", id: "pending", ...shot }, actor, 0)
  ranged.play({ kind: "arrow", id: "piercing", charged: true, ...shot }, actor, 0)
  ranged.play({ kind: "impact", id: "piercing", at: shot.origin, hit: true, through: true, age: 0.1 }, actor, 0)
  assert.ok(scene.getMeshByName("energy orb") && scene.getMeshByName("arrow trail"))
  actor.root.dispose()
  ranged.update(0.03)
  for (const name of ["energy orb", "orb trail", "flying arrow", "arrow trail"]) {
    assert.ok(!scene.getMeshByName(name), name)
  }
  ranged.update(0.2)
  assert.deepEqual(impacts, ["piercing"])
})

test("melee reach follows a swimmer's torso above the waterline", () => {
  const { me, send, tick, hits, players } = range(0)
  me.z = 74
  me.x = riverX(me.z)
  me.yaw = 0
  players.set("swimmer", traveler(me.x, me.z + 1.1))
  send("down")
  send("up")
  tick(5)
  assert.deepEqual(
    hits.map(({ attack }) => attack),
    ["punch"],
  )
})

test("an interruption cannot keep firing or finish a cast", () => {
  for (const weapon of [3, 4])
    for (const cancel of ["stop", "equip", "timeout", "respawn", "ride", "use", "climb"]) {
      const { send, sim, tick, events } = range(weapon)
      send("down")
      if (cancel === "respawn") sim.respawn("me")
      else if (cancel !== "timeout") send(cancel, { weapon: 0 })
      tick(30, cancel === "timeout" ? undefined : {})
      const count = events.filter((e) => "owner" in e).length
      send("up")
      tick(30)
      assert.ok(count <= (weapon === 3 ? (cancel === "timeout" ? 5 : 1) : 0))
      assert.equal(events.filter((e) => "owner" in e).length, count)
    }
})
