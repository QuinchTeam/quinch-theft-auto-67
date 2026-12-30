import { useEffect, useState, type KeyboardEvent } from "react"
import { buffInfo, foodBuffMs, stackCapacity, type EconomyAction, type Inventory } from "../../../shared/economy.js"
import { fishById, fishSpecies } from "../../../shared/fish.js"
import { slots as weapons } from "../input/weapon-wheel.js"
import { QuickSlots } from "./Hotbar.js"
import { ItemIcon, itemName, Wallet } from "./ItemIcon.js"
import { PixelIcon } from "./PixelIcon.js"

type Props = {
  inventory: Inventory
  selected: string
  sniper: boolean
  onAction: (action: EconomyAction) => void
  openBook: () => void
}

const gear = ["rod", ...weapons.map((weapon) => "weapon:" + weapon)].map((item) => ({ item, count: 0 }))
const categories = ["Consumables", "Permanent"]

function itemDetail(item: string) {
  const [kind, id] = item.split(":")
  if (kind === "rod") return "Stand near water or stop your boat. Cast, then reel when a fish bites."
  if (kind === "weapon") return "Permanent gear · Always available on the weapon wheel."
  const fish = fishById(id)
  if (!fish) return ""
  if (kind === "raw") return "+" + fish.heal / 2 + " HP raw · +" + fish.heal + " HP cooked · Sell for " + fish.price + " coins"
  return "+" + fish.heal + " HP" + (fish.buff ? " · " + buffInfo[fish.buff].name + " for " + foodBuffMs / 1000 + "s" : " · Cooked")
}

export function InventoryPack({ inventory, selected, sniper, onAction, openBook }: Props) {
  const [category, setCategory] = useState(0)
  const [choice, setChoice] = useState("")
  const items = category === 1 ? gear : inventory.stacks
  const item = items.some((stack) => stack.item === choice) ? choice : ""
  const assigned = item ? inventory.slots.indexOf(item) : -1
  const empty = !items.length

  function switchCategory(index: number) {
    setCategory(index)
    setChoice("")
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.metaKey || event.ctrlKey) return
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return
    event.preventDefault()
    const next = event.key === "Home" ? 0 : event.key === "End" ? 1 : 1 - category
    switchCategory(next)
    event.currentTarget.querySelectorAll("button")[next].focus()
  }

  function place(slot: number) {
    if (item) {
      if (assigned !== slot) onAction({ action: "assign", slot, item })
    } else {
      const next = inventory.slots[slot]
      if (!next) return
      setCategory(Number(gear.some((entry) => entry.item === next)))
      setChoice(next)
    }
  }

  useEffect(() => {
    function assign(event: globalThis.KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.defaultPrevented) return
      if (!/^[1-6]$/.test(event.key)) return
      event.preventDefault()
      place(Number(event.key) - 1)
    }
    window.addEventListener("keydown", assign)
    return () => window.removeEventListener("keydown", assign)
  })

  return (
    <>
      <header>
        <Wallet coins={inventory.coins} />
        <button className="open-journal" onClick={openBook} aria-label="Fish encyclopedia">
          <PixelIcon name="book" /> Fish encyclopedia
          <span>{inventory.discovered.length}/{fishSpecies.length}</span>
        </button>
      </header>
      <div className="pack-heading">
        <div className="pack-tabs" role="tablist" aria-label="Item type" onKeyDown={navigate}>
          {categories.map((name, index) => (
            <button
              key={name} id={"pack-" + index} role="tab" aria-controls="pack-grid"
              aria-selected={category === index} tabIndex={category === index ? 0 : -1}
              onClick={() => switchCategory(index)}
            >
              {name}
            </button>
          ))}
        </div>
        <span className="item-count" title={category ? "Permanent items" : "Stacks in your pack"}>
          {items.length}{category ? " items" : <span> / {stackCapacity}</span>}
        </span>
      </div>
      <div className="pack-grid" role="tabpanel" id="pack-grid" aria-labelledby={"pack-" + category}>
        <ol aria-label="Item slots" className="item-slots" key={category}>
          {Array.from({ length: Math.max(36, items.length) }, (_, index) => {
            const stack = items[index]
            if (!stack) return <li key={index} aria-label={"Empty slot " + (index + 1)} />
            const name = itemName(stack.item, sniper)
            const count = stack.count ? ", " + stack.count : ""
            const fish = stack.count ? fishById(stack.item.split(":")[1]) : undefined
            return (
              <li key={index}>
                <button
                  aria-label={name + count} title={name + count}
                  aria-pressed={item === stack.item}
                  data-in-hand={selected === stack.item || undefined}
                  data-rarity={fish?.rarity}
                  onClick={() => setChoice(item === stack.item ? "" : stack.item)}
                >
                  <ItemIcon item={stack.item} sniper={sniper} />
                  {stack.count > 0 && <b className="stack-amount">{stack.count}</b>}
                </button>
              </li>
            )
          })}
        </ol>
        {empty && <p className="inventory-empty"><PixelIcon name="chest" /> No fish yet</p>}
      </div>
      <div className="pack-detail">
        <span aria-live="polite">
          <strong>{item ? itemName(item, sniper) : empty ? "Ready to fish?" : "Choose an item"}</strong>
          {item ? itemDetail(item) : empty ? "Cast from shore or a stopped boat." :
            category ? "Your rod and weapons are yours to keep." : "Equip a fish, then hold the attack button to eat."}
        </span>
        {assigned >= 0 && (
          <button className="clear-slot" onClick={() => onAction({ action: "assign", item: "", slot: assigned })}>
            Clear {assigned + 1}
          </button>
        )}
        {(empty || item) && (
          <button className="pack-equip" onClick={() => onAction({ action: "select", item: item || "rod" })}>
            {item ? "Equip" : "Equip rod"}
          </button>
        )}
      </div>
      <div className="pack-hotbar">
        <div><strong>Hotbar</strong><span>{item ? "Pick a slot to assign" : "Select an item first"}</span></div>
        <QuickSlots inventory={inventory} selected={item} onSelect={place} sniper={sniper} editing />
      </div>
    </>
  )
}
