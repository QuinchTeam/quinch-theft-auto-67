import { isWeapon } from "../shared/actions.js"
import { swimming } from "../shared/baguio/water.js"
import { bossSpecs, type BossKind } from "../shared/bosses.js"
import { isBoat } from "../shared/driving.js"
import {
  approachMs, betCooldownMs, biteMs, bossRewards, buffInfo, cookMs, eatMs, foodBuffMs,
  newInventory, stakes, type EconomyUpdate, type Inventory,
} from "../shared/economy.js"
import type { Fish } from "../shared/fish.js"
import { castTarget, rollFish } from "../shared/fishing.js"
import { nearbyStation } from "../shared/stations.js"
import { deal, spin } from "./casino.js"
import { addFish, assignSlot, cookFish, food, owns, takeFish } from "./inventory.js"
import { feet } from "./movement.js"
import type { Player, WorldState } from "./state.js"

type Task =
  | { kind: "line"; fish: Fish; bite: number; x: number; z: number; boat: string }
  | { kind: "meal"; item: string; trigger: number; last: number; end: number; hits: number }
  | { kind: "cook"; item: string; station: string; end: number }

const full = "No room for another stack. Eat or sell some fish first."
const holdTimeout = 450

function standing(p: Player) {
  return !p.car && !p.ride && !p.ridingLift && !p.climbing && !p.jump && !p.dive && !swimming(p.x, p.z, feet(p))
}

// One instance per connected traveler. Only committed inventory snapshots survive
// a disconnect. A pending catch, cooking timer or held button belongs to this life.
export class Economy {
  private task?: Task
  private nextBet = 0
  private bag: Inventory

  constructor(
    private player: Player,
    private world: WorldState,
    saved: Inventory | undefined,
    private send: (event: EconomyUpdate) => void,
    private random = Math.random,
  ) {
    this.bag = saved ?? newInventory()
  }

  private notice(notice: string) {
    this.send({ notice })
  }

  private commit(inventory: Inventory, event: EconomyUpdate = {}) {
    if (inventory.coins > Number.MAX_SAFE_INTEGER) inventory = { ...inventory, coins: Number.MAX_SAFE_INTEGER }
    this.bag = inventory
    const p = this.player
    if (p.held && !owns(inventory, p.held)) {
      p.held = ""
      p.weapon = 0
    }
    this.send({ ...event, inventory })
  }

  reward(kind: BossKind) {
    const amount = bossRewards[kind]
    this.commit({ ...this.bag, coins: this.bag.coins + amount }, {
      notice: bossSpecs[kind].name + " defeated · +" + amount + " Quinch Coins",
    })
  }

  cancel() {
    if (!this.task) return
    this.task = undefined
    const p = this.player
    p.activity = p.biteRarity = ""
    p.activityMs = p.approach = p.floatX = p.floatY = p.floatZ = 0
  }

  private canCast() {
    const p = this.player
    if (p.held !== "rod" || p.leavingCar) return false
    if (!p.car) return standing(p) && p.stance === "stand" && !p.sprint
    const boat = this.world.cars.get(p.car)
    return !!boat && isBoat(boat) && !boat.speed && !boat.steer && !boat.exiting && !boat.submerged
  }

  private cast(now: number, yaw: unknown) {
    const p = this.player
    if (typeof yaw !== "number" || !Number.isFinite(yaw)) return
    if (!this.canCast())
      return this.notice(p.car ? "Brake and let the boat settle before casting." : "Stand at the water’s edge to fish.")
    yaw %= 2 * Math.PI
    const at = castTarget(p.x, feet(p), p.z, yaw)
    const fish = at && rollFish(at.x, at.z, this.random)
    if (!at || !fish) return this.notice("Aim at open water within reach of the rod.")
    this.task = { kind: "line", fish, bite: now + 3500 + this.random() * 5500, x: p.x, z: p.z, boat: p.car }
    if (!p.car) p.yaw = yaw
    p.floatX = at.x
    p.floatY = at.y
    p.floatZ = at.z
    p.activity = "fishing"
  }

  private reel(line: Extract<Task, { kind: "line" }>, now: number) {
    const late = now >= line.bite + biteMs
    const hooked = now >= line.bite && !late && this.lineValid(line)
    this.cancel()
    if (!hooked) return this.notice(late ? "Missed the bite." : "Reeled in too soon. Wait for the bite!")
    const fish = line.fish
    const first = !this.bag.discovered.includes(fish.id)
    const inventory = addFish(this.bag, "raw:" + fish.id)
    if (!inventory) return this.notice(full)
    this.commit(inventory, {
      notice: first ? "New discovery · " + fish.name : "Caught " + fish.name,
      ...(first && { discovery: fish.id }),
    })
  }

  private lineValid(line: Extract<Task, { kind: "line" }>) {
    const p = this.player
    return this.canCast() && p.car === line.boat && Math.hypot(p.x - line.x, p.z - line.z) < 0.45
  }

  private eat(now: number, trigger: unknown) {
    const p = this.player
    if (typeof trigger !== "number" || !Number.isSafeInteger(trigger) || trigger <= 0) return
    if (!standing(p) || p.stance === "crawl") return this.notice("Stand or crouch on dry ground to eat.")
    if (!food(p.held) || !owns(this.bag, p.held)) return
    this.task = { kind: "meal", item: p.held, trigger, last: now, end: now + eatMs, hits: p.hitsTaken }
    p.activity = "eating"
    p.activityMs = eatMs
  }

  private finishMeal(item: string) {
    this.cancel()
    const meal = food(item)
    const inventory = takeFish(this.bag, item, 1)
    if (!meal || !inventory) return
    const { fish, cooked } = meal
    const p = this.player
    const healed = Math.min(p.maxHealth - p.health, cooked ? fish.heal : fish.heal / 2)
    p.health += healed
    const buff = cooked && fish.buff
    if (buff) {
      p.foodBuff = buff
      p.foodBuffMs = foodBuffMs
    }
    this.commit(inventory, { notice: "+" + healed + " HP" + (buff ? " · " + buffInfo[buff].name + " for 60 s" : "") })
  }

  private station() {
    const p = this.player
    if (standing(p)) return nearbyStation(p.x, feet(p), p.z)
  }

  private cook(item: string, now: number) {
    const station = this.station()
    if (station?.kind !== "fire" && station?.kind !== "stove") return this.notice("Find a campfire or stove.")
    if (station.id === "camp" && !this.world.fireLit) return this.notice("Light the campfire with G first.")
    const meal = food(item)
    if (!meal || meal.cooked || !owns(this.bag, item)) return this.notice("Choose a raw fish to cook.")
    if (!cookFish(this.bag, item)) return this.notice(full)
    this.task = { kind: "cook", item, station: station.id, end: now + cookMs }
    this.player.activity = "cooking"
    this.player.activityMs = cookMs
  }

  private sell(item: string, count: unknown) {
    if (this.station()?.kind !== "fishery") return this.notice("Visit a fishery to sell your catch.")
    const meal = food(item)
    if (!meal || meal.cooked || typeof count !== "number") return this.notice("Fisheries buy raw fish only.")
    const left = takeFish(this.bag, item, count)
    if (!left) return this.notice("That many fish are no longer in your bag.")
    const amount = count * meal.fish.price
    this.commit({ ...left, coins: left.coins + amount }, {
      notice: "Sold " + count + " × " + meal.fish.name + " · +" + amount + " Quinch Coins",
    })
  }

  private bet({ stake, game, side }: Record<string, unknown>, now: number) {
    if (this.station()?.kind !== "casino") return this.notice("Visit a casino to play.")
    if (now < this.nextBet) return this.notice("Wait for this round to finish.")
    if (typeof stake !== "number" || !stakes.some((amount) => amount === stake)) return
    if (stake > this.bag.coins) return this.notice("Not enough Quinch Coins.")
    const result = game === "slots" ? spin(stake, this.random)
      : game === "baccarat" && (side === "player" || side === "banker") ? deal(stake, side, this.random)
      : undefined
    if (!result) return
    this.nextBet = now + betCooldownMs
    this.commit({ ...this.bag, coins: this.bag.coins - stake + result.payout }, { result })
  }

  // Return true for a private action, false for a normal simulation input.
  input(data: Record<string, unknown>, now: number): boolean {
    const p = this.player
    const { action, item } = data
    if (action === "assign") {
      if (typeof item === "string" && typeof data.slot === "number") {
        const next = assignSlot(this.bag, data.slot, item)
        if (next !== this.bag) this.commit(next)
      }
      return true
    }
    if (action === "select") {
      if (typeof item !== "string" || !owns(this.bag, item) || p.stunned || p.ride || p.ridingLift || p.climbing) return true
      const vehicle = p.car && this.world.cars.get(p.car)
      if (p.car && (!vehicle || !isBoat(vehicle) || (item !== "rod" && item !== "weapon:0"))) return true
      this.cancel()
      p.held = item.startsWith("weapon:") ? "" : item
      p.weapon = p.held ? 0 : Number(item.slice(7))
      return true
    }
    if (action === "cook" || action === "sell" || action === "bet") {
      if (p.stunned || p.recallMs || this.task || p.health <= 0) {
        this.notice("Finish your current action first.")
      } else if (action === "bet") this.bet(data, now)
      else if (typeof item === "string") {
        if (action === "cook") this.cook(item, now)
        else this.sell(item, data.count)
      }
      return true
    }
    if (action === "equip" && isWeapon(data.weapon) && !p.stunned && !p.car && !p.ride && !p.ridingLift) {
      this.cancel()
      p.held = ""
    }
    if (action === "down" || action === "up") {
      if (!p.held && !item && !this.task) return false
      if (p.stunned || p.recallMs || p.health <= 0 || !p.held || item !== p.held) return true
      const task = this.task
      if (action === "up") {
        if (task?.kind === "meal" && data.trigger === task.trigger) {
          this.step(now)
          this.cancel()
        }
      } else if (task?.kind === "line") this.reel(task, now)
      else if (!task) {
        if (p.held === "rod") this.cast(now, data.yaw)
        else this.eat(now, data.trigger)
      }
      return true
    }
    if (!this.task) return false
    // Opening the station or another menu sends stop. A fish left on the
    // stove still cooks while its owner is there, even with the menu shut.
    if (this.task.kind === "cook" && action === "stop") return false
    if (action === "move") {
      const task = this.task
      if (task.kind === "meal") {
        if (data.trigger === task.trigger && now - task.last <= holdTimeout) task.last = now
        else this.cancel()
      } else if (data.x || data.z) this.cancel()
    } else if (action === "dash" || action === "jump" || action === "summon") return true
    else if (action === "stop" || action === "cancelAttack" || action === "ride" || action === "climb" ||
      action === "use" || action === "recall") this.cancel()
    return false
  }

  step(now: number) {
    const task = this.task
    if (!task) return
    const p = this.player
    if (p.stunned || p.health <= 0 || p.recallMs) return this.cancel()
    if (task.kind === "line") {
      if (!this.lineValid(task)) return this.cancel()
      const until = task.bite - now
      if (until <= -biteMs) {
        this.cancel()
        return this.notice("Missed the bite. Cast again!")
      }
      p.approach = Math.min(1, Math.max(0, 1 - until / approachMs))
      if (until <= 0) {
        p.activity = "bite"
        p.biteRarity = task.fish.rarity
        p.activityMs = Math.ceil(until + biteMs)
      }
      return
    }
    p.activityMs = Math.max(0, Math.ceil(task.end - now))
    if (task.kind === "meal") {
      if (p.hitsTaken !== task.hits) {
        this.cancel()
        return this.notice("Damage interrupted your meal.")
      }
      if (!standing(p) || p.stance === "crawl" || p.held !== task.item || now - task.last > holdTimeout) return this.cancel()
      if (!p.activityMs) this.finishMeal(task.item)
      return
    }
    if (this.station()?.id !== task.station || (task.station === "camp" && !this.world.fireLit)) {
      this.cancel()
      return this.notice("Cooking stopped. Your raw fish is safe.")
    }
    if (!p.activityMs) {
      this.cancel()
      const next = cookFish(this.bag, task.item)
      if (next) this.commit(next, { notice: "Cooked " + food(task.item)!.fish.name })
      else this.notice(full)
    }
  }
}
