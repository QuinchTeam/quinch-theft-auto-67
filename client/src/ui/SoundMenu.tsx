import { ArrowLeft, RotateCcw, Volume2, VolumeX } from "lucide-react"
import { defaultMix, type Mix } from "../audio/settings.js"

type Props = {
  mix: Mix
  change: (mix: Mix) => void
  back: () => void
}

export function SoundMenu({ mix, change, back }: Props) {
  return (
    <div className="veil">
      <div role="dialog" aria-modal="true" aria-label="Game audio" className="pause-menu">
        <header>
          <img src="/assets/ui/crest.svg" alt="" />
        </header>
        <h2>Game audio</h2>
        <div className="menu-actions">
          <button autoFocus onClick={back}><ArrowLeft />Back to menu</button>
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
      </div>
    </div>
  )
}
