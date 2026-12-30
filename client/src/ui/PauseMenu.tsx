import { Fragment, useState } from "react"
import { Minimize, VolumeX } from "lucide-react"
import type { MicState } from "../voice/index.js"
import type { Mix } from "../audio/settings.js"
import { Microphone } from "./Chat.js"
import { GameDialog } from "./GameDialog.js"
import { PixelIcon } from "./PixelIcon.js"
import { SoundMenu } from "./SoundMenu.js"
import { VoiceIcon, type Roster } from "./VoiceIcon.js"

type Props = {
  roster: Roster
  mic: MicState
  speaking: boolean
  toggleMic: () => void
  mix: Mix
  changeMix: (mix: Mix) => void
  fullscreen: boolean
  toggleFullscreen: () => void
  resume: () => void
  inventory: () => void
  leave: () => void
}

export function PauseMenu({
  roster, mic, speaking, toggleMic, mix, changeMix, fullscreen, toggleFullscreen, resume, inventory, leave,
}: Props) {
  const [sound, setSound] = useState(false)
  if (sound) return <SoundMenu mix={mix} change={changeMix} back={() => setSound(false)} />
  return (
    <GameDialog name="Game menu" className="pause-menu">
      <header>
        <h2>Game menu</h2>
        <span className="online-count">{roster.size} online</span>
      </header>
      <div className="menu-actions">
        <button autoFocus onClick={resume} aria-keyshortcuts="Escape">
          <PixelIcon name="resume" /> Resume <kbd aria-hidden="true">Esc</kbd>
        </button>
        <button onClick={inventory} aria-keyshortcuts="I">
          <PixelIcon name="inventory" /> Inventory <kbd aria-hidden="true">I</kbd>
        </button>
        <div className="menu-utilities">
          <button onClick={() => setSound(true)}>
            {mix.muted ? <VolumeX /> : <PixelIcon name="audio" />} Game audio
          </button>
          <button disabled={!document.fullscreenEnabled} onClick={toggleFullscreen}>
            {fullscreen ? <Minimize /> : <PixelIcon name="fullscreen" />}
            {fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          </button>
        </div>
      </div>
      <div className="roster">
        <div>
          {[...roster].map(([id, member], i) => (
            <Fragment key={id}>
              {i > 0 && " · "}
              <bdi>{member.name}<VoiceIcon status={member.voice} /></bdi>
            </Fragment>
          ))}
        </div>
      </div>
      <footer>
        <Microphone mic={mic} speaking={speaking} toggleMic={toggleMic} menu />
        <button className="leave-game" onClick={leave}><PixelIcon name="leave" /> Leave world</button>
      </footer>
    </GameDialog>
  )
}
