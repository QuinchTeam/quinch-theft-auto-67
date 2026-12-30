import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react"
import { characters, type Character, type Skin } from "../../../shared/characters.js"
import type { EconomyAction, Inventory } from "../../../shared/economy.js"
import { emptyRunes, readRunes, type RuneBuff, type RuneLoadout } from "../../../shared/runes.js"
import { characterPreview } from "../characters/preview.js"
import { inventoryKeys, type GameOverlay, type InventoryTab, type bindGame } from "../input/bindings.js"
import type { WorldConnection } from "../network/room.js"
import { CharacterMenu } from "./CharacterMenu.js"
import { GameDialog } from "./GameDialog.js"
import { InventoryHome } from "./InventoryHome.js"
import { PixelIcon } from "./PixelIcon.js"
import { RuneDialog } from "./RuneDialog.js"
import { Armory } from "./WeaponWheel.js"
import "./inventory.css"

const tabs = Object.keys(inventoryKeys) as InventoryTab[]
const labels = {
  inventory: ["Inventory", "Inventory", "Close inventory"],
  characters: ["Character", "Choose your character", "Close character menu"],
  runes: ["Runes", "Runes", "Close runes"],
  armory: ["Weapon wheel", "Weapon wheel", "Close weapon wheel"],
  map: ["Map", "Island map", "Close map"],
} as const

type Props = {
  overlay: GameOverlay | null
  room: WorldConnection
  controls: RefObject<ReturnType<typeof bindGame> | null>
  character: Character
  skins: Record<Character, Skin>
  onChoose: (character: Character, skin: Skin) => void
  onSelect: () => void
  power: RuneBuff | ""
  stamps: number
  inventory: Inventory
  selected: string
  onAction: (action: EconomyAction) => void
  children: ReactNode
}

type Preview = RefObject<ReturnType<typeof characterPreview> | null>

export function InventoryMenu({ overlay, ...props }: Props) {
  const preview: Preview = useRef(null)
  useEffect(() => () => {
    preview.current?.dispose()
    preview.current = null
  }, [])
  if (!overlay || overlay === "menu" || overlay === "scores" || overlay === "weapons" || overlay === "station") return null
  return <InventorySession {...props} tab={overlay} preview={preview} />
}

function sameBuild(a: RuneLoadout, b: RuneLoadout) {
  return a.mini === b.mini && a.superRune === b.superRune && a.extra === b.extra
}

// Keep unfinished choices across tabs. Closing the inventory discards drafts.
function InventorySession({
  tab, room, controls, character, skins, onChoose, onSelect, power, stamps, preview, children, inventory, selected, onAction,
}: Omit<Props, "overlay"> & { tab: InventoryTab; preview: Preview }) {
  // A player can reopen Inventory before their previous selection reaches
  // the next room patch. Only explicit edits override confirmed choices.
  const [edits, setEdits] = useState<Partial<Props["skins"]>>({})
  const outfits = useMemo(() => ({ ...skins, ...edits }), [skins, edits])
  function previewSkin(name: Character, skin: Skin) {
    setEdits((current) => {
      const next = { ...current }
      if (skin === skins[name]) delete next[name]
      else next[name] = skin
      return next
    })
  }
  const [saved, setSaved] = useState(() => readRunes(room.state.players.get(room.sessionId)) ?? emptyRunes)
  const [selection, setSelection] = useState<RuneLoadout>()
  const draft = selection ?? saved
  function setDraft(next: RuneLoadout) {
    setSelection(sameBuild(next, saved) ? undefined : next)
  }
  useEffect(() => {
    function sync() {
      const me = room.state.players.get(room.sessionId)
      if (me && !sameBuild(me, saved)) setSaved(readRunes(me) ?? emptyRunes)
    }
    sync()
    room.onStateChange(sync)
    return () => room.onStateChange.remove(sync)
  }, [room, saved])
  const focusTab = useRef(false)
  const strip = useRef<HTMLDivElement>(null)
  const open = (next: InventoryTab) => controls.current?.menu(true, next)
  const close = () => controls.current?.menu(false)
  const unsaved = {
    characters: characters.some((name) => outfits[name] !== skins[name]),
    runes: !sameBuild(draft, saved),
  }

  function navigate(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const index = tabs.indexOf(tab)
    const next = event.key === "ArrowRight" ? (index + 1) % tabs.length
      : event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length
      : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : -1
    if (next < 0) return
    event.preventDefault()
    if (tabs[next] === tab) return
    focusTab.current = true
    open(tabs[next])
  }
  useLayoutEffect(() => {
    if (focusTab.current) strip.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus()
    focusTab.current = false
  }, [tab])

  return (
    <GameDialog name={labels[tab][1]} className="inventory">
      <div className="inventory-header">
        <div className="inventory-tabs" role="tablist" aria-label="Inventory" ref={strip} onKeyDown={navigate}>
          {tabs.map((page) => {
            const label = labels[page][0], key = inventoryKeys[page].toUpperCase()
            const changed = (page === "characters" || page === "runes") && unsaved[page]
            return (
              <button
                key={page}
                id={"tab-" + page}
                role="tab"
                aria-label={label}
                aria-description={changed ? "Unapplied changes" : undefined}
                aria-selected={page === tab}
                aria-controls="inventory-content"
                aria-keyshortcuts={key}
                data-changed={changed || undefined}
                tabIndex={page === tab ? 0 : -1}
                onClick={() => open(page)}
                title={label + " (" + key + ")"}
              >
                <PixelIcon name={page} />
                <span>{page === "armory" ? <>Weapon<span className="wheel-word"> wheel</span></> : label}</span>
                <kbd>{key}</kbd>
              </button>
            )
          })}
        </div>
        <button className="inventory-close" aria-label={labels[tab][2]} aria-keyshortcuts="Escape" onClick={close}>
          <PixelIcon name="close" />
        </button>
      </div>
      <div
        id="inventory-content"
        role="tabpanel"
        aria-labelledby={"tab-" + tab}
        className="inventory-content"
        data-tab={tab}
        key={tab}
      >
        {tab === "inventory" && (
          <InventoryHome
            room={room} character={character} skins={skins} preview={preview} open={open} stamps={stamps}
            inventory={inventory} selected={selected} onAction={onAction}
          />
        )}
        {tab === "characters" && (
          <CharacterMenu
            active={character}
            preview={preview}
            skinsByCharacter={skins}
            outfits={outfits}
            previewSkin={previewSkin}
            onChoose={onChoose}
          />
        )}
        {tab === "runes" && (
          <RuneDialog
            room={room} draft={draft} changed={unsaved.runes} setDraft={setDraft} onSelect={onSelect} onClose={close}
          />
        )}
        {tab === "armory" && <Armory room={room} controls={controls} power={power} />}
        {tab === "map" && children}
      </div>
    </GameDialog>
  )
}
