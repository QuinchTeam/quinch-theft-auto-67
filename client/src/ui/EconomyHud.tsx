import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react"
import { CookingPot, Fish, Dices } from "lucide-react"
import type { Player } from "../../../server/state.js"
import { swimming } from "../../../shared/baguio/water.js"
import { isBoat } from "../../../shared/driving.js"
import {
  betCooldownMs, biteMs, cookMs, eatMs, newInventory, type CasinoResult, type EconomyAction, type EconomyUpdate, type Inventory,
} from "../../../shared/economy.js"
import { fishById, fishSpecies } from "../../../shared/fish.js"
import { nearbyStation } from "../../../shared/stations.js"
import { elevation } from "../../../shared/terrain.js"
import type { GameAudio } from "../audio/index.js"
import type { bindGame, GameOverlay } from "../input/bindings.js"
import type { WorldConnection } from "../network/room.js"
import { Hotbar } from "./Hotbar.js"
import { ItemIcon, itemName } from "./ItemIcon.js"
import { StationDialog } from "./StationDialog.js"
import "./economy.css"

type Controls = RefObject<ReturnType<typeof bindGame> | null>

function currentStation(room: WorldConnection) {
  const me = room.state?.players?.get(room.sessionId)
  if (!me || me.car || me.ride || me.ridingLift || me.stunned || me.climbing || me.jump || me.dive) return
  const y = elevation(me.x, me.z) + me.lift
  const station = nearbyStation(me.x, y, me.z)
  if (!station || (station.id === "camp" && !room.state.fireLit) || swimming(me.x, me.z, y)) return
  return station
}

// Keep room patches independent from private bag changes. Keyboard bindings
// read the latest slots without rebuilding the scene or resetting input.
export function useInventory(room: WorldConnection, initial: Inventory | undefined, controls: Controls) {
  const [inventory, setInventory] = useState(() => initial ?? newInventory())
  const [selected, setSelected] = useState(() => "weapon:" + (room.state?.players?.get(room.sessionId)?.weapon ?? 0))
  const [station, setStation] = useState(() => currentStation(room))
  const [toast, setToast] = useState<Pick<EconomyUpdate, "notice" | "discovery">>()
  const [result, setResult] = useState<CasinoResult>()
  const [recipe, setRecipe] = useState("")
  const slots = useRef(inventory.slots)
  const bindings = useMemo(() => ({
    slot: (index: number) => slots.current[index],
    canVisit: () => !!currentStation(room),
  }), [room])
  const onAction = useCallback((action: EconomyAction) => {
    if (action.action === "cook") setRecipe(action.item)
    if (action.action === "bet" || action.action === "cook") setToast(undefined)
    controls.current?.economy(action)
  }, [controls])

  useEffect(() => {
    function update() {
      const me = room.state?.players?.get(room.sessionId)
      if (!me) return
      setSelected(me.held || "weapon:" + me.weapon)
      setStation(currentStation(room))
    }
    update()
    room.onStateChange(update)
    const off = room.onMessage<EconomyUpdate>("economy", ({ inventory, notice, discovery, result }) => {
      if (inventory) {
        slots.current = inventory.slots
        setInventory(inventory)
      }
      if (notice) setToast({ notice, discovery })
      if (result) setResult(result)
    })
    return () => {
      off()
      room.onStateChange.remove(update)
    }
  }, [room])
  const resetStation = useCallback(() => {
    setResult(undefined)
    setToast(undefined)
  }, [])
  return { inventory, selected, station, toast, setToast, result, recipe, bindings, onAction, resetStation }
}

// Hide the hand prompt when the item is stowed. A boat can still be drifting
// when its rounded dashboard speed reaches zero.
function handHint(room: WorldConnection, p: Player | undefined) {
  if (!p?.held || p.activity) return ""
  if (p.ride || p.ridingLift || p.climbing) return null
  const rod = p.held === "rod"
  if (p.car) {
    const boat = room.state.cars.get(p.car)
    if (!rod || !boat || !isBoat(boat) || p.leavingCar || boat.exiting) return null
    return boat.speed || boat.steer ? "Stop the boat to cast" : ""
  }
  const wet = p.dive || swimming(p.x, p.z, elevation(p.x, p.z) + p.lift)
  if (rod && (wet || p.stance !== "stand" || p.sprint)) return "Stand at the water’s edge to cast"
  if (wet || p.stance === "crawl") return "Stand or crouch on dry ground to eat"
  return ""
}

function readActivity(room: WorldConnection) {
  const p = room.state?.players?.get(room.sessionId)
  return {
    hint: handHint(room, p),
    activity: p?.activity ?? "",
    ms: p?.activityMs ?? 0,
    approaching: !!p?.approach,
    rarity: p?.biteRarity ?? "",
  }
}

function ActionCue({ selected, view }: { selected: string; view: ReturnType<typeof readActivity> }) {
  const { activity, ms, rarity, approaching, hint } = view
  const rod = selected === "rod"
  if (hint === null || (!activity && selected.startsWith("weapon:"))) return null
  const bite = activity === "bite"
  const duration = bite ? biteMs : activity === "eating" ? eatMs : activity === "cooking" ? cookMs : 0
  return (
    <div className="action-cue" data-phase={activity} data-rarity={rarity} role="status">
      {bite ? <><b>Bite!</b> <span className="mouse-hint">Left click</span><span className="tap-hint">Tap rod</span> to reel</>
        : activity === "fishing" ? (approaching ? "Bubbles… wait for the bite" : "Line out · Watch the float")
        : activity === "cooking" ? "Cooking…"
        : activity === "eating" ? "Eating…"
        : hint ? hint
        : rod ? <><span className="mouse-hint">Left click</span><span className="tap-hint">Tap rod</span> to cast</>
        : <><span className="mouse-hint">Hold left click</span><span className="tap-hint">Hold fish</span> to eat · {itemName(selected)}</>}
      {duration > 0 && <i style={{ transform: "scaleX(" + (bite ? ms / duration : 1 - ms / duration) + ")" }} />}
    </div>
  )
}

export function EconomyHud({ room, pack, overlay, controls, audio, hidden, sniper }: {
  room: WorldConnection
  pack: ReturnType<typeof useInventory>
  overlay: GameOverlay | null
  controls: Controls
  audio: RefObject<GameAudio | null>
  hidden: boolean
  sniper: boolean
}) {
  const { station, inventory, selected, onAction, toast, setToast, result } = pack
  const [view, setView] = useState(() => readActivity(room))
  const hiddenDiscovery = !!toast?.discovery && (hidden || !!overlay || view.activity === "bite")
  useEffect(() => {
    if (!toast || hiddenDiscovery) return
    const timeout = window.setTimeout(() => setToast(undefined), toast.discovery ? 4500 : 3000)
    return () => window.clearTimeout(timeout)
  }, [toast, setToast, hiddenDiscovery])
  useEffect(() => {
    if (toast?.discovery) audio.current?.play("ui.stamp", 0.51)
  }, [audio, toast])
  useEffect(() => {
    if (!result || overlay !== "station" || !audio.current) return
    const { play } = audio.current
    // Match the reel stops and the card turns. Closing the cabinet silences
    // the rest of the round without affecting the already-settled balance.
    const reels = result.game === "slots"
    const times = reels ? [780, 1050, 1360] : [0, 185, 370, 555]
    if (result.player?.length === 3) times.push(740)
    if (result.banker?.length === 3) times.push(925)
    const timers = times.map((ms) => window.setTimeout(() => play(reels ? "ui.tick" : "ui.switch", 0.3), ms))
    if (result.payout > result.stake) timers.push(window.setTimeout(() => play("ui.stamp", 0.5), betCooldownMs))
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [audio, overlay, result])
  useEffect(() => {
    let previous = readActivity(room)
    setView(previous)
    function update() {
      const next = readActivity(room)
      if (next.activity === previous.activity && next.ms === previous.ms && next.rarity === previous.rarity &&
        next.approaching === previous.approaching && next.hint === previous.hint) return
      setView(previous = next)
    }
    room.onStateChange(update)
    return () => room.onStateChange.remove(update)
  }, [room])
  useEffect(() => {
    if (overlay === "station" && !station) controls.current?.menu(false)
  }, [controls, overlay, station])
  if (overlay === "station" && station) return (
    <StationDialog
      station={station} inventory={inventory} onAction={onAction} result={result} notice={toast?.notice ?? ""}
      recipe={view.activity === "cooking" ? pack.recipe : ""}
      activity={view.activity} activityMs={view.ms} onClose={() => controls.current?.menu(false)}
    />
  )
  if (hidden || overlay) return null
  const fish = toast?.discovery && fishById(toast.discovery)
  const StationIcon = station?.kind === "casino" ? Dices : station?.kind === "fishery" ? Fish : CookingPot
  return (
    <>
      <Hotbar inventory={inventory} selected={selected} sniper={sniper} onSelect={(slot) => controls.current?.selectSlot(slot)} />
      <div className="field-prompts">
        {station && (!view.activity || view.activity === "cooking") && (
          <button
            className="station-prompt" aria-keyshortcuts="H" aria-haspopup="dialog"
            onClick={() => controls.current?.visitStation()}
          >
            <StationIcon size={18} />{station.name} <kbd>H</kbd>
          </button>
        )}
        <ActionCue selected={selected} view={view} />
      </div>
      {toast && view.activity !== "bite" && (
        <div className="catch-note" role="status" data-discovery={fish ? fish.rarity : undefined}>
          {fish && <ItemIcon item={"raw:" + fish.id} />}
          <div>
            <strong>{toast.notice}</strong>
            {fish && <small>{fish.rarity} · Added to encyclopedia · {inventory.discovered.length}/{fishSpecies.length}</small>}
          </div>
        </div>
      )}
    </>
  )
}
