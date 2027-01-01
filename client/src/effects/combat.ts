import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData.js"
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import { strikeTiming, type Effect, type Strike } from "../../../shared/actions.js"
import { MAX_STACKS } from "../../../shared/runes.js"
import type { Player } from "../../../server/state.js"
import { Geometry, TAU, type XYZ } from "../rendering/geometry.js"
import { shader, vertex } from "../rendering/shaders.js"
import type { createTraveler } from "../characters/traveler.js"
import { bladeTip } from "../characters/weapons.js"
import { claymoreTip } from "../characters/heavy.js"
import { heavyStrike } from "../animation/heavy-motion.js"
import { createRanged, timed } from "./ranged.js"
import { createHeavy } from "./heavy.js"
import { beaconEffects } from "./beacon.js"
import { runeMarks } from "./runes.js"
import { chips, flame, glint, pixelLight, storm, stroke, sun, surf, tide, wave, type Paint } from "./strokes.js"
import { createShards } from "./shards.js"

type Actor = ReturnType<typeof createTraveler>
type Impact = Extract<Effect, { kind: "impact" }>
type Attack = Extract<Effect, { kind: Strike }>
const aqua = 0x32eaff,
  gold = 0xffb437,
  jade = 0x46ffbf
const cuts = [surf, tide, sun, storm]

function strikePaint(attack: Attack) {
  if (attack.rate || attack.kind === "punch") return flame
  if (attack.kind === "spin") return sun
  if (attack.kind === "dash") return surf
  if (attack.kind === "airDash") return storm
  return heavyStrike(attack.kind) ? tide : cuts[attack.variant] ?? surf
}

function strikeDuration(attack: Attack) {
  return strikeTiming(attack.kind, attack.variant).seconds / (attack.rate ?? 1)
}

// Keep two broken crests in the continuous trail's vertex buffer. Orient
// them from the live blade so changes in spin speed cannot leave them behind.
function whirlCrests(g: Geometry, ink: Paint) {
  const offset = g.positions.length
  for (const side of [-1, 1]) {
    const point = (a: number, r: number, y: number): XYZ =>
      [side * r * Math.sin(a), y, side * r * Math.cos(a)]
    for (let band = 0; band < 2; band++) {
      for (let i = 0; i <= 16; i++) {
        const t = i / 16
        const a = 0.03 + t * TAU * (band ? 0.28 : 0.413) + band * 0.53
        const r = 1 + 0.065 * band - 0.22 * t * t
        const w = Math.sin(t * Math.PI) * (band ? 0.042 : 0.123)
        const lift = 0.16 + 0.21 * band - t * 0.55
        stroke(g, i, ink.thread, point(a, r, lift), point(a, -w, w * 1.9))
      }
    }
    glint(g, point(0.56, 1.034, 0.225), 0.081, ink)
    for (const a of [0.31, 0.94, 1.68]) chips(g, point(a, 1.048, 0.3 - 0.16 * a), 0.019, ink, side)
  }
  const local = g.positions.slice(offset)
  return (positions: Float32Array, center: Vector3, tip: Vector3) => {
    const dx = tip.x - center.x
    const dz = tip.z - center.z
    const height = Math.max(center.y + 0.42, tip.y - 0.14)
    for (let i = 0; i < local.length; i += 3) {
      const x = local[i], z = local[i + 2]
      positions[offset + i] = center.x + x * dz + z * dx
      positions[offset + i + 1] = height + local[i + 1]
      positions[offset + i + 2] = center.z + z * dz - x * dx
    }
  }
}

// A swept ribbon samples actual weapon transforms. Keep the leading edge sharp
// and collapse old samples to the tip to give each swing a tapered tail.
function ribbon(material: Material, actor: Actor, attack: Attack, start: number) {
  const fist = attack.kind === "punch"
  const heavy = heavyStrike(attack.kind)
  const whirl = attack.kind === "whirl"
  const source = fist ? actor.hands[attack.variant % 2] : heavy ? actor.greatsword : actor.blade
  const mesh = new Mesh(attack.kind + " arc", material.getScene())
  const g = new Geometry()
  const rows = 20
  const ink = strikePaint(attack)
  const profile = ink.blade
  for (let i = 0; i < rows; i++) stroke(g, i, profile, [0, 0, 0], [0, 0, 0])
  const crests = whirl ? whirlCrests(g, ink) : undefined
  const data = new VertexData()
  const positions = new Float32Array(g.positions)
  data.positions = positions
  data.indices = g.indices
  data.colors = g.colors
  data.normals = g.normals
  data.applyToMesh(mesh, true)
  mesh.material = material
  mesh.alwaysSelectAsActiveMesh = true
  mesh.isPickable = false
  const samples: { tip: Vector3; inside: Vector3; time: number }[] = []
  const duration = strikeDuration(attack)
  const life = (attack.kind === "spin" || heavy ? 0.29 : fist ? 0.119 : 0.205) / (attack.rate ?? 1)
  const edge = new Vector3()
  const localTip = fist
    ? new Vector3(0, 0.119, 0.103)
    : new Vector3(0.055, (heavy ? claymoreTip : bladeTip) + 0.216, 0)
  const localInside = fist
    ? new Vector3(0, -0.127, -0.02)
    : new Vector3(0, attack.kind === "spin" ? 0.29 : 0.52, 0)
  function update(time: number) {
    if (actor.root.isDisposed()) return false
    const t = (time - start) / duration
    if (whirl ? !actor.whirling : !actor.striking(start) || t > 1.15) return false
    if (heavy && !actor.greatsword.isVisible) {
      mesh.isVisible = false
      return true
    }
    const mark = strikeTiming(attack.kind, attack.variant).contact
    if (
      whirl ||
      (t > (fist ? mark - 0.23 : 0.17) && t < (fist ? mark + 0.13 : attack.kind === "spin" ? 0.9 : 0.74))
    ) {
      const transform = source.computeWorldMatrix(true)
      samples.unshift({
        tip: Vector3.TransformCoordinates(localTip, transform),
        inside: Vector3.TransformCoordinates(localInside, transform),
        time,
      })
    }
    while (samples.length && (samples.length > rows || time - samples[samples.length - 1].time > life))
      samples.pop()
    mesh.isVisible = samples.length > 1
    if (!mesh.isVisible) return true
    for (let i = 0; i < rows; i++) {
      const { tip, inside, time: birth } = samples[Math.min(i, samples.length - 1)]
      const w = Math.max(0, 1 - (time - birth) / life)
      for (let j = 0; j < profile.length; j++) {
        const fraction = profile[j][0] * w
        Vector3.LerpToRef(tip, inside, fraction, edge)
        if (attack.kind === "spin" || whirl) edge.y -= fraction * (whirl ? 0.53 : 0.32)
        edge.toArray(positions, (i * profile.length + j) * 3)
      }
    }
    crests?.(positions, actor.root.position, samples[0].tip)
    mesh.updateVerticesData("position", positions)
    return true
  }
  return { mesh, update, whirl: whirl ? actor : undefined }
}

// Thin tapered bands carry the direction of travel even when viewed from
// directly behind. The airborne attack rolls its wake around the tucked leg.
function slipstream(material: Material, actor: Actor, air: boolean) {
  const g = new Geometry()
  for (let i = 0; i < (air ? 16 : 12); i++) {
    const a = i * 2.4
    const len = (air ? 6.9 : 5.2) * (0.68 + 0.32 * Math.sin(i * 3.51))
    const radius = 0.4 + 0.043 * i
    const ink = i % 4 === 0 ? sun : air ? storm : surf
    for (let j = 0; j <= 16; j++) {
      const t = j / 16
      const b = a + (air ? 2.65 : 0.39) * t
      const x = Math.cos(b), y = Math.sin(b)
      const r = radius * (0.69 + 0.57 * t)
      const w = (i % 3 === 0 ? 0.19 : 0.095) * Math.sin(t * Math.PI)
      const z = 0.828 - len * t - 0.17 * (i % 4)
      stroke(g, j, i % 3 === 0 ? ink.blade : ink.thread, [x * r, y * r, z], [x * w, y * w, -w])
    }
    if (i % 3 === 1) glint(g, [Math.cos(a) * radius, Math.sin(a) * radius, -len * 0.49], 0.094, ink)
    if (i % 2) chips(g, [Math.cos(a) * radius, Math.sin(a) * radius, -len * 0.68], 0.047, ink, i % 3 ? 1 : -1)
  }
  const mesh = g.mesh("slipstream", material, actor.root)
  mesh.position.set(0, air ? 0.93 : 1.02, 0)
  mesh.isVisible = false
  return mesh
}

export function createEffects(material: Material, splash?: (at: Impact["at"]) => boolean) {
  const glow = shader(
    material.getScene(),
    "swept light",
    "precision highp float;" +
      vertex +
      `
    uniform float time;
    void main(){
      vec3 p=position;
      float alpha=color.a<0. ? -color.a : .91;
      if(color.a < -1.5){
        float t=clamp((time + color.a + 2.)/normal.y,0.,1.);
        alpha=normal.x*(1.-smoothstep(normal.z,1.,t));
      } else if(color.a>0.){
        float t=clamp((time-color.a)/.43,0.,1.);
        float lift=t*(2.-t);
        p.xy*=mix(normal.y,1.,lift);
        p.z=p.z*(1.-t*t)+normal.z*lift;
        alpha=normal.x*(1.-smoothstep(.22,.98,t));
      }
      vColor=vec4(color.rgb,alpha);
      gl_Position=viewProjection*world*vec4(p,1.);
    }
  `,
    pixelLight,
  )
  glow.alpha = 0.99
  const ranged = createRanged(material, glow, impact)
  const heavy = createHeavy(material, glow)
  const beacon = beaconEffects(glow)
  const shards = createShards(material.getScene())
  const arcs = new Set<ReturnType<typeof ribbon>>()
  const whirls = new Set<Actor>()
  const marks = new WeakMap<TransformNode, Mesh>()
  const fading = new Map<Mesh, number>()
  const accents = new Set<{ actor: Actor; event: Attack; start: number }>()
  const wakes = new Set<{
    actor: Actor
    mesh: Mesh
    start: number
    duration: number
    air: boolean
    dust: number
  }>()

  let clock = 0

  function status(root: TransformNode, p: Player, time: number) {
    const visible = !p.car && !p.ride && !p.ridingLift && !p.climbing
    const kind = visible && (p.slowMs > 0 ? "slow" : p.stacks === MAX_STACKS ? "frenzy" : p.buff)
    let mesh = marks.get(root)
    if (mesh && mesh.name !== kind) {
      mesh.dispose()
      marks.delete(root)
      mesh = undefined
    }
    if (!kind) return
    if (!mesh) {
      mesh = runeMarks(kind).mesh(kind, glow, root)
      marks.set(root, mesh)
    }
    mesh.rotation.y = time * (kind === "slow" ? -0.93 : kind === "frenzy" ? 4.63 : 1.9) - root.rotation.y
    mesh.position.y = kind === "slow" ? 0.15 : 0.35 + 0.076 * Math.sin(time * 6)
  }
  function burst(position: Vector3, color: number, size: number, count: number, dust = false) {
    shards.burst(position, color, size, count, dust, clock)
  }

  function impact(event: Impact) {
    const at = new Vector3(event.at.x, event.at.y, event.at.z)
    const slam = event.attack === "plunge"
    const charged = event.attack === "superBomb"
    const wet = !event.hit && splash?.(event.at)
    if (slam || charged || event.attack === "bomb") {
      heavy.detonate(event.id, event.at, clock, slam, charged)
      burst(at, slam ? jade : 0xff5327, charged ? 6.9 : 5, charged ? 58 : 47)
      burst(at, slam ? gold : 0xffae29, slam ? 3.7 : 4.6, 32, true)
      return !!wet
    }
    if (wet) return true
    if (event.attack === "orb") {
      burst(at, 0xb458ff, 2.86, 41)
      burst(at, aqua, 1.65, 23)
    } else if (event.attack === "storm" || event.attack === "lightning") {
      burst(at, 0x9d67ff, event.attack === "storm" ? 2.94 : 1.66, 26)
      burst(at, aqua, 1.32, 14)
    } else if (event.attack === "sniper") {
      burst(at, gold, 1.94, 23)
      burst(at, 0x53abff, 1.16, 12)
    } else if (event.attack === "frostArrow" || event.attack === "frostFireArrow") {
      burst(at, 0x246cff, event.attack === "frostFireArrow" ? 2.18 : 1.34, 17)
      burst(at, aqua, 0.95, 11)
    } else if (event.attack === "beam") burst(at, 0x59f1ff, 1.83, 34)
    else if (event.attack === "bullet") burst(at, event.hit ? 0xff782f : gold, 0.678, 12)
    else if (event.attack === "fireArrow") {
      burst(at, 0xff3418, 1.93, 29)
      burst(at, 0xffa021, 1.04, 16)
    } else burst(at, event.hit ? 0xff8332 : event.at.y < 0.08 ? aqua : gold, 1.29, 32)
    return false
  }

  // Broad contact crescents hold the plane of the cut for a fraction of a
  // second. The inner white edge stays visible even head-on at low frame rates.
  function slash(actor: Actor, event: Attack, time: number) {
    const spin = event.kind === "spin"
    const cleave = event.kind === "cleave"
    const g = new Geometry()
    const ink = strikePaint(event)
    const tilt = cleave
      ? event.variant % 2
        ? -0.124
        : 0.411
      : spin
        ? 0.098
        : [0.365, -0.141, 1.465, -0.539][event.variant]
    const radius = spin ? 2.56 : cleave ? 2.836 : 2.173
    const span = spin ? 1.97 : 2.535
    const depth = spin ? 0.73 : cleave ? 0.79 : 0.56
    const point = (a: number, r: number, lift = 0): XYZ => {
      const x = Math.sin(a) * r
      return [x * Math.cos(tilt), x * Math.sin(tilt) + lift, Math.cos(a) * r]
    }
    // Split the orbit into scythes with a leading star, an echo outside
    // the blade and short hooked streaks breaking away from the inner rim.
    for (let sector = 0; sector < (spin ? 3 : 1); sector++) {
      const start = spin ? sector * (2 * Math.PI / 3) : -span / 2
      const arc = (t: number) => start + span * (event.variant % 2 ? 1 - t : t)
      const rise = (t: number) => (spin ? 0.37 : 0.12) * (t - 0.5)
      for (let band = 0; band < 2; band++) {
        for (let i = 0; i <= 36; i++) {
          const t = i / 36
          const a = arc(band ? 0.14 + 0.81 * t : t)
          const w = Math.sin(t * Math.PI) * (band ? 0.129 : depth) * (1.34 - t * 0.68)
          const r = radius + (band ? 0.21 : 0) - depth * 0.46 * (1 - t) ** 3
          stroke(g, i, band ? ink.thread : ink.blade,
            point(a, r, rise(t) + band * 0.08), point(a, -w, -w * 0.21))
        }
      }
      for (let j = 0; j < 5; j++) {
        const end = 0.31 + j * 0.149
        for (let i = 0; i <= 10; i++) {
          const t = i / 10
          const a = arc(end - t * (0.133 + (j % 3) * 0.028))
          const w = depth * Math.sin(t * Math.PI) * 0.39
          const r = radius - depth * (0.22 + (j % 2 ? 0.81 : 1.21) * Math.sin(t * 2.05))
          stroke(g, i, ink.thread, point(a, r, rise(end) - 0.25 * t), point(a, -w, w * 0.46))
        }
        if (j !== 2) glint(g, point(arc(end), radius + 0.12, rise(end)), j === 4 ? 0.165 : 0.062, ink)
      }
      for (let j = 0; j < 9; j++) {
        const t = 0.11 + j * 0.102
        const r = radius + 0.121 + 0.097 * Math.cos(j * 7.79)
        const h = rise(t) + 0.105 * Math.sin(j * 4.3)
        chips(g, point(arc(t), r, h), 0.028 + 0.013 * (j % 3), ink, j % 2 ? 1 : -1)
      }
    }
    const life = (spin || cleave ? 0.377 : 0.227) / (event.rate ?? 1)
    const mesh = timed(g, time, life, 0.11).mesh(spin ? "sweep" : "cut edge", glow)
    mesh.position.copyFrom(actor.root.position)
    mesh.position.y += Math.min(
      1.14,
      Math.max(0.35, actor.head.getAbsolutePosition().y - mesh.position.y - 0.58),
    )
    mesh.rotation.y = event.yaw
    fading.set(mesh, time + life)
  }

  // Short arcs expand in the plane of the strike, so a head-on thrust is
  // still visible when the shoulder hides the fist or blade.
  function shock(at: Vector3, event: Attack, actor: Actor, start: number) {
    const dash = event.kind === "dash" || event.kind === "airDash"
    const g = wave(strikePaint(event), start, dash ? 1.42 : 0.635, dash ? -0.56 : 0.46, 3)
    const mesh = g.mesh("pressure wave", glow, dash ? actor.root : undefined)
    mesh.rotation.z = event.variant * 0.64
    if (dash) mesh.position.set(0.09, event.kind === "airDash" ? 0.96 : 1.07, 1.86)
    else {
      mesh.position.copyFrom(at)
      mesh.rotation.y = event.yaw
      if (event.variant === 3) mesh.rotation.x = -0.55
    }
    mesh.alwaysSelectAsActiveMesh = true
    fading.set(mesh, start + 0.43)
  }

  function play(event: Effect, actor?: Actor, start = performance.now() / 1000) {
    clock = start
    if (event.kind === "burst") {
      actor?.burst(event.style, start)
      const jump = event.style === "jump"
      const crest = jump ? wave(surf, start, 1.36, 0.12, 6) : wave(flame, start, 1.65, -0.53, 5)
      const mesh = crest.mesh(jump ? "updraft" : "breakthrough", glow)
      mesh.position.set(event.at.x, event.at.y + (jump ? 0 : 0.89), event.at.z)
      mesh.rotation.set(jump ? Math.PI / 2 : 0, event.yaw, 0)
      mesh.alwaysSelectAsActiveMesh = true
      fading.set(mesh, start + 0.43)
      burst(mesh.position, jump ? aqua : 0xff653f, 1.14, 19)
    } else if (event.kind === "throw") actor?.throwBomb(event.charged, start)
    else if (event.kind === "bomb") heavy.launch(event, actor, start)
    else if (event.kind === "fuse") heavy.fuse(event)
    else if (!("variant" in event)) ranged.play(event, actor, start)
    else if (actor) {
      // The pose and all its trails share one start time so interrupted
      // attacks cannot leave effects attached to a new weapon.
      const continuing = event.kind === "whirl" && whirls.has(actor)
      actor.strike(event.kind, event.yaw, event.variant, start, event.rate)
      if (event.kind === "whirl") whirls.add(actor)
      if (!continuing) arcs.add(ribbon(glow, actor, event, start))
      if (event.kind !== "plunge") accents.add({ actor, event, start })
      if (event.kind === "dash" || event.kind === "airDash") {
        const air = event.kind === "airDash"
        wakes.add({
          actor,
          mesh: slipstream(glow, actor, air),
          start,
          duration: strikeDuration(event),
          air,
          dust: start,
        })
      }
    }
  }

  function update(time: number) {
    clock = time
    glow.setFloat("time", time)
    for (const [mesh, until] of fading)
      if (time >= until) {
        mesh.dispose()
        fading.delete(mesh)
      }
    for (const arc of arcs)
      if (!arc.update(time)) {
        if (arc.whirl) whirls.delete(arc.whirl)
        arc.mesh.dispose()
        arcs.delete(arc)
      }
    for (const wake of wakes) {
      const { mesh, start, duration, air } = wake
      const t = (time - start) / duration
      if (wake.actor.root.isDisposed() || !wake.actor.striking(start) || t > 0.911) {
        mesh.dispose()
        wakes.delete(wake)
        continue
      }
      const extent = Math.min(1, (t - 0.102) * 5.7, (0.911 - t) * 4)
      mesh.isVisible = extent > 0
      if (!mesh.isVisible) continue
      mesh.scaling.set(Math.sqrt(extent), Math.sqrt(extent), extent)
      mesh.rotation.z = air ? t * 2.64 : 0
      if (!air && time - wake.dust > 0.069) {
        const source = mesh.parent as TransformNode
        if (!splash?.(source.position)) burst(source.position, 0xd7b589, 0.9, 8, true)
        wake.dust = time
      }
    }
    for (const accent of accents) {
      const { actor, event, start } = accent
      if (actor.root.isDisposed() || !actor.striking(start)) {
        accents.delete(accent)
        continue
      }
      const timing = strikeTiming(event.kind, event.variant)
      if ((time - start) / strikeDuration(event) < (event.kind === "spin" ? 0.512 : timing.contact)) continue
      const punch = event.kind === "punch"
      const broad = heavyStrike(event.kind)
      const source = punch ? actor.hands[event.variant % 2] : broad ? actor.greatsword : actor.blade
      const at = Vector3.TransformCoordinates(
        new Vector3(0, punch ? 0 : broad ? claymoreTip : bladeTip, punch ? 0.07 : 0),
        source.computeWorldMatrix(true),
      )
      if (punch || event.kind === "dash" || event.kind === "airDash") shock(at, event, actor, time)
      else if (event.kind !== "whirl") slash(actor, event, time)
      burst(
        at,
        punch ? 0xff8639 : broad ? jade : event.kind === "spin" ? gold : aqua,
        punch ? 0.86 : 0.773,
        punch ? 19 : 15,
      )
      if (
        (event.kind === "spin" || event.kind === "dash" || event.kind === "whirl") &&
        !splash?.(actor.root.position)
      )
        burst(actor.root.position, 0xdec898, 1.36, 18, true)
      accents.delete(accent)
    }
    ranged.update(time)
    heavy.update(time)
    beacon.update(time)
    shards.update(time)
  }
  return {
    beacon,
    status,
    charge(actor: Actor) {
      if (actor.bomb.isVisible) heavy.charge(actor)
      else ranged.charge(actor)
    },
    play,
    update,
    dust(actor: Actor, step: "launch" | "land") {
      const launch = step === "launch"
      burst(actor.root.position, launch ? 0xffdf8e : 0xe6bd7a, launch ? 1.18 : 0.85, launch ? 22 : 16, true)
    },
  }
}
