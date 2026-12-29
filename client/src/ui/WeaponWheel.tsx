import { useRef, type RefObject, type SyntheticEvent } from "react"
import { Check, X } from "lucide-react"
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

export function WeaponWheel({ controls, state: { equipped, selected, held }, power }: Props) {
  const ring = useRef<HTMLDivElement>(null)
  const sniper = power === "sharpshooter"
  const name = (slot: number) => slot === 3 && sniper ? "Sniper" : weaponNames[slot]
  const [tap, hold] = weaponHints(selected, power)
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
      <div className="weapon-ring" ref={ring}>
        <h2>Weapon wheel</h2>
        <svg className="weapon-sectors" viewBox="-500 -500 1000 1000" aria-hidden="true">
          <defs>
            <radialGradient id="armory-steel" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="470">
              <stop offset="42%" stopColor="#09272d" />
              <stop offset="86%" stopColor="#193c3d" />
              <stop offset="100%" stopColor="#113135" />
            </radialGradient>
            <radialGradient id="armory-gold" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="470">
              <stop offset="43%" stopColor="#82441f" />
              <stop offset="83%" stopColor="#b86924" />
              <stop offset="100%" stopColor="#e39639" />
            </radialGradient>
          </defs>
          <circle r="481" fill="#04161d" stroke="#e2bd78" strokeWidth="3" />
          <circle r="492" fill="none" stroke="#fce4ac" strokeWidth="3" strokeDasharray="3 13.1" />
          <circle r="206" fill="#0c292e" stroke="#b79860" strokeWidth="2" />
          {slots.map((slot) => (
            <g key={slot} transform={"rotate(" + (slot * 360) / slots.length + ")"}>
              <path
                d={sector}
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
            aria-pressed={slot === selected}
            aria-current={slot === equipped}
            onClick={(event) => {
              event.stopPropagation()
              controls.current?.closeWheel(slot)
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
          <p>
            {tap}
            <br />
            {hold}
          </p>
        </div>
        <div className="weapon-tips">
          <span>{held ? "Aim and release R" : "Click or use ← → and Enter"}</span>
          <span>Esc to cancel</span>
        </div>
      </div>
      <button type="button" className="weapon-cancel" onClick={cancel}>
        <X aria-hidden="true" /> Cancel
      </button>
    </div>
  )
}
