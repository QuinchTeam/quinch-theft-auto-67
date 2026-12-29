import { Shield, Zap } from "lucide-react"
import type { Player } from "../../../server/state.js"
import {
  MAX_STACKS,
  activeSuper,
  hasMini,
  runes,
  shieldCapacity,
  type RuneLoadout,
} from "../../../shared/runes.js"
import { RuneGlyph } from "./RuneGlyph.js"

// Round timers before comparing patches. A minute-long lightning cooldown
// only needs one new label each second.
export function runeReadout(p: Player) {
  return {
    mini: p.mini,
    superRune: p.superRune,
    extra: p.extra,
    buff: p.buff,
    buffSeconds: Math.ceil(p.buffMs / 1000),
    sky: Math.ceil(p.skyMs / 1000),
    dash: Math.ceil(p.dashMs / 100),
    sniper: Math.ceil(p.sniperMs / 100),
    slow: Math.ceil(p.slowMs / 100),
    stacks: p.stacks,
    stackSeconds: Math.ceil(p.stackMs / 1000),
    shield: p.shield,
    maxShield: shieldCapacity(p),
  }
}

type Readout = ReturnType<typeof runeReadout>
export function sameReadout(a: Readout, b: Readout) {
  return (Object.keys(a) as (keyof Readout)[]).every((key) => a[key] === b[key])
}

function Picks({ mini, superRune, extra }: RuneLoadout) {
  if (!mini) return null
  return (
    <span className="rune-picks">
      <span data-path={mini} aria-label={runes[mini].mini}><RuneGlyph path={mini} /></span>
      {superRune && (
        <span data-path={superRune} aria-label={runes[superRune].superRune}><RuneGlyph path={superRune} superRune /></span>
      )}
      {extra && <span data-path={extra} aria-label={runes[extra].mini}><RuneGlyph path={extra} /></span>}
    </span>
  )
}

function timer(tenths: number) {
  return (tenths / 10).toFixed(1) + "s"
}

export function RuneHud({ view, rifle, open }: { view: Readout; rifle: boolean; open: () => void }) {
  const power = activeSuper(view)
  const sniper = rifle && power === "sharpshooter"
  const buff = view.buff && (view.buff === "jackpot" ? "Jackpot" : runes[view.buff].superRune)
  return (
    <div className="rune-hud">
      <div className="rune-status">
        {view.superRune === "jester" && (
          <span data-path="jester">{buff ? buff + " " + view.buffSeconds + "s" : "Wild Card ready"}</span>
        )}
        {power === "arcane" && <span data-path="arcane"><Zap />{view.sky ? view.sky + "s" : "Sky ready"}</span>}
        {power === "brute" && (
          <span data-path="brute">
            {view.buff === "brute" ? "Stacks" : "Frenzy"} {view.stacks}/{MAX_STACKS}{view.stackSeconds ? " · " + view.stackSeconds + "s" : ""}
          </span>
        )}
        {hasMini(view, "brute") && (
          <span data-path="brute">
            <kbd>{sniper ? "Shift + RMB" : "RMB"}</kbd> Dash {view.dash ? timer(view.dash) : "ready"}
          </span>
        )}
        {sniper && (
          <span data-path="sharpshooter">
            <kbd>RMB scope</kbd> {view.sniper ? "Reload " + timer(view.sniper) : "Sniper ready"}
          </span>
        )}
        {view.slow > 0 && <span className="rune-slow">Slowed {timer(view.slow)}</span>}
      </div>
      <div className="rune-summary">
        <button aria-label="Runes" aria-keyshortcuts="E" aria-haspopup="dialog" onClick={open}>
          <kbd>E</kbd> Runes
        </button>
        <Picks {...view} />
        {view.maxShield > 0 && <span className="rune-shield"><Shield />{view.shield}</span>}
      </div>
    </div>
  )
}
