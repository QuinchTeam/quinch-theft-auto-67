import { memo, useEffect, useRef, useState, type RefObject } from "react"
import { ChevronsRight, Crosshair, Diamond, HeartPulse, Orbit, Plus, RadioTower, Scan, Trophy, X, Zap } from "lucide-react"
import {
  BOMB_CHARGE_MS,
  BOMB_THROW_MS,
  ranged,
  type Effect,
} from "../../../shared/actions.js"
import {
  maxHealth,
  rankings,
  recallMs,
  summonMs,
  type BattleEvent,
  type BeaconView,
  type Score,
} from "../../../shared/battle.js"
import { bossZone } from "../../../shared/bosses.js"
import { isBoat } from "../../../shared/driving.js"
import { buffInfo } from "../../../shared/economy.js"
import { ItemIcon, itemName, Wallet } from "./ItemIcon.js"
import { channelMs, drawMs, hasMini, type RuneBuff } from "../../../shared/runes.js"
import type { bindGame, GameOverlay } from "../input/bindings.js"
import { secondFinger } from "../input/second-finger.js"
import { weaponNames } from "../input/weapon-wheel.js"
import type { WorldConnection } from "../network/room.js"
import { RuneHud, runeReadout, sameReadout } from "./RuneHud.js"
import { VitalMeter } from "./VitalMeter.js"
import { VoiceIcon, type Roster } from "./VoiceIcon.js"

type Props = {
  room: WorldConnection
  roster: Roster
  controls: RefObject<ReturnType<typeof bindGame> | null>
  sightings: RefObject<BeaconView[]>
  overlay: GameOverlay | null
  drawing: boolean
  scope: boolean
  scopedRifle: boolean
  power: RuneBuff | ""
  coins: number
}

type Hit = Extract<BattleEvent, { kind: "hit" }> & { key: number }

function Scores({
  rows,
  roster,
  id,
  expanded,
  controls,
}: {
  rows: Score[]
  roster: Roster
  id: string
  expanded: boolean
  controls: Props["controls"]
}) {
  const mine = rows.findIndex((row) => row.id === id)
  if (expanded)
    return (
      <div className="veil game-veil">
        <section className="pixel-panel score-sheet" role="dialog" aria-modal="true" aria-label="Leaderboard">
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
          <div className="score-rows">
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
                      <VoiceIcon status={roster.get(row.id)?.voice ?? "muted"} />
                    </td>
                    <td>{row.kills}</td>
                    <td>{row.deaths}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
            <div className="score-name">
              <bdi>{row.name}</bdi>
              <VoiceIcon status={roster.get(row.id)?.voice ?? "muted"} />
            </div>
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
          onPointerUp={secondFinger}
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
  roster,
  controls,
  sightings,
  overlay,
  drawing,
  scope,
  scopedRifle,
  power,
  coins,
}: Props) {
  const [rows, setRows] = useState<Score[]>([])
  const [hp, setHp] = useState(maxHealth)
  const [maximum, setMaximum] = useState(maxHealth)
  const [hitsTaken, setHitsTaken] = useState(0)
  const [runes, setRunes] = useState<ReturnType<typeof runeReadout>>()
  const [chargeMs, setChargeMs] = useState(0)
  const [healing, setHealing] = useState(false)
  const [recalling, setRecalling] = useState(0)
  const [weapon, setWeapon] = useState(0)
  const [heldItem, setHeldItem] = useState("")
  const [boatRod, setBoatRod] = useState(false)
  const [foodEffect, setFoodEffect] = useState("")
  const [throwing, setThrowing] = useState(false)
  const [charged, setCharged] = useState(false)
  const [onFoot, setOnFoot] = useState(true)
  const [home, setHome] = useState<BeaconView>()
  const [inZone, setInZone] = useState(false)
  const [casting, setCasting] = useState(false)
  const [message, setMessage] = useState("")
  const [destroyed, setDestroyed] = useState("")
  const [hurt, setHurt] = useState<{ key: number; shield: boolean }>()
  const [hits, setHits] = useState<Hit[]>([])
  const serial = useRef(0)
  useEffect(() => {
    if (!drawing || weapon !== 6) return setCharged(false)
    const timer = window.setTimeout(() => setCharged(true), BOMB_CHARGE_MS)
    return () => window.clearTimeout(timer)
  }, [drawing, weapon])
  // Keep a destroyed-beacon warning through a simultaneous respawn. The
  // notice can time out only when the player can actually read it.
  useEffect(() => {
    if (overlay || casting || recalling || (!message && !destroyed)) return
    const timer = window.setTimeout(() => {
      setMessage("")
      setDestroyed("")
    }, 3600)
    return () => window.clearTimeout(timer)
  }, [casting, destroyed, message, overlay, recalling])
  useEffect(() => {
    if (onFoot && !scope && !overlay) return
    setThrowing(false)
    // Removing a touch button can send lostpointercapture to the document.
    controls.current?.summon("cancel")
    controls.current?.fire(false)
  }, [controls, onFoot, overlay, scope])
  useEffect(() => {
    let previousHits = 0
    let readout: ReturnType<typeof runeReadout> | undefined
    let deaths = 0
    let teleports = 0
    let stunned = false
    let seated = false
    let scores: Score[] = []
    let hitTimer: number
    let throwTimer: number
    function update() {
      const players = room.state?.players
      const me = players?.get(room.sessionId)
      if (!me) return
      const respawned = me.deaths !== deaths
      const arrived = me.teleports !== teleports
      if (me.hitsTaken !== previousHits || respawned)
        setHurt({ key: ++serial.current, shield: !respawned && me.shieldHit })
      previousHits = me.hitsTaken
      setHitsTaken(me.hitsTaken)
      setHp(me.health)
      setMaximum(me.maxHealth)
      const stats = runeReadout(me)
      if (!readout || !sameReadout(readout, stats)) {
        readout = stats
        setRunes(stats)
      }
      setChargeMs(me.weapon === 6 ? BOMB_CHARGE_MS : me.weapon === 4 ? channelMs(me) : drawMs(me))
      setHealing(me.healing)
      setRecalling(me.recallMs)
      deaths = me.deaths
      teleports = me.teleports
      const aboard = !!(me.car || me.ride || me.ridingLift)
      if (respawned || arrived) controls.current?.reset("respawn")
      else if (me.stunned && !stunned) controls.current?.reset("stun")
      // The server ignores a quick equip if boarding got there first.
      // Reconcile once on entry so other patches never undo a fresh flick.
      else if (aboard && !seated) controls.current?.syncWeapon()
      seated = aboard
      stunned = me.stunned
      setWeapon(me.weapon)
      setHeldItem(me.held)
      const vessel = me.car && room.state.cars.get(me.car)
      setBoatRod(!!vessel && isBoat(vessel) && me.held === "rod" && !me.stunned)
      setFoodEffect(me.foodBuff ? buffInfo[me.foodBuff].name + " · " + Math.ceil(me.foodBuffMs / 1000) + "s" : "")
      setInZone(!!bossZone(me))
      setOnFoot(!aboard && !me.climbing && !stunned)
      if (respawned || arrived || stunned || me.weapon !== 6) setThrowing(false)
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
    const removeThrow = room.onMessage("effect", (event: Effect) => {
      if (event.kind !== "throw" || event.id !== room.sessionId || event.charged) return
      if (!controls.current?.windUpBomb()) return
      setThrowing(true)
      window.clearTimeout(throwTimer)
      throwTimer = window.setTimeout(() => setThrowing(false), BOMB_THROW_MS)
    })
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
        case "hit": {
          // Keep both impacts legible when two arrows arrive on the same tick.
          const hit = { ...event, key: ++serial.current }
          setHits((old) => [hit, ...old.slice(0, 2)])
          window.clearTimeout(hitTimer)
          hitTimer = window.setTimeout(() => setHits([]), 480)
        }
      }
    })
    room.send("sightings")
    return () => {
      room.onStateChange.remove(update)
      detach()
      removeThrow()
      window.clearTimeout(hitTimer)
      window.clearTimeout(throwTimer)
      sightings.current = []
    }
  }, [controls, room, sightings])
  const aim = !scope && !scopedRifle && !overlay && onFoot && ranged(weapon)
  const charge = chargeMs + "ms"
  const sniper = weapon === 3 && power === "sharpshooter"
  const breakthrough = runes && hasMini(runes, "brute")
  const name = heldItem ? itemName(heldItem) : sniper ? "Sniper" : weaponNames[weapon]
  const label =
    weapon === 6
      ? charged
        ? "Bomb supercharged"
        : drawing
          ? "Charging bomb"
          : "Bomb sight"
      : weapon === 4
        ? drawing
          ? "Channeling wand"
          : "Wand sight"
        : weapon === 3
          ? name + " sight"
          : drawing
            ? "Drawing bow"
            : "Bow sight"
  return (
    <>
      {aim && (
        <div className="aim" aria-label={label} data-weapon={weapon} data-charged={charged || undefined}>
          {drawing && <i style={{ animationDuration: charge }} />}
          {drawing && <b style={{ animationDuration: charge }} />}
          {weapon === 6 && (drawing || throwing) && (
            <span className="bomb-state" role="status">
              {drawing ? (charged ? "Supercharged · Release" : "Charging") : "Throwing"}
            </span>
          )}
        </div>
      )}
      {(!overlay || overlay === "scores") && (
        <Scores rows={rows} roster={roster} id={room.sessionId} expanded={overlay === "scores"} controls={controls} />
      )}
      {hurt && (
        <div key={hurt.key} className="hurt-flash" data-shield={hurt.shield || undefined} onAnimationEnd={() => setHurt(undefined)} />
      )}
      {(!overlay || overlay === "weapons") && (
        <>
          {hits.map((hit, index) => (
            <div
              key={hit.key}
              className={"hit-points" + (hit.lethal ? " lethal" : "")}
              data-critical={hit.critical || undefined}
              data-sky={hit.sky || undefined}
              style={{ marginTop: -24 * index }}
            >
              {hit.critical && <small>CRIT</small>}
              {hit.sky && <Zap aria-label="Sky strike" />}
              {hit.beacon && <RadioTower size={12} />} {hit.points}
            </div>
          ))}
          <aside
            className={"vitals" + (hp < maximum / 4 ? " critical" : "")}
            aria-label="Player health"
            data-healing={healing || undefined}
          >
            {!overlay && runes && (
              <RuneHud view={runes} rifle={weapon === 3} open={() => controls.current?.menu(true, "runes")} />
            )}
            <div className="traveler-balance">
              <Wallet coins={coins} />
              {foodEffect && <span>{foodEffect}</span>}
            </div>
            <div className="hp-value">
              {healing && (
                <span className="heal-label" role="status">
                  <Plus size={14} /> Healing
                </span>
              )}
              <HeartPulse size={18} /> <strong>{hp}</strong> / {maximum}
              {!overlay && onFoot && !scope && (
                <button
                  className="weapon-chip"
                  aria-label="Weapon wheel"
                  aria-keyshortcuts="R"
                  aria-haspopup="dialog"
                  title={name + " equipped"}
                  onPointerUp={secondFinger}
                  onClick={() => controls.current?.openWheel()}
                >
                  <kbd>R</kbd> {heldItem === "rod" ? "Rod" : heldItem ? "Fish" : name}
                </button>
              )}
            </div>
            {runes && runes.maxShield > 0 && (
              <VitalMeter label="Your shield" shield max={runes.maxShield} value={runes.shield} hits={hitsTaken} />
            )}
            <VitalMeter label="Your health" max={maximum} value={hp} hits={hitsTaken} />
            {!overlay && onFoot && !scope && (
              <div className="spawn-actions">
                <button
                  className="spawn-hint"
                  aria-label={inZone ? undefined : "Hold to set spawn point"}
                  disabled={inZone}
                  tabIndex={-1}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId)
                    controls.current?.summon("start")
                  }}
                  onPointerCancel={() => controls.current?.summon("cancel")}
                  onLostPointerCapture={() => controls.current?.summon("release")}
                >
                  <kbd>V</kbd>
                  {inZone && <span>{home ? "Boss zone" : "No spawns in boss zone"}</span>}
                  {home && (
                    <>
                      <Diamond size={11} />
                      {home.health} HP
                    </>
                  )}
                  {!inZone && !home && "Hold to set spawn"}
                </button>
                {home && (
                  <button
                    type="button"
                    className="recall-hint"
                    aria-label="Teleport to spawn point"
                    aria-keyshortcuts="B"
                    disabled={!!recalling}
                    tabIndex={-1}
                    onPointerUp={secondFinger}
                    onClick={() => controls.current?.recall()}
                  >
                    <kbd>B</kbd> <Orbit size={13} /> {recalling ? "Returning" : "Recall"}
                  </button>
                )}
              </div>
            )}
          </aside>
          {!overlay && onFoot && !scope && (sniper || breakthrough) && (
            <div className="touch-rune-actions">
              {sniper && (
                <button
                  aria-label="Scope"
                  aria-pressed={scopedRifle}
                  onPointerDown={() => controls.current?.toggleSniper()}
                >
                  <Scan size={18} /> Scope
                </button>
              )}
              {breakthrough && (
                <button
                  aria-label="Dash"
                  disabled={runes.dash > 0}
                  onPointerDown={() => controls.current?.dash()}
                >
                  <ChevronsRight size={18} /> {runes.dash ? (runes.dash / 10).toFixed(1) + "s" : "Dash"}
                </button>
              )}
            </div>
          )}
          {!overlay && (onFoot || boatRod) && !scope && (
            <button
              className="touch-fire"
              tabIndex={-1}
              aria-label={heldItem === "rod" ? "Cast or reel" : heldItem ? "Hold to eat " + name : "Attack with " + name}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                controls.current?.fire(true)
              }}
              onLostPointerCapture={() => controls.current?.fire(false)}
            >
              {heldItem ? <ItemIcon item={heldItem} /> : <Crosshair size={23} />}
            </button>
          )}
          {!overlay && (casting || recalling > 0 || destroyed || message) && (
            <div role="status" className="battle-note">
              {recalling > 0 ? (
                <>
                  <Orbit size={16} /> Teleporting · Avoid damage
                  <i
                    className="recall-meter"
                    style={{ transform: "scaleX(" + (1 - recalling / recallMs) + ")" }}
                  />
                </>
              ) : casting ? (
                <>
                  <RadioTower size={16} /> Setting spawn point
                  <i key="summon" style={{ animationDuration: summonMs + "ms" }} />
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
