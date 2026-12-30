import assert from "node:assert/strict"
import { test } from "node:test"
import { deal, spin } from "../server/casino.js"
import { Economy } from "../server/economy.js"
import { addFish, assignSlot, cookFish, owns, readInventory, takeFish } from "../server/inventory.js"
import { importPreferences, readPreferences, updateControls } from "../server/preferences.js"
import { regeneration, respawnRunes, runeDamage, stepRunes, takeDamage } from "../server/runes.js"
import { Car, Player, WorldState } from "../server/state.js"
import { Simulation } from "../server/simulation.js"
import { damage, healthPerSecond, maxHealth } from "../shared/battle.js"
import { bossKinds } from "../shared/bosses.js"
import {
  baccaratTotal, betCooldownMs, biteMs, bossRewards, cookMs, eatMs, foodBuffMs,
  itemCount, newInventory, reelSymbols, slotPayout, stackCapacity, type EconomyUpdate,
} from "../shared/economy.js"
import { fishById, fishSpecies } from "../shared/fish.js"
import { inland } from "../shared/geography.js"
import { randomSequence } from "../shared/random.js"
import { attackRunes, moveMultiplier } from "../shared/runes.js"
import { stationApproach, stations } from "../shared/stations.js"
import { elevation } from "../shared/terrain.js"

const shoreZ = inland(0, 1)
const rod = { action: "select", item: "rod" }
const cast = { action: "down", item: "rod", yaw: 0, trigger: 1 }

function session(inventory = newInventory(), random = () => 0) {
  const world = new WorldState()
  const p = new Player({
    name: "Angler", x: 0, z: shoreZ, lift: 0, jump: 0, yaw: 0, pitch: 0, weapon: 3,
    stance: "stand", sprint: false, climbing: false, aiming: false,
  })
  world.players.set("me", p)
  const events: EconomyUpdate[] = []
  const game = new Economy(p, world, inventory, (update) => {
    if (update.inventory) inventory = update.inventory
    events.push(update)
  }, random)
  const input = (data: Record<string, unknown>, now = 0) => game.input(data, now)
  const go = (id: string) => {
    const { x, y, z } = stationApproach(stations.find((s) => s.id === id)!)
    Object.assign(p, { x, z, lift: y - elevation(x, z) })
  }
  return { p, game, world, events, input, go, bag: () => inventory }
}

test("private backpack data is never imported or edited through browser settings", () => {
  const inventory = { coins: 123, discovered: ["carp"], stacks: [{ item: "raw:carp", count: 4 }], slots: newInventory().slots }
  assert.equal(importPreferences({ preferences: { inventory } }).inventory, undefined)
  const saved = readPreferences({ inventory })
  assert.deepEqual(saved.inventory, inventory)
  assert.equal(updateControls(saved, { inventory: { coins: 999999 }, coins: 1 }), saved)
  const clean = readInventory({
    coins: -1, discovered: ["marlin", "marlin", 7, "fiction"],
    stacks: [null, {}, { item: "cooked:carp", count: 1 }, { item: "rod", count: 2 },
      { item: "raw:carp", count: 65 }, { item: "raw:carp", count: 0.5 }],
    slots: ["rod", "rod", "weapon:6", "weapon:7", "raw:marlin", "cooked:carp"],
  })
  assert.deepEqual(clean, {
    coins: 0, discovered: ["marlin", "carp"], stacks: [{ item: "cooked:carp", count: 1 }],
    slots: ["rod", "", "weapon:6", "", "", "cooked:carp"],
  })
})

test("all default weapons and rod are permanent, swappable, and impossible to sell or consume", () => {
  let bag = newInventory()
  for (const item of ["rod", ...Array.from({ length: 7 }, (_, i) => "weapon:" + i)]) {
    assert.ok(owns(bag, item))
    bag = assignSlot(bag, 0, item)
    assert.equal(bag.slots[0], item)
    assert.equal(takeFish(bag, item, 1), undefined)
    assert.equal(cookFish(bag, item), undefined)
    bag = assignSlot(bag, 0, "")
    assert.ok(owns(bag, item))
    assert.equal(bag.slots.length, 6)
  }
  assert.equal(assignSlot(bag, 0, "raw:carp"), bag)
  assert.equal(assignSlot(bag, 6, "rod"), bag)
  assert.equal(assignSlot(bag, -1, "rod"), bag)
  assert.equal(assignSlot(bag, 0.2, "rod"), bag)
  assert.deepEqual(assignSlot(newInventory(), 1, "rod").slots.slice(0, 2), ["weapon:2", "rod"])
})

test("stacks split at 64 and cooking converts exactly one item without corrupting old snapshots", () => {
  const initial = newInventory()
  let bag = initial
  for (let i = 0; i < 65; i++) bag = addFish(bag, "raw:carp")!
  assert.deepEqual(initial, newInventory())
  assert.equal(itemCount(bag, "raw:carp"), 65)
  assert.deepEqual(bag.stacks.map((s) => s.count), [64, 1])
  assert.equal(bag.slots[4], "raw:carp")
  assert.deepEqual(bag.discovered, ["carp"])
  const next = cookFish(bag, "raw:carp")!
  assert.deepEqual(next.stacks, [{ item: "raw:carp", count: 64 }, { item: "cooked:carp", count: 1 }])
  const left = takeFish(next, "raw:carp", 64)!
  assert.equal(left.slots[4], "")
  assert.equal(left.slots[5], "cooked:carp")
  assert.equal(itemCount(bag, "raw:carp"), 65)
  assert.equal(takeFish(left, "cooked:carp", 2), undefined)
  const full = { ...bag, stacks: Array.from({ length: stackCapacity }, () => ({ item: "raw:carp", count: 64 })) }
  assert.equal(cookFish(full, "raw:carp"), undefined)
  assert.equal(addFish(full, "raw:carp"), undefined)
  assert.equal(itemCount(full, "raw:carp"), 64 * stackCapacity)
})

test("shore bites approach first, expire, and award only once per reel and one discovery per species", () => {
  const { game, p, input, bag, events } = session()
  input(rod)
  assert.equal(p.weapon, 0)
  assert.equal(p.held, "rod")
  input(cast)
  assert.equal(p.activity, "fishing")
  assert.equal(p.floatZ, shoreZ + 12)
  input({ ...cast, action: "up" }, 50)
  game.step(2500)
  assert.equal(p.approach, 0.5)
  assert.equal(p.biteRarity, "")
  input(cast, 3499)
  assert.equal(p.activity, "")
  assert.match(events.at(-1)!.notice!, /too soon/)
  input(cast, 3500)
  game.step(7000)
  assert.equal(p.activity, "bite")
  assert.equal(p.biteRarity, "normal")
  assert.equal(p.activityMs, biteMs)
  game.step(7000 + biteMs)
  assert.equal(p.activity, "")
  assert.equal(p.floatZ, 0)
  assert.equal(bag().stacks.length, 0)
  for (const start of [10_000, 20_000]) {
    input(cast, start)
    game.step(start + 3800)
    input(cast, start + 4200)
    assert.equal(p.activity, "")
  }
  assert.deepEqual(bag().stacks, [{ item: "raw:ponyfish", count: 2 }])
  assert.deepEqual(bag().discovered, ["ponyfish"])
  assert.equal(events.filter((e) => e.discovery).length, 1)
  input(cast, 30_000)
  input(cast, 33_500 + biteMs)
  assert.equal(itemCount(bag(), "raw:ponyfish"), 2)
})

test("casting rejects dry land, swimming, moving boats, cars, boarding changes and interrupted stance", () => {
  for (const kind of ["speedboat", "kayak"] as const) {
    const { p, world, game, input, bag } = session(newInventory(), () => 0.99)
    input(rod)
    input({ ...cast, yaw: Number.NaN })
    assert.equal(p.activity, "")
    p.z = -3
    input(cast)
    assert.equal(p.activity, "")
    p.z = shoreZ + 300
    input(cast)
    assert.equal(p.activity, "")
    const boat = new Car({
      kind: "car", speed: 0, steer: 0, x: p.x, z: p.z, driver: "me",
      yaw: 0, paint: 0, braking: false, exiting: false,
    })
    world.cars.set("vessel", boat)
    p.car = "vessel"
    p.lift = -elevation(p.x, p.z)
    input(cast)
    assert.equal(p.activity, "")
    boat.kind = kind
    boat.speed = 0.2
    input(cast)
    assert.equal(p.activity, "")
    boat.speed = 0
    input(cast)
    assert.equal(p.activity, "fishing")
    boat.speed = 0.01
    game.step(100)
    assert.equal(p.activity, "")
    boat.speed = 0
    input(cast, 200)
    game.step(9200)
    assert.equal(p.biteRarity, "legendary")
    input(cast, 9210)
    assert.equal(itemCount(bag(), "raw:marlin"), 1)
    input(cast, 9500)
    p.car = ""
    game.step(9600)
    assert.equal(p.activity, "")
    p.z = shoreZ
    p.lift = 0
    input(cast, 9700)
    p.stance = "crouch"
    game.step(9800)
    assert.equal(p.activity, "")
  }
})

test("cooking requires heat, waits three seconds and rechecks proximity without losing a raw fish", () => {
  const item = "raw:marlin"
  const { world, game, go, p, input, bag } = session(addFish(newInventory(), item))
  const cook = { action: "cook", item }
  input(cook)
  assert.equal(p.activity, "")
  go("camp")
  input(cook)
  assert.equal(p.activity, "")
  world.fireLit = true
  input(cook)
  game.step(cookMs - 1)
  assert.equal(p.activityMs, 1)
  assert.ok(owns(bag(), item))
  world.fireLit = false
  game.step(cookMs)
  assert.equal(p.activity, "")
  assert.ok(owns(bag(), item))
  go(stations.find((s) => s.kind === "fire" && s.id !== "camp")!.id)
  input(cook, 4000)
  assert.equal(p.activity, "cooking")
  go(stations.find((s) => s.kind === "stove")!.id)
  game.step(4000 + cookMs)
  assert.ok(owns(bag(), item))
  input(cook, 8000)
  // Opening a menu stops movement. It shouldn't put out the stove.
  input({ action: "stop" }, 8100)
  game.step(8200)
  assert.equal(p.activity, "cooking")
  assert.equal(p.activityMs, cookMs - 200)
  game.step(8000 + cookMs)
  assert.equal(p.activity, "")
  assert.deepEqual(bag().stacks, [{ item: "cooked:marlin", count: 1 }])
  assert.equal(bag().slots[4], "cooked:marlin")
  input({ action: "cook", item: "cooked:marlin" }, 12_000)
  assert.equal(p.activity, "")
})

test("only a fishery buys raw stacks, at its own price and up to the available quantity", () => {
  const item = "raw:carp"
  const initial = addFish(addFish(newInventory(), item)!, "cooked:carp")!
  const { bag, p, input, go } = session(initial)
  input({ action: "select", item })
  input({ action: "sell", item, count: 1 })
  go("pond-fishery")
  for (const other of ["cooked:carp", "rod", "weapon:1", "raw:marlin"]) input({ action: "sell", item: other, count: 1 })
  for (const count of [0, -1, 1.1, 2, "1", Infinity, NaN]) input({ action: "sell", item, count })
  assert.equal(bag(), initial)
  input({ action: "sell", item, count: 1, price: 1e8 })
  assert.equal(p.held, "")
  assert.equal(p.weapon, 0)
  assert.equal(bag().coins, fishById("carp")!.price)
  assert.deepEqual(bag().stacks, [{ item: "cooked:carp", count: 1 }])
  assert.deepEqual(bag().discovered, ["carp"])
})

test("eating requires a continuous hold, permits no attack and cancels on release, silence or damage", () => {
  const item = "raw:marlin"
  const { p, input, game, bag } = session(addFish(newInventory(), item))
  p.health = 20
  input({ action: "select", item })
  const down = { action: "down", item, trigger: 12 }
  p.stance = "crawl"
  input(down)
  assert.equal(p.activity, "")
  p.stance = "crouch"
  input(down)
  assert.equal(p.activity, "eating")
  p.stance = "crawl"
  game.step(50)
  assert.equal(p.activity, "")
  p.stance = "stand"
  assert.ok(input(down))
  assert.ok(input({ action: "down", weapon: 0 }))
  assert.ok(input({ action: "dash" }))
  input({ ...down, action: "up" }, 200)
  assert.equal(p.activity, "")
  input(down, 300)
  game.step(1000)
  assert.equal(p.activity, "")
  input(down, 1100)
  p.hitsTaken++
  game.step(1200)
  assert.equal(p.activity, "")
  assert.ok(owns(bag(), item))
  assert.equal(p.health, 20)
  input(down, 1500)
  for (let elapsed = 200; elapsed < eatMs; elapsed += 200) {
    input({ action: "move", trigger: 12 }, 1500 + elapsed)
    game.step(1500 + elapsed)
  }
  assert.equal(p.health, 20)
  game.step(1500 + eatMs)
  assert.equal(p.health, 220)
  assert.equal(p.foodBuff, "")
  assert.equal(p.held, "")
  assert.equal(p.weapon, 0)
  assert.equal(bag().slots[4], "")
  assert.ok(!owns(bag(), item))
})

test("every cooked legendary grants its own temporary power, full healing, and one item per hold", () => {
  for (const fish of fishSpecies.filter((f) => f.buff)) {
    const item = "cooked:" + fish.id
    const { p, input, game, bag, world } = session(addFish(addFish(newInventory(), item)!, item))
    p.health = 100
    input({ action: "select", item })
    input({ action: "down", item, trigger: 1 })
    for (let at = 200; at <= eatMs; at += 200) {
      input({ action: "move", trigger: 1, x: 0, z: 0 }, at)
      game.step(at)
    }
    game.step(eatMs * 2)
    assert.equal(p.health, 100 + fish.heal)
    assert.equal(p.foodBuff, fish.buff)
    assert.equal(p.foodBuffMs, foodBuffMs)
    assert.equal(p.held, item)
    assert.equal(itemCount(bag(), item), 1)
    if (fish.buff === "strength") assert.equal(runeDamage(p, "punch", attackRunes(p), true).amount, 1.2 * damage.punch)
    if (fish.buff === "regen") assert.equal(regeneration(p), healthPerSecond + 10)
    if (fish.buff === "guard") assert.equal(takeDamage(p, 100), 75)
    if (fish.buff === "speed") assert.equal(moveMultiplier(p), 1.25)
    if (fish.buff === "leap") {
      const simulation = new Simulation(world.players, () => {})
      simulation.input("me", { action: "jump" })
      simulation.step(100)
      assert.ok(p.jump > 0.8)
    }
    stepRunes(p, foodBuffMs)
    assert.equal(p.foodBuff, "")
    p.foodBuff = fish.buff!
    p.foodBuffMs = 7000
    respawnRunes(p)
    assert.equal(p.foodBuff, "")
    assert.equal(p.foodBuffMs, 0)
    assert.equal(p.health, maxHealth)
  }
})

test("each boss has a distinct fixed bounty and awards are cumulative", () => {
  const { game, bag } = session()
  assert.equal(new Set(Object.values(bossRewards)).size, bossKinds.length)
  for (const boss of bossKinds) game.reward(boss)
  assert.equal(bag().coins, Object.values(bossRewards).reduce((a, b) => a + b))
})

test("stakes are bounded, settled exactly once and never accepted away from the casino", () => {
  const { game, input, events, go, bag } = session({ ...newInventory(), coins: 10 }, () => 0.999)
  const bet = { action: "bet", game: "slots", stake: 10 }
  input(bet)
  assert.equal(bag().coins, 10)
  go("baguio-casino")
  for (const stake of [0, -5, 7, 25, 5.1, "5", NaN]) input({ ...bet, stake })
  input({ ...bet, game: "baccarat", side: "tie" })
  input({ ...bet, game: "cards" })
  assert.equal(bag().coins, 10)
  input(bet)
  input(bet, betCooldownMs - 1)
  assert.equal(bag().coins, 300)
  assert.equal(events.filter((event) => event.result).length, 1)
  const round = { ...bet, game: "baccarat", side: "banker" }
  input(round, betCooldownMs)
  const result = events.at(-1)!.result!
  assert.equal(result.game, "baccarat")
  assert.equal(bag().coins, 290 + result.payout)
  game.step(5000)
  assert.equal(events.filter((event) => event.result).length, 2)
})

test("all 216 independent reel outcomes match the payout table and only 777 wins the jackpot", () => {
  let sum = 0, jackpots = 0
  for (const a of reelSymbols) for (const b of reelSymbols) for (const c of reelSymbols) {
    const sequence = [a, b, c].map((symbol) => (reelSymbols.indexOf(symbol) + 0.5) / 6)
    const spinResult = spin(10, () => sequence.shift()!)
    const multiplier = slotPayout([a, b, c])
    assert.equal(spinResult.payout, 10 * multiplier)
    if (multiplier === 30) jackpots++
    sum += multiplier
  }
  assert.equal(sum, 201)
  assert.equal(jackpots, 1)
  assert.equal(slotPayout(["7", "lemon", "7"]), 3)
  assert.equal(slotPayout(["cherry", "cherry", "plum"]), 2)
  assert.equal(slotPayout(["bell", "bell", "bell"]), 12)
  assert.equal(slotPayout(["plum", "lemon", "melon"]), 0)
})

test("baccarat uses a fresh deck, natural stops, third-card rules and even-money wins", () => {
  const random = randomSequence(6755)
  const results = new Set<string>()
  assert.equal(baccaratTotal(["AS", "10D", "5D", "KC"]), 6)
  for (let i = 0; i < 3000; i++) {
    const { player, banker, payout, winner } = deal(25, "player", random)
    assert.ok(player && banker && winner)
    assert.equal(new Set([...player, ...banker]).size, player.length + banker.length)
    const p = baccaratTotal(player.slice(0, 2)), b = baccaratTotal(banker.slice(0, 2))
    const natural = p >= 8 || b >= 8
    assert.equal(player.length, natural || p > 5 ? 2 : 3)
    const card = player[2] && baccaratTotal([player[2]])
    const draws = !natural && (player.length === 2 ? b <= 5 :
      b <= 2 || b === 3 && card !== 8 || b === 4 && [2, 3, 4, 5, 6, 7].includes(Number(card)) ||
      b === 5 && [4, 5, 6, 7].includes(Number(card)) || b === 6 && [6, 7].includes(Number(card)))
    assert.equal(banker.length, draws ? 3 : 2)
    assert.equal(winner, baccaratTotal(player) === baccaratTotal(banker) ? "tie"
      : baccaratTotal(player) > baccaratTotal(banker) ? "player" : "banker")
    assert.equal(payout, winner === "tie" ? 25 : winner === "player" ? 50 : 0)
    results.add(winner)
  }
  assert.equal(results.size, 3)
})
