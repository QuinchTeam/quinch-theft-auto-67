import { memo, useEffect, useRef, useState, type RefObject } from "react"
import type { Weapon } from "../../../shared/actions.js"
import { defaultSkin, type Character, type Skin } from "../../../shared/characters.js"
import type { EconomyAction, Inventory } from "../../../shared/economy.js"
import { activeSuper, runes } from "../../../shared/runes.js"
import { characterPreview } from "../characters/preview.js"
import type { InventoryTab } from "../input/bindings.js"
import { weaponNames } from "../input/weapon-wheel.js"
import type { WorldConnection } from "../network/room.js"
import { stampCount } from "./map/bgc-map.js"
import { FishJournal } from "./FishJournal.js"
import { InventoryPack } from "./InventoryPack.js"
import { PixelIcon } from "./PixelIcon.js"
import { RuneGlyph } from "./RuneGlyph.js"
import { WeaponIcon } from "./WeaponIcon.js"

type Props = {
  room: WorldConnection
  character: Character
  skins: Record<Character, Skin>
  preview: RefObject<ReturnType<typeof characterPreview> | null>
  open: (page: InventoryTab) => void
  stamps: number
  inventory: Inventory
  selected: string
  onAction: (action: EconomyAction) => void
}

// A fixed pixel skyline behind the single live character camera.
const Harbor = memo(function Harbor() {
  return (
    <svg className="inventory-harbor" viewBox="0 0 120 160" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden="true">
      <defs>
        <linearGradient id="harbor-sky" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#183052" />
          <stop offset=".35" stopColor="#64588c" />
          <stop offset=".66" stopColor="#e78174" />
          <stop offset="1" stopColor="#ffd07a" />
        </linearGradient>
        <pattern id="harbor-windows" width="5" height="6" patternUnits="userSpaceOnUse">
          <path fill="#f9b575" d="M1 0h2v1H1z" /><path fill="#7396a5" d="M1 3h2v1H1z" />
        </pattern>
      </defs>
      <path fill="url(#harbor-sky)" d="M0 0h120v110H0z" />
      <path fill="#ffe4a6" d="M12 33h1v1h-1zm79-19h1v1h-1zm11 15h1v1h-1zM20 13h1v2h2v1h-2v2h-1v-2h-2v-1h2zm61 23h1v2h2v1h-2v2h-1v-2h-2v-1h2zM38 8h1v1h-1z" />
      <path fill="#fdafb0" opacity=".44" d="M0 47h10v-2h6v-2h11v2h5v2h9v2H0zm91 10h9v-3h4v-2h10v3h6v4H91zM4 61h19v1H4zm69-16h19v1H73z" />
      <path fill="#ffdc83" d="M22 68h12v2h4v3h3v4h2v12h-2v4h-3v3h-4v2H22v-2h-4v-3h-3v-4h-2V77h2v-4h3v-3h4z" />
      <path fill="#ffaf6e" d="M12 84h33v1H12zm2 5h30v2H14zm3 5h23v2H17z" />
      <path fill="#9e6074" d="M0 78h9v5h6v4h7v4h9v4h9v5h15v-6h13v-6h8v-4h8v-4h9v-6h10v4h8v6h9v28H0z" />
      <path fill="#503f67" d="M0 79h6v9h7V77h4v-6h2v6h2v21h5v-9h5v12h8V85h6v6h9v7h13v-6h12V80h5V64h2v-5h1v5h4v24h6V75h8v6h3V70h7v10h5v29H0z" />
      <path fill="#202e4b" d="M0 85h8v7h8v9h4v-9h5v9h10v-5h15v9h21V90h9v2h9v-6h6V72h2v-3h4v3h2v21h5V82h8v-4h4v33H0z" />
      <path fill="url(#harbor-windows)" d="M1 87h6v18H1zm19 6h4v10h-4zm52 0h5v9h-5zm13-24h4v15h-4zm12 5h5v23h-5zm13 9h5v19h-5z" />
      <path fill="#27718a" d="M0 108h120v32H0z" />
      <path fill="#72c8c4" d="M0 108h100v1H0zm6 6h12v1H6zm80-2h25v1H86zm-11 6h20v1H75zm-68 6h17v1H7zm91 0h22v1H98z" />
      <path fill="#ffc681" d="M16 108h27v2H16zm6 4h15v2H22zm-4 4h10v1H18zm9 3h5v1h-5zm-5 3h13v1H22z" />
      <path fill="#0b2335" d="M0 124h4v-5h4v4h4v-4h6v7h9v4h12v-3h6v4h33v-2h12v-6h7v3h5v-6h5v-5h4v4h9v41H0z" />
      <path fill="#285063" d="M0 138h120v22H0z" />
      <path fill="#4d8690" d="M0 138h120v2H0zm11 8h13v1H11zm73 5h19v1H84zm-65 5h16v1H19z" />
      <path fill="#132b3c" d="M29 141h60v2h10v4h-7v2H32v-2H21v-4h8z" />
    </svg>
  )
})

function Portrait({ character, skins, preview, open }: Pick<Props, "character" | "skins" | "preview" | "open">) {
  const stage = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const renderer = (preview.current ??= characterPreview())
    if (!renderer) return
    renderer.open(stage.current!, [card.current!], character)
    renderer.dress(skins)
    return () => renderer.close()
  }, [character, preview, skins])

  return (
    <div ref={stage} className="inventory-stage">
      <button ref={card} className="inventory-portrait" onClick={() => open("characters")} aria-label={"Switch character, " + character}>
        <Harbor />
        <PixelIcon name="characters" />
        <span className="character-name">
          <strong>{character}</strong>
          <span>{skins[character] === defaultSkin ? "Default outfit" : skins[character]}</span>
        </span>
      </button>
    </div>
  )
}

export function InventoryHome({ room, character, skins, preview, open, stamps, inventory, selected, onAction }: Props) {
  const [book, setBook] = useState(false)
  const me = room.state.players.get(room.sessionId)
  const weapon = (me?.weapon ?? 0) as Weapon
  const sniper = !!me && activeSuper(me) === "sharpshooter"
  const equipped = [me?.mini, me?.superRune, me?.extra]
  if (book) return <FishJournal discovered={inventory.discovered} close={() => setBook(false)} />
  return (
    <div className="inventory-home">
      <Portrait character={character} skins={skins} preview={preview} open={open} />
      <div className="pack">
        <InventoryPack
          inventory={inventory} selected={selected} sniper={sniper} onAction={onAction} openBook={() => setBook(true)}
        />
        <div className="loadout">
          <button onClick={() => open("armory")}>
            <WeaponIcon weapon={weapon} sniper={sniper} />
            <span><small>Weapon</small>{sniper && weapon === 3 ? "Sniper" : weaponNames[weapon]}</span>
          </button>
          <button onClick={() => open("runes")}>
            <span><small>Runes</small>{equipped.filter(Boolean).length} / 3</span>
            <span className="loadout-runes">
              {equipped.map((path, i) => (
                <i key={i} data-path={path} title={path ? runes[path][i === 1 ? "superRune" : "mini"] : undefined}>
                  {path && <RuneGlyph path={path} superRune={i === 1} />}
                </i>
              ))}
            </span>
          </button>
          <button onClick={() => open("map")} title="High Street stamps">
            <PixelIcon name="stamp" />
            <span><small>Stamps</small>{stampCount(stamps)} / 8</span>
          </button>
        </div>
      </div>
    </div>
  )
}
