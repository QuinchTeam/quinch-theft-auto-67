import { Engine } from "@babylonjs/core/Engines/engine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Color4 } from "@babylonjs/core/Maths/math.color.js"
import { characters, defaultSkin, type Character, type Skin } from "../../../shared/characters.js"
import { createTraveler } from "./traveler.js"
import { painted } from "../rendering/materials/painted.js"
import { softwareRenderer } from "../rendering/lod.js"
import { damp, mix, pulse } from "../animation/motion.js"

// All cards share a transparent canvas. Reuse the models and shader on reopen.
export function characterPreview() {
  const canvas = document.createElement("canvas")
  canvas.setAttribute("aria-hidden", "true")
  const engine = new Engine(canvas, true, { alpha: true, loseContextOnDispose: true })
  // Four live portraits share the renderer with the island behind the menu.
  // Keep anti-aliasing but skip the extra supersampling on software WebGL.
  const supersampling = softwareRenderer.test(engine.getGlInfo().renderer) ? 1 : 2
  const scene = new Scene(engine)
  scene.clearColor = new Color4(0, 0, 0, 0)
  const material = painted(scene, "character")
  material.setFloat("fireLit", 0)
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const cast = characters.map((character, i) => {
    // Each portrait needs its own clipping rectangle, including while turning.
    const x = i * 6
    const camera = new FreeCamera(character, new Vector3(x, 0, 6), scene)
    camera.setTarget(new Vector3(x, 0, 0))
    camera.mode = FreeCamera.ORTHOGRAPHIC_CAMERA
    const avatar = createTraveler(material, true, character)
    avatar.root.position.x = x
    const facing = character === "Quinch" ? -0.42 : i % 2 ? 0.18 : -0.19
    const state = {
      character,
      skin: defaultSkin as Skin,
      stance: "stand",
      weapon: 0,
      jump: 0,
      lift: 1,
      sprint: false,
      greeting: 0,
      aiming: false,
      climbing: false,
      pitch: 0,
      yaw: facing,
    }
    avatar.root.rotation.y = state.yaw
    return { avatar, state, camera, facing }
  })
  scene.activeCameras = cast.map(({ camera }) => camera)
  let cards: HTMLElement[] = []
  let opened = 0
  let targetZoom = 0,
    zoom = 0,
    yaw = 0,
    angle = 0,
    last = 0
  let still = false
  const resize = () => {
    if (!canvas.clientWidth || !canvas.clientHeight) return
    still = false
    const scale = Math.min(supersampling, 2048 / Math.max(canvas.clientWidth, canvas.clientHeight))
    engine.setSize(Math.round(canvas.clientWidth * scale), Math.round(canvas.clientHeight * scale))
    for (const [i, { camera }] of cast.entries()) {
      const card = cards[i]
      const label = card.querySelector<HTMLElement>(".character-name")!
      camera.viewport.x = (card.offsetLeft + card.clientLeft) / canvas.clientWidth
      camera.viewport.y = 1 - (card.offsetTop + card.clientTop + label.offsetTop) / canvas.clientHeight
      camera.viewport.width = card.clientWidth / canvas.clientWidth
      camera.viewport.height = label.offsetTop / canvas.clientHeight
    }
  }
  const observer = new ResizeObserver(resize)
  function render() {
    const now = performance.now() * 0.001
    if ((still && reduced.matches) || now - last < 1 / 32 || !canvas.clientHeight || !canvas.clientWidth)
      return
    const dt = Math.min(0.075, now - last)
    last = now
    const time = reduced.matches ? 1 : now - opened
    const blend = reduced.matches ? 1 : damp(12, dt)
    zoom = mix(zoom, targetZoom, blend)
    angle = mix(angle, yaw, blend)
    material.setFloat("time", time)
    for (const [i, { avatar, state, camera, facing }] of cast.entries()) {
      const { width, height: frameHeight } = camera.viewport
      const aspect = (width * canvas.clientWidth) / (frameHeight * canvas.clientHeight)
      const broad = state.character === "Quinch"
      const height = mix(
        Math.max(2.14, (broad ? 1.37 : 0.96) / aspect),
        Math.max(0.702, (broad ? 0.73 : 0.43) / aspect),
        zoom,
      )
      camera.orthoTop = mix(0.98 + height / 2, 2.029, zoom)
      camera.orthoBottom = camera.orthoTop - height
      camera.orthoRight = height * aspect * 0.5
      camera.orthoLeft = -camera.orthoRight
      state.greeting = reduced.matches ? 0 : pulse((time + i * 0.32) % 9, 0.47, 1.14, 2.53, 3.24) * (1 - zoom)
      state.yaw = angle + facing * (1 - (broad ? 0.18 : 0.55) * zoom) + 0.04 * Math.sin(time * 0.83 + 2 * i)
      // Let the blade clear either side of a close-up while rotating.
      camera.position.x = i * 6 + (broad ? 0.13 * zoom * Math.sin(state.yaw) : 0)
      if (reduced.matches) avatar.root.rotation.y = state.yaw
      avatar.pose(time + i * 1.3, dt, 0, 0, 0, -2, state)
    }
    scene.render()
    still = reduced.matches && scene.isReady()
  }
  return {
    open(container: HTMLElement, buttons: HTMLElement[]) {
      cards = buttons
      container.append(canvas)
      opened = performance.now() * 0.001
      last = zoom = targetZoom = angle = yaw = 0
      for (const { avatar, facing } of cast) avatar.root.rotation.y = facing
      observer.observe(canvas)
      for (const card of cards) observer.observe(card)
      resize()
      engine.runRenderLoop(render)
    },
    close() {
      engine.stopRenderLoop(render)
      observer.disconnect()
      cards = []
      canvas.remove()
      engine.setSize(1, 1)
    },
    dress(outfits: Record<Character, Skin>) {
      for (const { state } of cast) state.skin = outfits[state.character]
      still = false
    },
    portrait(on: boolean) {
      still = false
      targetZoom = Number(on)
      yaw = 0
    },
    rotate() {
      still = false
      yaw += Math.PI / 2
    },
    dispose() {
      engine.dispose()
    },
  }
}
