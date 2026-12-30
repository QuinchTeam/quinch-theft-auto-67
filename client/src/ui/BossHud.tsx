import { memo, useEffect, useState } from "react"
import {
  bossKinds,
  bossSpecs,
  bossZone,
  fighterHeight,
  missileLockDistance,
  type BossKind,
  type BossMove,
} from "../../../shared/bosses.js"
import { bossRewards } from "../../../shared/economy.js"
import type { WorldConnection } from "../network/room.js"
import { crests, remaining } from "./boss-crests.js"
import { VitalMeter } from "./VitalMeter.js"
import "./boss.css"

const moves: Record<BossMove, string> = {
  idle: "Dormant",
  chase: "Pursuit",
  smash: "Ground smash",
  leap: "Leaping crash",
  charge: "Line charge",
  bolt: "Spirit volley",
  beam: "Spirit beam",
  sweep: "360° sweep",
  dodge: "Evading",
  barrage: "Gatling fire",
  missile: "Homing missile",
  pulse: "Shock pulse",
  pierce: "Blade rush",
  spin: "Blade cyclone",
  heatwave: "Heat wave",
  flame: "Wildfire",
  summon: "Calling fledglings",
  revive: "Rebirth",
  dead: "Defeated",
}

type Readout = {
  kind: BossKind
  health: number
  phase: string
  cue: string
  cast: number
  status: string
  respawnAt: number
}

function read(room: WorldConnection): Readout | null {
  const me = room.state?.players?.get(room.sessionId)
  const kind = me && bossZone(me)
  const boss = kind && room.state.bosses?.get(kind)
  if (!me || !kind || !boss) return null
  const site = bossSpecs[kind]
  const distance = Math.hypot(me.x - site.x, me.z - site.z)
  const inReach = fighterHeight(site, me) !== undefined
  const charging = inReach && boss.windup > 0 && boss.progress < boss.windup
  const targeted = boss.target === room.sessionId
  let cue = moves[boss.move]
  if (!inReach) cue = "Return to ground level to fight"
  else if (boss.move === "idle")
    cue =
      distance > site.notice ? "Dormant · " + Math.ceil(distance - site.notice) + " m to engage" : "Awakening"
  else if (boss.move === "chase" && targeted) cue = "Pursuing you"
  else if (boss.move === "missile" && targeted) cue = "Missile locked on you"
  else if (boss.move === "sweep") cue = "360° sweep · dive (Z)"
  else if (boss.move === "charge" || boss.move === "pierce") cue += " · sidestep"
  const phase =
    boss.move === "revive"
      ? "Rekindling"
      : boss.immune
        ? "Immune"
        : boss.enraged
          ? "Enraged"
          : boss.revived
            ? "Reborn"
            : ""
  let status = me.stunned ? "Stunned" : me.burning ? "Burning" : ""
  if (!status && kind === "cyborg") {
    for (const shot of room.state.hazards.values()) {
      if (shot.kind !== "missile" || shot.target !== room.sessionId) continue
      const range = Math.hypot(me.x - shot.x, me.z - shot.z)
      status = range < missileLockDistance ? "Dodge now" : "Missile inbound"
      break
    }
  }
  return {
    kind,
    health: boss.health,
    phase,
    cue,
    cast: charging ? Math.round((100 * boss.progress) / boss.windup) : -1,
    status,
    respawnAt: boss.respawnAt,
  }
}

export const BossHud = memo(function BossHud({ room }: { room: WorldConnection }) {
  const [view, setView] = useState(() => read(room))
  useEffect(() => {
    let previous: Readout | null | undefined
    function update() {
      const next = read(room)
      if (!next && previous === null) return
      if (
        next &&
        previous &&
        next.kind === previous.kind &&
        next.health === previous.health &&
        next.phase === previous.phase &&
        next.cue === previous.cue &&
        next.cast === previous.cast &&
        next.status === previous.status &&
        next.respawnAt === previous.respawnAt
      )
        return
      previous = next
      setView(next)
    }
    update()
    room.onStateChange(update)
    return () => room.onStateChange.remove(update)
  }, [room])
  if (!view) return null
  const { kind, phase, health, cue, cast, status, respawnAt } = view
  const { name, maxHealth } = bossSpecs[kind]
  const { color, path } = crests[kind]
  return (
    <aside className="boss-hud" aria-label="Boss encounter" data-phase={phase} data-boss={kind}>
      <div className="boss-banner">
        <div className="boss-title">
          <svg viewBox="0 0 32 32" fill={color} aria-hidden="true">
            <path d={path} fillRule="evenodd" />
          </svg>
          <h2>{name}</h2>
          {phase && !respawnAt && <b>{phase}</b>}
          {respawnAt ? (
            <ReturnTime until={respawnAt} />
          ) : (
            <span>
              {Math.ceil(health).toLocaleString("en-US")} <small>/ {maxHealth.toLocaleString("en-US")}</small>
            </span>
          )}
        </div>
        {!respawnAt && (
          <div className="boss-meter">
            <VitalMeter key={kind} value={health} max={maxHealth} label={name + " health"} />
          </div>
        )}
      </div>
      {!respawnAt && (
        <div className="boss-cue">
          {status && <strong>{status}</strong>}
          <span className={cast >= 0 ? "winding" : ""}>
            {cue}
            {cast >= 0 && <i style={{ transform: "scaleX(" + cast / 100 + ")" }} />}
          </span>
        </div>
      )}
    </aside>
  )
})

// The server sends one deadline and can be completely quiet until respawn.
function useClock() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}

function ReturnTime({ until }: { until: number }) {
  return <span>Returns in {remaining(until, useClock())}</span>
}

export function BossOptions({ room }: { room: WorldConnection }) {
  const now = useClock()
  return (
    <optgroup label="World bosses">
      {bossKinds.map((kind) => {
        const until = room.state.bosses?.get(kind)?.respawnAt ?? 0
        const { name } = bossSpecs[kind]
        return (
          <option value={name} key={kind}>
            {name} · {bossRewards[kind]} Quinch Coins
            {until > now ? " · " + remaining(until, now) : ""}
          </option>
        )
      })}
    </optgroup>
  )
}
