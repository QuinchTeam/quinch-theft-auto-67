import { Engine } from "@babylonjs/core/Engines/engine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera.js"
import { Vector3, Vector4 } from "@babylonjs/core/Maths/math.vector.js"
import { Color4 } from "@babylonjs/core/Maths/math.color.js"
import { CAMP_HEIGHT, elevation, smooth } from "../../shared/terrain.js"
import { upperSupport } from "../../shared/passages.js"
import { SPAWN } from "../../shared/world.js"
import { orbitRadius } from "../../shared/preferences.js"
import { bodyLength, bodyWidth, vehicleSeats, vessels } from "../../shared/driving.js"
import { ridePose } from "../../shared/by-the-bay/rides.js"
import { ferries } from "../../shared/palawan/ports.js"
import { createByTheBay } from "./world/districts/by-the-bay/district.js"
import type { WorldConnection } from "./network/room.js"
import type { GameAudio } from "./audio/index.js"
import type { LoadingStage } from "./ui/WorldLoading.js"
import { playerNames } from "./ui/player-names.js"
import { beacons } from "./world/props/beacons.js"
import type { BeaconView } from "../../shared/battle.js"
import { floatBeta, orbitFrame, INITIAL_ALPHA, INITIAL_BETA, sightFov, viewAngles, walkDirection } from "./camera/orbit.js"
import { ranged, type Effect } from "../../shared/actions.js"
import type { BossEffect } from "../../shared/bosses.js"
import { createBosses } from "./bosses/index.js"
import { createEffects } from "./effects/combat.js"
import { effectInRange, travelerInRange } from "./effects/visibility.js"
import { weather } from "./effects/mountain-weather.js"
import { createRapids } from "./world/water/cascades.js"
import { landmarks } from "./world/landmarks.js"
import { createCamp } from "./world/props/camp.js"
import { canopyShade } from "./world/terrain/masks.js"
import { localLights } from "./world/terrain/lamps.js"
import { createHorizon } from "./world/atmosphere/horizon.js"
import { Meteor } from "./world/atmosphere/sky-effects.js"
import { createLand } from "./world/terrain/ground.js"
import { painted } from "./rendering/materials/painted.js"
import { characterInk } from "./rendering/character-ink.js"
import { daylight } from "./rendering/daylight.js"
import { flashHit } from "./rendering/hit-flash.js"
import { softwareRenderer } from "./rendering/lod.js"
import { createOcean } from "./world/water/ocean.js"
import { createFootball } from "./world/moa/football.js"
import { createTraveler } from "./characters/traveler.js"
import { fishing } from "./animation/fishing.js"
import { treeMaterial } from "./world/vegetation/trees/material.js"
import { treeBlocksCamera } from "./world/vegetation/trees/species.js"
import { growTrees } from "./world/vegetation/trees/forest.js"
import surveyWorkerUrl from "./world/terrain/survey.worker.ts?worker&url"
import { createTerrainGrid, prepareTerrain, terrainResolution } from "./world/terrain/grid.js"
import { createMeadow } from "./world/vegetation/grass/meadow.js"
import { createGroundCover } from "./world/vegetation/grass/cover.js"
import { architecture } from "./rendering/materials/architecture.js"
import { storefronts, signColumns, signRows } from "./world/props/signs/atlas.js"
import { citySigns } from "./world/props/signs/bgc.js"
import { createDestinations } from "./world/buildings/landmarks/destinations.js"
import { climbViewYaw } from "./camera/collision.js"
import { createVillage } from "./world/districts/pantalan/district.js"
import { streamRegion } from "./world/districts/region.js"
import { provinceSites } from "./world/districts/province/district.js"
import { palawanSites, islandResidents } from "./world/districts/palawan/district.js"
import { fishmongers, stationSites } from "./world/districts/stations.js"
import { createBaguio } from "./world/districts/baguio/district.js"
import { reflectLake } from "./world/districts/baguio/reflection.js"
import { createBreakers } from "./world/districts/baguio/breakers.js"
import { createSmokey } from "./world/districts/smokey-mountain/district.js"
import { createBGC } from "./world/districts/bgc/district.js"
import { createWaterfront } from "./world/districts/waterfront/district.js"
import { visitors } from "./world/districts/waterfront/people.js"
import { mallVisitors } from "./world/districts/moa/visitors.js"
import { streamEstates } from "./world/districts/bgc/estates.js"
import { createManila } from "./world/districts/metro/district.js"
import cityWorkerUrl from "./world/districts/city.worker.ts?worker&url"
import { prepareCities } from "./world/districts/city-stream.js"
import { createBayCity } from "./world/moa/district.js"
import { catBillboard } from "./world/districts/bgc/cat.js"
import { createCars } from "./vehicles/cars.js"
import { createLift } from "./world/buildings/bgc/elevator.js"
import { createPortal } from "./world/districts/bgc/portal.js"
import { createExhibits } from "./world/buildings/bgc/exhibits.js"
import { cityShows } from "./world/districts/bgc/plazas.js"
import { skyParade } from "./world/districts/bgc/parade.js"
import { crowdMaterial, footTraffic } from "./world/districts/people.js"
import { promenaders } from "./world/districts/bgc/people.js"
import { commuters } from "./world/districts/metro/people.js"
import { lift as skyLift, skyStage, telescope } from "../../shared/bgc/blocks.js"
import { summitScope } from "../../shared/smokey/route.js"
import { createHarbor } from "./world/infrastructure/harbor.js"
import { createCurbs } from "./world/infrastructure/curbs.js"
import { surfaceHeight } from "./world/water/waves.js"
import { afloat } from "../../shared/baguio/water.js"

// WebGL fixes multisampling at context creation. Check a tiny disposable
// canvas first so CPU renderers only shade each overlapping leaf once.
function useAntialiasing() {
  const probe = document.createElement("canvas")
  probe.width = probe.height = 1
  const gl = probe.getContext("webgl2") ?? probe.getContext("webgl")
  if (!gl) return true
  const info = gl.getExtension("WEBGL_debug_renderer_info")
  const renderer = gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
  gl.getExtension("WEBGL_lose_context")?.loseContext()
  return !softwareRenderer.test(renderer)
}

export type WorldScene = Awaited<ReturnType<typeof mountScene>>

export async function mountScene(
  canvas: HTMLCanvasElement,
  room: WorldConnection,
  makeMap: () => (heading: number, time: number) => void,
  labels: HTMLDivElement,
  { signal, progress, audio, cameraRadius, onCameraRadius }: {
    signal: AbortSignal
    progress: (stage: LoadingStage) => Promise<void>
    audio?: { current: GameAudio | null }
    cameraRadius?: number
    onCameraRadius?: (radius: number) => void
  },
  sightings?: { current: BeaconView[] },
) {
  const survey = prepareTerrain(signal, surveyWorkerUrl)
  await progress("map")
  const drawMap = makeMap()
  await progress("terrain")
  const engine = new Engine(canvas, useAntialiasing())
  let disconnect: (() => void) | undefined
  // A room can close between any two stages, before a playable scene exists.
  signal.addEventListener("abort", () => {
    disconnect?.()
    engine.dispose()
  }, { once: true })
  const scene = new Scene(engine)
  const light = daylight(scene)
  // Canceling pointerdown suppresses the mousedown used for attacks before pointer lock.
  scene.preventDefaultOnPointerDown = false
  // The input bindings own aiming and attacks. The world never picks a mesh
  // under the cursor, even while the orbit camera listens for wheel input.
  scene.skipPointerMovePicking = true
  scene.skipPointerDownPicking = true
  scene.skipPointerUpPicking = true
  scene.clearColor = new Color4(0.57, 0.79, 0.92, 1)
  let footRadius = cameraRadius !== undefined && cameraRadius >= orbitRadius.min && cameraRadius <= orbitRadius.max
    ? cameraRadius : orbitRadius.default
  const camera = new ArcRotateCamera(
    "follow",
    INITIAL_ALPHA,
    INITIAL_BETA,
    footRadius,
    new Vector3(SPAWN.x, CAMP_HEIGHT + 2.25, SPAWN.z),
    scene,
  )
  camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput")
  camera.inputs.removeByType("ArcRotateCameraPointersInput")
  camera.panningSensibility = 0
  camera.minZ = 0.32
  // Stop one degree short of each pole so the horizon never flips.
  camera.lowerBetaLimit = Math.PI / 180
  camera.upperBetaLimit = Math.PI - Math.PI / 180
  camera.lowerRadiusLimit = orbitRadius.min
  camera.upperRadiusLimit = orbitRadius.max
  camera.inertia = 0.3
  camera.wheelDeltaPercentage = 0.09

  // Keep the same physical island when the browser has to run WebGL on the CPU.
  const software = softwareRenderer.test(engine.getGlInfo().renderer)
  // Browsers without a worker also sample each new tile on the render
  // thread. Keep the 20 m walking ring but cap its per-frame survey cost.
  const resolution = terrainResolution(software || !survey)
  const start = room.state?.players?.get(room.sessionId)
  const cities = prepareCities(signal, start, typeof Worker !== "undefined" && navigator.hardwareConcurrency >= 4
    ? () => new Worker(cityWorkerUrl, { type: "module" })
    : undefined)
  if (start) survey?.start(start.x, start.z, resolution)
  const land = createLand(scene, software)
  const waters = createOcean(scene, software)
  const ocean = waters.material
  if (!software) reflectLake(ocean)
  const meadow = createMeadow(scene, software)
  const cover = createGroundCover(scene, software)
  land.setTexture("grassShadeMap", cover.shade.texture)
  land.setVector3("grassArea", cover.shade.area)
  const stone = painted(scene, "stone")
  const character = painted(scene, "character")
  const localCharacter = painted(scene, "character", true)
  const ink = characterInk(scene)
  ink?.attach(camera)
  const sight = new Vector3()
  await progress("trees")
  const timber = treeMaterial(scene)
  const grove = growTrees(timber, software)
  await progress("streets")
  const housing = architecture(scene, signColumns, signRows)
  housing.setTexture("signMap", storefronts(scene))
  housing.setTexture("metroSigns", citySigns(scene))
  await progress("districts")
  const showVillage = createVillage(housing, software)
  const showCurbs = createCurbs(housing, software)
  const showSmokey = createSmokey(housing, software)
  const showFootball = createFootball(housing)
  const showBGC = createBGC(housing, software, cities)
  const showWaterfront = createWaterfront(housing, software)
  const showPark = createByTheBay(housing, software)
  const manila = createManila(scene, software, cities)
  const bayCity = createBayCity(scene, software)
  const showEstates = streamEstates(manila.material, software)
  const tabby = catBillboard(housing)
  const parade = skyParade(housing)
  const showCars = createCars(housing)
  const cabin = createLift(housing)
  const portal = createPortal(housing, software)
  const exhibits = createExhibits(housing)
  const cityArt = cityShows(housing)
  const crowd = crowdMaterial(scene)
  const promenade = footTraffic(crowd, housing, software, [
    ...promenaders(),
    ...commuters(),
    ...visitors(),
    ...mallVisitors(),
    ...islandResidents(),
    ...fishmongers,
  ])
  const tide = createHarbor(housing)
  const turnSails = createDestinations(housing, stone)
  const scenery = landmarks(stone, housing, software)
  const showRegions = streamRegion([...provinceSites, ...palawanSites, ...stationSites], housing, software, scenery.material)
  const showBaguio = createBaguio(housing, software, scenery.material)
  const breakers = createBreakers(waters.contacts)
  const rapids = createRapids(waters.contacts)
  const atmosphere = weather(scene, software)
  const effects = createEffects(character, waters.contacts.impact)
  const bosses = createBosses(scene, software)
  const { fire, glow } = createCamp(scene, stone)
  // Render the sky after opaque terrain so hidden clouds skip fragment shading.
  const sky = createHorizon(scene)
  const meteor = new Meteor()
  sky.setVector4("meteorHead", meteor.head)
  sky.setVector4("meteorTrail", meteor.trail)
  await progress("light")
  const { shade, shadows } = canopyShade(scene)
  const surfaces = [
    land,
    ocean,
    meadow.material,
    cover.material,
    scenery.material,
    stone,
    timber,
    housing,
    manila.material,
    bayCity.material,
    crowd,
  ]
  for (const material of surfaces) {
    material.setTexture("shadeMap", shade)
    material.setTexture("sunMap", shadows)
  }
  const illuminate = localLights(scene, [...surfaces, character, localCharacter])
  const materials = [
    sky,
    ocean,
    land,
    meadow.material,
    cover.material,
    scenery.material,
    stone,
    timber,
    housing,
    manila.material,
    bayCity.material,
    bayCity.glazing,
    character,
    localCharacter,
    glow,
    crowd,
  ]
  const avatars = new Map<string, ReturnType<typeof createTraveler>>()
  const lives = new Map<string, { deaths: number; teleports: number; hitsTaken: number }>()
  const onRide = new Set<string>()
  function forgetTraveler(session: string) {
    avatars.get(session)?.root.dispose()
    avatars.delete(session)
    lives.delete(session)
    onRide.delete(session)
  }
  const showBeacons = beacons(housing)
  const carFootprint = new Vector4()
  const receivers = [land, meadow.material, cover.material, scenery.material, housing, manila.material, bayCity.material]
  const drawNames = playerNames(labels, room, camera)
  let localDraw: number | null | undefined
  let backdrop = false
  let paused = false
  let sniperZoom = 0
  let submitted = false
  let nextPaint = 0
  await progress("view")
  const terrain = createTerrainGrid(land, ocean, resolution, survey?.finish())
  const removeEffect = room.onMessage("effect", (event: Effect) => {
    const me = room.state?.players.get(room.sessionId)
    if (!scope && me && !effectInRange(me, event)) return
    const actor = avatars.get("owner" in event ? event.owner : event.id)
    effects.play(event, actor)
  })
  const removeBossEffect = room.onMessage("boss", (event: BossEffect) => bosses.play(event))
  let stanceDrop = 0
  let diveDepth = 0
  let reach = 1
  let lastLook = 0,
    scope = false,
    watching = false,
    feed = 0
  let liftRise = room.state?.liftHeight ?? 0
  let mode: "foot" | "car" | "cab" | "scope" | "ride" = "foot"
  let parkTime = room.state?.parkTime ?? 0
  let seaTime = room.state?.seaTime ?? 0
  let rideYaw = 0
  let stored = { radius: camera.radius, beta: camera.beta, alpha: camera.alpha }
  let wallYaw: number | undefined
  let passengerYaw: number | undefined
  let wallTurn = 0
  let castElapsed = -1, castBeta = 0, shoulder = 0
  camera.onAfterCheckInputsObservable.add(() => {
    const player = avatars.get(room.sessionId)?.root.position
    if (!player) return
    const me = room.state.players.get(room.sessionId)
    const driving = me?.car ? room.state.cars.get(me.car) : undefined
    const passenger = driving && driving.driver !== room.sessionId
    const onMountain = scope && (me?.x ?? player.x) < 700
    const ride = me?.ride && me.rideSeat >= 0 ? me.ride : undefined
    const next = ride ? "ride" : me?.ridingLift ? "cab" : driving ? "car" : scope ? "scope" : "foot"
    // Wheel inertia and touch pinches both settle here. A vehicle, ride or
    // telescope can temporarily move the eye without changing the saved orbit.
    if (mode === "foot" && !sniperZoom) {
      const radius = Math.round(camera.radius * 100) / 100
      if (radius !== footRadius) {
        footRadius = radius
        onCameraRadius?.(radius)
      }
    }
    if (mode !== next) {
      camera.inertialRadiusOffset = 0
      camera.minZ = next === "cab" || next === "ride" ? 0.08 : 0.32
      if (mode === "foot") stored = { radius: camera.radius, beta: camera.beta, alpha: camera.alpha }
      if (next === "ride") {
        rideYaw = avatars.get(room.sessionId)!.root.rotation.y
        // See the pendulum broadside. On horseback the camera follows the
        // outside rim below the canopy instead of looking through the roof.
        if (ride === "ship") {
          camera.alpha = Math.PI + 0.31
          camera.beta = 1.08
          camera.radius = 10.7
        } else if (ride === "carousel") {
          camera.alpha = INITIAL_ALPHA - rideYaw + 1.19
          camera.beta = 1.48
          camera.radius = 4.9
        } else if (ride === "flyers") {
          camera.alpha = INITIAL_ALPHA - rideYaw + 2.26
          camera.beta = 1.3
          camera.radius = 4.3
        } else {
          camera.alpha = INITIAL_ALPHA - rideYaw + (ride === "eye" ? 0.5 : 0)
          camera.beta = ride === "eye" ? 1.38 : 1.14
          camera.radius = ride === "eye" ? 7.5 : 6.8
        }
      } else if (next === "car") {
        camera.alpha = INITIAL_ALPHA - driving!.yaw + (passenger ? 0.63 : 0)
        camera.beta = driving?.kind === "kayak" ? 1.18 : 1.235
        camera.radius = driving?.kind === "kayak" ? 8.3 : driving?.kind === "speedboat" ? 10.4 : passenger ? 7.6 : 9.8
        lastLook = 0
      } else if (next === "cab" || next === "scope") {
        camera.alpha =
          next === "cab"
            ? Math.PI / 2
            : watching
              ? INITIAL_ALPHA
              : onMountain
                ? INITIAL_ALPHA - 0.489
                : Math.PI / 2 + 0.23
        camera.beta = watching ? Math.PI / 2 + 0.29 : next === "cab" || onMountain ? 1.32 : 1.39
        camera.radius = 6
      } else {
        camera.radius = stored.radius
        camera.beta = stored.beta
        if (mode === "scope") camera.alpha = stored.alpha
        if (mode === "cab") camera.alpha = INITIAL_ALPHA + (me?.lift ? 1.12 : 2.06)
      }
      reach = 1
      mode = next
    }
    showVillage(player.x, player.z, player.y)
    showBaguio(player.x, player.z, player.y)
    const activeTrees = grove(player.x, player.z, player.y)
    if (ride) {
      for (const site of activeTrees) site.tree.isVisible = true
      const yaw = avatars.get(room.sessionId)!.root.rotation.y
      const delta = rideYaw - yaw
      camera.alpha += Math.atan2(Math.sin(delta), Math.cos(delta))
      rideYaw = yaw
      camera.beta = Math.max(0.25, Math.min(player.y < 15 ? 1.64 : 2.31, camera.beta))
      camera.fov = ride === "eye" ? 0.92 : 1.02
      camera.target.set(player.x, player.y + (ride === "eye" || ride === "coaster" ? 1.42 : 1.03), player.z)
      return
    }
    if (mode === "cab" || mode === "scope") {
      for (const site of activeTrees) site.tree.isVisible = true
      // Pin the eye inside the glass car or just over the eyepiece. The
      // arc camera's orbit still controls the sightline and optical zoom.
      const cab = mode === "cab"
      camera.fov = cab
        ? 0.94
        : watching
          ? Math.max(0.681, 2 * Math.atan(0.403 / engine.getAspectRatio(camera)))
          : camera.radius * 0.057
      camera.beta = Math.max(0.34, Math.min(2.45, camera.beta))
      const radius = camera.radius * Math.sin(camera.beta)
      const eye = cab
        ? { x: player.x, y: skyLift.base + liftRise + 1.86, z: skyLift.z - 1 }
        : watching
          ? { x: skyStage.x, y: skyStage.y + 3, z: skyStage.z + 1 }
          : onMountain
            ? { x: summitScope.x + 0.58, y: summitScope.y + 2, z: summitScope.z + 1.11 }
            : { x: telescope.x, y: telescope.y + 3.5, z: telescope.z - 1.5 }
      camera.target.set(
        eye.x - radius * Math.cos(camera.alpha),
        eye.y - camera.radius * Math.cos(camera.beta),
        eye.z - radius * Math.sin(camera.alpha),
      )
      return
    }
    if (passenger) {
      // A passenger's chosen view follows each turn without snapping back.
      if (passengerYaw !== undefined) camera.alpha += passengerYaw - driving.yaw
      passengerYaw = driving.yaw
    } else passengerYaw = undefined
    if (driving && !passenger && Math.abs(driving.speed) > 0.6 && performance.now() - lastLook > 1000) {
      const delta = INITIAL_ALPHA - driving.yaw - camera.alpha
      const follow = 1 - Math.exp(-engine.getDeltaTime() / 155)
      camera.alpha += Math.atan2(Math.sin(delta), Math.cos(delta)) * follow
    }
    if (me?.climbing) {
      // Follow each corner by its change in angle, preserving the player's free look.
      const previous = wallYaw ?? INITIAL_ALPHA - camera.alpha
      const yaw = climbViewYaw(player.x, player.y + 1.45, player.z, me.yaw, previous)
      const delta = previous - yaw
      wallTurn += Math.atan2(Math.sin(delta), Math.cos(delta))
      const turn = wallTurn * (1 - Math.exp(-engine.getDeltaTime() / 95))
      camera.alpha += turn
      wallTurn -= turn
      wallYaw = yaw
    } else {
      wallYaw = undefined
      wallTurn = 0
    }
    const drop = me?.stance === "crawl" ? 0.83 : me?.stance === "crouch" ? 0.38 : 0
    stanceDrop += (drop - stanceDrop) * (1 - Math.exp(-engine.getDeltaTime() / 120))
    diveDepth += ((me?.dive ?? 0) - diveDepth) * (1 - Math.exp(-engine.getDeltaTime() / 90))
    if (diveDepth < 0.01) diveDepth = 0
    camera.fov = driving ? 0.89 + Math.abs(driving.speed) * 0.0018 : sightFov(sniperZoom)
    // Frame the landing once. Keep yaw unchanged for repeated casts and
    // hand control back immediately when the player looks around.
    const casting = me && fishing(me)
    const elapsed = engine.getDeltaTime()
    if (!casting) castElapsed = -1
    else if (castElapsed < 530) {
      if (castElapsed < 0) castBeta = camera.beta
      castElapsed = Math.max(0, castElapsed) + elapsed
      camera.beta = castBeta + (floatBeta(player, me, camera) - castBeta) * smooth(0, 530, castElapsed)
    }
    const offset = casting ? camera.radius * 0.18 * Math.min(1, engine.getAspectRatio(camera)) : 0
    shoulder += (offset - shoulder) * (1 - Math.exp(-elapsed / 140))
    if (shoulder < 0.001) shoulder = 0
    const frame = orbitFrame(player, camera, stanceDrop, reach, elapsed, diveDepth, shoulder)
    reach = frame.reach
    // A fourfold gain in far-wall depth precision on an open orbit.
    // Retain the short clip distance when the lens retracts at a wall.
    camera.minZ = reach < 0.999 || diveDepth > 0 ? 0.08 : 0.32
    const { target, boom, pivotY } = frame
    camera.target.set(target.x, target.y, target.z)
    // Hide only trees that cross the sightline between the player and the camera.
    for (const site of activeTrees) {
      site.tree.isVisible = !treeBlocksCamera(site, player.x, pivotY, player.z, boom.x, boom.y, boom.z)
    }
  })

  // Keep the pixel grid in the 3D scene. The HUD stays at native resolution.
  const maxWidth = software ? 600 : 1060
  const maxHeight = software ? 400 : 720
  const resize = () => {
    engine.setHardwareScalingLevel(
      Math.max(1, canvas.clientWidth / maxWidth, canvas.clientHeight / maxHeight),
    )
    engine.resize()
    ink?.resize(engine.getRenderWidth(), engine.getRenderHeight())
  }
  resize()
  window.addEventListener("resize", resize)

  disconnect = () => {
    removeEffect()
    removeBossEffect()
    bosses.dispose()
    labels.replaceChildren()
    window.removeEventListener("resize", resize)
    camera.detachControl()
  }

  function render() {
    const state = room.state
    if (!state?.players) return
    const now = performance.now() / 1000
    light.update(state.dayTick)
    scene.clearColor.set(light.haze.x, light.haze.y, light.haze.z, 1)
    const dt = Math.min(0.12, engine.getDeltaTime() / 1000)
    const blend = 1 - Math.exp(-engine.getDeltaTime() / 65)
    liftRise += (state.liftHeight - liftRise) * blend
    const elapsed = state.parkTime - parkTime
    parkTime = Math.abs(elapsed) > 0.45 ? state.parkTime : parkTime + elapsed * blend
    // The ride clock pauses outside the park. The sea keeps moving across districts.
    const seaStep = state.seaTime - seaTime
    seaTime = Math.abs(seaStep) > 0.45 ? state.seaTime : seaTime + seaStep * blend
    fire.isVisible = state.fireLit
    waters.contacts.begin(seaTime)
    const me = state.players.get(room.sessionId)
    if (!me) return
    const cars = showCars(me.x, me.z, state.cars, seaTime, blend)
    for (const [session, player] of state.players) {
      let avatar = avatars.get(session)
      const last = lives.get(session)
      const recalled = last?.deaths === player.deaths && last.teleports !== player.teleports
      // Map, voice and standings use room state. Only the animated 3D rig
      // leaves the scene beyond targeting range. Telescopes keep their view.
      if (session !== room.sessionId && !scope && !travelerInRange(me, player, !!avatar)) {
        if (avatar) {
          if (recalled) effects.beacon.flash(avatar.root.position, now, false)
          forgetTraveler(session)
        }
        continue
      }
      // Snap to the exact floor. Never sweep a running pose or camera across
      // the map, or play old arrival effects for someone joining the room.
      if (!avatar || last?.deaths !== player.deaths || recalled) {
        if (recalled && avatar) effects.beacon.flash(avatar.root.position, now, false)
        avatar?.root.dispose()
        lives.set(session, { deaths: player.deaths, teleports: player.teleports, hitsTaken: player.hitsTaken })
        if (session === room.sessionId) {
          reach = 1
          stanceDrop = 0
          diveDepth = player.dive
          wallYaw = undefined
          if (recalled) {
            const ferry = ferries.find(({ to }) => Math.hypot(player.x - to.x, player.z - to.z) < 0.5)
            if (ferry) {
              camera.alpha = INITIAL_ALPHA - ferry.heading
              camera.beta = ferry.heading ? 1.48 : INITIAL_BETA
            }
          }
        }
        const local = session === room.sessionId
        avatar = createTraveler(local ? localCharacter : character, local, player.character, player.skin)
        avatar.root.position.set(
          player.x,
          afloat(player.x, player.z, elevation(player.x, player.z) + player.lift + player.jump, player.dive),
          player.z,
        )
        avatar.root.rotation.y = player.yaw
        if (recalled) {
          avatar.arrive(now)
          effects.beacon.flash(avatar.root.position, now, true)
        }
        avatars.set(session, avatar)
      } else if (last.hitsTaken !== player.hitsTaken) {
        last.hitsTaken = player.hitsTaken
        flashHit(avatar.root, now, player.shieldHit)
      }
      const { root } = avatar
      effects.beacon.follow(root, player, now)
      effects.status(root, player, now)
      if (player.ride && player.rideSeat >= 0) {
        onRide.add(session)
        const pose = ridePose(player.ride, player.rideSeat, parkTime)
        root.position.set(pose.x, pose.y, pose.z)
        root.rotation.set(pose.pitch, pose.yaw, pose.roll)
        root.setEnabled(true)
        const grip =
          player.ride === "carousel"
            ? "reins"
            : player.ride === "ship" || player.ride === "flyers"
              ? "rail"
              : undefined
        avatar.sit(now, dt, player, 0, 0, grip)
        continue
      }
      if (onRide.delete(session)) {
        root.position.set(player.x, elevation(player.x, player.z) + player.lift, player.z)
        root.rotation.set(0, player.yaw, 0)
      }
      if (player.car) {
        const model = cars.get(player.car)
        const car = state.cars.get(player.car)
        const seat = car && vehicleSeats(car).find((s) => car[s.key] === session)
        if (!model?.occupied || !seat) {
          root.setEnabled(false)
          root.position.set(player.x, elevation(player.x, player.z) + player.lift, player.z)
          continue
        }
        root.setEnabled(true)
        root.position.copyFrom(model.root.position)
        root.rotation.copyFrom(model.root.rotation)
        const paddle = model.kind === "kayak" ? model.paddles.find((p) => p.seat.key === seat.key) : undefined
        if (paddle) paddle.mesh.isVisible = !fishing(player)
        const grip = model.kind === "kayak"
          ? paddle?.stroke
          : seat.key === "driver" ? car.steer * (model.kind === "speedboat" ? 0.38 : 1) : undefined
        const lift = model.kind === "car" ? 0 : vessels[model.kind].seatLift
        avatar.sit(now, dt, player, seat.x, seat.z, grip, lift)
        continue
      }
      const hidden = session === room.sessionId && (player.ridingLift || scope || sniperZoom > 0)
      root.setEnabled(!hidden)
      const dx = player.x - root.position.x
      const dz = player.z - root.position.z
      root.position.x += blend * dx
      root.position.z += blend * dz
      const speed = (Math.hypot(dx, dz) * blend) / Math.max(0.001, dt)
      const { x, z } = root.position
      if (player.ridingLift) {
        root.position.y = skyLift.base + liftRise
        root.rotation.y = player.yaw
        continue
      }
      let ground = player.lift ? elevation(player.x, player.z) + player.lift : elevation(x, z)
      // A remote player's interpolated feet trail the latest server position
      // on ramps and stairs. Match the nearby tread without changing floors.
      if (x < 0 && z > 500 && player.lift && !player.jump && !player.climbing) {
        const last = root.position.y
        const near = Math.abs(last - ground) < 1.8 ? last + (ground - last) * blend : ground
        const tread = upperSupport(x, z, near + 0.24)
        if (Math.abs(tread - near) < 0.64 && Math.abs(tread - ground) < 1.8) ground = tread
      }
      const water = surfaceHeight(x, z, ground, seaTime)
      const step = avatar.pose(
        now,
        dt,
        dx * blend,
        dz * blend,
        ground,
        water,
        player,
        session === room.sessionId ? localDraw : undefined,
      )
      if (avatar.focus > 0) effects.charge(avatar)
      if (avatar.contactEvent && last && !recalled && last.deaths === player.deaths) {
        audio?.current?.contact(session === room.sessionId, player, ground, water, avatar.contactEvent)
      }
      const wet = ground < water && player.dive < 0.4 && !player.climbing && (root.position.y <= water || !!step)
      if (step && !wet) effects.dust(avatar, step)
      waters.contacts.touch(session, x, z, water, wet, root.rotation.y, speed, !!step, avatar.swimContact)
    }
    for (const [session, avatar] of avatars) {
      const player = state.players.get(session)
      if (!player) forgetTraveler(session)
      else avatar.updateFloat(player, now, seaTime)
    }
    const traveler = avatars.get(room.sessionId)
    if (!traveler) return
    const hero = traveler.root.position
    const clear = me && ranged(me.weapon) && !me.climbing && !me.car && !me.ride && !me.ridingLift && !scope
    const radius = clear ? engine.getRenderHeight() * 0.25 * (1 - smooth(4.2, 6.18, camera.radius)) : 0
    sight.set(engine.getRenderWidth() / 2, engine.getRenderHeight() / 2, radius)
    localCharacter.setVector3("sight", sight)
    localCharacter.alpha = radius > 0 ? 0.99 : 1
    localCharacter.needDepthPrePass = radius > 0
    ink?.fade(radius > 0)
    for (const [id, car] of cars) {
      const stateCar = state.cars.get(id)
      if (stateCar) waters.contacts.vehicle(id, car, stateCar)
    }
    const driver = me?.car ? cars.get(me.car) : undefined
    if (driver) {
      hero.copyFrom(driver.root.position)
      const yaw = driver.root.rotation.y
      const hull = driver.kind !== "car" ? vessels[driver.kind] : undefined
      carFootprint.set(Math.sin(yaw), Math.cos(yaw), (hull?.width ?? bodyWidth) / 2, (hull?.length ?? bodyLength) / 2)
    } else carFootprint.set(0, 0, 0, 0)
    illuminate(hero, cars, light.cycle.z)
    for (const material of receivers) material.setVector4("carFootprint", carFootprint)
    if (sightings) {
      showBeacons(sightings.current, hero, now)
      effects.beacon.range(sightings.current, hero, me.health, me.maxHealth)
    }
    bosses.update(state, hero, now, dt, sniperZoom > 0)
    showSmokey(hero.x, hero.z, now, hero.y, state.drift)
    showFootball(hero.x, hero.z, state, blend)
    atmosphere(hero.x, hero.y, hero.z, now)
    showBGC(hero.x, hero.z, hero.y)
    showCurbs(hero.x, hero.z)
    showRegions(hero.x, hero.z, hero.y)
    showWaterfront(hero.x, hero.z, hero.y, seaTime)
    showPark(hero.x, hero.z, hero.y, parkTime)
    showEstates(hero.x, hero.z, hero.y)
    manila.update(hero.x, hero.z, hero.y, now)
    bayCity.update(hero.x, hero.z, hero.y)
    cabin(hero.x, hero.z, hero.y, liftRise, state.liftDoors)
    portal(hero.x, hero.y, hero.z, feed)
    exhibits(hero.x, hero.y, hero.z, now, state.installations)
    cityArt(hero.x, hero.y, hero.z, now, state.installations)
    parade(hero.x, hero.z, state.paradeTime, dt)
    promenade(hero.x, hero.y, hero.z, now)
    tabby(hero.x, hero.z, now, state.installations.get("cat") ?? 0)
    terrain(hero.x, hero.z)
    meadow.update(hero.x, hero.z, terrain.sample)
    cover.update(hero, terrain.sample, terrain.distant)
    scenery.update(hero.x, hero.z, terrain.sample)
    turnSails(now)
    tide(seaTime)
    effects.update(now)
    drawMap(me?.car ? me.yaw : scope ? view().yaw : traveler.heading, now)
    for (const material of materials) {
      material.setFloat("time", now)
      material.setFloat("fireLit", Number(state.fireLit))
      material.setVector3("hero", hero)
    }
    sky.setFloat("time", seaTime)
    if (light.cycle.z > 0) meteor.update(seaTime)
    land.setFloat("time", seaTime)
    scenery.material.setFloat("time", seaTime)
    breakers(hero.x, hero.y, hero.z, seaTime)
    rapids(hero.x, hero.y, hero.z, seaTime)
    waters.update(hero.x, hero.y, hero.z, seaTime, state.installations.get("fountain") ?? 0)
    scenery.material.setArray4("wakes", waters.contacts.wakes)
    // Keep map and simulation updates live. On a software renderer, leave
    // time for typing, scrolling and the animated character portraits.
    if (software) {
      // CPU compositing can block the browser *after* render() returns.
      // Give pending input a turn before submitting another expensive frame.
      if (submitted && engine.getDeltaTime() > 100) nextPaint = now + (backdrop ? 0.35 : 0.04)
      submitted = now >= nextPaint
      if (!submitted) return
    }
    // The map and live pose updates above keep their cadence while a modal
    // covers the 3D world. Leave GPU time for the live character previews.
    if (!software && backdrop && now < nextPaint) return
    scene.render()
    drawNames(avatars, cars, now)
    if (backdrop) nextPaint = software ? performance.now() / 1000 + 0.35 : now + 1 / 30 - 0.001
    return true
  }

  // The first room snapshot can arrive after the renderer starts. Keep the
  // loading screen and the server's spawn protection until we draw the player.
  await new Promise<void>((resolve, reject) => {
    let ready = false
    const cancel = () => reject(signal.reason)
    signal.addEventListener("abort", cancel, { once: true })
    engine.runRenderLoop(() => {
      if (ready) {
        render()
        return
      }
      try {
        // A driver can still be compiling shaders during the first render.
        if (!render() || !scene.getActiveIndices()) return
        camera.attachControl(false)
        room.send("ready")
        ready = true
        signal.removeEventListener("abort", cancel)
        resolve()
      } catch (error) {
        reject(error)
      }
    })
  })
  function view(sighting = false) {
    const angles = viewAngles(camera.alpha, camera.beta)
    const player = sighting && avatars.get(room.sessionId)?.root.position
    if (!player) return angles
    const { eye } = orbitFrame(player, camera, stanceDrop, reach, 0, diveDepth, shoulder)
    return { ...angles, eye }
  }

  return {
    switchFeed() {
      audio?.current?.play("exhibit.window", 0.53)
      feed = (feed + 1) % 3
    },
    scope(value: boolean, parade = false) {
      if (value && !scope) audio?.current?.play("exhibit.lens", 0.54)
      scope = value
      watching = value && parade
    },
    scoped: () => scope,
    sniper(zoom: number) {
      if (sniperZoom === zoom) return
      if (zoom) audio?.current?.play(sniperZoom ? "gun.zoom" : "gun.scope", 0.4)
      // The wheel adjusts the optic instead of changing the orbit radius.
      // A menu can interrupt the shot and still own the pointer on release.
      if (!sniperZoom) camera.detachControl()
      else if (!zoom && !paused) camera.attachControl(false)
      sniperZoom = zoom
    },
    draw(active: boolean) {
      // Start the local pose with the HUD. The server still times and validates the shot.
      localDraw = active ? performance.now() / 1000 : null
    },
    view,
    pause(mode: "chat" | "overlay" | "weapons" | null) {
      paused = mode !== null
      backdrop = mode === "overlay" || (software && mode === "chat")
      if (!backdrop) nextPaint = 0
      if (mode || sniperZoom) camera.detachControl()
      else camera.attachControl(false)
    },
    direction: (right: number, forward: number) => walkDirection(right, forward, camera.alpha),
    zoom(ratio: number) {
      if (sniperZoom) return
      camera.radius = Math.max(
        camera.lowerRadiusLimit!,
        Math.min(camera.upperRadiusLimit!, camera.radius * ratio),
      )
    },
    look(dx: number, dy: number) {
      if (dx || dy) {
        lastLook = performance.now()
        if (castElapsed >= 0) castElapsed = Infinity
      }
      const speed = scope ? camera.fov / 0.8 : 1 / (sniperZoom || 1)
      camera.alpha -= (dx * speed) / 300
      camera.beta = Math.max(
        Math.PI / 180,
        Math.min(Math.PI - Math.PI / 180, camera.beta - (dy * speed) / 360),
      )
    },
  }
}
