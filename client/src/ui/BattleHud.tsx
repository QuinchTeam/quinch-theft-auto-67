import { memo, useEffect, useRef, useState, type RefObject } from "react"
import { Crosshair, Diamond, HeartPulse, RadioTower, Trophy, X } from "lucide-react"
import { CHANNEL_MS, DRAW_MS, ranged } from "../../../shared/actions.js"
import {
  maxHealth,
  rankings,
  summonMs,
  type BattleEvent,
  type BeaconView,
  type Score,
} from "../../../shared/battle.js"
import type { bindGame, GameOverlay } from "../input/bindings.js"
import type { WorldConnection } from "../network/room.js"

const weapons = ["Fists", "Bow", "Sword", "AK-47", "Wand"]

type Props = {
  room: WorldConnection
  controls: RefObject<ReturnType<typeof bindGame> | null>
  sightings: RefObject<BeaconView[]>
  overlay: GameOverlay | null
  drawing: boolean
  scope: boolean
}

function Scores({
  rows,
  id,
  expanded,
  controls,
}: {
  rows: Score[]
  id: string
  expanded: boolean
  controls: Props["controls"]
}) {
  const mine = rows.findIndex((row) => row.id === id)
  if (expanded)
    return (
      <div className="veil">
        <section className="score-sheet" role="dialog" aria-modal="true" aria-label="Leaderboard">
          <header>
            <Trophy size={22} />
            <h2>Leaderboard</h2>
            <button
              autoFocus
              type="button"
              aria-label="Close leaderboard"
              onClick={() => controls.current?.menu(false)}
            >
              <X size={19} />
            </button>
          </header>
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Player</th>
                <th>Kills</th>
                <th>Deaths</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.id} className={id === row.id ? "me" : ""}>
                  <td>{i + 1}</td>
                  <td>
                    <bdi>{row.name}</bdi>
                  </td>
                  <td>{row.kills}</td>
                  <td>{row.deaths}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>{rows.length} online · Current session</p>
        </section>
      </div>
    )
  return (
    <aside className="kill-list" aria-label="Top five by kills">
      <header>
        <Trophy size={13} /> Kills
      </header>
      <ol>
        {rows.slice(0, 5).map((row, i) => (
          <li key={row.id} className={id === row.id ? "me" : ""}>
            <span>{i + 1}</span>
            <bdi>{row.name}</bdi>
            <strong>{row.kills}</strong>
          </li>
        ))}
      </ol>
      <footer>
        <span>
          {mine >= 0 && (
            <>
              You <b>#{mine + 1}</b>
            </>
          )}
        </span>
        <button
          type="button"
          tabIndex={-1}
          aria-keyshortcuts="Tab"
          aria-label="Show all players"
          onClick={() => controls.current?.menu(true, "scores")}
        >
          <Trophy size={12} /> All <kbd>Tab</kbd>
        </button>
      </footer>
    </aside>
  )
}

// Combat HUD uses the same server patch as the avatars. Keep it independent
// from the map and menus so an animation frame never re-sorts the roster.
export const BattleHud = memo(function BattleHud({
  room,
  controls,
  sightings,
  overlay,
  drawing,
  scope,
}: Props) {
  const [rows, setRows] = useState<Score[]>([])
  const [hp, setHp] = useState(maxHealth)
  const [weapon, setWeapon] = useState(0)
  const [onFoot, setOnFoot] = useState(true)
  const [home, setHome] = useState<BeaconView>()
  const [casting, setCasting] = useState(false)
  const [message, setMessage] = useState("")
  const [destroyed, setDestroyed] = useState("")
  const [hurt, setHurt] = useState(0)
  const [hit, setHit] = useState<Extract<BattleEvent, { kind: "hit" }> & { key: number }>()
  const serial = useRef(0)
  // Keep a destroyed-beacon warning through a simultaneous respawn. The
  // notice can time out only when the player can actually read it.
  useEffect(() => {
    if (overlay || casting || (!message && !destroyed)) return
    const timer = window.setTimeout(() => {
      setMessage("")
      setDestroyed("")
    }, 3600)
    return () => window.clearTimeout(timer)
  }, [casting, destroyed, message, overlay])
  useEffect(() => {
    if (onFoot && !scope && !overlay) return
    // Removing a touch button can send lostpointercapture to the document.
    controls.current?.summon("cancel")
    controls.current?.fire(false)
  }, [controls, onFoot, overlay, scope])
  useEffect(() => {
    let health = maxHealth
    let deaths = 0
    let scores: Score[] = []
    let hitTimer: number
    function update() {
      const players = room.state?.players
      const me = players?.get(room.sessionId)
      if (!me) return
      const respawned = me.deaths !== deaths
      if (me.health < health || respawned) setHurt(++serial.current)
      health = me.health
      setHp(health)
      deaths = me.deaths
      if (respawned) controls.current?.reset()
      setWeapon(me.weapon)
      setOnFoot(!me.car && !me.ride && !me.climbing && !me.ridingLift)
      if (
        scores.length !== players.size ||
        scores.some(({ id, kills, deaths }) => {
          const p = players.get(id)
          return !p || p.kills !== kills || p.deaths !== deaths
        })
      ) {
        scores = rankings(players)
        setRows(scores)
      }
    }
    update()
    room.onStateChange(update)
    const detach = room.onMessage("battle", (event: BattleEvent) => {
      switch (event.kind) {
        case "beacons": {
          sightings.current = event.nearby
          const beacon = event.nearby.find((s) => s.mine)
          setHome(beacon)
          if (beacon) setDestroyed("")
          break
        }
        case "cast":
          setCasting(event.active)
          break
        case "message":
          if (event.destroyed) setDestroyed(event.text)
          setMessage(event.destroyed ? "" : event.text)
          break
        case "hit":
          setHit({ ...event, key: ++serial.current })
          window.clearTimeout(hitTimer)
          hitTimer = window.setTimeout(() => setHit(undefined), 480)
      }
    })
    room.send("sightings")
    return () => {
      room.onStateChange.remove(update)
      detach()
      window.clearTimeout(hitTimer)
      sightings.current = []
    }
  }, [controls, room, sightings])
  const aim = !scope && !overlay && onFoot && ranged(weapon)
  const charge = (weapon === 4 ? CHANNEL_MS : DRAW_MS) + "ms"
  const label =
    weapon === 4
      ? drawing
        ? "Channeling wand"
        : "Wand sight"
      : weapon === 3
        ? "AK-47 sight"
        : drawing
          ? "Drawing bow"
          : "Bow sight"
  return (
    <>
      {aim && (
        <div className="aim" aria-label={label} data-weapon={weapon}>
          {drawing && <i style={{ animationDuration: charge }} />}
          {drawing && <b style={{ animationDuration: charge }} />}
        </div>
      )}
      {(!overlay || overlay === "scores") && (
        <Scores rows={rows} id={room.sessionId} expanded={overlay === "scores"} controls={controls} />
      )}
      {hurt > 0 && <div key={hurt} className="hurt-flash" onAnimationEnd={() => setHurt(0)} />}
      {!overlay && (
        <>
          {hit && (
            <div key={hit.key} className={"hit-points" + (hit.lethal ? " lethal" : "")}>
              {hit.beacon && <RadioTower size={12} />} {hit.points}
            </div>
          )}
          <aside className={"vitals" + (hp < maxHealth / 4 ? " critical" : "")} aria-label="Player health">
            <div className="hp-value">
              <HeartPulse size={18} /> <strong>{hp}</strong> / {maxHealth}
              {onFoot && (
                <button
                  className="weapon-chip"
                  aria-label="Switch weapon"
                  tabIndex={-1}
                  onClick={() => controls.current?.cycleWeapon()}
                >
                  <kbd>{weapon || "`"}</kbd> {weapons[weapon]}
                </button>
              )}
            </div>
            <progress aria-label="Your health" max={maxHealth} value={hp} />
            {onFoot && !scope && (
              <button
                className="spawn-hint"
                aria-label="Hold to set spawn point"
                tabIndex={-1}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  controls.current?.summon("start")
                }}
                onPointerCancel={() => controls.current?.summon("cancel")}
                onLostPointerCapture={() => controls.current?.summon("release")}
              >
                <kbd>V</kbd>
                {home ? (
                  <>
                    <Diamond size={11} /> Spawn · {home.health} HP
                  </>
                ) : (
                  "Hold to set spawn"
                )}
              </button>
            )}
          </aside>
          {onFoot && !scope && (
            <button
              className="touch-fire"
              tabIndex={-1}
              aria-label={"Attack with " + weapons[weapon]}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                controls.current?.fire(true)
              }}
              onLostPointerCapture={() => controls.current?.fire(false)}
            >
              <Crosshair size={23} />
            </button>
          )}
          {(casting || destroyed || message) && (
            <div role="status" className="battle-note">
              {casting ? (
                <>
                  <RadioTower size={16} /> Setting spawn point
                  <i style={{ animationDuration: summonMs + "ms" }} />
                </>
              ) : (
                <span>
                  {destroyed}
                  {destroyed && message && <br />}
                  {message}
                </span>
              )}
            </div>
          )}
        </>
      )}
    </>
  )
})
