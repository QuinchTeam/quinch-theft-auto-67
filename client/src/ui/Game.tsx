import { Fragment, useCallback, useEffect, useRef, useState } from "react"
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsDown,
  ChevronsUp,
  CarFront,
  Kayak,
  Ship,
  ArrowUpDown,
  CirclePlay,
  Flame,
  Gem,
  LogOut,
  Map as MapIcon,
  MapPin,
  Maximize,
  Minimize,
  MoonStar,
  Play,
  Sun,
  Sunrise,
  Sunset,
  UserRound,
  UsersRound,
  Volume2,
  VolumeX,
  X,
} from "lucide-react"
import { nearFire, WORLD_NAME } from "../../../shared/world.js"
import { clockLabel, minuteOfDay } from "../../../shared/time.js"
import { climbTarget } from "../../../shared/climbing.js"
import { elevation } from "../../../shared/terrain.js"
import type { BeaconView } from "../../../shared/battle.js"
import { activeSuper, type RuneBuff } from "../../../shared/runes.js"
import { boardingCar, vehicleSeats, seatCount, vessels, topSpeed, type VehicleKind } from "../../../shared/driving.js"
import { lift } from "../../../shared/bgc/blocks.js"
import { fullPage, stampFor } from "../../../shared/bgc/interiors.js"
import { prompt } from "../input/interaction.js"
import { defaultCharacter, defaultSkin, type Character, type Skin } from "../../../shared/characters.js"
import type { Player } from "../../../server/state.js"
import type { WorldConnection } from "../network/room.js"
import { mountScene, type WorldScene } from "../scene.js"
import type { GameAudio } from "../audio/index.js"
import { readMix, saveMix, type Mix } from "../audio/settings.js"
import { SoundMenu } from "./SoundMenu.js"
import type { LoadingStage } from "./WorldLoading.js"
import { bindGame, type ChatMode, type GameOverlay } from "../input/bindings.js"
import type { WheelState } from "../input/weapon-wheel.js"
import { Chat, Microphone } from "./Chat.js"
import { readRoster, VoiceIcon, type Roster } from "./VoiceIcon.js"
import { connectVoice, type MicState } from "../voice/index.js"
import { BattleHud } from "./BattleHud.js"
import { BossHud, BossOptions } from "./BossHud.js"
import { bossKinds, bossSpecs } from "../../../shared/bosses.js"
import { CharacterMenu } from "./CharacterMenu.js"
import { RuneDialog } from "./RuneDialog.js"
import { SniperScope } from "./SniperScope.js"
import { WeaponWheel } from "./WeaponWheel.js"
import { preferredSkins, rememberCharacter } from "../preferences/character-preference.js"
import { readPlayerSetting, writePlayerSetting } from "../preferences/player-storage.js"
import { worldAddress, type Address } from "./map/address.js"
import { dives, palawanSites, pickPalawan } from "./map/palawan-map.js"
import { guidePick, guideSites, shopDoors } from "./map/baguio-map.js"
import { vehiclePins, createMap, islandDestinations, pickIsland } from "./map/minimap.js"
import { pickMetro, metroDoors, metroSites, stampCount, stampStops } from "./map/bgc-map.js"
import { mountainStops } from "./map/smokey-map.js"
import { manilaDoors, manilaSites, pickManila } from "./map/manila-map.js"
import {
  floorNames,
  floorTitles,
  mallAddress,
  mallDoors,
  mallLevel,
  mallDestinations,
  mallIndex,
  mallSites,
  pickMall,
} from "./map/mall-directory.js"
import { afloat, swimming } from "../../../shared/baguio/water.js"
import "./game.css"
import "./battle.css"

const guides = {
  baguio: {
    city: "Baguio",
    sites: guideSites,
    doors: shopDoors,
    pick: guidePick,
    label: "Ernesto Global City, Baguio streets, landmarks and open shops",
  },
  bgc: {
    city: "BGC",
    sites: metroSites,
    doors: metroDoors,
    pick: pickMetro,
    label: "Bonifacio Global City, streets, venues and sky lift",
  },
  manila: {
    city: "Metro Manila",
    sites: manilaSites,
    doors: manilaDoors,
    pick: pickManila,
    label: "Metro Manila, skyways, train stations, river crossings and sewer access",
  },
  moa: {
    city: "MOA",
    sites: mallSites,
    doors: mallDoors,
    pick: pickMall,
    label: "SM Mall of Asia, shops, parking and SM by the Bay",
  },
  palawan: {
    city: "Palawan",
    sites: palawanSites,
    doors: dives,
    pick: pickPalawan,
    label: "Palawan, ferry piers, resort, lagoons and underwater passages",
  },
}
type Guide = keyof typeof guides
const guideKeys = Object.keys(guides) as Guide[]
const vehicleIcons = { car: CarFront, speedboat: Ship, kayak: Kayak }
const vehicleKinds = Object.keys(vehicleIcons) as VehicleKind[]
const pickups = Object.values(vehiclePins)

const directions = [
  ["w", "Forward", "Climb up", ChevronUp],
  ["a", "Left", "Left", ChevronLeft],
  ["s", "Back", "Climb down", ChevronDown],
  ["d", "Right", "Right", ChevronRight],
] as const

function climbPrompt(me?: Player) {
  if (!me || me.car || me.ride || me.ridingLift || me.dive) return ""
  if (me.climbing) return "Drop"
  const height = afloat(me.x, me.z, elevation(me.x, me.z) + me.lift + me.jump)
  const target = climbTarget(me.x, me.z, height, me.yaw, !!me.jump)
  if (!target) return ""
  if (target.hang) return "Hang"
  return me.jump ? "Grab" : "Climb"
}

function WorldClock({ minute }: { minute: number }) {
  const phase = minute < 300 || minute >= 1140 ? "night" : minute < 420 ? "dawn" : minute < 1020 ? "day" : "dusk"
  const Icon = { night: MoonStar, dawn: Sunrise, day: Sun, dusk: Sunset }[phase]
  const label = clockLabel(minute)
  const hours = String(Math.floor(minute / 60)).padStart(2, "0")
  const minutes = String(minute % 60).padStart(2, "0")
  return (
    <time className="world-clock" data-phase={phase} dateTime={hours + ":" + minutes} aria-label={"World time " + label}>
      <Icon aria-hidden="true" />
      {label}
    </time>
  )
}

type Props = {
  room: WorldConnection
  account?: string
  loading: boolean
  onStage: (stage?: LoadingStage) => void
  onError: (message: string) => void
}

export default function Game({ room, account, loading, onStage, onError }: Props) {
  const [stamps, setStamps] = useState(() => {
    try {
      return account ? Number(readPlayerSetting(account, "stamps")) & fullPage : 0
    } catch {
      return 0
    }
  })
  const [earned, setEarned] = useState("")
  const canvas = useRef<HTMLCanvasElement>(null)
  const labels = useRef<HTMLDivElement>(null)
  const sightings = useRef<BeaconView[]>([])
  const map = useRef<HTMLCanvasElement>(null)
  const controls = useRef<ReturnType<typeof bindGame> | null>(null)
  const voice = useRef<ReturnType<typeof connectVoice> | null>(null)
  const audio = useRef<GameAudio | null>(null)
  const [mix, setMix] = useState(() => readMix(account ?? "guest"))
  const levels = useRef(mix)
  const [soundMenu, setSoundMenu] = useState(false)
  function changeMix(next: Mix) {
    levels.current = next
    audio.current?.configure(next)
    saveMix(account ?? "guest", next)
    setMix(next)
  }
  const [mic, setMic] = useState<MicState>("muted")
  const toggleMic = useCallback(() => void voice.current?.toggle(), [])
  const writeChat = useCallback(() => controls.current?.writeChat(), [])
  const closeChat = useCallback(() => controls.current?.finishChat(), [])
  const [roster, setRoster] = useState<Roster>(() => new Map())
  const [minute, setMinute] = useState(() => minuteOfDay(room.state?.dayTick ?? 0))
  const [address, setAddress] = useState<Address>()
  const [lit, setLit] = useState(false)
  const [near, setNear] = useState(false)
  const [climb, setClimb] = useState("")
  const [nearbySeats, setNearbySeats] = useState(0)
  const [nearbyKind, setNearbyKind] = useState<VehicleKind>("car")
  const nearbyCapacity = vehicleSeats({ kind: nearbyKind }).length
  const full = nearbySeats === nearbyCapacity
  const [use, setUse] = useState<ReturnType<typeof prompt>>()
  const riding = use?.key === "ride" && use.aboard
  const [scope, setScope] = useState(false)
  const [sniperZoom, setSniperZoom] = useState(0)
  const [power, setPower] = useState<RuneBuff | "">("")
  const [stunned, setStunned] = useState(false)
  const [canDive, setCanDive] = useState(false)
  const [diveDepth, setDiveDepth] = useState(0)
  const [floor, setFloor] = useState(0)
  const [dashboard, setDashboard] = useState<{
    kind: VehicleKind
    speed: number
    braking: boolean
    exiting: boolean
    submerged: boolean
    driver: boolean
    count: number
    dropOff: boolean
  }>()
  const VehicleIcon = vehicleIcons[dashboard?.kind ?? nearbyKind]
  const [notice, setNotice] = useState("")
  const [overlay, setOverlay] = useState<GameOverlay | null>(null)
  const [wheel, setWheel] = useState<WheelState>()
  const [chat, setChat] = useState<ChatMode>(null)
  const [character, setCharacter] = useState<Character>(defaultCharacter)
  const [skinsByCharacter, setSkinsByCharacter] = useState(() => preferredSkins(account))
  const skin = skinsByCharacter[character]
  const appearance = skin === defaultSkin ? character : `${skin} ${character}`
  const expanded = overlay === "map"
  const [guide, setGuide] = useState<Guide | null>(null)
  const [mallFloor, setMallFloor] = useState(1)
  const chart = guide && guides[guide]
  const city = chart?.city
  const [destination, setDestination] = useState("")
  function showGuide(key: Guide) {
    if (key === "moa") {
      const me = room.state.players.get(room.sessionId)
      const y = me ? elevation(me.x, me.z) + me.lift : 0
      const here = me && mallAddress(me.x, me.z, y)
      setMallFloor(here ? mallLevel(y) : (mallDestinations.get(destination)?.floor ?? 1))
    }
    setGuide(key)
  }
  function pin(name: string) {
    const target = mallDestinations.get(name)
    if (guide === "moa" && target) setMallFloor(target.floor)
    if (name && name !== destination) audio.current?.play("ui.pin", 0.4)
    setDestination(name)
  }
  const landmarks = chart?.sites ?? islandDestinations
  const selectedElsewhere =
    destination &&
    !pickups.includes(destination) &&
    (chart || !bossKinds.some((kind) => bossSpecs[kind].name === destination)) &&
    !landmarks.some((p) => p.name === destination) &&
    !(chart?.doors ?? mountainStops).some((p) => p.name === destination)
  const [drawing, setDrawing] = useState(false)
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
    const lifetime = new AbortController()
    const { signal } = lifetime
    let world: WorldScene | undefined
    let members: Roster = new Map()
    let showRunning = false
    function update() {
      const state = room.state
      if (!state?.players) return
      setMinute(minuteOfDay(state.dayTick))
      const me = state.players.get(room.sessionId)
      if (me) {
        setCharacter(me.character)
        const { character, skin = defaultSkin } = me
        setSkinsByCharacter((saved) => saved[character] === skin ? saved : { ...saved, [character]: skin })
        setStunned(me.stunned)
        setPower(activeSuper(me))
      }
      members = readRoster(state.players, members)
      setRoster(members)
      setLit(state.fireLit)
      const car = me?.car ? state.cars.get(me.car) : undefined
      setDashboard(
        car
          ? {
              kind: car.kind,
              speed: Math.round(car.speed * 3.6),
              braking: car.braking,
              exiting: car.driver === room.sessionId ? car.exiting : !!me?.leavingCar,
              submerged: car.submerged,
              driver: car.driver === room.sessionId,
              count: seatCount(car),
              dropOff: vehicleSeats(car).some(({ key }) => state.players.get(car[key])?.leavingCar),
            }
          : undefined,
      )
      setFloor(me?.ridingLift || me?.liftCall ? 1 + Math.round((79 * state.liftHeight) / lift.rise) : 0)
      setNear(!!me && !car && nearFire(me))
      const level = me ? elevation(me.x, me.z) + me.lift : 0
      setCanDive(!!me && !car && !me.ride && !me.ridingLift && !me.climbing && swimming(me.x, me.z, level + me.jump))
      setDiveDepth(Math.round((me?.dive ?? 0) * 10) / 10)
      const address = me && worldAddress(me.x, me.z, level, me.lift, me.dive)
      setAddress(address)
      if (me && world) audio.current?.update(me, address, level, world.view().yaw)
      if (car) setDestination((previous) => (pickups.includes(previous) ? "" : previous))
      const target = me ? prompt(me, state) : undefined
      if (world?.scoped() && (!target || (target.key === "parade" && showRunning && !state.paradeTime))) {
        world.scope(false)
        setScope(false)
      }
      showRunning = !!state.paradeTime
      setUse(target)
      const nearby = me ? boardingCar(state.cars.values(), me, !target) : undefined
      const seats = nearby ? seatCount(nearby) : 0
      const full = nearby && seats === vehicleSeats(nearby).length
      const wall = !target && (!nearby || full) ? climbPrompt(me) : ""
      setNearbySeats(wall ? 0 : seats)
      setNearbyKind(wall || !nearby ? "car" : nearby.kind)
      let action = ""
      if (nearby) {
        const kind = nearby.kind
        if (full) action = kind[0].toUpperCase() + kind.slice(1) + " full"
        else if (kind === "car") action = seats ? "Ride" : "Drive"
        else action = (seats ? "Ride " : kind === "kayak" ? "Paddle " : "Drive ") + kind
      }
      setClimb(wall || action)
    }
    const sync = () => setFullscreen(!!document.fullscreenElement)
    document.addEventListener("fullscreenchange", sync)
    update()
    room.onStateChange(update)
    const removeNotice = room.onMessage("notice", (message: string) => setNotice(message))
    voice.current = connectVoice(room, setMic)
    async function progress(stage: LoadingStage) {
      onStage(stage)
      // Yield through paint so the label changes before the next CPU-heavy builder.
      await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))
      signal.throwIfAborted()
    }
    async function start() {
      world = await mountScene(
        canvas.current!,
        room,
        () => createMap(map.current!, room, sightings),
        labels.current!,
        { signal, progress, audio },
        sightings,
      )
      if (signal.aborted) return
      controls.current = bindGame(
        canvas.current!,
        room,
        world,
        (page) => {
          if (page !== "map") setGuide(null)
          audio.current?.play(page ? "ui.open" : "ui.close", 0.31)
          setSoundMenu(false)
          setOverlay(page)
        },
        setDrawing,
        setScope,
        setChat,
        (state) => {
          if (state && state.selected !== state.equipped) audio.current?.play("ui.tick", 0.26)
          setWheel(state)
        },
        setSniperZoom,
        toggleMic,
      )
      onStage()
      // Audio downloads and decoder startup must never gate the first frame.
      void import("../audio/index.js").then(async ({ connectSound }) => {
        const sound = await connectSound(room, levels.current, signal)
        if (signal.aborted) return sound?.dispose()
        audio.current = sound
        sound?.configure(levels.current)
        update()
      }).catch(() => {})
    }
    void start().catch((error) => {
      if (signal.aborted) return
      lifetime.abort()
      console.error(error)
      onError("The 3D scene couldn't start. Check WebGL support and reload.")
      void room.leave()
    })
    return () => {
      document.removeEventListener("fullscreenchange", sync)
      room.onStateChange.remove(update)
      removeNotice()
      audio.current?.dispose()
      audio.current = null
      voice.current?.dispose()
      voice.current = null
      controls.current?.dispose()
      controls.current = null
      lifetime.abort()
    }
  }, [room, onStage, onError, toggleMic])
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setNotice("Fullscreen is unavailable in this browser.")
    }
  }
  async function leave() {
    voice.current?.dispose()
    voice.current = null
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {})
    await room.leave()
  }
  function chooseCharacter(character: Character, skin: Skin) {
    room.send("character", { character, skin })
    if (account) rememberCharacter(account, character, skin)
    controls.current?.menu(false)
  }

  const speaking = roster.get(room.sessionId)?.voice === "speaking"
  return (
    <section className={overlay ? "game paused" : chat ? "game chat-active" : "game"} aria-label={WORLD_NAME} inert={loading}>
      <canvas ref={canvas} className="world-view" tabIndex={-1} aria-label="Shared 3D world" />
      <div className="player-names" ref={labels} />
      <Chat room={room} mode={chat} write={writeChat} close={closeChat} mic={mic} speaking={speaking} toggleMic={toggleMic} />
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
            {roster.size} online
          </span>
          {expanded && (
            <>
              {guide && (
                <button
                  type="button"
                  className="map-switch"
                  aria-label="Whole island"
                  onClick={() => setGuide(null)}
                >
                  <MapIcon />
                  <b>Whole island</b>
                  <small>Island</small>
                </button>
              )}
              {guideKeys.map(
                (key) =>
                  key !== guide && (
                    <button
                      type="button"
                      key={key}
                      className="map-switch"
                      aria-label={guides[key].city + " guide"}
                      onClick={() => showGuide(key)}
                    >
                      <b>{guides[key].city} guide</b>
                      <small>{key === "manila" ? "Manila" : guides[key].city}</small>
                    </button>
                  ),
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
            data-mall-floor={mallFloor}
            data-destination={destination}
            data-stamps={stamps}
            onClick={
              expanded
                ? (event) => {
                    const box = event.currentTarget.getBoundingClientRect()
                    const pick = chart?.pick ?? pickIsland
                    const name = pick(
                      (event.clientX - box.left) / box.width,
                      (event.clientY - box.top) / box.height,
                      mallFloor,
                    )
                    if (name) pin(name)
                  }
                : undefined
            }
            aria-label={
              chart?.label ??
              (expanded ? "Whole island, players and landmarks" : "Nearby streets, players and landmarks")
            }
          />
          {!expanded && <WorldClock minute={minute} />}
          {!expanded && (
            <div className="map-key character-key" aria-label={"Character " + appearance} title={appearance}>
              <kbd>K</kbd> {character}
            </div>
          )}
          {!expanded && (
            <div className="map-key">
              <kbd>M</kbd> Map
            </div>
          )}
          {guide === "moa" && (
            <div className="mall-floors" role="group" aria-label="Mall floor">
              {floorNames.map((label, i) => (
                <button
                  type="button"
                  key={label}
                  title={floorTitles[i]}
                  aria-pressed={mallFloor === i}
                  data-pin={mallDestinations.get(destination)?.floor === i || undefined}
                  onClick={() => setMallFloor(i)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {guide !== "bgc" && guide !== "manila" && guide !== "moa" && (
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
              onChange={(event) => pin(event.target.value)}
            >
              <option value="">Pin a destination or tap the map</option>
              {!dashboard && vehicleKinds.map((kind) => (
                <option key={kind} value={vehiclePins[kind]}>Find the nearest {kind}</option>
              ))}
              {guide === "moa" ? (
                mallIndex.map((section) => (
                  <optgroup key={section.label} label={section.label}>
                    {section.stops.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </optgroup>
                ))
              ) : (
                <>
                  <optgroup label={guide === "palawan" ? "Piers, islands and lagoons" : "Landmarks and roads"}>
                    {landmarks.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </optgroup>
                  {!guide && <BossOptions room={room} />}
                  {chart ? (
                    <optgroup label={guide === "palawan" ? "Underwater caves" : guide === "manila" ? "Open doors" : "Open shops"}>
                      {chart.doors.map((p) => (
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
                </>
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
        {canDive && !expanded && (
          <div className="swim-readout">
            {diveDepth > 0 && <b aria-label="Dive depth">{diveDepth.toFixed(1)} m</b>}
            <span>
              {diveDepth > 0 ? (
                <><kbd>C</kbd> Hold depth · <kbd>Space</kbd> Rise</>
              ) : (
                <><kbd>Z</kbd> Dive · <kbd>Shift</kbd> Swim fast</>
              )}
            </span>
          </div>
        )}
      </aside>
      {sniperZoom > 0 && (
        <SniperScope zoom={sniperZoom} onZoom={(level) => controls.current?.setMagnification(level)} />
      )}
      <BattleHud
        room={room}
        roster={roster}
        controls={controls}
        sightings={sightings}
        overlay={overlay}
        drawing={drawing}
        scope={scope}
        scopedRifle={sniperZoom > 0}
        power={power}
      />
      <BossHud room={room} />
      {overlay === "weapons" && wheel && <WeaponWheel controls={controls} state={wheel} power={power} />}
      {overlay === "runes" && (
        <RuneDialog
          room={room}
          onSelect={() => audio.current?.play("rune.choose", 0.39)}
          onClose={() => controls.current?.menu(false)}
        />
      )}
      {!overlay && !stunned && (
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
              <div className="occupancy">
                {dashboard.driver ? "Driver" : "Passenger"} · {dashboard.count}/{vehicleSeats(dashboard).length}
              </div>
              <div className="speed">
                <b>{dashboard.speed < 0 ? "R" : dashboard.speed > 0 ? "D" : "N"}</b>
                <strong>{Math.abs(dashboard.speed)}</strong> km/h
              </div>
              <progress
                value={Math.abs(dashboard.speed)}
                max={Math.round((dashboard.kind === "car" ? topSpeed : vessels[dashboard.kind].speed) * 3.6)}
              />
              {dashboard.driver && (
                <span className="pedals">
                  <kbd>W</kbd> {dashboard.kind === "kayak" ? "Paddle" : "Gas"} <kbd>S</kbd> Reverse{" "}
                  <kbd data-on={dashboard.braking}>B</kbd> {dashboard.kind === "car" ? "Brake" : "Stop"}
                </span>
              )}
              {dashboard.driver && dashboard.dropOff && (
                <div className="drop-off">Passenger needs a stop</div>
              )}
            </div>
          )}
          {!!floor && (
            <div className="floor" aria-label="Elevator floor">
              <ArrowUpDown size={16} /> Meridian One <b>{String(floor).padStart(2, "0")}</b>
              <progress value={floor} max={80} />
            </div>
          )}
        </>
      )}
      {/* Keep the movement pad mounted through a stun so a held finger
          still delivers its release and can resume moving on recovery.
          The same finger can keep moving while the other picks a weapon. */}
      {(!overlay || overlay === "weapons") && (
        <div
          className="pad"
          data-stunned={stunned || undefined}
          hidden={riding || (dashboard && !dashboard.driver)}
        >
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
          {!dashboard && climb !== "Drop" && !riding && !floor && !scope && (
            <button
              className="touch-sprint"
              aria-label="Sprint forward"
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId)
                controls.current?.walk("run", true)
              }}
              onLostPointerCapture={() => controls.current?.walk("run", false)}
            >
              <ChevronsUp />
              Sprint
            </button>
          )}
          {!overlay && !stunned && (
            <button
              className="touch-runes"
              aria-label="Runes"
              aria-haspopup="dialog"
              onPointerDown={() => controls.current?.menu(true, "runes")}
            >
              <Gem />
              Runes
            </button>
          )}
        </div>
      )}
      {!overlay && !stunned && (
        <>
          {dashboard
            ? dashboard.driver && (
                <button
                  className="touch-jump"
                  tabIndex={-1}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId)
                    controls.current?.walk("b", true)
                  }}
                  onLostPointerCapture={() => controls.current?.walk("b", false)}
                >
                  {dashboard.kind === "car" ? "Brake" : "Stop"}
                </button>
              )
            : climb !== "Drop" &&
              !riding &&
              !floor &&
              !scope && (
                <button
                  className="touch-jump"
                  tabIndex={-1}
                  onPointerDown={(event) => {
                    if (!canDive) return controls.current?.jump()
                    event.currentTarget.setPointerCapture(event.pointerId)
                    controls.current?.walk("dive", true)
                  }}
                  onLostPointerCapture={() => controls.current?.walk("dive", false)}
                >
                  {canDive ? (
                    <>
                      <ChevronDown /> Dive
                    </>
                  ) : (
                    <>
                      <ChevronUp /> Jump
                    </>
                  )}
                </button>
              )}
          {dashboard ? (
            <button className="action" tabIndex={-1} onPointerDown={() => controls.current?.climb()}>
              <VehicleIcon />
              {dashboard.submerged
                ? "Engine flooded · Swim out"
                : dashboard.exiting
                  ? dashboard.driver
                    ? "Stopping to exit"
                    : "Exit queued · Cancel"
                  : dashboard.driver || !dashboard.speed
                    ? "Exit " + dashboard.kind
                    : "Exit at next stop"}{" "}
              <kbd>F</kbd>
            </button>
          ) : (
            climb &&
            !scope && (
              <button
                className={use || near ? "action second-action" : "action"}
                aria-label={climb}
                disabled={full}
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
                {climb === "Drive" || nearbySeats || nearbyKind !== "car" ? (
                  <VehicleIcon />
                ) : climb === "Drop" || climb === "Hang" ? (
                  <ChevronsDown />
                ) : (
                  <ChevronsUp />
                )}{" "}
                {climb}
                {nearbySeats > 0 && ` · ${nearbySeats}/${nearbyCapacity}`}
                {!full && <kbd>F</kbd>}
              </button>
            )
          )}
          {(use || scope) && (
            <button className="action" tabIndex={-1} onPointerDown={() => controls.current?.use()}>
              {use?.key === "lift" ? <ArrowUpDown /> : <CirclePlay />}
              {scope ? (use?.key === "parade" ? "Leave drone show" : "Leave telescope") : use?.label}{" "}
              <kbd>G</kbd>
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
              {lit ? "Put out fire" : "Light fire"} <kbd>G</kbd>
            </button>
          )}
        </>
      )}
      <CharacterMenu
        open={overlay === "characters"}
        active={character}
        skinsByCharacter={skinsByCharacter}
        onChoose={chooseCharacter}
        onClose={() => controls.current?.menu(false)}
      />
      {overlay === "menu" && soundMenu && (
        <SoundMenu mix={mix} change={changeMix} back={() => setSoundMenu(false)} />
      )}
      {overlay === "menu" && !soundMenu && (
        <div className="veil">
          <div role="dialog" aria-modal="true" aria-label="Game menu" className="pause-menu">
            <header>
              <img src="/assets/ui/crest.svg" alt="" />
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
              <button onClick={() => controls.current?.menu(true, "runes")} aria-keyshortcuts="E">
                <Gem />
                Runes
              </button>
              <Microphone mic={mic} speaking={speaking} toggleMic={toggleMic} menu />
              <button onClick={() => setSoundMenu(true)}>
                {mix.muted ? <VolumeX /> : <Volume2 />}
                Game audio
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
              <div>
                {[...roster].map(([id, member], i) => (
                  <Fragment key={id}>
                    {i > 0 && " · "}
                    <bdi>{member.name}<VoiceIcon status={member.voice} /></bdi>
                  </Fragment>
                ))}
              </div>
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
