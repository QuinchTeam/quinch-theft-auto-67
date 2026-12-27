import { Engine } from "@babylonjs/core/Engines/engine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Color4 } from "@babylonjs/core/Maths/math.color.js"
import { CAMP_HEIGHT, elevation, smooth } from "../../shared/terrain.js"
import { PLAYER_LIMIT, SPAWN } from "../../shared/world.js"
import type { WorldConnection } from "./App.js"
import { bowAngle, followOrbit, INITIAL_ALPHA, INITIAL_BETA, walkDirection } from "./controls.js"
import { SHOT_HEIGHT, type Effect, type Stance } from "../../shared/actions.js"
import { createBowSight } from "./island/bow-sight.js"
import { createEffects } from "./island/effects.js"
import { landmarks } from "./island/landmarks.js"
import { createCamp } from "./island/camp.js"
import { canopyShade, createHorizon, createLand } from "./island/land.js"
import { painted } from "./island/material.js"
import { createOcean } from "./island/ocean.js"
import { createTraveler } from "./island/traveler.js"
import { treeMaterial } from "./island/tree-material.js"
import { treeBlocksCamera } from "./island/trees.js"
import { growTrees } from "./island/forest.js"
import { createTerrainGrid } from "./island/terrain-grid.js"
import { createMeadow } from "./island/vegetation.js"
import { architecture } from "./island/architecture.js"
import { createDestinations } from "./island/destinations.js"
import { cameraReach, climbViewYaw } from "./island/camera.js"
import { createVillage } from "./island/village.js"
import { createBaguio } from "./island/baguio/district.js"
import { createSmokey } from "./island/smokey/district.js"
import { createBGC } from "./island/bgc/district.js"
import { catBillboard } from "./island/bgc/cat.js"
import { createCars } from "./island/cars.js"
import { createLift } from "./island/bgc/elevator.js"
import { createPortal } from "./island/bgc/portal.js"
import { createExhibits } from "./island/bgc/exhibits.js"
import { cityShows } from "./island/bgc/plazas.js"
import { skyParade } from "./island/bgc/parade.js"
import { crowdMaterial, footTraffic } from "./island/bgc/people.js"
import { lift as skyLift, skyStage, telescope } from "../../shared/bgc/blocks.js"
import { summitScope } from "../../shared/smokey/route.js"
import { createHarbor } from "./island/harbor.js"
import { surfaceHeight } from "./island/waves.js"
import { afloat, waterLevel } from "../../shared/baguio/water.js"

const softwareRenderer = /swiftshader|llvmpipe|softpipe|microsoft basic render/i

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

export function mountScene(
  canvas: HTMLCanvasElement,
  room: WorldConnection,
  drawMap: (heading: number, time: number) => void,
  getSight?: () => HTMLDivElement | null,
) {
  const engine = new Engine(canvas, useAntialiasing())
  const scene = new Scene(engine)
  // Canceling pointerdown suppresses the mousedown used for attacks before pointer lock.
  scene.preventDefaultOnPointerDown = false
  scene.clearColor = new Color4(0.57, 0.79, 0.92, 1)
  const camera = new ArcRotateCamera(
    "follow",
    INITIAL_ALPHA,
    INITIAL_BETA,
    5.9,
    new Vector3(SPAWN.x, CAMP_HEIGHT + 2.25, SPAWN.z),
    scene,
  )
  camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput")
  camera.inputs.removeByType("ArcRotateCameraPointersInput")
  camera.panningSensibility = 0
  camera.minZ = 0.08
  // Stop one degree short of each pole so the horizon never flips.
  camera.lowerBetaLimit = Math.PI / 180
  camera.upperBetaLimit = Math.PI - Math.PI / 180
  camera.lowerRadiusLimit = 3.5
  camera.upperRadiusLimit = 12
  camera.inertia = 0.3
  camera.wheelDeltaPercentage = 0.09
  camera.attachControl(false)

  // Keep the same physical island when the browser has to run WebGL on the CPU.
  const software = softwareRenderer.test(engine.getGlInfo().renderer)
  const land = createLand(scene)
  const ocean = createOcean(scene)
  const terrain = createTerrainGrid(land, ocean, software ? 28 : 48)
  const meadow = createMeadow(scene, software ? 19 : 38)
  const stone = painted(scene, "stone")
  const leaves = painted(scene, "leaves")
  const character = painted(scene, "character")
  const timber = treeMaterial(scene)
  const grove = growTrees(timber, software)
  const housing = architecture(scene)
  const showVillage = createVillage(housing, software)
  const showBaguio = createBaguio(housing, software)
  const showSmokey = createSmokey(housing, software)
  const showBGC = createBGC(housing, software)
  const tabby = catBillboard(housing)
  const parade = skyParade(housing)
  const showCars = createCars(housing)
  const cabin = createLift(housing)
  const portal = createPortal(housing, software)
  const exhibits = createExhibits(housing)
  const cityArt = cityShows(housing)
  const crowd = crowdMaterial(scene)
  const promenade = footTraffic(crowd, housing, software)
  const tide = createHarbor(housing)
  const turnSails = createDestinations(housing, stone)
  landmarks(stone, leaves)
  const effects = createEffects(character)
  const { fire, glow } = createCamp(scene, stone)
  // Render the sky after opaque terrain so hidden clouds skip fragment shading.
  const sky = createHorizon(scene)
  const shade = canopyShade(scene)
  for (const material of [land, meadow.material, stone, timber, housing, crowd])
    material.setTexture("shadeMap", shade)
  const materials = [
    sky,
    ocean,
    land,
    meadow.material,
    stone,
    timber,
    housing,
    leaves,
    character,
    glow,
    crowd,
  ]
  const avatars = new Map<string, ReturnType<typeof createTraveler>>()
  let followShotUntil = 0
  let localDraw: number | null | undefined
  const removeEffect = room.onMessage("effect", (event: Effect) => {
    const actor = avatars.get(event.kind === "arrow" ? event.owner : event.id)
    if (event.kind === "arrow" && event.owner === room.sessionId) followShotUntil = performance.now() + 570
    effects.play(event, actor)
  })
  const wakes = new Array<number>(PLAYER_LIMIT * 4).fill(0)
  let shoulder = 0,
    stanceDrop = 0
  const updateSight = createBowSight(scene, room)
  let reach = 1
  let lastLook = 0,
    scope = false,
    watching = false,
    feed = 0
  let liftRise = room.state?.liftHeight ?? 0
  let mode: "foot" | "car" | "cab" | "scope" = "foot"
  let stored = { radius: camera.radius, beta: camera.beta, alpha: camera.alpha }
  let wallYaw: number | undefined
  let wallTurn = 0
  camera.onAfterCheckInputsObservable.add(() => {
    const player = avatars.get(room.sessionId)?.root.position
    if (!player) return
    const me = room.state.players.get(room.sessionId)
    const driving = me?.car ? room.state.cars.get(me.car) : undefined
    const onMountain = scope && (me?.x ?? player.x) < 700
    const next = me?.ridingLift ? "cab" : driving ? "car" : scope ? "scope" : "foot"
    if (mode !== next) {
      if (mode === "foot") stored = { radius: camera.radius, beta: camera.beta, alpha: camera.alpha }
      if (next === "car") {
        camera.alpha = INITIAL_ALPHA - driving!.yaw
        camera.beta = 1.235
        camera.radius = 9.8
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
    if (mode === "cab" || mode === "scope") {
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
    if (driving && Math.abs(driving.speed) > 0.6 && performance.now() - lastLook > 1000) {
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
    const bow = me?.weapon === 1 && !me.climbing && !driving
    const orbit = followOrbit(camera.radius, camera.beta)
    const drop = me?.stance === "crawl" ? 0.83 : me?.stance === "crouch" ? 0.38 : 0
    stanceDrop += (drop - stanceDrop) * (1 - Math.exp(-engine.getDeltaTime() / 120))
    const floor = Math.max(
      waterLevel(player.x, player.z) - 0.6,
      player.y - Math.min(stanceDrop, Math.max(0, orbit.eyeY - 0.6)),
    )
    const drawing =
      (localDraw === undefined ? me?.aiming : localDraw !== null) ||
      (bow && performance.now() < followShotUntil)
    shoulder += (Number(!!drawing) - shoulder) * (1 - Math.exp(-engine.getDeltaTime() / 85))
    camera.fov = driving ? 0.89 + Math.abs(driving.speed) * 0.0018 : 0.8 - shoulder * 0.16
    const side = bow ? 0.53 + shoulder * 0.19 : shoulder * 0.72
    const anchor = bow ? SHOT_HEIGHT[me.stance as Stance] + stanceDrop : orbit.height
    const height = Math.max(anchor, 0.6 - camera.radius * Math.cos(camera.beta))
    const dy = height + camera.radius * Math.cos(camera.beta) - 1.45
    const x = Math.cos(camera.alpha)
    const z = Math.sin(camera.alpha)
    const dx = x * orbit.distance + z * side
    const dz = z * orbit.distance - x * side
    // Retract immediately at a wall, then ease back out to the user's zoom.
    const limit = cameraReach(player.x, floor + 1.45, player.z, dx, dy, dz)
    reach = Math.min(limit, 1 - (1 - reach) * Math.exp(-engine.getDeltaTime() / 115))
    const boomX = dx * reach,
      boomZ = dz * reach
    // Look over the character's head if the alley is too narrow for a full view.
    const lift = 1.08 * (1 - smooth(0.65, 3.35, reach * Math.hypot(dx, dy, dz)))
    const boomY = dy * reach + lift
    const behind = orbit.back - orbit.distance
    camera.target.set(
      player.x + x * behind + boomX,
      floor + height - dy + boomY,
      player.z + z * behind + boomZ,
    )
    // Hide only trees that cross the sightline between the player and the camera.
    for (const site of grove(player.x, player.z)) {
      site.tree.isVisible = !treeBlocksCamera(site, player.x, floor + 1.45, player.z, boomX, boomY, boomZ)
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
  }
  resize()
  window.addEventListener("resize", resize)

  engine.runRenderLoop(() => {
    const state = room.state
    if (!state?.players) return
    const now = performance.now() / 1000
    const dt = Math.min(0.12, engine.getDeltaTime() / 1000)
    const blend = 1 - Math.exp(-engine.getDeltaTime() / 65)
    liftRise += (state.liftHeight - liftRise) * blend
    fire.isVisible = state.fireLit
    wakes.fill(0)
    let wake = 0
    for (const [session, player] of state.players) {
      let avatar = avatars.get(session)
      if (!avatar) {
        avatar = createTraveler(character, session === room.sessionId, player.character)
        avatar.root.position.set(
          player.x,
          afloat(player.x, player.z, elevation(player.x, player.z) + player.lift + player.jump),
          player.z,
        )
        avatar.root.rotation.y = player.yaw
        avatars.set(session, avatar)
      }
      const { root } = avatar
      const hidden = !!player.car || (session === room.sessionId && (player.ridingLift || scope))
      root.setEnabled(!hidden)
      const dx = player.x - root.position.x
      const dz = player.z - root.position.z
      root.position.x += blend * dx
      root.position.z += blend * dz
      const moving = Math.hypot(dx, dz) > 0.02
      const { x, z } = root.position
      if (player.car || player.ridingLift) {
        root.position.y = player.car ? elevation(x, z) + player.lift : skyLift.base + liftRise
        root.rotation.y = player.yaw
        continue
      }
      const ground = player.lift ? elevation(player.x, player.z) + player.lift : elevation(x, z)
      const water = surfaceHeight(x, z, ground, now)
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
      if (step) effects.dust(avatar, step)
      if (ground < water + 0.1 && !player.jump && !player.climbing) {
        wakes[wake++] = x
        wakes[wake++] = z
        wakes[wake++] = moving ? 1 : 0.32
        wakes[wake++] = root.rotation.y
      }
    }
    for (const [session, { root }] of avatars) {
      if (!state.players.has(session)) {
        root.dispose()
        avatars.delete(session)
      }
    }
    const traveler = avatars.get(room.sessionId)
    if (!traveler) return
    const hero = traveler.root.position
    const me = state.players.get(room.sessionId)
    const cars = showCars(hero.x, hero.z, state.cars, now, blend)
    if (me?.car) {
      const driver = cars.get(me.car)
      if (driver) hero.copyFrom(driver.root.position)
    }
    showSmokey(hero.x, hero.z, now, hero.y)
    showBGC(hero.x, hero.z, hero.y)
    cabin(hero.x, hero.z, hero.y, liftRise, state.liftDoors)
    portal(hero.x, hero.y, hero.z, feed)
    exhibits(hero.x, hero.y, hero.z, now, state.installations)
    cityArt(hero.x, hero.y, hero.z, now, state.installations)
    parade(hero.x, hero.z, state.paradeTime, dt)
    promenade(hero.x, hero.y, hero.z, now)
    tabby(hero.x, hero.z, now, state.installations.get("cat") ?? 0)
    terrain(hero.x, hero.z)
    meadow.update(hero.x, hero.z)
    turnSails(now)
    tide(now)
    effects.update(now)
    drawMap(me?.car ? me.yaw : scope ? view().yaw : traveler.heading, now)
    for (const material of materials) {
      material.setFloat("time", now)
      material.setFloat("fireLit", Number(state.fireLit))
      material.setVector3("hero", hero)
    }
    ocean.setArray4("wakes", wakes)
    scene.render()
    const sight = getSight?.()
    if (sight && me?.weapon === 1 && !me.climbing && !me.car && !me.ridingLift && !scope)
      updateSight(sight, me, view(), now)
  })
  function view() {
    return { yaw: INITIAL_ALPHA - camera.alpha, pitch: camera.beta - Math.PI / 2 }
  }

  return {
    switchFeed() {
      feed = (feed + 1) % 3
    },
    scope(value: boolean, parade = false) {
      scope = value
      watching = value && parade
    },
    scoped: () => scope,
    readyBow() {
      camera.beta = bowAngle(camera.beta)
    },
    draw(active: boolean) {
      // Start the local pose with the HUD. The server still times and validates the shot.
      localDraw = active ? performance.now() / 1000 : null
    },
    view,
    pause(open: boolean) {
      if (open) camera.detachControl()
      else camera.attachControl(false)
    },
    direction: (right: number, forward: number) => walkDirection(right, forward, camera.alpha),
    zoom(ratio: number) {
      camera.radius = Math.max(
        camera.lowerRadiusLimit!,
        Math.min(camera.upperRadiusLimit!, camera.radius * ratio),
      )
    },
    look(dx: number, dy: number) {
      if (dx || dy) lastLook = performance.now()
      const speed = scope ? camera.fov / 0.8 : 1
      camera.alpha -= (dx * speed) / 300
      camera.beta = Math.max(
        Math.PI / 180,
        Math.min(Math.PI - Math.PI / 180, camera.beta - (dy * speed) / 360),
      )
    },
    dispose() {
      removeEffect()
      window.removeEventListener("resize", resize)
      camera.detachControl()
      engine.dispose()
    },
  }
}
