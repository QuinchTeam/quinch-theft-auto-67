import { Engine } from "@babylonjs/core/Engines/engine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Color4 } from "@babylonjs/core/Maths/math.color.js"
import { characters, defaultSkin, type Character, type Skin } from "../../../shared/characters.js"
import { createTraveler } from "./traveler.js"
import { painted } from "../rendering/materials/painted.js"
import { characterInk } from "../rendering/character-ink.js"
import { softwareRenderer } from "../rendering/lod.js"
import { damp, mix, pulse } from "../animation/motion.js"

// Keep the swept fringe, bow and blade in frame when zooming into a face.
const portraitWidth: Record<Character, number> = {
  Shabu: 0.46,
  Camie: 0.535,
  Quinch: 0.73,
  Deniel: 0.43,
}

// All cards share a transparent canvas. Reuse the models and shader on reopen.
export function characterPreview() {
  const canvas = document.createElement("canvas")
  canvas.setAttribute("aria-hidden", "true")
  // The world can keep rendering even when the browser refuses a second context.
  let engine: Engine
  try {
    engine = new Engine(canvas, true, { alpha: true, loseContextOnDispose: true })
  } catch {
    return null
  }
  // Four live portraits share the renderer with the island behind the menu.
  // Keep anti-aliasing but skip the extra supersampling on software WebGL.
  const supersampling = softwareRenderer.test(engine.getGlInfo().renderer) ? 1 : 2
  const scene = new Scene(engine)
  scene.clearColor = new Color4(0, 0, 0, 0)
  const ink = characterInk(scene, true)
  const material = painted(scene, ink ? "portrait" : "character")
  material.setFloat("fireLit", 0)
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  function makePortrait(character: Character) {
    const i = characters.indexOf(character)
    // Each portrait needs its own clipping rectangle, including while turning.
    const x = i * 6
    const camera = new FreeCamera(character, new Vector3(x, 0, 6), scene)
    camera.setTarget(new Vector3(x, 0, 0))
    camera.mode = FreeCamera.ORTHOGRAPHIC_CAMERA
    camera.minZ = 3
    camera.maxZ = 9
    ink?.attach(camera)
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
    return { avatar, state, camera, facing, x }
  }
  type Portrait = ReturnType<typeof makePortrait>
  const cast = new Map<Character, Portrait>()
  function portraitFor(name: Character) {
    const existing = cast.get(name)
    if (existing) return existing
    const member = makePortrait(name)
    cast.set(name, member)
    return member
  }
  let visible: Portrait[] = []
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
    const scale = Math.min(ink ? 1 : supersampling, 2048 / Math.max(canvas.clientWidth, canvas.clientHeight))
    engine.setSize(Math.round(canvas.clientWidth * scale), Math.round(canvas.clientHeight * scale))
    let maxWidth = 0, maxHeight = 0
    for (const [i, { camera }] of visible.entries()) {
      const card = cards[i]
      const label = card.querySelector<HTMLElement>(".character-name")!
      camera.viewport.x = (card.offsetLeft + card.clientLeft) / canvas.clientWidth
      camera.viewport.y = 1 - (card.offsetTop + card.clientTop + label.offsetTop) / canvas.clientHeight
      camera.viewport.width = card.clientWidth / canvas.clientWidth
      camera.viewport.height = label.offsetTop / canvas.clientHeight
      maxWidth = Math.max(maxWidth, card.clientWidth)
      maxHeight = Math.max(maxHeight, label.offsetTop)
    }
    const density = Math.min(2, 512 / Math.max(1, maxHeight))
    ink?.resize(2 * Math.round(maxWidth * density / 2), 2 * Math.round(maxHeight * density / 2))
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
    for (const [i, { avatar, state, camera, facing, x }] of visible.entries()) {
      const { width, height: frameHeight } = camera.viewport
      const aspect = (width * canvas.clientWidth) / (frameHeight * canvas.clientHeight)
      const broad = state.character === "Quinch"
      const height = mix(
        Math.max(2.19, (broad ? 1.32 : 1.02) / aspect),
        Math.max(0.702, portraitWidth[state.character] / aspect),
        zoom,
      )
      // Narrow cards zoom out for broad outfits. Keep the feet on the
      // painted ground instead of lifting them above the other travelers.
      const top = visible.length === 1 ? 0.98 + height / 2 : 0.958 * height
      camera.orthoTop = mix(top, 2.062, zoom)
      camera.orthoBottom = camera.orthoTop - height
      camera.orthoRight = height * aspect * 0.5
      camera.orthoLeft = -camera.orthoRight
      state.greeting = reduced.matches ? 0 : pulse((time + i * 0.32) % 9, 0.47, 1.14, 2.53, 3.24) * (1 - zoom)
      state.yaw = angle + facing * (1 - (broad ? 0.18 : 0.55) * zoom) + 0.04 * Math.sin(time * 0.83 + 2 * i)
      // Let the blade clear either side of a close-up while rotating.
      camera.position.x = x + (broad ? 0.13 * zoom * Math.sin(state.yaw) : 0)
      if (reduced.matches) avatar.root.rotation.y = state.yaw
      avatar.pose(time + i * 1.3, dt, 0, 0, 0, -2, state)
    }
    scene.render()
    still = reduced.matches && scene.isReady()
  }
  return {
    open(container: HTMLElement, buttons: HTMLElement[], only?: Character) {
      // Inventory home reuses this stage but only draws and animates the worn outfit.
      visible = only ? [portraitFor(only)] : characters.map(portraitFor)
      scene.activeCameras = visible.map(({ camera }) => camera)
      for (const member of cast.values()) member.avatar.root.setEnabled(!only || member.state.character === only)
      cards = buttons
      container.append(canvas)
      opened = performance.now() * 0.001
      last = zoom = targetZoom = angle = yaw = 0
      for (const { avatar, facing } of visible) avatar.root.rotation.y = facing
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
      for (const { state } of visible) state.skin = outfits[state.character]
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
