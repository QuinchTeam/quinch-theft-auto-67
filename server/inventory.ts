import { itemCount, newInventory, stackCapacity, stackLimit, type Inventory } from "../shared/economy.js"
import { fishById } from "../shared/fish.js"

export function food(item: string) {
  const cooked = item.startsWith("cooked:")
  if (!cooked && !item.startsWith("raw:")) return
  const fish = fishById(item.slice(cooked ? 7 : 4))
  if (fish) return { cooked, fish }
}

export function owns(inventory: Inventory, item: string) {
  if (item === "rod") return true
  if (/^weapon:[0-6]$/.test(item)) return true
  return inventory.stacks.some((stack) => stack.item === item)
}

// This accepts saved server data only. The browser's one-time import never includes a bag.
export function readInventory(value: unknown): Inventory {
  const bag = newInventory()
  if (!value || typeof value !== "object" || Array.isArray(value)) return bag
  const { coins, discovered, stacks, slots } = value as Record<string, unknown>
  if (typeof coins === "number" && Number.isSafeInteger(coins) && coins >= 0) bag.coins = coins
  const known = new Set<string>()
  if (Array.isArray(discovered)) {
    for (const id of discovered) if (typeof id === "string" && fishById(id)) known.add(id)
  }
  if (Array.isArray(stacks)) {
    for (const entry of stacks.slice(0, stackCapacity)) {
      if (!entry || typeof entry !== "object" || typeof entry.item !== "string") continue
      const { item, count } = entry
      const meal = food(item)
      if (!meal || !Number.isInteger(count) || count < 1 || count > stackLimit) continue
      known.add(meal.fish.id)
      bag.stacks.push({ item, count })
    }
  }
  bag.discovered = Array.from(known)
  if (Array.isArray(slots) && slots.length === bag.slots.length) {
    bag.slots = slots.map((item, index) =>
      typeof item === "string" && slots.indexOf(item) === index && owns(bag, item) ? item : "",
    )
  }
  return bag
}

export function assignSlot(bag: Inventory, slot: number, item: string): Inventory {
  if (!Number.isInteger(slot) || slot < 0 || slot >= bag.slots.length || bag.slots[slot] === item) return bag
  if (item && !owns(bag, item)) return bag
  const slots = bag.slots.slice()
  const previous = item ? slots.indexOf(item) : -1
  if (previous >= 0) slots[previous] = slots[slot]
  slots[slot] = item
  return { ...bag, slots }
}

// All edits create new snapshots so an in-flight database write cannot change under it.
export function addFish(bag: Inventory, item: string, preferredSlot = -1): Inventory | undefined {
  const meal = food(item)
  if (!meal) return
  const stacks = bag.stacks.slice()
  const index = stacks.findIndex((entry) => entry.item === item && entry.count < stackLimit)
  if (index === -1) {
    if (stacks.length >= stackCapacity) return
    stacks.push({ item, count: 1 })
  } else stacks[index] = { item, count: stacks[index].count + 1 }
  const id = meal.fish.id
  const discovered = bag.discovered.includes(id) ? bag.discovered : [...bag.discovered, id]
  const next = { ...bag, stacks, discovered }
  if (bag.slots.includes(item) || owns(bag, item)) return next
  return assignSlot(next, preferredSlot >= 0 ? preferredSlot : bag.slots.indexOf(""), item)
}

export function takeFish(bag: Inventory, item: string, count: number): Inventory | undefined {
  if (!Number.isSafeInteger(count) || count <= 0 || !food(item) || itemCount(bag, item) < count) return
  const stacks = bag.stacks.slice()
  // Spend the partial stack first, keeping full stacks in place.
  for (let i = stacks.length - 1; i >= 0 && count; i--) {
    const entry = stacks[i]
    if (entry.item !== item) continue
    const used = Math.min(count, entry.count)
    count -= used
    if (used === entry.count) stacks.splice(i, 1)
    else stacks[i] = { item, count: entry.count - used }
  }
  const slots = stacks.some((entry) => entry.item === item) ? bag.slots : bag.slots.map((key) => key === item ? "" : key)
  return { ...bag, stacks, slots }
}

export function cookFish(bag: Inventory, item: string) {
  const meal = food(item)
  if (!meal || meal.cooked) return
  const left = takeFish(bag, item, 1)
  if (left) return addFish(left, "cooked:" + meal.fish.id, owns(left, item) ? -1 : bag.slots.indexOf(item))
}
