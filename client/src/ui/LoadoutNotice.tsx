import { memo, useEffect, useState } from "react"
import { Check } from "lucide-react"
import type { Player } from "../../../server/state.js"
import type { WorldConnection } from "../network/room.js"
import { defaultSkin } from "../../../shared/characters.js"
import { activeSuper } from "../../../shared/runes.js"
import { weaponNames } from "../input/weapon-wheel.js"
import { itemName } from "./ItemIcon.js"

// A selection can be rejected during combat. Confirm only the server's change.
export const LoadoutNotice = memo(function LoadoutNotice({
  room, hidden,
}: { room: WorldConnection; hidden: boolean }) {
  const [message, setMessage] = useState("")
  useEffect(() => {
    let timer: number | undefined
    let previous: Pick<Player, "character" | "skin" | "weapon" | "held" | "mini" | "superRune" | "extra"> | undefined
    function update() {
      const me = room.state?.players?.get(room.sessionId)
      if (!me) return
      const { character, skin, weapon, held, mini, superRune, extra } = me
      if (previous) {
        let confirmation: string
        if (character !== previous.character || skin !== previous.skin) {
          confirmation = "Playing as " + (skin === defaultSkin ? character : skin + " " + character)
        } else if (mini !== previous.mini || superRune !== previous.superRune || extra !== previous.extra) {
          confirmation = mini ? "Runes applied" : "Runes cleared"
        } else if (held && held !== previous.held) {
          confirmation = itemName(held) + " equipped"
        } else if (weapon !== previous.weapon || held !== previous.held) {
          const name = weapon === 3 && activeSuper(me) === "sharpshooter" ? "Sniper" : weaponNames[weapon]
          confirmation = weapon === 0 ? "Unarmed" : name + " equipped"
        } else return
        setMessage(confirmation)
        window.clearTimeout(timer)
        timer = window.setTimeout(() => setMessage(""), 1600)
      }
      previous = { character, skin, weapon, held, mini, superRune, extra }
    }
    update()
    room.onStateChange(update)
    return () => {
      room.onStateChange.remove(update)
      window.clearTimeout(timer)
    }
  }, [room])
  if (!message || hidden) return null
  return <div role="status" key={message} className="loadout-notice"><Check aria-hidden="true" />{message}</div>
})
