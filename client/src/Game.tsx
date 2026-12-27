import { useEffect, useRef, useState } from "react"
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsDown,
  ChevronsUp,
  CarFront,
  ArrowUpDown,
  CirclePlay,
  Flame,
  LogOut,
  Map as MapIcon,
  MapPin,
  Maximize,
  Minimize,
  Play,
  UserRound,
  UsersRound,
  X,
} from "lucide-react"
import { nearFire, WORLD_NAME } from "../../shared/world.js"
import { climbTarget } from "../../shared/climbing.js"
import { elevation } from "../../shared/terrain.js"
import { DRAW_MS } from "../../shared/actions.js"
import { boardingCar, topSpeed } from "../../shared/driving.js"
import { lift } from "../../shared/bgc/blocks.js"
import { fullPage, stampFor } from "../../shared/bgc/interiors.js"
import { prompt } from "./interaction.js"
import { defaultCharacter, type Character } from "../../shared/characters.js"
import type { Player } from "../../server/state.js"
import type { WorldConnection } from "./App.js"
import { mountScene } from "./scene.js"
import { bindGame, type GameOverlay } from "./input.js"
import { CharacterMenu } from "./CharacterMenu.js"
import { rememberCharacter } from "./character-preference.js"
import { readPlayerSetting, writePlayerSetting } from "./player-storage.js"
import { addressAt } from "./pantalan-map.js"
import { baguioAddress, guidePick, guideSites, shopDoors } from "./baguio-map.js"
import { carPin, createMap, islandDestinations, pickIsland } from "./minimap.js"
import { metroAddress, pickMetro, metroDoors, metroSites, stampCount, stampStops } from "./bgc-map.js"
import { mountainAddress, mountainStops } from "./smokey-map.js"
import { afloat } from "../../shared/baguio/water.js"
import "./game.css"

const directions = [
  ["w", "Forward", "Climb up", ChevronUp],
  ["a", "Left", "Left", ChevronLeft],
  ["s", "Back", "Climb down", ChevronDown],
  ["d", "Right", "Right", ChevronRight],
] as const

function climbPrompt(me?: Player) {
  if (!me || me.car || me.ridingLift) return ""
  if (me.climbing) return "Drop"
  const height = afloat(me.x, me.z, elevation(me.x, me.z) + me.lift + me.jump)
  const target = climbTarget(me.x, me.z, height, me.yaw, !!me.jump)
  if (!target) return ""
  if (target.hang) return "Hang"
  return me.jump ? "Grab" : "Climb"
}

export default function Game({ room, account }: { room: WorldConnection; account?: string }) {
  const [stamps, setStamps] = useState(() => {
    try {
      return account ? Number(readPlayerSetting(account, "stamps")) & fullPage : 0
    } catch {
      return 0
    }
  })
  const [earned, setEarned] = useState("")
  const canvas = useRef<HTMLCanvasElement>(null)
  const sight = useRef<HTMLDivElement>(null)
  const map = useRef<HTMLCanvasElement>(null)
  const controls = useRef<ReturnType<typeof bindGame> | null>(null)
  const [names, setNames] = useState<string[]>([])
  const [address, setAddress] = useState<ReturnType<typeof addressAt> | ReturnType<typeof baguioAddress>>()
  const [lit, setLit] = useState(false)
  const [near, setNear] = useState(false)
  const [climb, setClimb] = useState("")
  const [use, setUse] = useState<ReturnType<typeof prompt>>()
  const [scope, setScope] = useState(false)
  const [floor, setFloor] = useState(0)
  const [dashboard, setDashboard] = useState<{ speed: number; braking: boolean; exiting: boolean }>()
  const [notice, setNotice] = useState("")
  const [overlay, setOverlay] = useState<GameOverlay | null>(null)
  const [character, setCharacter] = useState<Character>(defaultCharacter)
  const expanded = overlay === "map"
  const [guide, setGuide] = useState<"baguio" | "bgc" | null>(null)
  const city = guide === "bgc" ? "BGC" : guide === "baguio" ? "Baguio" : ""
  const [destination, setDestination] = useState("")
  const landmarks = guide === "bgc" ? metroSites : guide ? guideSites : islandDestinations
  const shops = guide === "bgc" ? metroDoors : shopDoors
  const selectedElsewhere =
    destination &&
    destination !== carPin &&
    !landmarks.some((p) => p.name === destination) &&
    !(guide ? shops : mountainStops).some((p) => p.name === destination)
  const [drawing, setDrawing] = useState(false)
  const [bow, setBow] = useState(false)
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement)
  useEffect(() => {
    let page = stamps
    let timer: number | undefined
    function collect() {
      const ink = room.state.players.get(room.sessionId)?.stamps ?? 0
      if ((ink | page) === page) return
      const stop = stampStops.find((b) => ink & ~page & stampFor(b.open!))
      page |= ink
      setStamps(page)
      setEarned(stop?.name ?? "High Street")
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setEarned(""), 3900)
      // The guide also works with storage disabled or full.
      try {
        if (account) writePlayerSetting(account, "stamps", String(page))
      } catch {}
    }
    room.onStateChange(collect)
    return () => {
      room.onStateChange.remove(collect)
      window.clearTimeout(timer)
    }
  }, [room, account])
  useEffect(() => {
    let world: ReturnType<typeof mountScene> | undefined
    let showRunning = false
    function update() {
      const state = room.state
      if (!state?.players) return
      const me = state.players.get(room.sessionId)
      if (me) setCharacter(me.character)
      const roster = [...state.players.values()].map((player) => player.name)
      setNames((previous) =>
        previous.length === roster.length && previous.every((n, i) => n === roster[i]) ? previous : roster,
      )
      setLit(state.fireLit)
      const car = me?.car ? state.cars.get(me.car) : undefined
      setDashboard(
        car ? { speed: Math.round(car.speed * 3.6), braking: car.braking, exiting: car.exiting } : undefined,
      )
      setFloor(me?.ridingLift || me?.liftCall ? 1 + Math.round((79 * state.liftHeight) / lift.rise) : 0)
      setBow(me?.weapon === 1 && !me.climbing && !me.car && !me.ridingLift)
      setNear(!!me && !car && nearFire(me))
      setAddress(
        me
          ? (mountainAddress(me.x, me.z, elevation(me.x, me.z) + me.lift) ??
              metroAddress(me.x, me.z, me.lift) ??
              baguioAddress(me.x, me.z) ??
              addressAt(me.x, me.z, me.lift))
          : undefined,
      )
      if (car) setDestination((previous) => (previous === carPin ? "" : previous))
      const target = me ? prompt(me, state) : undefined
      if (world?.scoped() && (!target || (target.key === "parade" && showRunning && !state.paradeTime))) {
        world.scope(false)
        setScope(false)
      }
      showRunning = !!state.paradeTime
      setUse(target)
      setClimb(target ? "" : me && boardingCar(state.cars.values(), me) ? "Drive" : climbPrompt(me))
    }
    const sync = () => setFullscreen(!!document.fullscreenElement)
    document.addEventListener("fullscreenchange", sync)
    update()
    room.onStateChange(update)
    const removeNotice = room.onMessage("notice", (message: string) => setNotice(message))
    try {
      world = mountScene(canvas.current!, room, createMap(map.current!, room), () => sight.current)
      controls.current = bindGame(
        canvas.current!,
        room,
        world,
        (page) => {
          if (page !== "map") setGuide(null)
          setOverlay(page)
        },
        setDrawing,
        setScope,
      )
    } catch (error) {
      console.error(error)
      setNotice("The 3D scene couldn't start. Check WebGL support and reload.")
      setOverlay("menu")
    }
    return () => {
      document.removeEventListener("fullscreenchange", sync)
      room.onStateChange.remove(update)
      removeNotice()
      controls.current?.dispose()
      controls.current = null
      world?.dispose()
    }
  }, [room])
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setNotice("Fullscreen is unavailable in this browser.")
    }
  }
  async function leave() {
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {})
    await room.leave()
  }
  function chooseCharacter(name: Character) {
    room.send("character", name)
    if (account) rememberCharacter(account, name)
    controls.current?.menu(false)
  }

  return (
    <section className={overlay ? "game paused" : "game"} aria-label={WORLD_NAME}>
      <canvas ref={canvas} className="world-view" tabIndex={-1} aria-label="Shared 3D world" />
      <aside
        className={expanded ? "atlas expanded city-guide" : "atlas"}
        role={expanded ? "dialog" : undefined}
        aria-modal={expanded || undefined}
        aria-label="Island map"
        onPointerDown={(event) => {
          if (!expanded && event.pointerType === "touch") controls.current?.menu(true)
        }}
      >
        <div className="location">
          {guide ? city : address && !expanded ? ("city" in address ? address.city : "Pantalan") : WORLD_NAME}
          <span>
            <UsersRound />
            {names.length} online
          </span>
          {expanded && (
            <>
              {guide && (
                <button type="button" className="map-switch" onClick={() => setGuide(null)}>
                  <MapIcon />
                  Whole island
                </button>
              )}
              {guide !== "baguio" && (
                <button type="button" className="map-switch" onClick={() => setGuide("baguio")}>
                  Baguio guide
                </button>
              )}
              {guide !== "bgc" && (
                <button type="button" className="map-switch" onClick={() => setGuide("bgc")}>
                  BGC guide
                </button>
              )}
            </>
          )}
          {expanded && (
            <button
              autoFocus
              type="button"
              aria-label="Close map"
              onClick={() => controls.current?.menu(false)}
            >
              <X />
            </button>
          )}
        </div>
        <div className="map-frame">
          <canvas
            ref={map}
            width={expanded ? 1024 : 320}
            height={expanded ? 1024 : 320}
            data-map={guide ?? (expanded ? "island" : "nearby")}
            data-destination={destination}
            data-stamps={stamps}
            onClick={
              expanded
                ? (event) => {
                    const box = event.currentTarget.getBoundingClientRect()
                    const pick = guide === "bgc" ? pickMetro : guide ? guidePick : pickIsland
                    const name = pick(
                      (event.clientX - box.left) / box.width,
                      (event.clientY - box.top) / box.height,
                    )
                    if (name) setDestination(name)
                  }
                : undefined
            }
            aria-label={
              guide === "bgc"
                ? "Bonifacio Global City, streets, venues and sky lift"
                : guide
                  ? "Ernesto Global City, Baguio streets, landmarks and open shops"
                  : expanded
                    ? "Whole island, players and landmarks"
                    : "Nearby streets, players and landmarks"
            }
          />
          {!expanded && (
            <div className="map-key character-key" aria-label={"Character " + character}>
              <kbd>K</kbd> {character}
            </div>
          )}
          {!expanded && (
            <div className="map-key">
              <kbd>M</kbd> Map
            </div>
          )}
          {guide !== "bgc" && (
            <div className="north" aria-hidden="true">
              N
            </div>
          )}
        </div>
        {expanded && (
          <div className="guide-destination">
            <MapPin aria-hidden="true" size={18} />
            <select
              aria-label={city ? "Pin a " + city + " destination" : "Pin an island destination"}
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
            >
              <option value="">Pin a destination or tap the map</option>
              {!dashboard && <option value={carPin}>Find the nearest car</option>}
              <optgroup label="Landmarks and roads">
                {landmarks.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
              {guide ? (
                <optgroup label="Open shops">
                  {shops.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name} · {p.specialty}
                    </option>
                  ))}
                </optgroup>
              ) : (
                <optgroup label="Smokey Mountain">
                  {mountainStops.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
              )}
              {selectedElsewhere && <option value={destination}>{destination}</option>}
            </select>
            {destination && (
              <button type="button" onClick={() => setDestination("")}>
                Clear pin
              </button>
            )}
          </div>
        )}
        {destination && !expanded && (
          <div className="pinned">
            <MapPin size={13} aria-hidden="true" />
            {destination}
          </div>
        )}
        {address && !expanded && (
          <div className="address">
            <span className="neighborhood">{address.neighborhood}</span>
            {address.detail && <span className="street">{address.detail}</span>}
          </div>
        )}
      </aside>
      {(bow || drawing) && !scope && !overlay && (
        <div ref={sight} className="aim" aria-label={drawing ? "Drawing bow" : "Bow sight"}>
          {drawing && <i style={{ animationDuration: DRAW_MS + "ms" }} />}
          {drawing && <b style={{ animationDuration: DRAW_MS + "ms" }} />}
        </div>
      )}
      {!overlay && (
        <>
          {scope && use?.key === "lens" && <div className="scope" aria-label="Telescope" />}
          {earned && (
            <div className="stamp-earned" role="status">
              <b>{stampCount(stamps)} / 8</b>
              <span>
                {stamps === fullPage ? "High Street complete" : earned}
                <small>
                  {stamps === fullPage
                    ? "Visit the Sky Parade on level 80"
                    : "Stamp collected · M for BGC guide"}
                </small>
              </span>
            </div>
          )}
          {dashboard && (
            <div className="dashboard" aria-label="Speedometer">
              <div className="speed">
                <b>{dashboard.speed < 0 ? "R" : dashboard.speed > 0 ? "D" : "N"}</b>
                <strong>{Math.abs(dashboard.speed)}</strong> km/h
              </div>
              <progress value={Math.abs(dashboard.speed)} max={Math.round(topSpeed * 3.6)} />
              <span className="pedals">
                <kbd>W</kbd> Gas <kbd>S</kbd> Reverse <kbd data-on={dashboard.braking}>B</kbd> Brake
              </span>
            </div>
          )}
          {!!floor && (
            <div className="floor" aria-label="Elevator floor">
              <ArrowUpDown size={16} /> Meridian One <b>{String(floor).padStart(2, "0")}</b>
              <progress value={floor} max={80} />
            </div>
          )}
          <div className="pad">
            {directions.map(([key, label, wallLabel, Icon]) => (
              <button
                key={key}
                aria-label={climb === "Drop" ? wallLabel : label}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId)
                  controls.current?.walk(key, true)
                }}
                onLostPointerCapture={() => controls.current?.walk(key, false)}
              >
                <Icon />
              </button>
            ))}
          </div>
          {dashboard ? (
            <button
              className="touch-jump"
              tabIndex={-1}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId)
                controls.current?.walk("b", true)
              }}
              onLostPointerCapture={() => controls.current?.walk("b", false)}
            >
              Brake
            </button>
          ) : (
            climb !== "Drop" &&
            !floor &&
            !scope && (
              <button className="touch-jump" tabIndex={-1} onPointerDown={() => controls.current?.jump()}>
                <ChevronUp /> Jump
              </button>
            )
          )}
          {dashboard ? (
            <button className="action" tabIndex={-1} onPointerDown={() => controls.current?.climb()}>
              <CarFront />
              {dashboard.exiting ? "Stopping to exit" : "Exit car"} <kbd>F</kbd>
            </button>
          ) : (
            climb &&
            !scope && (
              <button
                className="action"
                aria-label={climb}
                tabIndex={-1}
                onPointerDown={() => controls.current?.climb()}
              >
                {climb === "Drop" && (
                  <span className="climb-keys">
                    <kbd>W</kbd> Up
                    <kbd>S</kbd> Down
                    <kbd>A</kbd>
                    <kbd>D</kbd> Across
                  </span>
                )}
                {climb === "Drive" ? (
                  <CarFront />
                ) : climb === "Drop" || climb === "Hang" ? (
                  <ChevronsDown />
                ) : (
                  <ChevronsUp />
                )}{" "}
                {climb} <kbd>F</kbd>
              </button>
            )
          )}
          {(use || scope) && (
            <button className="action" tabIndex={-1} onPointerDown={() => controls.current?.use()}>
              {use?.key === "lift" ? <ArrowUpDown /> : <CirclePlay />}
              {scope ? (use?.key === "parade" ? "Leave drone show" : "Leave telescope") : use?.label}{" "}
              <kbd>E</kbd>
            </button>
          )}
          {near && (
            <button
              className="action"
              tabIndex={-1}
              onClick={() => {
                setNotice("")
                controls.current?.use()
              }}
            >
              <Flame />
              {lit ? "Put out fire" : "Light fire"} <kbd>E</kbd>
            </button>
          )}
        </>
      )}
      <CharacterMenu
        open={overlay === "characters"}
        active={character}
        onChoose={chooseCharacter}
        onClose={() => controls.current?.menu(false)}
      />
      {overlay === "menu" && (
        <div className="veil">
          <div role="dialog" aria-modal="true" aria-label="Game menu" className="pause-menu">
            <header>
              <img src="/crest.svg" alt="" />
            </header>
            <h2>Game menu</h2>
            <p>{WORLD_NAME}</p>
            <div className="menu-actions">
              <button autoFocus onClick={() => controls.current?.menu(false)}>
                <Play />
                Resume
              </button>
              <button onClick={() => controls.current?.menu(true, "map")}>
                <MapIcon />
                Island map
              </button>
              <button onClick={() => controls.current?.menu(true, "characters")} aria-keyshortcuts="K">
                <UserRound />
                Switch character
              </button>
              <button disabled={!document.fullscreenEnabled} onClick={toggleFullscreen}>
                {fullscreen ? <Minimize /> : <Maximize />}
                {fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              </button>
              <button onClick={leave}>
                <LogOut />
                Leave world
              </button>
            </div>
            <div className="roster">
              <UsersRound />
              {names.join(" · ")}
            </div>
          </div>
        </div>
      )}
      {notice && (
        <p role="alert" className="notice">
          {notice}
        </p>
      )}
    </section>
  )
}
