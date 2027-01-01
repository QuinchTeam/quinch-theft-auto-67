import { EngineStore } from "@babylonjs/core/Engines/engineStore.js"
import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera.js"
import type { Engine } from "@babylonjs/core/Engines/engine.js"
import type { WorldConnection } from "../../client/src/network/room.js"
import { mountScene } from "../../client/src/scene.js"
import { Player, WorldState } from "../../server/state.js"
import type { Effect } from "../../shared/actions.js"
import { lake } from "../../shared/baguio/lake.js"
import { cityY, fifth } from "../../shared/bgc/roads.js"
import { ticksPerDay } from "../../shared/time.js"
import { elevation } from "../../shared/terrain.js"
import { PLAYER_LIMIT } from "../../shared/world-info.js"
import { facade, sparks } from "./facade.js"
import { gallery } from "./gallery.js"

function traveler(index: number, x: number, z: number) {
  return new Player({
    x, z, name: "Traveler " + index, stance: "stand", sprint: true, jump: 0,
    lift: 0, climbing: false, weapon: index % 2 ? 4 : 3, aiming: false, yaw: 0, pitch: 0,
  })
}

function report(values: number[]) {
  values.sort((a, b) => a - b)
  const at = (fraction: number) => +values[Math.ceil(fraction * values.length) - 1].toFixed(2)
  return { p50: at(0.5), p95: at(0.95), p99: at(0.99), max: at(1) }
}

// Fixed frame counts keep the route, camera angles and number of simultaneous
// attacks the same for each comparison. Timestamps and effect lifetimes stay real.
async function measure(run: string) {
  if (run === "facade") return facade()
  if (run === "sparks") return sparks()
  if (!["drive", "battle", "distant", "metro", "lake", "meadow", "camera", "gallery"].includes(run))
    throw new Error("Unknown scene " + run)
  const metro = run === "metro"
  const crowd = run === "battle" || run === "distant"
  const state = new WorldState({ dayTick: metro ? 0 : run === "lake" ? 18100 : ticksPerDay / 2, fireLit: true })
  const me = traveler(0, metro ? -598 : fifth, metro ? 1130 : 1000)
  if (metro) me.lift = 64 - elevation(me.x, me.z)
  if (run === "lake") {
    me.x = lake.x + 2
    me.z = lake.z + 19
  }
  if (run === "meadow") {
    me.x = 105
    me.z = 110
  }
  state.players.set("0", me)
  if (crowd) {
    for (let i = 1; i < PLAYER_LIMIT; i++) {
      const x = me.x + (i % 3 - 1) * 4
      const z = me.z + Math.ceil(i / 3) * 5 + (run === "distant" ? 600 : 0)
      state.players.set(String(i), traveler(i, x, z))
    }
  }
  let play!: (event: Effect) => void
  const room = {
    state, sessionId: "0", send() {},
    onMessage(type: string, callback: typeof play) {
      if (type === "effect") play = callback
      return () => {}
    },
  } as unknown as WorldConnection
  const controller = new AbortController()
  const canvas = document.querySelector("canvas")!
  const labels = document.querySelector("div")!
  const first = performance.now()
  const saved: number[] = []
  try {
    const controls = await mountScene(canvas, room, () => () => {}, labels, {
      signal: controller.signal, progress: async () => {},
      cameraRadius: run === "camera" ? 8.4 : undefined,
      onCameraRadius: (radius) => saved.push(radius),
    })
    const startup = Math.round(performance.now() - first)
    const scene = EngineStore.LastCreatedScene!
    const engine = scene.getEngine() as Engine
    if (run === "gallery")
      return { run, renderer: engine.getGlInfo().renderer, shots: await gallery(scene, state, me, controls.sniper) }
    if (run === "lake") controls.look(116, -32)
    if (run === "meadow") (scene.activeCamera as ArcRotateCamera).beta = 1.06
    if (run === "camera") {
      const radius = () => (scene.activeCamera as ArcRotateCamera).radius
      const step = () => new Promise<void>((resolve) => scene.onAfterRenderObservable.addOnce(() => resolve()))
      await step()
      if (radius() !== 8.4 || saved.length) throw Error("Camera restore changed the saved setting")
      controls.zoom(0.75)
      await step()
      controls.scope(true)
      await step()
      controls.zoom(1.5)
      await step()
      controls.scope(false)
      await step()
      controls.sniper(4)
      controls.zoom(1.4)
      await step()
      controls.sniper(0)
      await step()
      if (Math.abs(radius() - 6.3) > 1e-6 || String(saved) !== "6.3")
        throw Error("Temporary zoom escaped to the foot camera " + JSON.stringify(saved))
      canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, bubbles: true }))
      for (let i = 0; i < 16; i++) await step()
      if (saved.length < 2 || saved.at(-1) !== Math.round(radius() * 100) / 100)
        throw Error("The mouse wheel didn't persist a settled radius")
      return { run, restored: 8.4, saved }
    }
    const frames: number[] = [], cpu: number[] = [], draws: number[] = [], triangles: number[] = []
    const warm = 120, samples = 300
    let frame = -warm, start = 0, prior = 0, lakePasses = 0
    await new Promise<void>((resolve) => {
      engine.onBeginFrameObservable.add(() => {
        prior = start
        start = performance.now()
        engine._drawCalls.fetchNewFrame()
        if (frame < 0) return
        if (frame === 0 && run === "lake") {
          const target = scene.customRenderTargets.find((target) => target.name === "Burnham Lake")
          target?.onAfterRenderObservable.add(() => lakePasses++)
        }
        state.seaTime = frame / 60
        if (crowd) {
          for (const [id, player] of state.players) {
            if (player === me) continue
            player.x = fifth + (+id % 3 - 1) * 4 + Math.sin(frame / 18 + +id)
            if (frame % 12) continue
            const origin = { x: player.x, y: cityY + 1.5, z: player.z }
            const end = { ...origin, z: origin.z + 34 }
            const key = id + "-" + frame
            if (+id % 2)
              play({ kind: "beam", style: "lightning", owner: id, id: key, origin, end })
            else
              play({ kind: "bullet", owner: id, id: key, origin, velocity: { x: 0, y: 0, z: 165 } })
            play({ kind: "impact", attack: +id % 2 ? "lightning" : "bullet",
              id: key, at: end, hit: true, age: +id % 2 ? 0 : 34 / 165 })
          }
        } else if (run === "lake") me.x += .04
        else me.z += run === "meadow" ? 0.115 : 0.65
        controls.look((crowd ? 0.6 : 2.5) * Math.cos(frame / 38), 0.7 * Math.sin(frame / 26))
      })
      engine.onEndFrameObservable.add(() => {
        if (frame >= 0) {
          frames.push(start - prior)
          cpu.push(performance.now() - start)
          draws.push(engine._drawCalls.current)
          triangles.push(scene.getActiveIndices() / 3)
        }
        if (++frame === samples) resolve()
      })
    })
    return {
      run, renderer: engine.getGlInfo().renderer, startup, frames: frames.length,
      frameMs: report(frames), submitMs: report(cpu), draws: report(draws), triangles: report(triangles),
      over33ms: frames.filter((ms) => ms > 33.34).length,
      over50ms: frames.filter((ms) => ms > 50).length,
      lakePasses: run === "lake" ? lakePasses : undefined,
      meshes: scene.meshes.length,
    }
  } finally {
    controller.abort()
  }
}

Object.assign(window, { measure })
