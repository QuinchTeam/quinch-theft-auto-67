import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import { fixedMesh, Geometry, type MeshBuffers, TAU, uploadMesh } from "../rendering/geometry.js"
import { smooth } from "../../../shared/terrain.js"
import {
  arrowPosition,
  BLAST_RADIUS,
  GRAVITY,
  missiles,
  type Effect,
  type Missile,
} from "../../../shared/actions.js"
import { crystalTip, muzzle, sniperMuzzle } from "../characters/ranged.js"
import { arrow } from "../characters/weapons.js"
import type { createTraveler } from "../characters/traveler.js"
import { lightning, sniperTrace } from "./runes.js"
import { chips, flame, glint, storm, stroke, sun, surf, type Paint } from "./strokes.js"

type Actor = ReturnType<typeof createTraveler>
type Beam = Extract<Effect, { kind: "beam" }>
type Impact = Extract<Effect, { kind: "impact" }>
type Flight = {
  shot: Missile
  mesh: Mesh
  trail: Mesh
  start: number
  contacts: Impact[]
  impact?: Impact
  seen?: boolean
  actor?: Actor
  socket?: Vector3
}

const white = 0xfffce0,
  amber = 0xffac22,
  vermilion = 0xff3915,
  red = 0xea0f20,
  ice = 0xd7ffff,
  blue = 0x21eaff,
  cobalt = 0x1b60ff,
  iris = 0xa95bff,
  violet = 0x5943eb
const muzzlePoint = new Vector3(...muzzle)
const sniperPoint = new Vector3(...sniperMuzzle)
const ejectPort = new Vector3(0.064, 0.151, 0.142)
const crystal = new Vector3(0, 0, crystalTip)
const socket = new Vector3()

// Fade geometry in the shared light shader. The birth time and opacity live
// on its vertices, so simultaneous shots can use a single material.
export function timed(g: Geometry, start: number, life: number, fadeAt = 0.28) {
  for (let i = 0; i < g.colors.length / 4; i++) {
    g.normals[i * 3] = -g.colors[i * 4 + 3] || 1
    g.normals[i * 3 + 1] = life
    g.normals[i * 3 + 2] = fadeAt
    g.colors[i * 4 + 3] = -2 - start
  }
  return g
}

function spokes(g: Geometry, count: number, radius: number, tint: number, length = 0.05) {
  for (let i = 0; i < count; i++) {
    const angle = (TAU * i) / count
    const r = radius * (i % 2 ? 0.55 : 1)
    const p = (a: number, span: number, z: number, c: number, alpha: number) =>
      g.point(span * Math.cos(a), span * Math.sin(a), z, c, 0, 1, 0, -alpha)
    const k = p(angle, 0.006, 0, white, 1)
    p(angle - 0.23, 0.31 * r, -length * 0.45, tint, 0.86)
    p(angle, r, -length, tint, 0.012)
    p(angle + 0.23, 0.31 * r, -length * 0.45, white, 0.9)
    g.quad(k, k + 1, k + 2, k + 3)
  }
}

function arc(
  g: Geometry,
  start: number,
  end: number,
  r: number,
  width: number,
  color: number,
  z = 0,
  slope = 0.3,
) {
  const n = Math.ceil((end - start) * 5)
  for (let j = 0; j <= n; j++) {
    const a = start + ((end - start) * j) / n
    const x = Math.sin(a),
      y = Math.cos(a)
    const w = width * Math.sin((Math.PI * j) / n)
    const k = g.point(r * x, r * y, z, ice, 0, 1, 0, -0.95)
    g.point((r + w) * x, (r + w) * y, z + w * slope, color, 0, 1, 0, -0.53)
    if (j) g.quad(k - 2, k - 1, k + 1, k)
  }
}

function corona(bow: boolean, frost: boolean) {
  const g = new Geometry()
  const ink = frost ? surf : bow ? flame : storm
  const outer = frost ? cobalt : bow ? red : iris
  const inner = frost ? ice : bow ? amber : blue
  const size = bow ? 0.237 : 0.285
  spokes(g, 12, size * 1.3, inner, bow ? 0.42 : 0.16)
  for (let i = 0; i < 4; i++) {
    const a = (TAU * i) / 4
    glint(g, [Math.sin(a) * size, Math.cos(a) * size, 0], 0.074, ink)
    arc(g, a, a + 1.22, size * 0.94, 0.032, outer)
    arc(g, a + 0.65, a + 1.91, size * 0.73, 0.018, inner, 0.03)
  }
  if (bow) {
    for (let i = 0; i < 6; i++) {
      const a = (TAU * i) / 6
      g.tube(
        [0, 0, 0],
        [Math.cos(a) * 0.084, Math.sin(a) * 0.084, -0.32 - (i % 3) * 0.08],
        0.051,
        0,
        i % 2 ? (frost ? blue : vermilion) : inner,
        5,
        -0.03,
        -0.88,
      )
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const a = (TAU * i) / 12
      g.oval(
        [Math.cos(a) * size * 1.2, Math.sin(a) * size * 1.2, 0],
        [0.018, 0.018, 0.065],
        i % 3 ? ice : iris,
        5,
      )
    }
  }
  return g
}

// Flame tongues climb both bow limbs as the string tightens. Keeping them
// beside the grip makes a full draw visible from behind the archer's shoulder.
function limbFire(frost: boolean) {
  const g = new Geometry()
  const ink = frost ? surf : flame
  for (const side of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const dir = j % 2 ? 1 : -1
      const from = 0.12 + j * 0.086
      for (let i = 0; i <= 8; i++) {
        const t = i / 8
        const span = from + t * (0.217 + 0.035 * Math.sin(7 * j))
        const z = 0.052 - 0.371 * smooth(0.276, 0.81, span) - 0.054 * t
        const x = dir * (0.016 + t * (0.043 + 0.036 * Math.sin(t * TAU + j)))
        const w = Math.sin(t * Math.PI) * 0.094
        stroke(g, i, ink.blade, [x, side * span, z], [w * dir, 0, -0.51 * w])
      }
      const x = dir * (0.083 + 0.063 * Math.cos(j * 4))
      const y = side * (from + 0.206)
      g.tube(
        [x, y, -0.164],
        [x + 0.027 * dir, y + side * 0.067, -0.187],
        0.018,
        0,
        j % 3 ? ink.light : ink.core,
        4,
      )
    }
  }
  return g
}

const round = fixedMesh("hot round", () => {
  const g = new Geometry()
  g.tube([0, 0, -0.238], [0, 0, -0.045], 0.043, 0.05, amber, 7)
  g.tube([0, 0, -0.045], [0, 0, 0.053], 0.05, 0, white, 7)
  spokes(g, 6, 0.129, amber, 0.162)
  glint(g, [0, 0, -0.08], 0.119, sun)
  return g
})

const orb = fixedMesh("energy orb", () => {
  const g = new Geometry()
  g.oval([0, 0, 0], [0.158, 0.158, 0.158], blue, 10, -0.83)
  g.oval([0, 0, 0], [0.129, 0.129, 0.165], ice, 9)
  spokes(g, 12, 0.365, iris, 0.13)
  glint(g, [0, 0, 0], 0.367, storm)
  for (let i = 0; i < 3; i++) arc(g, i * 2.1, i * 2.1 + 1.83, 0.178, 0.059, iris)
  return g
})

function flightHead(shot: Missile, material: Material, glow: Material) {
  if (shot.kind === "arrow") {
    const shaft = arrow(shot.charged, shot.blue)
    // Scale only the shaft. Its child trail uses world distances to stop at cover.
    if (shot.blue)
      for (let i = 0; i < shaft.positions.length; i++) shaft.positions[i] *= i % 3 === 2 ? 1.2 : 1.32
    return shaft.mesh(shot.blue ? "blue-flame arrow" : "flying arrow", material)
  }
  return shot.kind === "bullet" ? round(glow) : orb(glow)
}

// The same six silhouettes repeat across volleys. Simultaneous shots can
// share immutable buffers. Length also bounds the trail at close impacts.
function tracer(kind: Missile["kind"], length: number, ink: Paint, plume = false) {
  return { length, mesh: fixedMesh(kind + " trail", () => streak(kind, length, ink, plume)) }
}
const bulletTrail = tracer("bullet", 4.56, sun)
const orbTrail = tracer("orb", 3.19, storm)
const arrowTrail = tracer("arrow", 2.61, sun)
const fireTrail = tracer("arrow", 6.95, flame, true)
const frostTrail = tracer("arrow", 4.78, surf, true)
const frostFireTrail = tracer("arrow", 8.47, surf, true)

function trailFor(shot: Missile) {
  if (shot.kind === "bullet") return bulletTrail
  if (shot.kind === "orb") return orbTrail
  if (shot.blue) return shot.charged ? frostFireTrail : frostTrail
  return shot.charged ? fireTrail : arrowTrail
}

function streak(kind: Missile["kind"], length: number, ink: Paint, plume: boolean) {
  const g = new Geometry()
  const orb = kind === "orb"
  const count = plume ? 6 : orb ? 4 : 3
  const radius = plume ? 0.32 : orb ? 0.235 : 0.095
  const core = plume ? 0.074 : orb ? 0.117 : 0.035
  const turns = plume ? 4.86 : orb ? 6.27 : 0.79
  const rows = plume || orb ? 24 : 9
  // Disjoint flames split off the luminous spine. A serrated inner edge
  // keeps the spiral legible in profile and creates flicker as it rolls.
  for (let j = 0; j < count; j++) {
    const span = length * (0.55 + (j % 3) * 0.216)
    for (let i = 0; i <= rows; i++) {
      const t = i / rows
      const a = (j * TAU) / count + t * turns
      const x = Math.sin(a), y = Math.cos(a)
      const wave = Math.sin(Math.PI * t)
      const flare = plume ? 0.15 * Math.sin(i * 1.57 + j * 2.1) : 0
      const r = radius * (0.13 + (0.57 + flare) * wave + 0.46 * t)
      const w = radius * wave * (plume ? 0.83 + flare : 0.63)
      stroke(g, i, j % 2 ? ink.thread : ink.blade,
        [r * x, r * y, -span * t], [w * x, w * y, 0], 1 - 0.87 * t * t)
    }
    if (plume) {
      for (let i = 0; i <= 12; i++) {
        const t = i / 12
        const a = j * 2.4 + t * 2.5
        const x = Math.sin(a), y = Math.cos(a)
        const r = radius * t * (1.24 + 0.43 * Math.sin(4 * t))
        const w = radius * Math.sin(Math.PI * t) * 0.73
        const z = -span * (0.009 + 0.072 * j + 0.29 * t)
        stroke(g, i, ink.thread, [x * r, y * r, z], [x * w, y * w, 0])
      }
    }
  }
  for (let j = 0; j < (plume || orb ? 17 : 4); j++) {
    const t = (j + 1) / (plume || orb ? 19 : 6)
    const r = radius * (0.95 + 0.81 * t)
    const x = r * Math.sin(j * 2.4), y = r * Math.cos(j * 2.4), z = -length * t
    if (j % 3 === 1) chips(g, [x, y, z], orb || plume ? 0.054 : 0.036, ink, j % 2 ? 1 : -1)
    else if (j % 4 === 0) glint(g, [x, y, z], radius * 0.33, ink)
    else g.tube([x, y, z], [x * 1.21, y * 1.21, z - 0.27],
      0.027, 0, j % 2 ? ink.body : ink.light, 4, -0.12, -1)
  }
  g.tube([0, 0, 0], [0, 0, -length], core * 1.9, 0, ink.light, 6, -0.03, -0.83)
  g.tube([0, 0, 0], [0, 0, -length], core, 0, ink.core, 6, -0.09, -1)
  return g
}

function lance() {
  const g = new Geometry()
  // Build over one metre, then stretch axially to the first solid surface.
  // Let the light fan out of the crystal before the first ring.
  function core(radius: number, tip: number, tint: number, alpha: number) {
    g.tube([0, 0, 0], [0, 0, 0.016], radius * 0.17, radius, tint, 10, -alpha, -alpha)
    g.tube([0, 0, 0.016], [0, 0, 1], radius, tip, tint, 10, -alpha, -alpha)
  }
  core(0.34, 0.32, violet, 0.16)
  core(0.23, 0.21, cobalt, 0.68)
  spokes(g, 12, 0.49, surf.light, -0.019)
  // A pair of twisting folds and interrupted loops build pressure around
  // the straight white centre. Keep every loop inside the normalized span.
  for (let i = 0; i < 4; i++) {
    const ink = i % 2 ? storm : surf
    for (let j = 0; j <= 84; j++) {
      const z = j / 84
      const a = (i * TAU) / 4 + z * 24
      const x = Math.cos(a), y = Math.sin(a)
      const spread = smooth(0, 0.023, z)
      const r = spread * (0.204 + 0.097 * Math.sin(a * 2.26))
      const w = spread * (0.127 + 0.058 * Math.cos(j * 1.34 + i))
      stroke(g, j, ink.thread, [x * r, y * r, z], [x * w, y * w, 0])
    }
  }
  for (const z of [0.014, 0.05, 0.141, 0.337, 0.625, 0.788, 0.986]) {
    const radius = 0.38 + 0.056 * Math.sin(z * 16)
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j <= 12; j++) {
        const t = j / 12
        const a = (i * TAU) / 3 + z * 18 + t * 1.94
        const x = Math.cos(a), y = Math.sin(a)
        const w = 0.146 * Math.sin(t * Math.PI)
        stroke(g, j, storm.blade, [x * radius, y * radius, z], [x * w, y * w, -0.05 * w])
      }
    }
  }
  core(0.156, 0.147, blue, 0.86)
  core(0.089, 0.101, ice, 1)
  return g
}

function blast() {
  const g = new Geometry()
  for (let plane = 0; plane < 3; plane++) {
    for (let i = 0; i < 7; i++) {
      const a = i * (TAU / 7)
      const first = g.positions.length
      const ink = plane === 1 ? storm : surf
      for (let k = 0; k <= 8; k++) {
        const angle = a + k * 0.094
        const x = Math.sin(angle), y = Math.cos(angle)
        const w = Math.sin(Math.PI * k / 8) * 0.214
        stroke(g, k, ink.blade, [x * 0.92, y * 0.92, 0], [-x * w, -y * w, 0])
      }
      for (let j = first; j < g.positions.length; j += 3) {
        const x = g.positions[j],
          y = g.positions[j + 1]
        if (plane === 1) {
          g.positions[j] = 0.63 * x
          g.positions[j + 2] = 0.776 * x
        }
        if (plane === 2) {
          g.positions[j + 1] = y * 0.19
          g.positions[j + 2] = y * 0.98
        }
      }
    }
  }
  return g
}

function muzzleFlash() {
  const g = new Geometry()
  spokes(g, 10, 0.51, amber, 0.11)
  for (let j = 0; j < 8; j++) {
    const a = (TAU * j) / 8
    const x = Math.cos(a), y = Math.sin(a)
    const reach = 0.51 + 0.19 * Math.sin(j * 9.79)
    for (let i = 0; i <= 6; i++) {
      const t = i / 6
      const w = 0.153 * Math.sin(t * Math.PI)
      const r = (j % 2 ? 0.268 : 0.062) * t
      stroke(g, i, j % 2 ? flame.blade : sun.blade, [x * r, y * r, reach * t], [x * w, y * w, 0])
    }
    if (j % 2) {
      arc(g, a - 0.41, a + 0.58, 0.153, 0.064, vermilion, 0.211)
      chips(g, [x * 0.32, y * 0.32, reach], 0.046, flame, j < 4 ? 1 : -1)
    }
  }
  glint(g, [0, 0, 0.15], 0.29, sun)
  g.tube([0, 0, 0], [0, 0, 0.62], 0.138, 0, sun.core, 6, -0.36, -1)
  return g
}

function casing() {
  const g = new Geometry()
  g.tube([0, 0, -0.042], [0, 0, 0.033], 0.021, 0.018, 0xf09821, 6)
  g.tube([0, 0, -0.045], [0, 0, -0.034], 0.024, 0.024, white, 6)
  g.tube([0, 0, 0.033], [0, 0, 0.041], 0.018, 0.012, 0xffda68, 6)
  g.tube([0, 0, 0.041], [0, 0, 0.039], 0.012, 0, 0x51260b, 6)
  return g
}

export function createRanged(material: Material, glow: Material, impact: (event: Impact) => boolean) {
  const flights = new Map<string, Flight>()
  const beams = new Map<Mesh, { shot: Beam; actor?: Actor; start: number; life: number }>()
  const flares = new Map<Actor, { heads: Mesh[]; limbs?: Mesh; bow: boolean; frost: boolean }>()
  const brass = new Map<Mesh, { start: number; actor: Actor; offset?: Vector3; velocity: Vector3 }>()
  const flashes = new Map<Mesh, number>()
  const blasts = new Map<Mesh, number>()
  const embedded = new Map<Mesh, number>()
  const aim = new Vector3()

  // Keep recent templates on the CPU, bounded even during long fights.
  // Only birth times differ, so each cast gets a private color stream.
  const templates = new Map<string, MeshBuffers>()
  function cast(key: string, name: string, start: number, build: () => Geometry, parent?: Mesh) {
    let data = templates.get(key)
    if (!data) {
      data = build().buffers()
      if (templates.size >= 12) templates.delete(templates.keys().next().value!)
      templates.set(key, data)
    }
    const colors = data.colors.slice()
    for (let i = 3; i < colors.length; i += 4) colors[i] = -2 - start
    return uploadMesh(name, glow, { ...data, colors }, parent)
  }

  function charge(actor: Actor) {
    const bow = actor.nocked.isVisible
    const frost = !!actor.twin
    const prior = flares.get(actor)
    if (!actor.focus || (!bow && !actor.staff.isVisible) || (prior?.bow === bow && prior.frost === frost)) return
    prior?.heads.forEach((mesh) => mesh.dispose())
    prior?.limbs?.dispose()
    const mesh = corona(bow, frost).mesh(bow ? "ignition" : "channel", glow, bow ? actor.nocked : actor.staff)
    mesh.position.z = bow ? -0.097 : crystalTip - 0.065
    const heads = [mesh]
    if (actor.twin) heads.push(mesh.clone("second ignition", actor.twin))
    const limbs = bow
      ? limbFire(frost).mesh(frost ? "blue bow flames" : "bow flames", glow, actor.stave)
      : undefined
    flares.set(actor, { heads, limbs, bow, frost })
  }

  function play(event: Missile | Beam | Impact, actor: Actor | undefined, start: number) {
    if (event.kind === "impact") {
      const flight = flights.get(event.id)
      if (flight && event.through) flight.contacts.push(event)
      else if (flight) flight.impact = event
      else contact(event, start)
      return
    }
    const v =
      event.kind === "beam"
        ? {
            x: event.end.x - event.origin.x,
            y: event.end.y - event.origin.y,
            z: event.end.z - event.origin.z,
          }
        : event.velocity
    const yaw = Math.atan2(v.x, v.z),
      pitch = Math.atan2(v.y, Math.hypot(v.x, v.z))
    const sniper = event.kind === "beam" && event.style === "sniper"
    if (event.kind === "arrow") actor?.loose(event.charged, yaw, pitch, start)
    else if (event.kind === "beam") {
      const recoil = sniper ? "bullet" : event.style === "lightning" ? "orb" : "beam"
      if (event.style !== "sky") actor?.fire(recoil, yaw, pitch, start)
    } else actor?.fire(event.kind, yaw, pitch, start)
    if ((event.kind === "bullet" || sniper) && actor) {
      const flash = cast("flash", "muzzle flare", start, () => timed(muzzleFlash(), 0, 0.085, 0.54), actor.gun)
      flash.position.copyFrom(sniper ? sniperPoint : muzzlePoint)
      if (sniper) flash.scaling.setAll(1.58)
      flash.rotation.z = start * 37
      flashes.set(flash, start + 0.085)
      const shell = cast("brass", "spent brass", start, () => timed(casing(), 0, 0.63, 0.63))
      const yawOffset = yaw + 1.98 + 0.16 * Math.sin(start * 33)
      const velocity = new Vector3(
        2.84 * Math.sin(yawOffset),
        2.38 + 0.66 * Math.sin(start * 42),
        2.84 * Math.cos(yawOffset),
      )
      brass.set(shell, { start, actor, velocity })
    }
    if (event.kind === "beam") {
      const { style } = event
      const life = sniper ? 0.19 : style === "lightning" ? 0.24 : style === "sky" ? 0.58 : 0.45
      // Only the fork pattern is quantized. The live transform still aims
      // exactly from the current muzzle to the server-authoritative endpoint.
      const length = !style || sniper ? 0 : Math.hypot(v.x, v.y, v.z)
      const span = length < 2 ? length : Math.round(length * 2) / 2
      const mesh = cast((style ?? "beam") + span, style ?? "piercing beam", start, () => {
        const g = !style ? lance() : style === "sniper" ? sniperTrace() : lightning(style, span)
        return timed(g, 0, life, 0.48)
      })
      beams.set(mesh, { shot: event, actor, start, life })
      return
    }
    const mesh = flightHead(event, material, glow)
    mesh.position.copyFromFloats(event.origin.x, event.origin.y, event.origin.z)
    mesh.rotation.y = yaw
    mesh.rotation.x = -pitch
    const trail = trailFor(event).mesh(glow, mesh)
    // Keep the broadhead exposed in profile, even inside a charged plume.
    if (event.kind === "arrow") {
      trail.position.z = event.charged ? -0.285 : -0.211
      // Leave a dark gap between the two bright trails when viewed downrange.
      if (event.blue) trail.scaling.x = trail.scaling.y = 0.58
    }
    flights.set(event.id, { shot: event, actor, mesh, start, trail, contacts: [] })
  }

  function contact(event: Impact, time: number) {
    if (event.attack === "orb") {
      const shell = cast("blast", "spell shockwave", time, () => timed(blast(), 0, 0.345, 0.19))
      shell.position.set(event.at.x, event.at.y, event.at.z)
      shell.scaling.setAll(0.03)
      blasts.set(shell, time)
    }
    return impact(event)
  }

  function update(time: number) {
    for (const [actor, { heads, bow, limbs, frost }] of flares) {
      if (actor.root.isDisposed() || !actor.root.isEnabled() || actor.focus <= 0 || !heads[0].parent) {
        heads.forEach((mesh) => mesh.dispose())
        limbs?.dispose()
        flares.delete(actor)
        continue
      }
      const flare = (0.23 + 0.77 * actor.focus) * (1.03 + Math.sin(time * 27) * 0.083)
      for (const mesh of heads) {
        mesh.rotation.z = time * (bow ? 7 : 4)
        mesh.scaling.setAll(frost ? 0.53 * flare : flare)
      }
      if (limbs) {
        limbs.scaling.set(0.81 + 0.24 * Math.sin(time * 29), 1 + 0.047 * Math.cos(time * 21), 1)
        limbs.scaling.scaleInPlace(smooth(0.18, 1, actor.focus))
        limbs.rotation.y = 0.165 * Math.sin(time * 18)
      }
    }
    for (const [mesh, shot] of brass) {
      const age = time - shot.start
      if (age >= 0.63 || (!shot.offset && shot.actor.root.isDisposed())) {
        mesh.dispose()
        brass.delete(mesh)
        continue
      }
      shot.offset ??= Vector3.TransformCoordinates(ejectPort, shot.actor.gun.computeWorldMatrix(true))
      mesh.position.copyFrom(shot.offset)
      shot.velocity.scaleAndAddToRef(age, mesh.position)
      mesh.position.y -= (GRAVITY * age * age) / 2
      mesh.rotation.set(27 * age, 15 * age + shot.start, 9 * age)
    }
    for (const group of [flashes, embedded]) {
      for (const [mesh, until] of group)
        if (time >= until) {
          mesh.dispose()
          group.delete(mesh)
        }
    }
    for (const [mesh, start] of blasts) {
      const t = (time - start) / 0.345
      if (t >= 1) {
        mesh.dispose()
        blasts.delete(mesh)
      } else {
        mesh.scaling.setAll(BLAST_RADIUS * (1 - (1 - t) ** 3))
        mesh.rotation.y = t * 1.07
      }
    }
    for (const [mesh, { shot, actor, start, life }] of beams) {
      const age = (time - start) / life
      if (age >= 1) {
        mesh.dispose()
        beams.delete(mesh)
        continue
      }
      const sniper = shot.style === "sniper"
      const prop = sniper ? actor?.gun : actor?.staff
      if (shot.style !== "sky" && prop?.isVisible && !prop.isDisposed()) {
        const point = sniper ? sniperPoint : crystal
        Vector3.TransformCoordinatesToRef(point, prop.computeWorldMatrix(true), mesh.position)
      } else mesh.position.set(shot.origin.x, shot.origin.y, shot.origin.z)
      aim.set(shot.end.x, shot.end.y, shot.end.z).subtractInPlace(mesh.position)
      mesh.rotation.set(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)), Math.atan2(aim.x, aim.z), age * 4.18)
      const width = (sniper ? 1 : 0.35 + 0.71 * smooth(0, 0.15, age)) * (1 - smooth(0.52, 1, age))
      mesh.scaling.set(width, width, aim.length())
    }
    for (const [id, flight] of flights) {
      const { mesh, trail, shot, start, impact: hit, contacts, actor } = flight
      let elapsed = time - start
      const { range, speed } = missiles[shot.kind]
      const duration = hit ? Math.max(shot.kind === "bullet" ? 0.079 : 0.115, hit.age ?? 0) : Infinity
      // At low frame rates both packets can arrive before a single draw.
      // Show a travelling tracer once without replaying shots after a long pause.
      if (!flight.seen && elapsed >= duration && elapsed < duration + 0.22) elapsed = 0.72 * duration
      if (elapsed > 0.008) flight.seen = true
      // The server cancels in-flight shots on death or departure. Preserve
      // confirmed impacts even if the old avatar vanished between frames.
      const cancelled = !hit && actor?.root.isDisposed()
      while (contacts.length && (cancelled || (contacts[0].age ?? 0) <= elapsed)) contact(contacts.shift()!, time)
      if (cancelled || (!hit && elapsed > range / speed)) {
        mesh.dispose()
        flights.delete(id)
        continue
      }
      const t = hit && hit.age !== undefined ? hit.age * Math.min(1, elapsed / duration) : elapsed
      const p = arrowPosition(shot.origin, shot.velocity, t)
      mesh.position.set(p.x, p.y, p.z)
      // Catch the first rendered muzzle pose. Converge on the server line
      // over the first few metres, always reaching a close impact exactly.
      if (actor && !actor.root.isDisposed() && shot.kind !== "arrow") {
        const gun = shot.kind === "bullet"
        const prop = gun ? actor.gun : actor.staff
        if (!flight.socket && prop.isVisible && elapsed < 0.08) {
          Vector3.TransformCoordinatesToRef(
            gun ? muzzlePoint : crystal,
            prop.computeWorldMatrix(true),
            socket,
          )
          flight.socket = socket.subtractFromFloats(shot.origin.x, shot.origin.y, shot.origin.z)
        }
        const ease = 1 - smooth(0, Math.min(duration, gun ? 0.091 : 0.17), elapsed)
        flight.socket?.scaleAndAddToRef(ease, mesh.position)
      }
      // A nearby impact must not leave a full-length trail behind the shooter.
      trail.scaling.z = Math.max(0.001, Math.min(1, (t * speed + trail.position.z) / trailFor(shot).length))
      if (shot.kind === "orb") mesh.rotation.z = 7 * elapsed
      else if (shot.kind === "arrow" && (shot.charged || shot.blue)) trail.rotation.z = 12 * elapsed
      if (hit && elapsed >= duration) {
        const wet = contact(hit, time)
        trail.dispose()
        mesh.position.set(hit.at.x, hit.at.y, hit.at.z)
        if (shot.kind !== "arrow" || wet || hit.hit || hit.at.y < 0.08) mesh.dispose()
        else embedded.set(mesh, time + 4)
        flights.delete(id)
      }
    }
  }
  return { play, update, charge }
}
