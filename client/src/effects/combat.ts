import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData.js"
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import { strikeTiming, type Effect, type Strike } from "../../../shared/actions.js"
import { MAX_STACKS } from "../../../shared/runes.js"
import type { Player } from "../../../server/state.js"
import { Geometry } from "../rendering/geometry.js"
import { shader, vertex } from "../rendering/shaders.js"
import type { createTraveler } from "../characters/traveler.js"
import { bladeTip } from "../characters/weapons.js"
import { claymoreTip } from "../characters/heavy.js"
import { heavyStrike } from "../animation/heavy-motion.js"
import { createRanged, timed } from "./ranged.js"
import { createHeavy } from "./heavy.js"
import { beaconEffects } from "./beacon.js"
import { movementWave, runeMarks } from "./runes.js"

type Actor = ReturnType<typeof createTraveler>
type Impact = Extract<Effect, { kind: "impact" }>
type Attack = Extract<Effect, { kind: Strike }>
const white = 0xfffce0,
  aqua = 0x32eaff,
  gold = 0xffb437,
  jade = 0x46ffbf
const cuts = [0x44ddff, 0x47ffca, 0xffbb46, 0x8bdfff]

function strikeDuration(attack: Attack) {
  return strikeTiming(attack.kind, attack.variant).seconds / (attack.rate ?? 1)
}

// A swept ribbon samples actual weapon transforms. Keep the leading edge sharp
// and collapse old samples to the tip to give each swing a tapered tail.
function ribbon(material: Material, actor: Actor, attack: Attack, start: number) {
  const fist = attack.kind === "punch"
  const dash = attack.kind === "dash" || attack.kind === "airDash"
  const heavy = heavyStrike(attack.kind)
  const whirl = attack.kind === "whirl"
  const source = fist ? actor.hands[attack.variant % 2] : heavy ? actor.greatsword : actor.blade
  const mesh = new Mesh(attack.kind + " arc", material.getScene())
  const g = new Geometry()
  const rows = 20
  const accent = heavy
    ? jade
    : attack.kind === "spin"
      ? gold
      : dash
        ? aqua
        : fist
          ? 0xff8446
          : cuts[attack.variant]
  for (let i = 0; i < rows; i++) {
    const k = g.point(0, 0, 0, accent, 0, 1, 0, -0.61)
    g.point(0, 0, 0, white, 0, 1, 0, -0.97)
    g.point(0, 0, 0, accent, 0, 1, 0, -0.015)
    if (i) {
      g.quad(k - 3, k - 2, k + 1, k)
      g.quad(k - 2, k - 1, k + 2, k + 1)
    }
  }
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
      tip.toArray(positions, i * 9)
      Vector3.LerpToRef(tip, inside, 0.29 * w, edge)
      edge.toArray(positions, i * 9 + 3)
      Vector3.LerpToRef(tip, inside, w, edge)
      if (attack.kind === "spin" || whirl) edge.y += w * 0.285
      edge.toArray(positions, i * 9 + 6)
    }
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
    const radius = 0.26 + 0.057 * i
    for (let j = 0; j <= 12; j++) {
      const t = j / 12
      const b = a + (air ? 2.1 : 0.24) * t
      const r = radius * (0.63 + 0.53 * t)
      const width = (i % 3 === 0 ? 0.136 : 0.091) * Math.sin(t * Math.PI)
      const z = 0.828 - len * t - 0.17 * (i % 4)
      const k = g.point(Math.cos(b) * r, Math.sin(b) * r, z, white, 0, 1, 0, -0.86)
      g.point(
        Math.cos(b) * (r + width),
        Math.sin(b) * (r + width),
        z,
        i % 3 === 0 ? gold : aqua,
        0,
        1,
        0,
        -0.29,
      )
      if (j) g.quad(k - 2, k - 1, k + 1, k)
    }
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
        p=p*(1.-t*t)+normal*t*(2.-t);
        p.y-=.36*t*t;
        alpha*=1.-smoothstep(.22,.98,t);
      }
      vColor=vec4(color.rgb,alpha);
      gl_Position=viewProjection*world*vec4(p,1.);
    }
  `,
    `precision highp float;
    varying vec4 vColor;
    void main(){gl_FragColor=vColor;}
  `,
  )
  glow.alpha = 0.99
  const ranged = createRanged(material, glow, impact)
  const heavy = createHeavy(material, glow)
  const beacon = beaconEffects(glow)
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
  // Each shard uses one velocity shared by its vertices. Short dust flakes and
  // long diamond flashes are animated in the same draw call.
  function burst(position: Vector3, color: number, size: number, count: number, dust = false) {
    const g = new Geometry()
    const start = clock
    for (let i = 0; i < count; i++) {
      const a = i * 2.4
      const radius = size * (0.38 + 0.69 * Math.random())
      const x = Math.sin(a) * radius,
        z = Math.cos(a) * radius
      const y = dust ? 0.36 + Math.random() * 0.4 : (Math.random() - 0.27) * size
      const tint = i % 3 === 0 ? white : color
      const w = (0.009 + 0.021 * Math.random()) * Math.sqrt(size)
      const base = g.positions.length / 3
      const scale = dust ? 0.045 : i % 3 === 0 ? 0.41 : 0.155
      g.tube([0, 0, 0], [x * scale, y * scale, z * scale], w, 0, tint, 4)
      g.tube([0, 0, 0], [-x * scale * 0.56, -y * scale * 0.56, -z * scale * 0.56], w, 0, tint, 4)
      for (let k = base; k < g.positions.length / 3; k++) {
        g.normals[k * 3] = x
        g.normals[k * 3 + 1] = y
        g.normals[k * 3 + 2] = z
        g.colors[k * 4 + 3] = start
      }
    }
    const mesh = g.mesh("shards", glow)
    mesh.position.copyFrom(position)
    mesh.alwaysSelectAsActiveMesh = true
    fading.set(mesh, start + 0.43)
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
    const tint = event.rate ? 0xff6842 : cleave ? jade : spin ? gold : cuts[event.variant]
    const tilt = cleave
      ? event.variant % 2
        ? -0.124
        : 0.411
      : spin
        ? 0.098
        : [0.365, -0.141, 1.465, -0.539][event.variant]
    const row = (a: number, r: number, color: number, opacity: number) => {
      const x = Math.sin(a) * r
      return g.point(x * Math.cos(tilt), x * Math.sin(tilt), Math.cos(a) * r, color, 0, 1, 0, -opacity)
    }
    for (let j = 0; j < (spin ? 3 : 2); j++) {
      const outer = j === 1 && !spin
      const span = spin ? 1.859 : outer ? 1.93 : 2.535
      const start = spin ? j * 2.094 : -span / 2 + (outer ? 0.217 : 0)
      for (let i = 0; i <= 32; i++) {
        const t = i / 32
        const a = start + span * t
        const w = Math.sin(t * Math.PI) * (outer ? 0.086 : cleave ? 0.674 : 0.381)
        const r = (spin ? 2.56 : outer ? 2.373 : 2.173) + (cleave ? 0.663 : 0)
        const k = row(a, r, tint, 0.72)
        row(a, r - w * 0.27, white, 0.98)
        row(a, r - w, tint, 0.028)
        if (i) {
          g.quad(k - 3, k - 2, k + 1, k)
          g.quad(k - 2, k - 1, k + 2, k + 1)
        }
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
    const g = new Geometry()
    const radius = dash ? 1.42 : 0.635
    for (let arc = 0; arc < 3; arc++) {
      const a0 = (arc * Math.PI * 2) / 3 + event.variant * 0.64
      for (let i = 0; i <= 9; i++) {
        const angle = a0 + i * 0.18
        const x = Math.cos(angle),
          y = Math.sin(angle)
        const w = Math.sin((Math.PI * i) / 9)
        const point = (r: number, z: number, tint: number) =>
          g.point(x * r, y * r, z, tint, x * radius, y * radius, dash ? -0.56 : 0.46, start)
        const k = point(dash ? 0.17 : 0.045, 0, white)
        point((dash ? 0.17 : 0.045) + 0.048 * w, dash ? -0.065 * w : 0, white)
        point((dash ? 0.17 : 0.045) + 0.133 * w, dash ? -0.32 * w : -0.09 * w, dash ? aqua : gold)
        if (i) {
          g.quad(k - 3, k - 2, k + 1, k)
          g.quad(k - 2, k - 1, k + 2, k + 1)
        }
      }
    }
    const mesh = g.mesh("pressure wave", glow, dash ? actor.root : undefined)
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
      const wave = movementWave(jump, start).mesh(jump ? "updraft" : "breakthrough", glow)
      wave.position.set(event.at.x, event.at.y + (jump ? 0 : 0.89), event.at.z)
      wave.rotation.set(jump ? Math.PI / 2 : 0, event.yaw, 0)
      wave.alwaysSelectAsActiveMesh = true
      fading.set(wave, start + 0.43)
      burst(wave.position, jump ? aqua : 0xff653f, 1.14, 19)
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
      if (!wake.actor.striking(start) || t > 0.911) {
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
      if (!actor.striking(start)) {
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
