import assert from "node:assert/strict"
import { test } from "node:test"
import { writePlayerSetting } from "../client/src/preferences/player-storage.js"
import { preferredRunes, rememberRunes } from "../client/src/preferences/rune-preference.js"
import { Battle } from "../server/battle.js"
import { Encounters } from "../server/bosses/index.js"
import type { CombatTarget } from "../server/combat.js"
import { equipRunes, regeneration, rollJester, runeDamage, stepRunes } from "../server/runes.js"
import { Player, WorldState } from "../server/state.js"
import type { Attack, Effect } from "../shared/actions.js"
import { damage, maxHealth, recallMs, type BattleEvent } from "../shared/battle.js"
import { bossSpecs } from "../shared/bosses.js"
import {
  ARCANE_SHIELD, BUFF_MS, EDIT_MS, GOLEM_HEALTH, GOLEM_SHIELD, JACKPOT_HEALTH, MAX_STACKS,
  SKY_DAMAGE, SKY_MS, SLOW_MS, STACK_MS, activeSuper, attackRunes, emptyRunes, hasMini,
  moveMultiplier, readRunes, runeKeys, shieldCapacity, type Rune, type RuneLoadout,
} from "../shared/runes.js"
import { elevation } from "../shared/terrain.js"

function build(mini: Rune, extra: Rune | "" = ""): RuneLoadout {
  return { mini, superRune: mini, extra }
}

function fighter(name: string, z: number) {
  return new Player({
    name, x: -2, z, lift: 0, jump: 0, weapon: 0, stance: "stand", aiming: false, sprint: false,
    climbing: false, yaw: 0, pitch: 0,
  })
}

function duel() {
  const state = new WorldState()
  const a = fighter("Caster", -12)
  const b = fighter("Target", -8)
  state.players.set("a", a)
  state.players.set("b", b)
  const messages: BattleEvent[] = []
  const effects: Effect[] = []
  const encounters = new Encounters(state, { ready: () => true, damage() {}, defeated() {}, emit() {} })
  encounters.start({}, 0)
  const battle = new Battle(state, (_, event) => messages.push(event), () => {}, encounters,
    undefined, (event) => effects.push(event))
  let time = 0
  function tick(ms: number) {
    time += ms
    battle.step(ms, time)
  }
  const target: CombatTarget = {
    id: "b", kind: "player", x: b.x, y: elevation(b.x, b.z), z: b.z, radius: 0.44, height: 2,
  }
  const hit = (attack: Attack) => battle.hit("a", target, attack)
  return { a, b, state, battle, messages, effects, encounters, tick, target, hit }
}

test("only the 20 distinct complete paths and their prefixes are valid", () => {
  const slots = ["", ...runeKeys]
  let total = 0
  let complete = 0
  for (const mini of slots) for (const superRune of slots) for (const extra of slots) {
    const selection = { mini, superRune, extra }
    const loadout = readRunes(selection)
    if (!loadout) continue
    assert.deepEqual(loadout, selection)
    if (loadout.superRune) assert.equal(loadout.superRune, loadout.mini)
    if (loadout.extra) {
      assert.ok(loadout.superRune)
      assert.notEqual(loadout.extra, loadout.mini)
      assert.ok(hasMini(loadout, loadout.extra))
      complete++
    }
    total++
  }
  assert.equal(complete, 20)
  assert.equal(total, 31)
  const p = fighter("Tester", 6)
  for (const value of [null, 0, {}, [], { mini: "brute" }, { ...emptyRunes, mini: "mystery" },
    { ...emptyRunes, superRune: "jester" }, { ...build("brute"), extra: ["arcane"] }])
    assert.equal(equipRunes(p, value), false)
  assert.ok(equipRunes(p, { ...build("arcane"), maxHealth: 1e9, kills: 100, buff: "jackpot" }))
  assert.equal(p.maxHealth, maxHealth)
  assert.equal(p.kills, 0)
  assert.equal(p.buff, "")
})

test("saved builds stay separate by account and invalid or blocked storage gives no powers", (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage")
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original)
    else Reflect.deleteProperty(globalThis, "localStorage")
  })
  const values = new Map<string, string>()
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  })
  rememberRunes("one", build("sharpshooter", "brute"))
  assert.deepEqual(preferredRunes("one"), build("sharpshooter", "brute"))
  assert.equal(preferredRunes("two"), undefined)
  for (const value of ["{", JSON.stringify(build("jester", "jester"))]) {
    writePlayerSetting("one", "runes", value)
    assert.equal(preferredRunes("one"), undefined)
  }
  Object.defineProperty(globalThis, "localStorage", { get() { throw new Error("Storage blocked") } })
  rememberRunes("two", build("behemoth"))
  assert.equal(preferredRunes("two"), undefined)
})

test("Ward activates only at full HP and a broken shield needs an actual trip back to camp", () => {
  const { a, b, hit, tick } = duel()
  b.health = maxHealth - 1
  assert.ok(equipRunes(b, build("arcane")))
  assert.equal(b.shield, 0)
  tick(1999)
  assert.equal(b.shield, 0)
  tick(1)
  assert.equal(b.shield, ARCANE_SHIELD)
  hit("beam")
  assert.equal(b.shield, 10)
  assert.equal(b.health, maxHealth)
  assert.equal(b.hitsTaken, 1)
  assert.ok(b.shieldHit)
  hit("bullet")
  assert.equal(b.shield, 0)
  assert.equal(b.health, maxHealth - 21)
  assert.equal(b.hitsTaken, 2)
  assert.ok(!b.shieldHit)
  assert.ok(!equipRunes(a, build("arcane")))
  assert.ok(!equipRunes(b, build("behemoth")))
  tick(42_000)
  assert.equal(b.health, maxHealth)
  assert.equal(b.shield, 0)
  assert.ok(equipRunes(b, emptyRunes))
  assert.ok(equipRunes(b, build("arcane")))
  assert.equal(b.shield, 0)
  b.z = -2
  tick(50)
  assert.equal(b.shield, ARCANE_SHIELD)
  hit("punch")
  b.jump = 2
  tick(50)
  b.jump = 0
  tick(50)
  assert.equal(b.shield, ARCANE_SHIELD - damage.punch, "jumping in place cannot refill Ward")
})

test("scaling down from Golem never rounds away the last half point of injury", () => {
  const { b, tick } = duel()
  assert.ok(equipRunes(b, build("behemoth")))
  b.health -= 0.5
  assert.ok(equipRunes(b, build("arcane")))
  assert.equal(b.health, maxHealth - 0.5)
  assert.equal(b.shield, 0)
  tick(1000)
  assert.equal(b.health, maxHealth)
  assert.equal(b.shield, ARCANE_SHIELD)
})

test("previously charged Ward stays dormant while hurt, even when stacked with Golem", () => {
  const { b, hit, tick } = duel()
  assert.ok(equipRunes(b, build("arcane")))
  hit("bullet")
  tick(EDIT_MS)
  assert.ok(equipRunes(b, emptyRunes))
  hit("punch")
  tick(EDIT_MS)
  assert.ok(equipRunes(b, build("arcane")))
  assert.equal(b.shield, 0)
  assert.ok(equipRunes(b, build("behemoth", "arcane")))
  assert.equal(b.shield, GOLEM_SHIELD)
  hit("beam")
  assert.equal(b.shield, GOLEM_SHIELD - damage.beam)
  tick(EDIT_MS)
  assert.ok(equipRunes(b, build("arcane")))
  assert.equal(b.shield, 0)
  tick(350_000)
  assert.equal(b.health, maxHealth)
  assert.equal(b.shield, ARCANE_SHIELD - damage.bullet)
})

test("Golem and Ward absorb boss and player damage together and return at a full-health beacon", () => {
  const { battle, b, hit, tick } = duel()
  const beacon = { x: -2, y: elevation(-2, 1), z: 1, health: 2000 }
  assert.ok(battle.restore("b", beacon))
  assert.ok(equipRunes(b, build("behemoth", "arcane")))
  tick(50)
  assert.equal(b.maxHealth, maxHealth + GOLEM_HEALTH)
  assert.equal(b.shield, shieldCapacity(b))
  assert.equal(b.shield, ARCANE_SHIELD + GOLEM_SHIELD)
  battle.recall("b", 50)
  assert.ok(battle.damageFromBoss("ogre", "b", 90))
  assert.equal(b.recallMs, 0)
  assert.equal(b.shield, 635)
  assert.ok(b.shieldHit)
  hit("sniper")
  assert.equal(b.health, b.maxHealth - (damage.sniper - 635))
  assert.equal(b.shield, 0)
  battle.recall("b", 50)
  tick(recallMs)
  assert.equal(b.teleports, 1)
  assert.equal(b.shield, 0)
  tick(3000)
  assert.equal(b.health, b.maxHealth)
  assert.equal(b.shield, 725)
  assert.equal(battle.damageFromBoss("cyborg", "b", 4500), false)
  assert.equal(b.deaths, 1)
  assert.equal(b.health, 2750)
  assert.equal(b.shield, 725)
  assert.deepEqual(readRunes(b), build("behemoth", "arcane"))
})

test("replacing a beacon and swapping paths cannot refill either shield pool", () => {
  const { battle, b, hit, tick } = duel()
  const both = build("behemoth", "arcane")
  assert.ok(equipRunes(b, both))
  tick(50)
  hit("spin")
  tick(EDIT_MS)
  assert.equal(b.shield, 355)
  assert.ok(equipRunes(b, build("arcane")))
  assert.equal(b.shield, 0)
  assert.ok(equipRunes(b, both))
  assert.equal(b.shield, 355)
  const start = EDIT_MS + 50
  battle.summon("b", "start", start)
  for (let i = 1; i <= 12; i++) {
    tick(250)
    battle.summon("b", "held", start + 250 * i)
  }
  tick(50)
  assert.equal([...battle.targets()].filter((t) => t.kind === "spawn").length, 1)
  assert.equal(b.shield, 355)
  b.z -= 8
  tick(50)
  b.z += 8
  tick(50)
  assert.equal(b.shield, 725)
})

test("switching to Second Wind preserves the fraction of health already earned", () => {
  const { b, tick } = duel()
  b.health = 50
  tick(920)
  assert.ok(equipRunes(b, { ...emptyRunes, mini: "behemoth" }))
  tick(5)
  assert.equal(b.health, 50.5)
  tick(63)
  assert.equal(b.health, 51)
})

test("Second Wind follows the current maximum and exact thresholds, including fractional ticks", () => {
  const { b, tick } = duel()
  assert.ok(equipRunes(b, build("behemoth")))
  b.health = 1500
  tick(199)
  assert.equal(b.health, 1500)
  tick(801)
  assert.equal(b.health, 1502)
  b.health = b.maxHealth / 2
  assert.equal(regeneration(b), 4)
  b.health = b.maxHealth / 4
  assert.equal(regeneration(b), 4)
  b.health -= 0.5
  assert.equal(regeneration(b), 8)
  b.health = 50
  tick(1000)
  assert.equal(b.health, 58)
  b.health = 1000
  tick(1000)
  assert.equal(b.health, 1004)
})

test("Golem slows on contact, expires on schedule and never carries a slow to the victim's next life", () => {
  const { a, b, hit, tick } = duel()
  equipRunes(a, build("behemoth"))
  equipRunes(b, build("sharpshooter"))
  hit("bullet")
  assert.equal(moveMultiplier(b), 1.35 * 0.65)
  tick(SLOW_MS - 1)
  assert.equal(b.slowMs, 1)
  hit("punch")
  assert.equal(b.slowMs, SLOW_MS)
  tick(SLOW_MS)
  assert.equal(moveMultiplier(b), 1.35)
  hit("sniper")
  assert.equal(b.slowMs, 0)
  assert.equal(b.deaths, 1)
})

test("each Wild Card outcome lasts 30 seconds and expiry preserves the remaining health fraction", () => {
  const { a } = duel()
  equipRunes(a, build("jester"))
  a.health = maxHealth / 2
  const outcomes = ["arcane", "behemoth", "sharpshooter", "brute", "jackpot"]
  for (const [i, power] of outcomes.entries()) {
    rollJester(a, () => (i + 0.5) / 5)
    assert.equal(activeSuper(a), power)
    assert.equal(a.buffMs, BUFF_MS)
    assert.equal(a.shield, power === "behemoth" ? GOLEM_SHIELD : 0)
    assert.equal(a.maxHealth, maxHealth + (power === "behemoth" ? GOLEM_HEALTH : power === "jackpot" ? JACKPOT_HEALTH : 0))
    assert.equal(a.health, a.maxHealth / 2)
    assert.equal(moveMultiplier(a), power === "jackpot" ? 1.4 : 1)
    assert.equal(runeDamage(a, "punch", attackRunes(a), true, () => 0.9).amount,
      damage.punch * (power === "jackpot" ? 1.5 : 1) + (power === "arcane" ? SKY_DAMAGE : 0))
    stepRunes(a, BUFF_MS - 1)
    rollJester(a, () => assert.fail("an active buff cannot reroll"))
    assert.equal(activeSuper(a), power)
    assert.equal(equipRunes(a, emptyRunes), false)
    stepRunes(a, 1)
    assert.equal(a.maxHealth, maxHealth)
    assert.equal(a.health, maxHealth / 2)
    assert.equal(a.shield, 0)
    assert.equal(activeSuper(a), "")
  }
  assert.equal(a.hitsTaken, 0)
})

test("a critical doubles one hit, including a powered arrow, at a strict 50% threshold", () => {
  const { a } = duel()
  assert.ok(equipRunes(a, build("sharpshooter", "jester")))
  for (const attack of Object.keys(damage) as Attack[]) {
    const roll = (n: number) => runeDamage(a, attack, attackRunes(a), true, () => n)
    assert.equal(roll(0.49999).amount, damage[attack] * 2)
    assert.equal(roll(0.5).amount, damage[attack])
  }
  assert.equal(damage.frostArrow, 2 * damage.arrow)
  assert.equal(damage.frostFireArrow, 2 * damage.fireArrow)
  assert.ok(damage.sniper > 2 * damage.frostFireArrow)
  assert.ok(damage.sniper > damage.storm + SKY_DAMAGE)
})

test("sky strike locks onto one enemy, ignores beacons, and its minute cooldown survives edits and death", () => {
  const { a, b, battle, target, hit, tick, effects, messages } = duel()
  equipRunes(a, build("arcane"))
  assert.ok(battle.restore("b", { x: -2, y: elevation(-2, 1), z: 1, health: 2000 }))
  const home = [...battle.targets()].find((t) => t.kind === "spawn")!
  battle.hit("a", home, "lightning")
  assert.equal(a.skyMs, 0)
  hit("lightning")
  assert.equal(b.health, maxHealth - 2 * damage.orb - SKY_DAMAGE)
  assert.equal(a.skyMs, SKY_MS)
  const bolt = effects.at(-1)
  assert.ok(bolt?.kind === "beam" && bolt.style === "sky")
  assert.deepEqual(bolt.end, { x: target.x, y: target.y, z: target.z })
  assert.ok(bolt.origin.y > target.y)
  assert.ok(messages.some((event) => event.kind === "hit" && event.sky && event.points === 580))
  hit("storm")
  assert.equal(effects.length, 1)
  assert.equal(b.deaths, 1)
  assert.equal(b.health, b.maxHealth)
  battle.damageFromBoss("ogre", "a", 3000)
  assert.equal(a.skyMs, SKY_MS)
  tick(EDIT_MS)
  assert.ok(equipRunes(a, emptyRunes))
  assert.ok(equipRunes(a, build("arcane")))
  tick(SKY_MS - EDIT_MS - 1)
  hit("punch")
  assert.equal(effects.length, 1)
  tick(1)
  hit("punch")
  assert.equal(effects.length, 2)
})

test("Frenzy requires blade contact, caps at five stacks, then resets on inactivity", () => {
  const { a, b, tick, hit } = duel()
  equipRunes(a, build("brute"))
  equipRunes(b, build("behemoth"))
  hit("bullet")
  assert.equal(a.stacks, 0)
  for (let i = 0; i <= MAX_STACKS; i++) {
    const before = b.health + b.shield
    hit("cut")
    assert.equal(before - b.health - b.shield, Math.round(damage.cut * (1 + i * 0.12)))
    assert.equal(a.stacks, Math.min(i + 1, MAX_STACKS))
    assert.equal(moveMultiplier(a), i + 1 < MAX_STACKS ? 1 : 1.25)
    tick(100)
  }
  tick(STACK_MS - 101)
  assert.equal(a.stacks, MAX_STACKS)
  tick(1)
  assert.equal(a.stacks, 0)
  assert.equal(moveMultiplier(a), 1)
})

test("a boss outside its arena or in immunity cannot consume the sky strike or grant stacks", () => {
  const { a, state, battle, encounters, effects } = duel()
  equipRunes(a, build("arcane"))
  const boss = state.bosses.get("ogre")!
  const ogre = [...encounters.targets()].find((t) => t.id === "ogre")!
  battle.hit("a", ogre, "storm")
  assert.equal(a.skyMs, 0)
  a.x = bossSpecs.ogre.x
  a.z = bossSpecs.ogre.z - 8
  boss.immune = true
  battle.hit("a", ogre, "storm")
  assert.equal(a.skyMs, 0)
  assert.ok(equipRunes(a, build("brute")))
  battle.hit("a", ogre, "cleave")
  assert.equal(a.stacks, 0)
  boss.immune = false
  assert.ok(equipRunes(a, build("arcane")))
  battle.hit("a", ogre, "storm")
  assert.equal(boss.health, bossSpecs.ogre.maxHealth - damage.storm - SKY_DAMAGE)
  assert.equal(effects.length, 1)
})
