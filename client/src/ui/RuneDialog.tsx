import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react"
import { Check, Dices, Heart, LockKeyhole, RotateCcw, Shield, Wind, X } from "lucide-react"
import {
  emptyRunes,
  hasMini,
  healthCapacity,
  moveMultiplier,
  readRunes,
  runeKeys,
  runes,
  shieldCapacity,
  type Rune,
  type RuneLoadout,
} from "../../../shared/runes.js"
import type { WorldConnection } from "../network/room.js"
import { RuneGlyph } from "./RuneGlyph.js"
import "./runes.css"

type Props = { room: WorldConnection; onClose: () => void; onSelect?: () => void }
type Tier = "mini" | "superRune"
type Detail = { path: Rune; tier: Tier }
const slots = ["mini", "superRune", "extra"] as const
const slotTitles = { mini: "First mini", superRune: "Super rune", extra: "Extra mini" }

function startingNode(build: RuneLoadout): Detail {
  if (!build.mini) return { path: "arcane", tier: "mini" }
  if (build.superRune && !build.extra) {
    return { path: runeKeys.find((key) => key !== build.mini)!, tier: "mini" }
  }
  return { path: build.mini, tier: "superRune" }
}

function controlHint({ path, tier }: Detail) {
  if (path === "brute" && tier === "mini") return matchMedia("(pointer: coarse)").matches
    ? " Tap Dash to use it."
    : " Right-click to dash. With a sniper equipped, use Shift + right-click."
  if (path === "sharpshooter" && tier === "superRune") return matchMedia("(pointer: coarse)").matches
    ? " Tap Scope to aim."
    : " Right-click to aim."
  return ""
}

function preview({ mini, superRune, extra }: RuneLoadout) {
  const player = { mini, superRune, extra, buff: "" as const, stacks: 0, slowMs: 0 }
  return [
    ["Max HP", healthCapacity(player), Heart],
    ["Shield", shieldCapacity(player), Shield],
    ["Speed", Math.round(100 * moveMultiplier(player)) + "%", Wind],
    ["Crit", hasMini(player, "jester") ? "50%" : "0%", Dices],
  ] as const
}

function focusNode(container: Element, { path, tier }: Detail) {
  container.querySelector<HTMLButtonElement>(`[data-path="${path}"] button[data-tier="${tier}"]`)?.focus()
}

function navigate(event: KeyboardEvent<HTMLDivElement>) {
  if (event.metaKey || event.ctrlKey || event.altKey) return
  const panel = event.currentTarget
  if (event.key === "Tab") {
    const buttons = panel.querySelectorAll<HTMLButtonElement>("button:enabled")
    const first = buttons[0]
    const last = buttons[buttons.length - 1]
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault()
      const next = event.shiftKey ? last : first
      next.focus()
    }
    return
  }
  if (!(event.target instanceof HTMLButtonElement) || !event.key.startsWith("Arrow")) return
  const tier = event.target.dataset.tier as Tier | undefined
  if (!tier) return
  event.preventDefault()
  const index = runeKeys.indexOf(event.target.closest<HTMLElement>("[data-path]")!.dataset.path as Rune)
  const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0
  focusNode(panel, {
    path: runeKeys[(index + direction + runeKeys.length) % runeKeys.length],
    tier: direction ? tier : tier === "mini" ? "superRune" : "mini",
  })
}

export function RuneDialog({ room, onClose, onSelect }: Props) {
  const tree = useRef<HTMLDivElement>(null)
  const [saved] = useState(() => readRunes(room.state.players.get(room.sessionId)) ?? emptyRunes)
  const [draft, setDraft] = useState(saved)
  const [detail, setDetail] = useState(() => startingNode(saved))
  const [lock, setLock] = useState("")
  useEffect(() => {
    function update() {
      const me = room.state.players.get(room.sessionId)
      if (!me) return
      const time = Math.ceil(Math.max(me.editMs, me.buffMs) / 1000)
      setLock(time ? (me.buffMs >= me.editMs ? "Wild Card" : "In combat") + " · " + time + "s" : "")
    }
    update()
    room.onStateChange(update)
    return () => room.onStateChange.remove(update)
  }, [room])
  const { mini, superRune, extra } = draft
  const count = slots.filter((slot) => draft[slot]).length
  const changed = slots.some((slot) => draft[slot] !== saved[slot])
  const viewed = runes[detail.path]
  const viewedSuper = detail.tier === "superRune"
  const locked = viewedSuper && mini !== detail.path
  const instruction = !mini
    ? "Choose a mini rune to unlock its super rune."
    : !superRune
      ? "Choose " + runes[mini].superRune + " to unlock a second mini rune."
      : !extra
        ? "Choose one more mini rune from another path."
        : "Choose another mini rune to replace your last pick."

  function choose(event: MouseEvent<HTMLButtonElement>, path: Rune, tier: Tier) {
    setDetail({ path, tier })
    if (tier === "superRune" && path !== mini) return
    if (tier === "mini" && path === mini) return
    const next = tier === "superRune"
      ? { ...draft, superRune: path }
      : superRune
        ? { ...draft, extra: path }
        : { ...emptyRunes, mini: path }
    setDraft(next)
    if (event.detail === 0 && !next.extra) focusNode(tree.current!, startingNode(next))
  }

  function remove(slot: keyof RuneLoadout) {
    const next: RuneLoadout =
      slot === "mini" ? emptyRunes : slot === "superRune" ? { ...emptyRunes, mini } : { ...draft, extra: "" }
    setDraft(next)
    // A removed slot loses its button. Return focus to the next legal choice.
    focusNode(tree.current!, startingNode(next))
  }

  function apply() {
    if (!changed || lock) return
    room.send("runes", draft)
    onClose()
  }

  return (
    <div className="veil rune-veil">
      <div className="rune-dialog" role="dialog" aria-modal="true" aria-labelledby="rune-title" onKeyDown={navigate}>
        <header>
          <span className="rune-count" aria-label={count + " of 3 runes selected"}>{count} / 3</span>
          <h2 id="rune-title">Runes</h2>
          <button className="rune-close" aria-label="Close runes" onClick={onClose}><X /></button>
        </header>
        <p className="rune-instruction" role="status">{instruction}</p>
        <div className="rune-tree" role="group" aria-label="Rune paths" ref={tree}>
          {runeKeys.map((path) => (
            <section key={path} data-path={path} data-primary={path === mini || undefined}>
              <h3>{runes[path].name}</h3>
              {(["mini", "superRune"] as const).map((tier) => {
                const major = tier === "superRune"
                const selected = major ? path === superRune : hasMini(draft, path)
                const disabled = major && path !== mini
                const name = runes[path][tier]
                const inspect = () => setDetail({ path, tier })
                return (
                  <button
                    key={tier}
                    data-tier={tier}
                    data-preview={(detail.path === path && detail.tier === tier) || undefined}
                    aria-label={runes[path].name + (major ? " super rune · " : " mini rune · ") + name}
                    aria-pressed={selected}
                    aria-disabled={disabled}
                    autoFocus={detail.path === path && detail.tier === tier}
                    onFocus={inspect}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") inspect()
                    }}
                    onClick={(event) => {
                      onSelect?.()
                      choose(event, path, tier)
                    }}
                  >
                    <span className="rune-seal">
                      <RuneGlyph path={path} superRune={major} />
                      {selected && <Check className="rune-check" />}
                      {disabled && <LockKeyhole className="rune-lock" />}
                    </span>
                    <span>{name}</span>
                  </button>
                )
              })}
            </section>
          ))}
        </div>
        <div className="rune-details">
          <div data-path={detail.path} className="rune-description" aria-live="polite">
            <h3>{viewed[detail.tier]} <small>{viewed.name} · {viewedSuper ? "Super" : "Mini"}</small></h3>
            <p>{viewedSuper ? viewed.superText : viewed.miniText}{controlHint(detail)}</p>
            {locked && (
              <small>
                <LockKeyhole /> {superRune ? "Clear your first mini to change paths." : "Pick " + viewed.mini + " first."}
              </small>
            )}
          </div>
          <dl className="rune-stats" aria-label="Build preview">
            {preview(draft).map(([label, value, Icon]) => (
              <div key={label}>
                <dt><Icon /> {label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rune-tools">
          <ol className="rune-slots" aria-label="Selected runes">
            {slots.map((slot, index) => {
              const key = draft[slot]
              const name = key && runes[key][slot === "superRune" ? "superRune" : "mini"]
              return (
                <li key={slot} data-path={key} aria-current={index === count ? "step" : undefined}>
                  {key ? (
                    <button
                      onClick={() => remove(slot)}
                      aria-label={"Remove " + name + (index < count - 1 ? " and later picks" : "")}
                    >
                      <RuneGlyph path={key} superRune={slot === "superRune"} />
                      {name}
                      <X />
                    </button>
                  ) : (
                    <span><b>{index + 1}</b> {slotTitles[slot]}</span>
                  )}
                </li>
              )
            })}
          </ol>
          <button className="rune-clear" aria-label="Clear runes" disabled={!mini} onClick={() => remove("mini")}>
            <RotateCcw /> Clear
          </button>
          <button
            className="rune-apply"
            aria-label={lock ? "Apply runes · " + lock : undefined}
            disabled={!changed || !!lock}
            onClick={apply}
          >
            {lock || "Apply runes"}
          </button>
        </div>
      </div>
    </div>
  )
}
