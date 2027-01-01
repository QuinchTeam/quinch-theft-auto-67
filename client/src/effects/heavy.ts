import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import {
  BOMB_FUSE_MS,
  BOMB_GRAVITY,
  BOMB_RADIUS,
  PLUNGE_RADIUS,
  bombLifetime,
  bombPosition,
  type Bomb,
  type Effect,
  type Position,
} from "../../../shared/actions.js"
import { smooth } from "../../../shared/terrain.js"
import { grenade } from "../characters/heavy.js"
import type { createTraveler } from "../characters/traveler.js"
import { Geometry, TAU } from "../rendering/geometry.js"
import { timed } from "./ranged.js"
import { chips, flame, glint, stroke, sun, tide } from "./strokes.js"

type Actor = ReturnType<typeof createTraveler>
type Fuse = Extract<Effect, { kind: "fuse" }>
type Flight = {
  shot: Bomb
  body: Mesh
  trail: Mesh
  start: number
  owner?: Actor
  fuse?: Fuse
}
type Wave = { mesh: Mesh; start: number; life: number; radius: number; rise: number }

const white = 0xfff9ce,
  orange = 0xff8a1d

// Paint the underside and the crown in one mesh. A low camera sees the
// teeth on the crest, a high camera sees a broken ring and its inner wake.
function pressure(slam: boolean, charged: boolean) {
  const g = new Geometry()
  const ink = slam ? tide : charged ? flame : sun
  for (let arc = 0; arc < 13; arc++) {
    const start = (arc * TAU) / 13
    // The plunge throws long jade splinters. A bomb's crest folds back
    // along the ground, leaving gaps through which the target stays visible.
    const crest = (1 + 0.42 * Math.sin(arc * 8)) * (slam ? 0.38 : 0.083)
    for (let band = 0; band < 2; band++) {
      for (let i = 0; i <= 12; i++) {
        const t = i / 12
        const a = start + t * 0.46 + band * 0.19
        const x = Math.sin(a), z = Math.cos(a)
        const peak = Math.sin(t * Math.PI)
        const tip = slam ? Math.max(0, 1 - Math.abs(8 * t - 5)) : peak
        const h = band ? 0 : tip * crest
        const r = band ? 0.88 - 0.072 * t : 0.984 - h * 0.17
        const w = peak * (band ? 0.047 : 0.093)
        stroke(g, i, band ? ink.thread : ink.blade,
          [x * r, 0.017 + h, z * r], [x * -w, -h, z * -w])
      }
    }
    const x = Math.sin(start), z = Math.cos(start)
    if (arc % 2) glint(g, [x * 0.95, 0.043, z * 0.95], 0.063, ink)
    if (slam) g.tube([0, 0.013, 0], [x * 0.91, 0.01, z * 0.91], 0.037, 0, ink.light, 4, -0.19, -0.82)
  }
  return g
}

// Curl separate flame fronts around a compact flash. Angular peaks break
// up the outline, with longer red jets on a charged detonation.
function fireball(charged: boolean) {
  const g = new Geometry()
  for (let j = 0; j < 9; j++) {
    const a = j * TAU / 9
    const x = Math.sin(a) * 0.56, z = Math.cos(a) * 0.56
    const y = 0.27 + 0.13 * Math.sin(j * 8.1)
    g.oval([x, y, z], [0.43, 0.49, 0.43], flame.rim, 7, -0.72)
    g.oval([x, y, z], [0.38, 0.45, 0.38], flame.body, 7, -0.94)
    g.oval([x, y - 0.05, z], [0.35, 0.32, 0.35], sun.light, 6, -0.88)
  }
  g.oval([0, 0.14, 0], [0.68, 0.62, 0.68], flame.body, 10, -0.64)
  g.oval([0, 0.23, 0], [0.57, 0.51, 0.57], sun.light, 9, -0.89)
  g.oval([0, 0.17, 0], [0.44, 0.5, 0.44], white, 9, -1)
  for (let j = 0; j < 13; j++) {
    const a = j * TAU / 13
    const x = Math.sin(a), z = Math.cos(a)
    const h = 0.74 + 0.43 * Math.cos(j * 3.74)
    const reach = (charged ? 1.78 : 1.62) - h * 0.38
    const ink = j % 3 === 0 ? sun : flame
    for (let i = 0; i <= 14; i++) {
      const t = i / 14
      const r = 0.35 + 0.41 * Math.sin(t * 2.93) + t * 0.21
      const w = 0.61 * Math.sin(Math.PI * t) * (1.27 - t)
      const bend = 0.21 * Math.sin(t * 6.28) + 0.37 * t
      stroke(g, i, ink.blade, [x * r + z * bend, h * t, z * r - x * bend],
        [-z * w, -0.31 * w, x * w])
    }
    g.tube([x * 0.4, 0.12, z * 0.4], [x * reach, h * 1.51, z * reach],
      0.122, 0, ink.body, 4, -0.043, -0.92)
    g.tube([x * 0.48, 0.14, z * 0.48], [x * reach, h * 1.47, z * reach],
      0.054, 0, ink.core, 4, -0.32, -1)
    if (j % 2) glint(g, [x * reach, h * 1.23, z * reach], 0.113, ink)
    chips(g, [x * 1.18, h * 1.29, z * 1.18], 0.078, ink, j % 2 ? -1 : 1)
  }
  return g
}

function sparkRing() {
  const g = new Geometry()
  for (let j = 0; j < 6; j++) {
    for (let i = 0; i <= 8; i++) {
      const a = (j * TAU) / 6 + i * 0.102
      const x = Math.cos(a),
        y = Math.sin(a)
      const w = 0.131 * Math.sin((i * Math.PI) / 8)
      stroke(g, i, flame.blade, [x * 0.27, y * 0.27, 0], [x * w, y * w, w * 0.71])
    }
    const a = (j * TAU) / 6
    glint(g, [0.34 * Math.cos(a), 0.34 * Math.sin(a), 0.03], 0.075, sun)
    g.tube([0, 0, 0], [0.388 * Math.cos(a), 0.388 * Math.sin(a), 0], 0.041, 0, orange, 5, -0.07, -0.92)
  }
  return g
}

function streak(charged: boolean) {
  const g = new Geometry()
  const length = charged ? 5.6 : 1.5
  g.tube([0, 0, 0], [0, 0, -length], charged ? 0.152 : 0.069, 0, white, 7, -0.03, -0.98)
  for (let j = 0; j < (charged ? 5 : 3); j++) {
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        a = j * 2.4 + 4.1 * t
      const r = (charged ? 0.22 : 0.113) * (1 - t) + 0.025 * Math.sin(t * 18 + j)
      const x = r * Math.sin(a),
        y = r * Math.cos(a)
      const z = -length * t * (0.612 + 0.067 * j)
      stroke(g, i, charged ? flame.blade : sun.thread, [x, y, z], [x, y, 0], 1 - t * 0.87)
    }
  }
  return g
}

export function createHeavy(material: Material, glow: Material) {
  const charges = new Map<Actor, Mesh>()
  const flights = new Map<string, Flight>()
  const waves = new Set<Wave>()
  const shell = grenade()

  function charge(actor: Actor) {
    if (charges.has(actor)) return
    const mesh = sparkRing().mesh("bomb charge", glow, actor.bomb)
    charges.set(actor, mesh)
  }

  function remove(id: string) {
    const flight = flights.get(id)
    if (!flight) return
    flight.body.dispose()
    flight.trail.dispose()
    flights.delete(id)
  }

  function launch(shot: Bomb, owner: Actor | undefined, start: number) {
    owner?.throwBomb(true, start)
    const body = shell.mesh("thrown grenade", material)
    body.position.set(shot.origin.x, shot.origin.y, shot.origin.z)
    const trail = streak(shot.charged).mesh("grenade trail", glow)
    trail.rotation.y = Math.atan2(shot.velocity.x, shot.velocity.z)
    flights.set(shot.id, { shot, owner, start, trail, body })
  }

  function fuse(event: Fuse) {
    const flight = flights.get(event.id)
    if (!flight) return
    flight.fuse = event
    flight.trail.dispose()
    flight.trail = sparkRing().mesh("live fuse", glow)
    flight.trail.rotation.x = Math.PI / 2
    flight.body.rotation.set(0, 0, 1.13)
    const { x, y, z } = event.at
    flight.body.position.set(x, y + 0.113, z)
    flight.trail.position.set(x, y + 0.069, z)
  }

  function detonate(id: string, at: Position, start: number, slam: boolean, charged: boolean) {
    remove(id)
    function wave(g: Geometry, name: string, life: number, radius: number, rise: number) {
      const mesh = timed(g, start, life, 0.215).mesh(name, glow)
      mesh.position.set(at.x, at.y + 0.075, at.z)
      mesh.scaling.setAll(0.01)
      waves.add({ mesh, life, start, radius, rise })
    }
    wave(
      pressure(slam, charged),
      slam ? "plunge shockwave" : "blast wave",
      0.57,
      slam ? PLUNGE_RADIUS : BOMB_RADIUS,
      0,
    )
    if (!slam) wave(fireball(charged), "grenade explosion", 0.48, charged ? 3.73 : 2.58, 0.8)
  }

  function update(time: number) {
    for (const [actor, mesh] of charges) {
      if (!actor.focus || actor.root.isDisposed() || !actor.bomb.isVisible || !actor.root.isEnabled()) {
        mesh.dispose()
        charges.delete(actor)
      } else {
        mesh.scaling.setAll((0.47 + 0.69 * actor.focus) * (1 + 0.074 * Math.cos(time * 35)))
        mesh.rotation.z = time * 7
      }
    }
    for (const [id, { shot, owner, start, body, trail, fuse }] of flights) {
      const elapsed = Math.max(0, time - start)
      // The server can discard an in-flight grenade on respawn. Never
      // invent an explosion locally, even when the last packet is missing.
      if (
        owner?.root.isDisposed() ||
        elapsed > (fuse ? fuse.age + BOMB_FUSE_MS / 1000 : bombLifetime(shot)) + 0.5
      ) {
        remove(id)
        continue
      }
      if (fuse) {
        const u = Math.min(1, Math.max(0, ((elapsed - fuse.age) * 1000) / BOMB_FUSE_MS))
        trail.rotation.y = 9 * u
        trail.scaling.setAll(3.82 - u * 2.64 + 0.181 * Math.sin(42 * u))
        continue
      }
      const { origin, velocity: v, charged } = shot
      const point = bombPosition(origin, v, elapsed, charged)
      body.position.set(point.x, point.y, point.z)
      body.rotation.set(8.3 * elapsed, trail.rotation.y, 5.7 * elapsed)
      trail.position.copyFrom(body.position)
      const vy = v.y - (charged ? 0 : BOMB_GRAVITY * elapsed)
      trail.rotation.x = -Math.atan2(vy, Math.hypot(v.x, v.z))
      trail.rotation.z = 13 * elapsed
      trail.scaling.z = smooth(0, 0.079, elapsed)
    }
    for (const wave of waves) {
      const { mesh, radius, life, start, rise } = wave
      const t = (time - start) / life
      if (t >= 1) {
        mesh.dispose()
        waves.delete(wave)
      } else {
        const r = radius * (1 - (1 - Math.max(0, t)) ** 3)
        mesh.scaling.set(r, r * (1 + rise * t), r)
        mesh.rotation.y = t * 0.39
      }
    }
  }

  return { charge, launch, fuse, detonate, update }
}
