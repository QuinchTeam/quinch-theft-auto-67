import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import { Scene } from "@babylonjs/core/scene.js"
import { beaconEffects } from "../client/src/effects/beacon.js"
import { beacons } from "../client/src/world/props/beacons.js"
import { Battle } from "../server/battle.js"
import { feet } from "../server/movement.js"
import { Simulation } from "../server/simulation.js"
import { Player, Car, WorldState } from "../server/state.js"
import type { SavedBeacon } from "../server/store.js"
import { CHANNEL_MS, DRAW_MS, type Attack, type Position } from "../shared/actions.js"
import {
  beaconHealth,
  damage,
  healRadius,
  maxHealth,
  rankings,
  recallMs,
  summonMs,
  type BattleEvent,
} from "../shared/battle.js"
import { bossKinds, bossSpecs } from "../shared/bosses.js"
import { spawns } from "../shared/world.js"
import { liftAt } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { upperSquare } from "../shared/metro/transit.js"

test("a respawn relay retracts under its owner and stays visible to attackers", (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const show = beacons(new Material("test", scene))
  const pin = { key: 1, x: 12, y: 8, z: 5, mine: true, health: beaconHealth }
  show([pin], pin, 0)
  const base = scene.getMeshByName("spawn relay")!
  const crystal = scene.getMeshByName("locator crystal")!
  assert.ok(base.scaling.y <= 0.1 && !crystal.isEnabled())
  show([pin], { ...pin, x: pin.x + 0.6 }, 0.2)
  assert.ok(base.scaling.y > 0.1 && base.scaling.y < 1)
  show([pin], { ...pin, y: pin.y + 4 }, 0.6)
  assert.ok(base.scaling.y === 1 && crystal.isEnabled())
  show([{ ...pin, key: 2, mine: false }], pin, 1)
  assert.ok(base.isDisposed() && crystal.isDisposed())
  assert.equal(scene.getMeshByName("spawn relay")!.scaling.y, 1)
  assert.ok(scene.getMeshByName("locator crystal")!.isEnabled())
  show([], pin, 1.2)
  assert.equal(scene.meshes.length, 0)
})

test("the healing boundary belongs to the injured owner and disappears when the beacon breaks", (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const { range } = beaconEffects(new Material("glow", scene))
  const home = { key: 1, x: -2, y: elevation(-2, 1), z: 1, mine: true, health: beaconHealth }
  range([{ ...home, mine: false }], home, 1)
  range([home], home, maxHealth)
  range([home], { ...home, y: home.y + 5 }, 1)
  assert.equal(scene.meshes.length, 0)
  range([home], { ...home, x: home.x + healRadius + 1 }, 1)
  const ring = scene.getMeshByName("healing range")!
  assert.ok(ring.isVisible)
  range([home], home, maxHealth)
  assert.ok(!ring.isVisible)
  range([home], home, 1)
  assert.ok(ring.isVisible)
  range([], home, 1)
  assert.ok(ring.isDisposed())
})

function traveler(name: string, x: number, z: number) {
  return new Player({
    name,
    x,
    z,
    stance: "stand",
    sprint: false,
    jump: 0,
    lift: 0,
    climbing: false,
    weapon: 0,
    aiming: false,
    yaw: 0,
    pitch: 0,
  })
}

function arena() {
  const state = new WorldState()
  const shooter = traveler("Sam", -2, -3)
  const other = traveler("Lee", -2, 1)
  state.players.set("a", shooter)
  state.players.set("b", other)
  const history: { id: string; event: BattleEvent }[] = []
  const saves: { id: string; beacon?: SavedBeacon }[] = []
  const respawns: Position[] = []
  let now = 0
  const battle = new Battle(
    state,
    (id, event) => history.push({ id, event }),
    (id, point, reason) => {
      if (reason === "recall") simulation.recall(id)
      else simulation.respawn(id)
      respawns.push(point)
    },
    undefined,
    (id, beacon) => saves.push({ id, beacon }),
  )
  const simulation = new Simulation(
    state.players,
    () => {},
    () => now,
    state,
    battle,
  )
  function tick(ms: number) {
    while (ms > 0) {
      const dt = Math.min(ms, 50)
      now += dt
      battle.step(dt, now)
      simulation.step(dt)
      ms -= dt
    }
  }
  const pressing = new Set<string>()
  function hold(ms: number, release = true, id = "b") {
    for (let i = 0; i < ms; i += 250) {
      battle.summon(id, pressing.has(id) ? "held" : "start", now)
      pressing.add(id)
      tick(Math.min(250, ms - i))
    }
    if (release) {
      pressing.delete(id)
      battle.summon(id, "release", now)
    }
  }
  function hurt(attack: Attack, owner = "a") {
    battle.hit(
      owner,
      { id: "b", kind: "player", x: other.x, z: other.z, y: feet(other), height: 2, radius: 0.44 },
      attack,
    )
  }
  function view(id: string) {
    const latest = history.findLast((e) => e.id === id && e.event.kind === "beacons")?.event
    return latest?.kind === "beacons" ? latest.nearby : undefined
  }
  function fire(weapon: number, duration = 0, pitch = 0) {
    const input = (action: string) => simulation.input("a", { action, weapon, yaw: 0, pitch, x: 0, z: 0 })
    input("equip")
    input("down")
    for (let i = 0; i < duration; i += 100) {
      input("move")
      tick(Math.min(duration - i, 100))
    }
    input("up")
    tick(450)
  }
  return {
    state,
    shooter,
    other,
    battle,
    history,
    saves,
    respawns,
    simulation,
    tick,
    hold,
    hurt,
    fire,
    view,
    recall: () => battle.recall("b", now),
  }
}

test("a beacon heals only its owner at 250 HP/s, even on uneven ticks and small deficits", () => {
  const { hold, battle, other, shooter, tick } = arena()
  hold(summonMs)
  battle.damageFromBoss("ogre", "b", 749)
  battle.damageFromBoss("ogre", "a", 40)
  tick(311)
  assert.ok(other.healing)
  assert.equal(other.health, 78.5)
  tick(689)
  assert.equal(other.health, 251)
  assert.equal(shooter.health, 710.5)
  assert.equal(shooter.healing, false)
  tick(1995)
  assert.equal(other.health, 749.5)
  tick(1)
  assert.equal(other.health, maxHealth)
  tick(50)
  assert.equal(other.healing, false)
  battle.damageFromBoss("ogre", "b", 1)
  tick(4)
  assert.equal(other.health, maxHealth)
})

test("no beacon healing outside the circle, on other floors, or after destruction", () => {
  const { hold, battle, other, tick, hurt } = arena()
  hold(summonMs)
  const [home] = battle.targets()
  other.x = home.x + healRadius + 0.01
  hurt("beam")
  tick(999)
  assert.equal(other.health, 410)
  other.x = home.x + healRadius
  tick(50)
  assert.equal(other.health, 422.5)
  other.lift = 5
  tick(1000)
  assert.equal(other.health, 423)
  other.lift = 0
  tick(100)
  assert.equal(other.health, 448)
  for (let i = 0; i < 6; i++) battle.hit("a", home, "beam")
  tick(1000)
  assert.equal(other.healing, false)
  assert.equal(other.health, 448.5)
})

test("recall keeps current HP, equipment and score, resets motion and lands on the exact saved floor", () => {
  const { state, other, battle, simulation, hold, tick, recall, hurt } = arena()
  Object.assign(other, {
    x: upperSquare.x,
    z: upperSquare.z,
    lift: liftAt(upperSquare.x, upperSquare.z, upperSquare.y),
  })
  hold(summonMs)
  const [home] = battle.targets()
  Object.assign(other, { x: -40, z: -12, lift: 0, kills: 2, deaths: 3, weapon: 5 })
  hurt("beam")
  recall()
  tick(500)
  recall()
  simulation.input("b", { action: "down", weapon: 5, trigger: 1 })
  for (let i = 0; i < 9; i++) {
    simulation.input("b", { action: "move", x: 0, z: 1, weapon: 5, trigger: 1, sprint: true })
    tick(100)
  }
  assert.ok(other.spinning && other.sprint && other.z > -12)
  tick(recallMs - 1401)
  assert.equal(other.recallMs, 1)
  tick(1)
  assert.equal(other.recallMs, 0)
  assert.equal(other.teleports, 1)
  assert.deepEqual([other.kills, other.deaths, other.weapon], [2, 3, 5])
  assert.equal(other.health, 410.5)
  assert.ok(!other.sprint && !other.spinning && !other.aiming)
  assert.equal(state.chat.size, 0)
  tick(500)
  assert.deepEqual([other.x, other.z], [home.x, home.z])
  assert.ok(Math.abs(feet(other) - home.y) < 0.01)
  assert.equal(other.health, 535.5)
})

test("recall keeps an orb already in flight on its original trajectory", () => {
  const { hold, recall, tick, other, shooter, simulation } = arena()
  hold(summonMs)
  const home = other.z
  other.z = shooter.z - 7
  recall()
  tick(recallMs - 1)
  for (const action of ["equip", "down", "up"]) {
    simulation.input("b", { action, weapon: 4, trigger: 1, yaw: 0, pitch: 0 })
  }
  tick(1)
  assert.equal(other.z, home)
  assert.equal(shooter.health, maxHealth)
  tick(450)
  assert.equal(shooter.health, maxHealth - damage.orb)
})

test("only damage to the player interrupts recall, including boss damage in the last tick", () => {
  for (const source of ["pvp", "boss"]) {
    const { other, recall, tick, battle, hold, history, hurt } = arena()
    hold(summonMs)
    const [home] = battle.targets()
    if (source === "boss") {
      // V is blocked in an arena. B can still reach the existing beacon outside.
      const { x, z } = bossSpecs.phoenix
      Object.assign(other, { x, z })
    } else other.x += 12
    const start = other.x
    recall()
    tick(100)
    battle.hit("a", home, "punch")
    tick(recallMs - 101)
    assert.equal(other.recallMs, 1)
    if (source === "pvp") hurt("bullet")
    else battle.damageFromBoss("phoenix", "b", 18)
    assert.equal(other.recallMs, 0)
    const last = history.at(-1)?.event
    assert.ok(last?.kind === "message" && last.text.includes("interrupted"))
    tick(100)
    assert.equal(other.x, start)
    assert.equal(other.teleports, 0)
    recall()
    tick(recallMs)
    assert.equal(other.x, home.x)
    assert.equal(other.teleports, 1)
  }
})

test("missing, replaced or destroyed beacons and a lethal hit cannot complete a pending teleport", () => {
  for (const reason of ["destroy", "summon", "death", "car", "disconnect"]) {
    const { other, recall, tick, battle, hold, hurt, state, respawns } = arena()
    recall()
    assert.equal(other.recallMs, 0)
    hold(summonMs)
    const [home] = battle.targets()
    other.x += 12
    recall()
    tick(300)
    if (reason === "destroy") for (let i = 0; i < 6; i++) battle.hit("a", home, "beam")
    if (reason === "summon") hold(summonMs)
    if (reason === "death") {
      other.health = 10
      hurt("bullet")
    }
    if (reason === "car") other.car = "red"
    if (reason === "disconnect") {
      battle.remove("b")
      state.players.delete("b")
    }
    tick(recallMs + 1)
    assert.equal(other.teleports, 0, reason)
    assert.equal(respawns.length, Number(reason === "death"))
    assert.equal(other.deaths, Number(reason === "death"))
    assert.equal(other.x, reason === "death" ? home.x : home.x + 12)
  }
})

test("every weapon removes server HP on contact, with stronger close-range hits", () => {
  const weapons: [number, number, Attack][] = [
    [0, 0, "punch"],
    [2, 0, "cut"],
    [1, 0, "arrow"],
    [1, DRAW_MS, "fireArrow"],
    [3, 0, "bullet"],
    [4, 0, "orb"],
    [4, CHANNEL_MS, "beam"],
  ]
  for (const [weapon, duration, attack] of weapons) {
    const { other, fire, history } = arena()
    assert.equal(other.health, 750)
    if (weapon === 2 || !weapon) other.z = -1.9
    fire(weapon, duration)
    assert.equal(other.health, 750 - damage[attack], attack)
    assert.deepEqual(history.at(-1), {
      id: "a",
      event: { kind: "hit", points: damage[attack], lethal: false, beacon: false },
    })
  }
  assert.ok(damage.cut > damage.orb && damage.punch > damage.arrow && damage.spin > damage.beam)
})

test("health regenerates 0.5 per second across uneven ticks, capped at 750", () => {
  const { battle, other, hurt, tick } = arena()
  hurt("bullet", "b")
  hurt("bullet", "nonexistent")
  assert.equal(other.health, maxHealth)
  hurt("bullet")
  tick(999)
  assert.equal(other.health, 719)
  tick(1)
  assert.equal(other.health, 719.5)
  tick(620)
  hurt("bullet")
  tick(1380)
  assert.equal(other.health, 689.5)
  battle.step(130_000, 133_000)
  assert.equal(other.health, maxHealth)
})

test("V requires three seconds of continuous presence on dry ground", () => {
  const { battle, hold, tick, other, history } = arena()
  const count = () => [...battle.targets()].length
  hold(summonMs - 1)
  assert.equal(count(), 0)
  hold(250, false)
  tick(4000)
  assert.equal(count(), 0)
  hold(1)
  hold(1000, false)
  other.x += 0.5
  hold(2250)
  assert.equal(count(), 0)
  other.jump = 0.75
  hold(summonMs)
  assert.equal(count(), 0)
  Object.assign(other, { x: 196, z: 1300, jump: 0 })
  assert.ok(feet(other) < 0)
  hold(summonMs)
  assert.equal(count(), 0)
  Object.assign(other, { x: -2, z: 1 })
  hold(summonMs * 2)
  assert.equal(count(), 1)
  assert.equal(
    history.filter(({ event: e }) => e.kind === "message" && e.text.startsWith("Spawn point set")).length,
    1,
  )
})

test("a slow frame delays a spawn until the next held signal without shortening the cast", () => {
  const { battle, hold, tick } = arena()
  const count = () => [...battle.targets()].length
  hold(250, false)
  tick(1400)
  hold(500, false)
  assert.equal(count(), 0)
  tick(950)
  // No heartbeat near the deadline. Wait for the still-held V key.
  assert.equal(count(), 0)
  hold(1)
  assert.equal(count(), 1)
})

test("release during a delayed frame cannot finish a stale spawn", () => {
  const { battle, hold, tick } = arena()
  hold(1800, false)
  tick(1500)
  hold(0)
  assert.equal([...battle.targets()].length, 0)
  hold(250, false)
  tick(4000)
  hold(1)
  assert.equal([...battle.targets()].length, 0)
})

test("no fresh press can inherit time or a cancellation from a dropped key-up", () => {
  const { battle, other } = arena()
  const count = () => [...battle.targets()].length
  battle.summon("b", "start", 0)
  battle.summon("b", "held", 1750)
  battle.summon("b", "start", 3200)
  battle.summon("b", "release", 3250)
  assert.equal(count(), 0)
  battle.summon("b", "start", 4000)
  other.x += 0.5
  battle.step(50, 4050)
  battle.summon("b", "held", 7200)
  assert.equal(count(), 0)
  battle.summon("b", "start", 8050)
  battle.summon("b", "held", 10800)
  battle.step(250, 11050)
  assert.equal(count(), 0)
  battle.summon("b", "cancel", 11050)
  assert.equal(count(), 0)
  battle.summon("b", "start", 11500)
  battle.summon("b", "held", 14000)
  battle.summon("b", "held", 14500)
  assert.equal(count(), 1)
})

test("a spawn pin belongs to its owner, with anonymous nearby physical sightings and no global record", () => {
  const { state, other, shooter, battle, hold, view, tick } = arena()
  const distant = traveler("Gia", -205, 156)
  state.players.set("c", distant)
  hold(summonMs)
  const personal = view("b")!
  assert.equal(personal.length, 1)
  assert.equal(personal[0].health, 2000)
  assert.equal(personal[0].mine, true)
  assert.deepEqual(view("a"), [{ ...personal[0], mine: false }])
  assert.equal("id" in view("a")![0], false)
  assert.equal(view("c"), undefined)
  assert.equal("beacons" in state.toJSON(), false)
  shooter.x = other.x = -67
  tick(200)
  assert.deepEqual(view("a"), [])
  battle.refresh("b")
  assert.deepEqual(view("b"), personal)
  other.x = -3
  hold(summonMs)
  assert.equal([...battle.targets()].length, 1)
  assert.equal(view("b")![0].x, -3)
  assert.notEqual(view("b")![0].key, personal[0].key)
  shooter.x = -3
  tick(200)
  assert.equal(view("a")!.length, 1)
  battle.remove("b")
  state.players.delete("b")
  tick(50)
  assert.deepEqual(view("a"), [])
  assert.equal([...battle.targets()].length, 0)
})

test("disconnect keeps the latest completed beacon and damage, but destruction clears the save", () => {
  const { battle, other, hold, saves, state, tick, view } = arena()
  hold(summonMs)
  const first = saves[0].beacon!
  assert.deepEqual(first, { x: other.x, y: feet(other), z: other.z, health: beaconHealth })
  other.x = -4
  hold(summonMs)
  const [target] = battle.targets()
  battle.hit("a", target, "beam")
  const last = saves.at(-1)!
  assert.equal(saves[1].beacon?.health, beaconHealth)
  assert.deepEqual(last, {
    id: "b",
    beacon: { ...first, x: -4, y: feet(other), health: beaconHealth - damage.beam },
  })
  other.x = -7
  hold(summonMs - 250, false)
  battle.remove("b")
  state.players.delete("b")
  tick(50)
  assert.equal(saves.length, 3)
  assert.deepEqual(view("a"), [])

  state.players.set("new", other)
  assert.ok(battle.restore("new", last.beacon!))
  tick(50)
  const [mine] = view("new")!
  assert.deepEqual(mine, { ...last.beacon, key: mine.key, mine: true })
  assert.deepEqual(view("a"), [{ ...mine, mine: false }])
  assert.equal(saves.length, 3)
  battle.damageFromBoss("ogre", "new", maxHealth)
  assert.equal(other.x, mine.x)
  const [restored] = battle.targets()
  for (let i = 0; i < 5; i++) battle.hit("a", restored, "beam")
  assert.deepEqual(saves.at(-1), { id: "new", beacon: undefined })
  assert.equal(last.beacon!.health, beaconHealth - damage.beam)
  assert.equal([...battle.targets()].length, 0)
})

test("invalid, unsupported and boss-zone saves cannot become recall targets", () => {
  const { battle, other, recall, tick } = arena()
  const valid = { x: other.x, y: feet(other), z: other.z, health: 1 }
  const { x, y, z } = bossSpecs.ogre
  for (const change of [
    { x: NaN },
    { z: Infinity },
    { y: NaN },
    { y: valid.y + 8 },
    { x: 99999 },
    { x, y, z },
    { health: 0 },
    { health: 1.5 },
    { health: beaconHealth + 1 },
  ]) {
    assert.equal(battle.restore("b", { ...valid, ...change }), false)
  }
  recall()
  tick(recallMs)
  assert.equal([...battle.targets()].length, 0)
  assert.equal(other.teleports, 0)
  assert.ok(battle.restore("b", valid))
})

test("only opponents may destroy a spawn, with immediate return to camp on the next death", () => {
  const { other, shooter, battle, hurt, hold, view, tick, history, fire } = arena()
  hold(summonMs)
  const [spawn] = battle.targets()
  const original = { x: spawn.x, z: spawn.z }
  other.x = 8
  battle.hit("b", spawn, "beam")
  tick(200)
  assert.equal(view("b")![0].health, beaconHealth)
  fire(3, 0, -0.15)
  assert.equal(view("b")![0].health, beaconHealth - damage.bullet)
  for (let i = 0; i < 5; i++) battle.hit("a", spawn, "beam")
  tick(50)
  assert.equal(view("b")![0].health, 269)
  battle.hit("a", spawn, "beam")
  tick(50)
  assert.deepEqual(view("a"), [])
  assert.deepEqual(view("b"), [])
  assert.ok(
    history.some(
      ({ id, event }) => id === "b" && event.kind === "message" && /Sam destroyed/.test(event.text),
    ),
  )
  assert.equal(shooter.kills, 0)
  other.health = damage.cut
  hurt("cut")
  assert.equal(shooter.kills, 1)
  assert.ok(spawns.some((s) => s.x === other.x && s.z === other.z))
  assert.notDeepEqual({ x: other.x, z: other.z }, original)
})

test("a single spell that destroys both player and beacon sends the victim straight to camp", () => {
  for (const duration of [0, CHANNEL_MS]) {
    const { other, hold, battle, history, fire, respawns } = arena()
    hold(summonMs)
    const [spawn] = battle.targets()
    for (let i = 0; i < 5; i++) battle.hit("a", spawn, "beam")
    battle.hit("a", spawn, "cut")
    other.health = 50
    // Stand a little in front of the beacon so a beam hits the player first.
    other.z -= 1
    history.length = 0
    fire(4, duration)
    assert.equal([...battle.targets()].length, 0)
    assert.equal(respawns.length, 1)
    assert.ok(spawns.some((s) => s.x === other.x && s.z === other.z))
    const notices = history.flatMap(({ id, event }) =>
      id === "b" && event.kind === "message" ? [event] : [],
    )
    assert.ok(notices.some((e) => e.destroyed))
    assert.match(notices.at(-1)!.text, /Respawned at camp/)
  }
})

test("all four spawn exclusions include their outer edge, even with no active fight", () => {
  const { other, hold, history, battle } = arena()
  for (const key of bossKinds) {
    const site = bossSpecs[key]
    for (const dx of [0, site.zone]) {
      Object.assign(other, { x: site.x + dx, z: site.z })
      hold(summonMs)
      assert.equal([...battle.targets()].length, 0)
      const message = history.at(-1)?.event
      assert.ok(message?.kind === "message" && message.text.includes(site.name))
    }
  }
})

test("crossing into an arena cancels a spawn even within the standing tolerance", () => {
  const { other, hold, history, battle } = arena()
  const site = bossSpecs.ogre
  Object.assign(other, { x: site.x + site.zone + 0.05, z: site.z })
  hold(summonMs - 250, false)
  assert.deepEqual(history.at(-1)?.event, { kind: "cast", active: true })
  other.x -= 0.1
  hold(250)
  assert.equal([...battle.targets()].length, 0)
  other.x += 0.1
  hold(summonMs)
  assert.equal([...battle.targets()].length, 1)
})

test("a boss kill restores the existing beacon, clears combat status and awards no PvP kill", () => {
  const { state, other, shooter, battle, hold, respawns, tick } = arena()
  hold(summonMs)
  const [spawn] = battle.targets()
  assert.ok(spawn)
  const { x, z, name } = bossSpecs.cyborg
  Object.assign(other, { x, z, burning: true, stunned: true, spinning: true })
  assert.ok(battle.damageFromBoss("cyborg", "b", 120))
  assert.equal(other.health, maxHealth - 120)
  assert.equal(battle.damageFromBoss("cyborg", "b", maxHealth), false)
  tick(1000)
  assert.deepEqual(respawns, [{ x: spawn.x, y: spawn.y, z: spawn.z }])
  assert.ok(!other.burning && !other.stunned && !other.spinning)
  assert.equal(other.health, maxHealth)
  assert.equal(other.deaths, 1)
  assert.equal(other.kills + shooter.kills, 0)
  assert.deepEqual(
    [...state.chat.values()].map((line) => line.toJSON()),
    [{ kind: "kill", name, text: other.name }],
  )
})

test("defeat returns immediately to the exact upper floor, releases the car and announces a single kill", () => {
  const { state, other, shooter, simulation, battle, hurt, hold, respawns, tick } = arena()
  const { x, y, z } = upperSquare
  Object.assign(other, { x, z, lift: liftAt(x, z, y) })
  assert.ok(Math.abs(feet(other) - y) < 0.02)
  hold(summonMs)
  const [spawn] = battle.targets()
  assert.ok(spawn)
  Object.assign(other, { x: 959, z: 915, lift: 0, aiming: true, car: "red", health: 1, stance: "crawl" })
  const car = new Car({
    x: 959,
    y: feet(other),
    z: 915,
    yaw: 0,
    driver: "b",
    speed: 0,
    steer: 0,
    braking: false,
    paint: 0,
    exiting: false,
  })
  state.cars.set("red", car)
  hurt("bullet")
  assert.equal(car.driver, "")
  assert.equal(other.car, "")
  assert.equal(other.aiming, false)
  assert.equal(other.stance, "stand")
  assert.equal(other.health, 750)
  assert.equal(shooter.kills, 1)
  assert.equal(other.deaths, 1)
  assert.deepEqual(respawns, [{ x, y: spawn.y, z }])
  assert.deepEqual(
    [...state.chat.values()].map((line) => line.toJSON()),
    [{ name: "Sam", text: "Lee", kind: "kill" }],
  )
  simulation.input("b", { action: "move", x: 0, z: 0 })
  tick(1000)
  assert.ok(Math.abs(feet(other) - y) < 0.04)
})

test("death cancels a held attack and unfinished summon, including on a disconnect", () => {
  const { simulation, other, shooter, tick, hold, battle, hurt } = arena()
  simulation.input("b", { action: "equip", weapon: 4 })
  simulation.input("b", { action: "down", weapon: 4, yaw: Math.PI })
  hold(500, false)
  other.health = 35
  hurt("punch")
  tick(3200)
  assert.equal(other.deaths, 1)
  assert.equal(shooter.health, maxHealth)
  assert.equal([...battle.targets()].length, 0)
  hold(2700, false)
  battle.remove("b")
  tick(400)
  assert.equal([...battle.targets()].length, 0)
})

test("full standings keep a consistent rank below the first five", () => {
  const rows = ["Zed", "Mae", "Jun", "Ben", "Ana", "Li", "Teo"].map(
    (name, i) => [name, { name, kills: Math.min(i, 3), deaths: i > 4 ? 1 : 2 }] as const,
  )
  const board = rankings(new Map(rows))
  assert.deepEqual(
    board.map((p) => p.name),
    ["Li", "Teo", "Ana", "Ben", "Jun", "Mae", "Zed"],
  )
})
