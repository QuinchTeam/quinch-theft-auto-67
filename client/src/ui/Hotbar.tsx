import { itemCount, stackLimit, type Inventory } from "../../../shared/economy.js"
import { secondFinger } from "../input/second-finger.js"
import { ItemIcon, itemName } from "./ItemIcon.js"
import "./hotbar.css"

type Props = {
  inventory: Inventory
  selected: string
  onSelect: (slot: number) => void
  sniper?: boolean
}

export function QuickSlots({ inventory, selected, onSelect, sniper, editing }: Props & { editing?: boolean }) {
  return (
    <div role="group" className="quick-slots" aria-label={editing ? "Assign hotbar slots" : "Hotbar"}>
      {inventory.slots.map((item, index) => {
        const name = itemName(item, sniper)
        const count = item ? itemCount(inventory, item) : 0
        const label = "Slot " + (index + 1) + ", " + name + (count ? ", " + count + " in pack" : "")
        const title = editing && selected ? "Place " + itemName(selected, sniper) + " in slot " + (index + 1) : label
        return (
          <button
            key={index}
            aria-label={label}
            aria-keyshortcuts={String(index + 1)}
            aria-pressed={!!item && selected === item}
            disabled={!item && (!editing || !selected)}
            tabIndex={editing ? 0 : -1}
            title={title}
            onPointerUp={secondFinger}
            onClick={() => onSelect(index)}
          >
            <span>{index + 1}</span>
            <ItemIcon item={item} sniper={sniper} />
            {count > 0 && <b className="stack-amount">{Math.min(stackLimit, count)}{count > stackLimit && "+"}</b>}
          </button>
        )
      })}
    </div>
  )
}

export function Hotbar(props: Props) {
  return <div className="hotbar"><QuickSlots {...props} /></div>
}
