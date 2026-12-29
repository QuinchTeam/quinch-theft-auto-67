import assert from "node:assert/strict"
import { test } from "node:test"
import { Battle } from "../server/battle.js"
import { fireBeam } from "../server/combat.js"
import { feet } from "../server/movement.js"
import { equipRunes, rollJester, stepRunes } from "../server/runes.js"
import { Simulation } from "../server/simulation.js"
import { Car, Player, WorldState } from "../server/state.js"
import type { Attack, Effect } from "../shared/actions.js"
import { beaconRange } from "../shared/battle.js"
import { chassisY } from "../shared/driving.js"
import {
  BUFF_MS,
  DASH_MS,
  SNIPER_MS,
  channelMs,
  drawMs,
  emptyRunes,
  type AttackRunes,
  type Rune,
} from "../shared/runes.js"
import { trees } from "../shared/terrain.js"
import { SPAWN } from "../shared/world.js"

function traveler(x: number, z: number, weapon = 0) {
  return new Player({
    name: "Scout",
    x,
    z,
    stance: "stand",
    sprint: false,
    jump: 0,
    lift: 0,
    climbing: false,
    weapon,
    aiming: false,
    yaw: 0,
    pitch: 0,
  })
}

function range(weapon: number, primary: Rune | "", extra: Rune | "" = "") {
  const me = traveler(-2, -3, weapon)
  assert.ok(equipRunes(me, { mini: primary, superRune: primary, extra }))
  const events: Effect[] = []
  const hits: { id: string; attack: Attack; runes?: AttackRunes }[] = []
  const players = new Map([["me", me]])
  const sim = new Simulation(players, (event) => events.push(event), undefined, undefined, {
    targets: () => [],
    hit: (_, target, attack, runes) => hits.push({ id: target.id, attack, runes }),
  })
  function target(id: string, distance: number, offset = 0) {
    const p = traveler(me.x + offset, me.z + distance)
    players.set(id, p)
    return p
  }
  function send(action: string, data = {}) {
    sim.input("me", { action, weapon, yaw: 0, ...data })
  }
  function step(ms: number, renew?: object) {
    while (ms > 0) {
      if (renew) send("move", { x: 0, z: 0, ...renew })
      const frame = Math.min(ms, 50)
      stepRunes(me, frame)
      sim.step(frame)
      ms -= frame
    }
  }
  function fire(ms = 0, aim = {}) {
    send("down", aim)
    step(ms, aim)
    send("up", aim)
  }
  return { me, sim, events, hits, target, send, step, fire }
}

test("Archmage taps strike instantly and a half-second channel casts one wider piercing beam", () => {
  const { me, fire, target, send, step, hits, events } = range(4, "arcane")
  target("far", 7, 0.8)
  target("near", 4)
  fire()
  assert.deepEqual(hits.map((hit) => hit.attack), ["lightning"])
  assert.ok(events[0].kind === "beam" && events[0].style === "lightning")
  step(219)
  fire()
  assert.equal(hits.length, 1)
  step(1)
  fire()
  assert.equal(hits.length, 2)
  send("down")
  step(channelMs(me) - 1, {})
  assert.equal(hits.length, 2)
  step(1, {})
  assert.deepEqual(hits.slice(2).map(({ id, attack }) => [id, attack]), [["near", "storm"], ["far", "storm"]])
  step(1100, {})
  send("up")
  assert.equal(events.filter((e) => e.kind === "beam" && e.style === "storm").length, 1)
  assert.ok(!events.some((e) => e.kind === "orb"))
})

test("both blue arrows can hit the same target and retain their runes after launch", () => {
  for (const charged of [false, true]) {
    const { me, fire, target, step, hits, events } = range(1, "sharpshooter", "jester")
    target("near", 4)
    target("far", 8)
    fire(drawMs(me) - (charged ? 0 : 1))
    const arrows = events.filter((e) => e.kind === "arrow")
    assert.equal(arrows.length, 2)
    assert.ok(arrows.every((arrow) => arrow.blue && arrow.charged === charged))
    assert.notEqual(arrows[0].id, arrows[1].id)
    assert.notEqual(arrows[0].origin.x, arrows[1].origin.x)
    assert.deepEqual(arrows[0].velocity, arrows[1].velocity)
    assert.ok(equipRunes(me, emptyRunes))
    step(400)
    assert.equal(hits.filter((h) => h.id === "near").length, 2)
    assert.equal(hits.filter((h) => h.id === "far").length, charged ? 2 : 0)
    assert.ok(hits.every((h) => h.attack === (charged ? "frostFireArrow" : "frostArrow")))
    assert.ok(hits.every((h) => h.runes?.power === "sharpshooter" && h.runes.canCrit))
  }
})

test("a twin volley cannot hit a fresh respawn, but both piercing arrows still reach the next body", (t) => {
  t.mock.method(Math, "random", () => 0.01)
  for (const charged of [false, true]) {
    const world = new WorldState()
    const archer = traveler(SPAWN.x, SPAWN.z - 4, 1)
    const victim = traveler(SPAWN.x, SPAWN.z)
    const survivor = traveler(SPAWN.x, SPAWN.z + 2)
    victim.health = 100
    world.players.set("archer", archer)
    world.players.set("victim", victim)
    world.players.set("survivor", survivor)
    assert.ok(equipRunes(archer, { mini: "sharpshooter", superRune: "sharpshooter", extra: "jester" }))
    assert.ok(equipRunes(survivor, { mini: "behemoth", superRune: "behemoth", extra: "" }))
    let now = 0
    const battle = new Battle(world, () => {}, (id) => sim.respawn(id))
    const sim = new Simulation(world.players, () => {}, () => now, world, battle)
    sim.input("archer", { action: "down", weapon: 1 })
    if (charged) now += drawMs(archer)
    sim.input("archer", { action: "up", weapon: 1 })
    for (let i = 0; i < 6; i++) sim.step(50)
    assert.equal(victim.deaths, 1)
    assert.equal(archer.kills, 1)
    assert.equal(victim.health, victim.maxHealth)
    assert.equal(victim.hitsTaken, 1)
    assert.equal(survivor.hitsTaken, charged ? 2 : 1)
  }
})

test("the sniper fires once on press, hits only the first target and never queues a held shot", () => {
  const { me, fire, target, send, step, hits, events } = range(3, "sharpshooter")
  target("far", 8)
  target("near", 4)
  send("down", { trigger: 1 })
  assert.equal(me.sniperMs, SNIPER_MS)
  assert.deepEqual(hits.map(({ id, attack }) => [id, attack]), [["near", "sniper"]])
  assert.ok(events[0].kind === "beam" && events[0].style === "sniper")
  step(2500, { trigger: 1 })
  send("up", { trigger: 1 })
  assert.equal(hits.length, 1)
  fire()
  assert.equal(hits.length, 2)
  step(SNIPER_MS - 1)
  send("down", { trigger: 2 })
  step(2500, { trigger: 2 })
  send("up", { trigger: 2 })
  assert.equal(hits.length, 2)
  fire()
  assert.equal(hits.length, 3)
  assert.ok(!events.some((e) => e.kind === "bullet"))
})

test("only visible beacons can intercept a single-target shot", () => {
  const shooter = traveler(-2, -3, 3)
  shooter.lift = 120
  const { x, z } = shooter
  const y = feet(shooter)
  const hits: string[] = []
  for (const style of ["sniper", "lightning"] as const) {
    for (const distance of [beaconRange, beaconRange + 1]) {
      fireBeam("1", "shooter", shooter, "crouch", {
        players: new Map([["shooter", shooter]]),
        emit() {},
        displace() {},
        hooks: {
          targets: () => [
            { x, y, z: z + distance, kind: "spawn", id: "beacon", height: 1.54, radius: 0.54 },
            { x, y, z: z + 60, kind: "boss", id: "enemy", height: 3, radius: 1 },
          ],
          hit: (_, target) => hits.push(target.id),
        },
      }, undefined, style)
    }
  }
  assert.deepEqual(hits, ["beacon", "enemy", "beacon", "enemy"])
})

test("an expired Wild Card sniper cannot become automatic fire under the same held trigger", (t) => {
  const { me, send, step, events } = range(3, "jester")
  rollJester(me, () => 0.55)
  me.buffMs = 200
  t.mock.method(Math, "random", () => 0.01)
  send("down", { trigger: 1 })
  assert.ok(events[0].kind === "beam" && events[0].style === "sniper")
  step(750)
  assert.equal(me.buff, "")
  step(1200, { trigger: 1 })
  send("up", { trigger: 1 })
  assert.equal(events.filter((e) => e.kind === "beam").length, 1)
  assert.ok(!events.some((e) => e.kind === "bullet"))
  send("down", { trigger: 2 })
  send("up", { trigger: 2 })
  assert.equal(me.buff, "arcane")
  assert.equal(events.filter((e) => e.kind === "bullet").length, 1)
})

test("attacks with any weapon never spend Breakthrough", () => {
  for (let weapon = 0; weapon <= 6; weapon++) {
    const { me, fire, step, events } = range(weapon, "sharpshooter", "brute")
    fire()
    step(200)
    assert.equal(me.dashMs, 0)
    assert.equal(me.z, -3)
    assert.ok(!events.some((e) => e.kind === "burst"))
  }
})

test("Breakthrough follows the camera independently of movement, aiming and Wild Card", () => {
  const { me, send, step, events, hits } = range(3, "jester", "brute")
  send("move", { x: 0, z: -1 })
  send("dash", { yaw: Math.PI / 2, pitch: -0.8 })
  step(150)
  assert.equal(me.z, -3)
  assert.ok(Math.abs(me.x - 2) < 0.001)
  assert.equal(me.buff, "")
  assert.equal(me.buffMs, 0)
  assert.equal(me.sniperMs, 0)
  assert.equal(me.aiming, false)
  assert.equal(hits.length, 0)
  assert.equal(events.length, 1)
  const burst = events[0]
  assert.ok(burst.kind === "burst" && burst.style === "dash" && burst.yaw === Math.PI / 2)
  send("stop")
  step(me.dashMs - 1)
  send("dash")
  assert.equal(events.length, 1)
  step(1)
  send("dash")
  assert.equal(events.length, 2)
})

test("Breakthrough requires the mini, a valid heading and control of an on-foot player", () => {
  const plain = range(0, "")
  plain.send("dash")
  assert.equal(plain.events.length, 0)
  assert.equal(plain.me.dashMs, 0)
  for (const state of [{ stunned: true }, { car: "car" }, { ridingLift: true }, { climbing: true }]) {
    const { me, send, events } = range(0, "brute")
    Object.assign(me, state)
    send("dash")
    assert.equal(events.length, 0)
    assert.equal(me.dashMs, 0)
  }
  const { me, send, events } = range(0, "brute")
  for (const yaw of [null, NaN, Infinity, "0", undefined]) send("dash", { yaw })
  assert.equal(events.length, 0)
  assert.equal(me.dashMs, 0)
})

test("solid cover stops both blue arrows, both Archmage casts, the sniper and Breakthrough", () => {
  for (const weapon of [1, 3, 4]) {
    for (const held of [0, 600]) {
      const { me, target, send, fire, step, hits } = range(weapon, weapon === 4 ? "arcane" : "sharpshooter", "brute")
      const [x, z] = trees[0]
      me.x = x
      me.z = z - 3
      target("hidden", 4.5)
      send("dash")
      fire(held)
      step(500)
      assert.ok(me.z <= z - 0.8 && me.z > z - 1.2)
      assert.equal(hits.length, 0)
    }
  }
})

test("Tailwind and Breakthrough combine sprint speed, one air jump and a four-metre dash", () => {
  const normal = range(1, "")
  const quick = range(1, "sharpshooter", "brute")
  for (const player of [normal, quick]) player.step(300, { z: 1, sprint: true })
  assert.ok(Math.abs((quick.me.z + 3) / (normal.me.z + 3) - 1.35) < 0.001)
  quick.send("stop")
  quick.send("jump")
  quick.step(400)
  quick.send("jump")
  const start = quick.me.z
  quick.send("dash")
  assert.equal(quick.me.dashMs, DASH_MS)
  quick.step(150)
  assert.ok(Math.abs(quick.me.z - start - 4) < 0.01)
  quick.step(250)
  assert.ok(quick.me.jump > 3)
  quick.send("jump")
  quick.send("dash")
  quick.step(850)
  assert.equal(quick.me.jump, 0)
  assert.equal(quick.events.filter((e) => e.kind === "burst").length, 2)
  quick.step(quick.me.dashMs)
  quick.send("jump")
  quick.step(250)
  quick.send("jump")
  quick.send("dash")
  assert.equal(quick.events.filter((e) => e.kind === "burst").length, 4)
})

test("a Brute dash closes on moving targets without carrying the blade through them", () => {
  for (const weapon of [0, 2, 5]) {
    const { me, target, send, fire, step, hits, events, sim } = range(weapon, "brute")
    const running = target("running", 2)
    sim.input("running", { action: "move", x: 0, z: 1, sprint: true })
    send("dash")
    fire()
    step(weapon === 0 ? 150 : weapon === 2 ? 200 : 400)
    assert.ok(me.z > -3 && me.z < running.z)
    assert.equal(hits.length, 1)
    const swing = events.find((e) => "variant" in e)
    assert.equal(swing?.rate, weapon === 0 ? undefined : 1.5)
    assert.equal(hits[0].runes?.power, "brute")
  }
})

test("a long server frame cannot carry Breakthrough across the short side of a parked car", () => {
  const world = new WorldState()
  const me = traveler(959 - 1.3, 915)
  const car = new Car({
    x: 959, y: chassisY(959, 915), z: 915, yaw: 0,
    speed: 0, steer: 0, braking: false, paint: 0, driver: "", exiting: false,
  })
  world.cars.set("blue", car)
  world.players.set("me", me)
  assert.ok(equipRunes(me, { ...emptyRunes, mini: "brute" }))
  const sim = new Simulation(world.players, () => {}, undefined, world)
  sim.input("me", { action: "dash", yaw: Math.PI / 2 })
  sim.step(100)
  sim.step(50)
  assert.ok(me.x <= car.x - 1.23)
  assert.equal(me.car, "")
})

test("Tailwind, Frenzy at five stacks and Golem slow all affect the same movement", () => {
  const normal = range(2, "")
  const combined = range(2, "brute", "sharpshooter")
  combined.me.stacks = 5
  combined.me.stackMs = 1000
  combined.me.slowMs = 1000
  for (const player of [normal, combined]) player.step(300, { z: 1, sprint: true })
  const speed = (combined.me.z + 3) / (normal.me.z + 3)
  assert.ok(Math.abs(speed - 1.35 * 1.25 * 0.65) < 0.001)
})

test("stop cancels an in-progress dash, draw and movement without refunding the cooldown", () => {
  const { me, send, step, events } = range(1, "sharpshooter", "brute")
  send("move", { x: 0, z: 1 })
  send("down")
  send("dash")
  step(50)
  const before = me.z
  send("stop")
  send("up")
  step(750)
  assert.equal(me.z, before)
  assert.equal(me.dashMs, DASH_MS - 800)
  assert.ok(!me.aiming && !me.sprint)
  assert.deepEqual(events.map((event) => event.kind), ["burst"])
})

test("Wild Card changing a held AK to a sniper requires a new press to fire", (t) => {
  const { me, send, step, events } = range(3, "jester")
  const roll = t.mock.method(Math, "random", () => 0.01)
  send("down")
  assert.equal(me.buff, "arcane")
  assert.equal(me.buffMs, BUFF_MS)
  roll.mock.mockImplementation(() => 0.55)
  me.buffMs = 100
  step(500, {})
  assert.equal(me.buff, "sharpshooter")
  assert.equal(events.filter((e) => e.kind === "bullet").length, 1)
  assert.ok(!events.some((e) => e.kind === "beam"))
  send("up")
  assert.ok(!events.some((e) => e.kind === "beam"))
  send("down")
  assert.equal(events.filter((e) => e.kind === "beam" && e.style === "sniper").length, 1)
})

test("a sustained punch or whirl refreshes Wild Card on its next attack, with Frenzy affecting only blades", (t) => {
  t.mock.method(Math, "random", () => 0.7)
  for (const weapon of [0, 5]) {
    const { me, send, step, events } = range(weapon, "jester")
    rollJester(me, () => 0.01)
    me.buffMs = 450
    send("down")
    step(1800, {})
    send("up")
    const strikes = events.filter((e) => "variant" in e)
    assert.equal(me.buff, "brute")
    assert.equal(strikes[0].rate, undefined)
    assert.ok(strikes.length >= 4)
    assert.equal(strikes.at(-1)?.rate, weapon === 0 ? undefined : 1.5)
  }
})

test("a bomb keeps its Wild Card through the wind-up and fuse even after expiry", () => {
  const { me, target, fire, step, hits } = range(6, "jester")
  rollJester(me, () => 0.99)
  me.buffMs = 50
  target("close", 3)
  fire(0, { pitch: -0.48 })
  step(2600)
  assert.equal(me.buff, "")
  assert.equal(hits[0]?.attack, "bomb")
  assert.equal(hits[0].runes?.power, "jackpot")
})
