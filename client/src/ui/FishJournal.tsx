import { useState } from "react"
import { buffInfo, foodBuffMs } from "../../../shared/economy.js"
import { fishSpecies, type Fish } from "../../../shared/fish.js"
import { Coin, FishIcon } from "./ItemIcon.js"
import { PixelIcon } from "./PixelIcon.js"
import "./fish-journal.css"

function Aquarium({ fish }: { fish?: Fish }) {
  return (
    <div className="fish-window" aria-hidden="true">
      <svg className="fish-reef" viewBox="0 0 180 86" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges">
        <path fill="#95eee1" opacity=".14" d="M22 0h27L7 64H0V35zm35 0h8L27 63h-8zm70 0h30l-45 61H90z" />
        <path fill="#abfcff" opacity=".43" d="M21 7h16v1H21zm81-4h21v1h-21zM41 12h10v1H41zm89 2h23v1h-23zM0 5h13v1H0z" />
        <path fill="#195369" d="M0 63h8v-3h12v2h8v3h11v6h16v3h33v3h24v-2h7v-4h10v-5h7v-4h12v4h6v-2h9v-5h8v-4h9v32H0z" />
        <path fill="#317d80" d="M10 64v-8H7v-4H4v-7h3v4h3v4h2V42h3v4h1v8h-1v3h2v-5h4v-5h3v7h-3v4h-3v7zm143 5v-9h-2v-9h3v5h2v-7h2v-8h4v10h-2v5h-1v5h3v-4h3v-5h4v6h-3v4h-2v5z" />
        <path fill="#0b354b" d="M0 61h7v4h12v-3h6v4h6v4h12v4h10v-1h17v3h5v2h38v-3h11v-2h9v-4h13v-4h18v-3h7v-4h9v28H0z" />
        <path fill="#4ec1ad" d="M27 72v-5h-3v-3h-3v-6h3v4h3v2h2v-6h2v6h3v-3h3v5h-3v3h-3v5zm115 3v-5h-4v-4h-3v-6h3v4h3v2h2v-5h3v5h2v-3h3v5h-3v3h-2v4z" />
        <path fill="#0b2536" d="M0 73h5v-8H3v-9h3v5h2v5h1V52h3v4h1v9h-1v4h2v-5h4v6h-2v3h6v3h21v3h22v3h54v-3h25v-3h14v-4h10v-5h-2v-4h3v1h2V52h3v5h1v6h2v-9h3v32H0z" />
        <path fill="#b1f5dd" opacity=".7" fillRule="evenodd" d="M31 31h5v5h-5zm1 1v3h3v-3zm6-10h2v2h-2zm105 14h4v4h-4zm1 1v2h2v-2zm-8-10h2v2h-2zm9-7h2v2h-2z" />
      </svg>
      {fish ? <FishIcon fish={fish} /> : <PixelIcon name="lock" />}
    </div>
  )
}

function Entry({ fish, number }: { fish?: Fish; number: string }) {
  return (
    <article className="fish-entry" aria-live="polite" data-rarity={fish?.rarity}>
      <Aquarium fish={fish} />
      <div className="fish-notes">
        <div className="fish-number">
          <span>№ {number}</span><b>{fish?.rarity ?? "Locked"}</b>
        </div>
        <h3>{fish?.name ?? "Unknown fish"}</h3>
        {!fish ? (
          <>
            <p>Catch this fish to reveal its habitat, rarity, market price and field notes.</p>
            <p className="fish-tip">Equip your rod near water or aboard a stopped boat. Watch the bubbles. Reel in when the float dips.</p>
          </>
        ) : (
          <>
            <p>{fish.description}</p>
            <dl>
              <div><dt>Habitat</dt><dd>{fish.habitat}</dd></div>
              <div><dt>Market price</dt><dd><Coin /> {fish.price} raw</dd></div>
              <div><dt>Restore</dt><dd>{fish.heal / 2} HP raw · {fish.heal} HP cooked</dd></div>
            </dl>
            {fish.buff && (
              <p className="fish-tip">
                <strong>{buffInfo[fish.buff].name} · {foodBuffMs / 1000}s cooked</strong>
                {buffInfo[fish.buff].description}
              </p>
            )}
          </>
        )}
      </div>
    </article>
  )
}

const number = (index: number) => String(index + 1).padStart(2, "0")

export function FishJournal({ discovered, close }: { discovered: string[]; close: () => void }) {
  const [index, setIndex] = useState(() => Math.max(0, fishSpecies.findIndex((fish) => fish.id === discovered.at(-1))))
  const known = new Set(discovered)
  const fish = fishSpecies[index]
  return (
    <section className="fish-journal" aria-label="Fish encyclopedia">
      <header>
        <button autoFocus onClick={close} aria-label="Back to items"><PixelIcon name="back" /><span>Items</span></button>
        <h2>Fish encyclopedia</h2>
        <span>{known.size} / {fishSpecies.length}</span>
      </header>
      <div className="fish-pages" role="group" aria-label="Fish entries">
        {fishSpecies.map((entry, i) => {
          const found = known.has(entry.id)
          const name = found ? entry.name : "Locked fish"
          return (
            <button
              key={entry.id}
              title={name}
              aria-label={name + " " + number(i)}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              data-rarity={found ? entry.rarity : undefined}
            >
              <span>{number(i)}</span>
              {found ? <FishIcon fish={entry} /> : <PixelIcon name="lock" />}
            </button>
          )
        })}
      </div>
      <Entry fish={known.has(fish.id) ? fish : undefined} number={number(index)} />
    </section>
  )
}
