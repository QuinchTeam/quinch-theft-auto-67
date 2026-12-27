import { Engine } from "@babylonjs/core/Engines/engine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Color4 } from "@babylonjs/core/Maths/math.color.js"
import { characters } from "../../../shared/characters.js"
import { createTraveler } from "./traveler.js"
import { painted } from "./material.js"
import { damp, mix, pulse } from "./motion.js"

// Both cards share a transparent canvas. Reuse the models and shader on reopen.
export function characterPreview() {
  const canvas = document.createElement("canvas")
  canvas.setAttribute("aria-hidden", "true")
  const engine = new Engine(canvas, true, { alpha: true, loseContextOnDispose: true })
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
    const state = {
      character,
      stance: "stand",
      weapon: 0,
      jump: 0,
      lift: 1,
      sprint: false,
      greeting: 0,
      aiming: false,
      climbing: false,
      pitch: 0,
      yaw: i ? 0.18 : -0.19,
    }
    avatar.root.rotation.y = state.yaw
    return { avatar, state, camera }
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
    const scale = Math.min(2, 1550 / Math.max(canvas.clientWidth, canvas.clientHeight))
    engine.setSize(Math.round(canvas.clientWidth * scale), Math.round(canvas.clientHeight * scale))
    for (const [i, { camera }] of cast.entries()) {
      camera.viewport.x = (cards[i].offsetLeft + 1) / canvas.clientWidth
      camera.viewport.width = (cards[i].offsetWidth - 2) / canvas.clientWidth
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
    for (const [i, { avatar, state, camera }] of cast.entries()) {
      const aspect = (camera.viewport.width * canvas.clientWidth) / canvas.clientHeight
      const height = mix(Math.max(2.14, 0.93 / aspect), Math.max(0.702, 0.43 / aspect), zoom)
      camera.orthoTop = mix(0.98 + height / 2, 2.029, zoom)
      camera.orthoBottom = camera.orthoTop - height
      camera.orthoRight = height * aspect * 0.5
      camera.orthoLeft = -camera.orthoRight
      const side = i ? -1 : 1
      state.greeting = reduced.matches ? 0 : pulse((time + i * 0.32) % 9, 0.47, 1.14, 2.53, 3.24) * (1 - zoom)
      state.yaw = angle - side * (0.18 - 0.1 * zoom) + 0.04 * Math.sin(time * 0.83 + 2 * i)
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
      for (const [i, { avatar }] of cast.entries()) avatar.root.rotation.y = i ? 0.18 : -0.19
      observer.observe(canvas)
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
