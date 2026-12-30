import { useEffect, useRef, useState, type RefObject, type SyntheticEvent } from "react"
import { Check, X } from "lucide-react"
import type { Weapon } from "../../../shared/actions.js"
import type { WorldConnection } from "../network/room.js"
import type { RuneBuff } from "../../../shared/runes.js"
import type { bindGame } from "../input/bindings.js"
import { slotAngle, slots, weaponAt, weaponNames, type WheelState } from "../input/weapon-wheel.js"
import { WeaponIcon } from "./WeaponIcon.js"
import "./weapon-wheel.css"

const hints = [
  ["Tap to punch", "Chain six strikes"],
  ["Tap to shoot", "Hold for a fire arrow"],
  ["Tap to slash", "Hold for a spin"],
  ["Tap for one shot", "Hold for rapid fire"],
  ["Tap to cast an orb", "Hold for a beam"],
  ["Slash · Hold to spin", "Sprint, jump, tap to slam"],
  ["1s throw · 1s fuse", "Hold 3s for impact"],
]

function ringPoint(radius: number, angle: number) {
  return [radius * Math.sin(angle), -radius * Math.cos(angle)].join(" ")
}

const half = slotAngle / 2 - 0.012
const sector = [
  "M",
  ringPoint(465, -half),
  "A465 465 0 0 1",
  ringPoint(465, half),
  "L",
  ringPoint(219, half - 0.012),
  "A219 219 0 0 0",
  ringPoint(219, -half + 0.012),
  "Z",
].join(" ")

type Props = {
  controls: RefObject<ReturnType<typeof bindGame> | null>
  state: WheelState
  power: RuneBuff | ""
}

function weaponHints(selected: number, power: Props["power"]) {
  if (power === "sharpshooter") {
    if (selected === 1) return ["Two blue arrows", "Hold for piercing fire"]
    if (selected === 3) return matchMedia("(pointer: coarse)").matches
      ? ["Tap Scope to aim", "Tap attack to fire"]
      : ["Right-click to aim", "Left-click to fire"]
  }
  if (power === "arcane" && selected === 4) return ["Tap for lightning", "Hold for a larger beam"]
  if (power === "brute" && (selected === 2 || selected === 5)) return ["Faster swings", "Keep hitting to stack"]
  return hints[selected]
}

export function WeaponWheel({ controls, state, power }: Props) {
  const { held } = state
  const ring = useRef<HTMLDivElement>(null)
  function pick(event: { clientX: number; clientY: number }) {
    const rect = ring.current!.getBoundingClientRect()
    const x = event.clientX - rect.left - rect.width / 2
    const y = event.clientY - rect.top - rect.height / 2
    const distance = Math.hypot(x, y) / rect.width
    return distance < 0.21 || (!held && distance > 0.5) ? null : weaponAt(x, y)
  }
  function cancel(event: SyntheticEvent) {
    event.preventDefault()
    event.stopPropagation()
    controls.current?.closeWheel()
  }
  return (
    <div
      className="weapon-overlay"
      role="dialog"
      aria-label="Weapon wheel"
      onContextMenu={cancel}
      onPointerUp={(event) => {
        // A second thumb can switch or cancel without lifting the movement thumb.
        if (event.pointerType !== "touch" || event.isPrimary) return
        const button = (event.target as Element).closest("button")
        if (button) button.click()
        else controls.current?.closeWheel(pick(event))
      }}
      onClick={(event) => controls.current?.closeWheel(pick(event))}
      onPointerMove={(event) => {
        // Browsers can dispatch a stationary hover when the overlay mounts.
        // Holding R uses relative mouse movement, even without pointer lock.
        if (held || (!event.movementX && !event.movementY && event.pointerType === "mouse")) return
        const slot = pick(event)
        if (slot !== null) controls.current?.highlightWeapon(slot)
      }}
    >
      <WheelRing ring={ring} state={state} power={power} choose={(slot) => controls.current?.closeWheel(slot)} />
      <button type="button" className="weapon-cancel" onClick={cancel}>
        <X aria-hidden="true" /> Cancel
      </button>
    </div>
  )
}

type RingProps = Pick<Props, "state" | "power"> & {
  ring: RefObject<HTMLDivElement | null>
  choose: (slot: Weapon) => void
  preview?: (slot: Weapon) => void
  blocked?: boolean
}

function WheelRing({ ring, state: { equipped, selected, held }, power, choose, preview, blocked }: RingProps) {
  const sniper = power === "sharpshooter"
  const name = (slot: number) => slot === 3 && sniper ? "Sniper" : weaponNames[slot]
  const [tap, hold] = weaponHints(selected, power)
  return (
    <div className="weapon-ring" ref={ring}>
      {!preview && <h2>Weapon wheel</h2>}
      <svg className="weapon-sectors" viewBox="-500 -500 1000 1000" aria-hidden="true">
        <defs>
          <radialGradient id="armory-steel" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="470">
            <stop offset="42%" stopColor="#112132" />
            <stop offset="86%" stopColor="#253f53" />
            <stop offset="100%" stopColor="#1b3243" />
          </radialGradient>
          <radialGradient id="armory-gold" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="470">
            <stop offset="43%" stopColor="#82441f" />
            <stop offset="83%" stopColor="#b86924" />
            <stop offset="100%" stopColor="#e39639" />
          </radialGradient>
        </defs>
        <circle r="481" fill="#04161d" stroke="#e2bd78" strokeWidth="3" />
        <circle r="492" fill="none" stroke="#fce4ac" strokeWidth="3" strokeDasharray="3 13.1" />
        <circle r="206" fill="#0f1f2d" stroke="#b79860" strokeWidth="2" />
        {slots.map((slot) => (
          <g key={slot} transform={"rotate(" + (slot * 360) / slots.length + ")"}>
            <path
              d={sector}
              onPointerEnter={preview && (() => preview(slot))}
              onClick={preview && (() => choose(slot))}
              fill={slot === selected ? "url(#armory-gold)" : "url(#armory-steel)"}
              stroke={slot === selected ? "#ffe2a2" : "#496667"}
              strokeWidth={slot === selected ? 5 : 2}
            />
            <path d="M-13 -481 0 -496 13 -481 0 -466Z" fill={slot === selected ? "#ffdf93" : "#789082"} />
            {slot === selected && <path d="M-22 -211H22L0 -186Z" fill="#ffdf93" />}
          </g>
        ))}
      </svg>
      {slots.map((slot) => (
        <button
          type="button"
          className="weapon-slot"
          key={slot}
          style={{
            left: 50 + 34 * Math.sin(slotAngle * slot) + "%",
            top: 50 - 34 * Math.cos(slotAngle * slot) + "%",
          }}
          autoFocus={slot === equipped}
          aria-disabled={blocked || undefined}
          tabIndex={preview && selected !== slot ? -1 : 0}
          onPointerEnter={preview && (() => preview(slot))}
          onFocus={preview && (() => preview(slot))}
          aria-pressed={slot === selected}
          aria-current={slot === equipped}
          onClick={(event) => {
            event.stopPropagation()
            choose(slot)
          }}
        >
          <WeaponIcon weapon={slot} sniper={sniper} />
          <span>{name(slot)}</span>
          {slot === equipped && <Check aria-hidden="true" className="worn" />}
        </button>
      ))}
      <div className="weapon-detail" aria-live="polite" aria-atomic="true">
        <span>{selected === equipped ? "Equipped" : "Equip"}</span>
        <strong>{name(selected)}</strong>
        {!preview && <p>
          {tap}
          <br />
          {hold}
        </p>}
      </div>
      {!preview && <div className="weapon-tips">
        <span>{held ? "Aim and release R" : "Click or use ← → and Enter"}</span>
        <span>Esc to cancel</span>
      </div>}
    </div>
  )
}

type ArmoryProps = Omit<Props, "state"> & { room: WorldConnection }

export function Armory({ room, power, controls }: ArmoryProps) {
  const ring = useRef<HTMLDivElement>(null)
  const equipped = (room.state.players.get(room.sessionId)?.weapon ?? 0) as Weapon
  const [selected, select] = useState(equipped)
  const [blocked, setBlocked] = useState("")
  const sniper = power === "sharpshooter" && selected === 3
  const [tap, hold] = weaponHints(selected, power)
  useEffect(() => {
    function update() {
      const player = room.state.players.get(room.sessionId)
      if (!player) return
      setBlocked(player.stunned ? "Stunned" : player.car || player.ride || player.climbing || player.ridingLift
        ? "Get back on foot to switch weapons." : "")
    }
    update()
    room.onStateChange(update)
    return () => room.onStateChange.remove(update)
  }, [room])

  function cycle(direction: number) {
    const slot = slots[(selected + direction + slots.length) % slots.length]
    // Hover can preview a different slot without moving keyboard focus.
    // Returning to the focused button does not emit a second focus event.
    select(slot)
    ring.current?.querySelectorAll("button")[slot]?.focus({ preventScroll: true })
  }
  function equip(slot: Weapon) {
    select(slot)
    if (!blocked) controls.current?.equipFromInventory(slot)
  }
  return (
    <div
      className="armory"
      onKeyDown={(event) => {
        if (event.metaKey || event.ctrlKey || event.altKey) return
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          if (!event.repeat) equip(selected)
          return
        }
        if (!["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].includes(event.key)) return
        event.preventDefault()
        cycle(event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1)
      }}
      onWheel={(event) => {
        if (event.deltaY) cycle(Math.sign(event.deltaY))
      }}
    >
      <WheelRing
        ring={ring}
        state={{ selected, equipped, held: false }}
        power={power}
        choose={equip}
        preview={select}
        blocked={!!blocked}
      />
      <div className="armory-info">
        <WeaponIcon weapon={selected} sniper={sniper} />
        <h2>{sniper ? "Sniper" : weaponNames[selected]}</h2>
        <div className="armory-hints">
          <p>{tap}</p>
          <p>{hold}</p>
        </div>
        <p className="armory-help">
          {blocked || "Select a weapon to equip it."}
        </p>
      </div>
    </div>
  )
}
