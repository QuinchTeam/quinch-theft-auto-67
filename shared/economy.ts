import type { BossKind } from "./bosses.js"
import type { FishBuff } from "./fish.js"

export const stackLimit = 64
export const stackCapacity = 120
export const cookMs = 3000
export const eatMs = 1600
export const biteMs = 2200
export const approachMs = 2000
export const foodBuffMs = 60_000
export const betCooldownMs = 1500
export const stakes = [5, 10, 25, 50, 100] as const
export const reelSymbols = ["cherry", "lemon", "plum", "melon", "bell", "7"] as const
export const bossRewards: Record<BossKind, number> = {
  ogre: 250,
  maiden: 175,
  cyborg: 300,
  phoenix: 400,
}

export const buffInfo: Record<FishBuff, { name: string; description: string }> = {
  speed: { name: "Slipstream", description: "Move 25% faster." },
  guard: { name: "Reef armor", description: "Take 25% less damage." },
  strength: { name: "Breaker", description: "Deal 20% more attack damage." },
  regen: { name: "Second tide", description: "Recover 10 extra HP per second away from your beacon." },
  leap: { name: "Flying fish", description: "Jump 50% higher." },
}

export type Inventory = {
  coins: number
  stacks: { item: string; count: number }[]
  discovered: string[]
  slots: string[]
}

// Slots point at gear or a kind of fish. They never hold a second copy of an item.
export function newInventory(): Inventory {
  return { coins: 0, stacks: [], discovered: [], slots: ["rod", "weapon:2", "weapon:3", "weapon:0", "", ""] }
}

export function itemCount(inventory: Inventory, item: string) {
  return inventory.stacks.reduce((total, stack) => total + (stack.item === item ? stack.count : 0), 0)
}

export type Side = "player" | "banker"
export type CasinoResult = {
  game: "slots" | "baccarat"
  stake: number
  payout: number
  reels?: string[]
  player?: string[]
  banker?: string[]
  winner?: Side | "tie"
  side?: Side
}

export type EconomyAction =
  | { action: "assign"; item: string; slot: number }
  | { action: "select"; item: string }
  | { action: "cook"; item: string }
  | { action: "sell"; item: string; count: number }
  | { action: "bet"; game: "slots" | "baccarat"; stake: number; side?: Side }

export type EconomyUpdate = {
  inventory?: Inventory
  notice?: string
  discovery?: string
  result?: CasinoResult
}

// Total return including the stake. With six equally likely stops per reel,
// the 216 outcomes pay back 201 stakes in aggregate.
export function slotPayout(reels: string[]) {
  const [a, b, c] = reels
  if (a === b && b === c) return a === "7" ? 30 : a === "bell" ? 12 : 6
  const pair = a === b || a === c ? a : b === c ? b : undefined
  return pair === "7" ? 3 : pair === "cherry" ? 2 : pair ? 1 : 0
}

export function baccaratTotal(cards: string[]) {
  let total = 0
  for (const card of cards) total += card[0] === "A" ? 1 : Number(card.slice(0, -1)) || 0
  return total % 10
}
