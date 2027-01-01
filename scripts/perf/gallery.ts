import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera.js"
import type { Scene } from "@babylonjs/core/scene.js"
import type { Player, WorldState } from "../../server/state.js"
import { liftAt } from "../../shared/surfaces.js"

type View = {
  name: string
  x: number
  z: number
  yaw: number
  orbit: [alpha: number, beta: number, radius: number]
  tick: number
  seconds: number
  floor?: number
  zoom?: number
  jump?: number
  dive?: number
}

// Fixed clocks pin the direction of light, the waves and a passing meteor.
// Let the normal terrain, city workers and vegetation queues handle each move.
const views: View[] = [
  { name: "hillside", x: -230, z: 185, yaw: 1.2, orbit: [-1.17, 1.64, 7.2], tick: 14000, seconds: 18 },
  { name: "orchard", x: 105, z: 110, yaw: 1.5, orbit: [-1.57, 1.36, 7], tick: 10500, seconds: 23 },
  { name: "fifth", x: 956, z: 1100, yaw: 1.75, orbit: [-1.8, 1.69, 8.5], tick: 12700, seconds: 30 },
  { name: "summit", x: 576.7, z: 606, yaw: 0.5, orbit: [-2, 1.31, 8.2], tick: 17300, seconds: 28 },
  { name: "skyway", x: -598, z: 1130, yaw: 0.54, orbit: [-1.64, 1.535, 8], tick: 80, seconds: 19, floor: 64 },
  { name: "sunrise", x: 88, z: -1136, yaw: 1.18, orbit: [3, 1.694, 7.6], tick: 6500, seconds: 14 },
  { name: "sunset", x: 1248, z: -644, yaw: 4.39, orbit: [0.16, 1.735, 6.2], tick: 17625, seconds: 73 },
  { name: "meteor", x: 80, z: -1138, yaw: 2.93, orbit: [2.1492, 1.918, 6.3], tick: 1850, seconds: 42.89 },
  { name: "lagoon", x: 1871, z: -1095, yaw: 1.57, orbit: [Math.PI, 1.32, 5.8], tick: 11000, seconds: 18,
    dive: 7.6 },
  { name: "plaza", x: 1690, z: 1334, yaw: 1.61, orbit: [2.96, 1.665, 8.8], tick: 14300, seconds: 13 },
  // Sight over the Meridian One parapet with the game's optic.
  { name: "mall", x: 921.22, z: 1481, yaw: 1.57, orbit: [2.98, 1.27, 4.1], tick: 15400, seconds: 25,
    floor: 320, zoom: 2, jump: 1.8 },
  { name: "bay", x: 580, z: 605, yaw: 0.4, orbit: [-2.674, 1.362, 6.5], tick: 15000, seconds: 21,
    zoom: 3, jump: 1.8 },
]

export async function gallery(scene: Scene, state: WorldState, me: Player, sniper: (zoom: number) => void) {
  const camera = scene.activeCamera as ArcRotateCamera
  const canvas = scene.getEngine().getRenderingCanvas()!
  // The game canvas sits over .game in game.css. Include that backdrop
  // behind translucent ink edges even when the gallery opens on white.
  const frame = document.createElement("canvas")
  frame.width = canvas.width
  frame.height = canvas.height
  const ctx = frame.getContext("2d", { alpha: false })!
  ctx.fillStyle = "#14232b"
  const shots: Record<string, string> = {}
  for (const { name, x, z, yaw, orbit, tick, seconds, floor, zoom, jump, dive } of views) {
    state.dayTick = tick
    state.seaTime = seconds
    Object.assign(me, { x, z, yaw, lift: liftAt(x, z, floor), jump: jump ?? 0, dive: dive ?? 0, weapon: 1 })
    me.deaths++ // Use the same camera reset as a respawn.
    sniper(zoom ?? 0)
    const [alpha, beta, radius] = orbit
    Object.assign(camera, { alpha, beta, radius })
    let frames = 120
    // Read the actual canvas before the browser discards the drawing buffer.
    shots[name] = await new Promise<string>((resolve) => {
      const handle = scene.onAfterRenderObservable.add(() => {
        if (--frames > 0) return
        handle.remove()
        ctx.fillRect(0, 0, frame.width, frame.height)
        ctx.drawImage(canvas, 0, 0)
        resolve(frame.toDataURL("image/webp", 0.96))
      })
    })
  }
  return shots
}
