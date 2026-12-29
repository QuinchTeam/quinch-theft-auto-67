import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Scene } from "@babylonjs/core/scene.js"
import type { Boss, Hazard, WorldState } from "../../../server/state.js"
import type { Position } from "../../../shared/actions.js"
import { bossSpecs, type BossEffect } from "../../../shared/bosses.js"
import { SNIPER_RANGE } from "../../../shared/runes.js"
import { flashHit } from "../rendering/hit-flash.js"
import { damp, turn } from "../animation/motion.js"
import { bossPaint, sculpt } from "./art.js"
import { cyborg } from "./cyborg.js"
import { bossFx, glowMaterial, projectile, transient } from "./effects.js"
import { maiden } from "./maiden.js"
import { ogre } from "./ogre.js"
import { fledgling, phoenix } from "./phoenix.js"

const builders = { ogre, cyborg, maiden, phoenix }
// Culling measures from the feet, while a round can hit the nearest edge of a tall boss.
const scopedRange = SNIPER_RANGE + Math.max(...Object.values(bossSpecs).map((b) => Math.hypot(b.radius, b.height)))
type Glow = ReturnType<typeof glowMaterial>

function actor(scene: Scene, boss: Boss, glow: Glow) {
  const root = new TransformNode(boss.kind, scene)
  root.position.set(boss.x, boss.y, boss.z)
  root.rotation.y = boss.yaw
  const paint = bossPaint(scene)
  const pose = builders[boss.kind](root, sculpt(paint.material))
  const effects = bossFx(root, boss, glow)
  let health = boss.health
  return {
    update(b: Boss, time: number, dt: number) {
      const p = root.position
      const gap = Math.hypot(b.x - p.x, b.z - p.z)
      const rate = b.move === "chase" ? 18 : 35
      const blend = gap > 11 ? 1 : damp(rate, dt)
      p.x += (b.x - p.x) * blend
      p.y += (b.y - p.y) * blend
      p.z += (b.z - p.z) * blend
      root.rotation.y += turn(b.yaw - root.rotation.y) * blend
      pose(b, time, dt, (gap * blend) / Math.max(0.001, dt))
      if (b.health < health) flashHit(root, time)
      health = b.health
      paint.update(b, time)
      effects.update(b, time)
    },
    dispose() {
      effects.dispose()
      root.dispose()
      paint.material.dispose()
    },
  }
}

function threat(scene: Scene, h: Hazard, glow: Glow, flock: ReturnType<typeof bossPaint> | undefined) {
  const root = flock ? new TransformNode("mini phoenix", scene) : projectile(h, glow)
  const fly = flock ? fledgling(root, sculpt(flock.material)) : undefined
  let health = h.health
  root.position.set(h.x, h.y, h.z)
  return {
    kind: h.kind,
    update(body: Hazard, time: number, dt: number) {
      const p = root.position
      const blend = damp(fly ? 23 : 52, dt)
      p.x += (body.x - p.x) * blend
      p.y += (body.y - p.y) * blend
      p.z += (body.z - p.z) * blend
      root.rotation.set(-body.pitch, body.yaw, body.kind === "fire" || body.kind === "bolt" ? time * 7 : 0)
      if (fly && body.health < health) flashHit(root, time)
      health = body.health
      fly?.(time)
    },
    dispose: () => root.dispose(),
  }
}

export function createBosses(scene: Scene, software: boolean) {
  const actors = new Map<string, ReturnType<typeof actor>>()
  const hazards = new Map<string, ReturnType<typeof threat>>()
  const particles = new Set<ReturnType<typeof transient>>()
  const viewer = new Vector3(Infinity, Infinity, Infinity)
  const normalRange = software ? 161 : 227
  let range = normalRange
  let glow: Glow | undefined, flock: ReturnType<typeof bossPaint> | undefined
  let clock = 0
  const light = () => (glow ??= glowMaterial(scene))
  const close = (point: Position, retain = false) => {
    const r = range + (retain ? 19 : 0)
    return (point.x - viewer.x) ** 2 + (point.z - viewer.z) ** 2 + (point.y - viewer.y) ** 2 < r * r
  }

  function play(event: BossEffect) {
    if (!close(event.at)) return
    particles.add(transient(event, light(), clock))
  }

  function update(
    state: Pick<WorldState, "bosses" | "hazards">,
    hero: Vector3,
    now: number,
    dt: number,
    sniping = false,
  ) {
    clock = now
    range = sniping ? scopedRange : normalRange
    viewer.copyFrom(hero)
    for (const [id, model] of actors) {
      const b = state.bosses.get(id)
      if (!b || b.respawnAt || b.move === "dead" || !close(b, true)) {
        model.dispose()
        actors.delete(id)
      }
    }
    for (const [id, b] of state.bosses) {
      if (b.respawnAt || b.move === "dead" || (!actors.has(id) && !close(b))) continue
      let model = actors.get(id)
      if (!model) {
        model = actor(scene, b, light())
        actors.set(id, model)
      }
      model.update(b, now, dt)
    }
    for (const [id, model] of hazards) {
      const h = state.hazards.get(id)
      if (!h || h.kind !== model.kind || !close(h, true)) {
        model.dispose()
        hazards.delete(id)
      }
    }
    let birds = false
    for (const [id, h] of state.hazards) {
      if (!hazards.has(id) && !close(h)) continue
      const bird = h.kind === "minion"
      if (bird) {
        birds = true
        flock ??= bossPaint(scene)
      }
      let model = hazards.get(id)
      if (!model) {
        model = threat(scene, h, light(), bird ? flock : undefined)
        hazards.set(id, model)
      }
      model.update(h, now, dt)
    }
    const sunbird = state.bosses.get("phoenix")
    if (flock && birds && sunbird) flock.update(sunbird, now)
    else if (flock && !birds) {
      flock.material.dispose()
      flock = undefined
    }
    for (const effect of particles) {
      if (now >= effect.until || !close(effect.mesh.position, true)) {
        effect.mesh.dispose()
        particles.delete(effect)
      }
    }
    if (glow && !actors.size && !hazards.size && !particles.size) {
      glow.dispose()
      glow = undefined
    }
    glow?.setFloat("time", now)
  }

  function dispose() {
    for (const model of actors.values()) model.dispose()
    for (const model of hazards.values()) model.dispose()
    for (const { mesh } of particles) mesh.dispose()
    actors.clear()
    hazards.clear()
    particles.clear()
    flock?.material.dispose()
    glow?.dispose()
    flock = glow = undefined
  }
  return { play, update, dispose }
}
