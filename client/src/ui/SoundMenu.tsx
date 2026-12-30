import { ArrowLeft, RotateCcw, Volume2, VolumeX } from "lucide-react"
import { GameDialog } from "./GameDialog.js"
import { defaultMix, type Mix } from "../audio/settings.js"

type Props = {
  mix: Mix
  change: (mix: Mix) => void
  back: () => void
}

export function SoundMenu({ mix, change, back }: Props) {
  return (
    <GameDialog className="pause-menu audio-menu" name="Game audio">
      <header>
        <h2>Game audio</h2>
        <button autoFocus onClick={back}><ArrowLeft />Back to menu</button>
      </header>
      <div className="menu-actions">
        <button aria-pressed={mix.muted} onClick={() => change({ ...mix, muted: !mix.muted })}>
          {mix.muted ? <VolumeX /> : <Volume2 />}
          {mix.muted ? "Unmute game" : "Mute game"}
        </button>
        {(["music", "ambience", "effects"] as const).map(bus => (
          <label className="mix-level" key={bus}>
            <span>{bus}</span>
            <output aria-hidden="true">{mix[bus]}%</output>
            <input
              aria-label={bus[0].toUpperCase() + bus.slice(1)}
              type="range"
              min="0"
              max="100"
              value={mix[bus]}
              aria-valuetext={mix[bus] + "%"}
              onChange={e => change({ ...mix, [bus]: e.target.valueAsNumber })}
            />
          </label>
        ))}
        <button onClick={() => change({ ...defaultMix, muted: mix.muted })}><RotateCcw />Reset levels</button>
      </div>
      <small>Voice chat has separate controls.</small>
    </GameDialog>
  )
}
