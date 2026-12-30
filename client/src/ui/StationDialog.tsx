import { useState } from "react"
import {
  buffInfo, cookMs, foodBuffMs, itemCount, type CasinoResult, type EconomyAction, type Inventory,
} from "../../../shared/economy.js"
import { fishById } from "../../../shared/fish.js"
import type { Station } from "../../../shared/stations.js"
import { Casino } from "./Casino.js"
import { GameDialog } from "./GameDialog.js"
import { Coin, FishIcon, ItemIcon, Wallet } from "./ItemIcon.js"
import { PixelIcon } from "./PixelIcon.js"
import "./stations.css"

type Props = {
  station: Station
  inventory: Inventory
  onAction: (action: EconomyAction) => void
  result?: CasinoResult
  notice: string
  activity: string
  activityMs: number
  recipe: string
  onClose: () => void
}

function FishCounter({ station, inventory, onAction, activity, activityMs, notice, recipe }: Props) {
  const selling = station.kind === "fishery"
  const cooking = activity === "cooking"
  const [choice, setChoice] = useState(recipe)
  const [quantity, setQuantity] = useState(1)
  const stock = [...new Set(inventory.stacks.map((stack) => stack.item).filter((item) => item.startsWith("raw:")))]
  const item = stock.includes(choice) ? choice : stock[0]
  const fish = item && fishById(item.slice(4))
  const available = item ? itemCount(inventory, item) : 0
  const count = choice === item ? Math.min(quantity, available) : 1
  const changeAmount = (next: number) => {
    setChoice(item)
    setQuantity(Math.min(available, Math.max(1, next)))
  }

  return (
    <>
      <div className="station-lede">
        {selling ? "We buy raw fish for Quinch Coins." : "Cook one raw fish at a time. Stay close for " + cookMs / 1000 + " seconds."}
      </div>
      {!fish ? (
        <div className="station-empty">
          <ItemIcon item="rod" />
          <strong>No raw fish in your pack</strong>
          <p>{selling ? "Bring your next catch here before you cook it." : "Catch a fish, then come back to cook it."}</p>
        </div>
      ) : (
        <div className="fish-counter">
          <div role="group" aria-label="Raw fish" className="catch-stock">
            {stock.map((key) => {
              const entry = fishById(key.slice(4))!
              const owned = itemCount(inventory, key)
              return (
                <button
                  key={key} aria-pressed={key === item} disabled={cooking} data-rarity={entry.rarity}
                  onClick={() => { setChoice(key); setQuantity(1) }}
                >
                  <FishIcon fish={entry} />
                  <span>{entry.name}<small>{entry.rarity}</small></span>
                  <b>×{owned}</b>
                </button>
              )
            })}
          </div>
          <div className="station-order">
            <div className={selling ? "fish-crate" : "fish-grill"} data-cooking={cooking || undefined}>
              <FishIcon fish={fish} />
            </div>
            <h3>{fish.name}</h3>
            {selling ? (
              <>
                <p className="fish-rate"><Coin /> {fish.price} per fish</p>
                <div className="fish-amount" role="group" aria-label="Sale quantity">
                  <button aria-label="Sell one fewer" disabled={count <= 1} onClick={() => changeAmount(count - 1)}>−</button>
                  <output aria-label="Fish to sell">{count}</output>
                  <button aria-label="Sell one more" disabled={count >= available} onClick={() => changeAmount(count + 1)}>+</button>
                  <button disabled={count === available} onClick={() => changeAmount(available)}>All</button>
                </div>
                <button
                  className="station-primary"
                  onClick={() => { onAction({ action: "sell", count, item }); setQuantity(1) }}
                >
                  Sell {count} for <Coin />{count * fish.price}
                </button>
              </>
            ) : (
              <>
                <p className="fish-heal">+{fish.heal / 2} HP raw <b>+{fish.heal} HP cooked</b></p>
                {fish.buff && (
                  <p className="fish-bonus">
                    <strong>{buffInfo[fish.buff].name} · {foodBuffMs / 1000}s</strong>
                    {buffInfo[fish.buff].description}
                  </p>
                )}
                <button
                  className="station-primary" disabled={cooking}
                  onClick={() => onAction({ action: "cook", item })}
                >
                  {cooking ? "Cooking · " + (activityMs / 1000).toFixed(1) + "s" : "Cook one · " + cookMs / 1000 + "s"}
                  {cooking && <progress aria-label="Cooking" max={cookMs} value={cookMs - activityMs} />}
                </button>
              </>
            )}
          </div>
        </div>
      )}
      <p className="station-notice" role="status">{notice}</p>
    </>
  )
}

export function StationDialog(props: Props) {
  const { station, inventory, onAction, result, notice, onClose } = props
  const casino = station.kind === "casino"
  const heading = (balance: number) => (
    <header className="station-heading">
      <h2>{station.name}</h2>
      <Wallet coins={balance} />
      <button className="inventory-close" onClick={onClose} aria-label="Close station" aria-keyshortcuts="Escape">
        <PixelIcon name="close" />
      </button>
    </header>
  )
  return (
    <GameDialog name={station.name} className={"station-dialog" + (casino ? " arcade" : "")}>
      {casino ? (
        <Casino heading={heading} coins={inventory.coins} result={result} onAction={onAction} notice={notice} />
      ) : (
        <>{heading(inventory.coins)}<FishCounter {...props} /></>
      )}
    </GameDialog>
  )
}
