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
  orange = 0xff8a1d,
  red = 0xef3811,
  mint = 0x57ffd6

// Paint the underside and the crown in one mesh. A low camera sees the
// teeth on the crest, a high camera sees a broken ring and its inner wake.
function pressure(slam: boolean, charged: boolean) {
  const g = new Geometry()
  const color = slam ? mint : charged ? red : orange
  for (let arc = 0; arc < 13; arc++) {
    const start = (arc * TAU) / 13
    for (let i = 0; i <= 9; i++) {
      const t = i / 9
      const angle = start + t * 0.463
      const tip = Math.sin(t * Math.PI)
      const height = (0.17 + 0.12 * Math.cos(arc * 8)) * tip
      const point = (r: number, y: number, c: number, alpha: number) =>
        g.point(r * Math.sin(angle), y, r * Math.cos(angle), c, 0, 1, 0, -alpha)
      const k = point(1, 0, color, 0.04)
      point(1 - 0.041 * tip, 0.023 * tip, white, 0.96)
      point(1 - 0.078 * tip, height, color, 0.13)
      point(1 - 0.282 * tip, 0.008, color, 0.025)
      if (i) for (let j = 0; j < 3; j++) g.quad(k - 4 + j, k - 3 + j, k + 1 + j, k + j)
    }
  }
  return g
}

function fireball(charged: boolean) {
  const g = new Geometry()
  g.oval([0, 0.16, 0], [0.55, 0.63, 0.55], white, 10, -0.98)
  for (let i = 0; i < 14; i++) {
    const angle = i * 2.4
    const r = i % 2 ? 0.51 : 0.35
    const h = 0.27 + 0.17 * Math.cos(i * 6.8)
    const x = r * Math.sin(angle),
      z = r * Math.cos(angle)
    g.oval([x, h, z], [0.41, 0.52, 0.42], i % 3 ? orange : red, 7, -0.68)
    g.tube([x, h, z], [x * 2.6, h * 3.6, z * 2.6], 0.084, 0, charged ? white : orange, 4, -0.02, -0.9)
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
      const r = 0.271 + 0.069 * Math.sin((i * Math.PI) / 8)
      const k = g.point(x * 0.27, y * 0.27, 0, white, 0, 1, 0, -1)
      g.point(x * r, y * r, 0.05, red, 0, 1, 0, -0.64)
      if (i) g.quad(k - 2, k - 1, k + 1, k)
    }
    const a = (j * TAU) / 6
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
      const r = (charged ? 0.193 : 0.113) * (1 - t)
      const x = r * Math.sin(a),
        y = r * Math.cos(a)
      const z = -length * t * (0.612 + 0.067 * j)
      const k = g.point(x, y, z, orange, 0, 1, 0, -0.92)
      g.point(x * 1.73, y * 1.73, z, charged ? red : orange, 0, 1, 0, -0.035)
      if (i) g.quad(k - 2, k - 1, k + 1, k)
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
