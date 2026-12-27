import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData.js"
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import {
  ARROW_SECONDS,
  strikeTiming,
  arrowPosition,
  type Effect,
  type Strike,
} from "../../../shared/actions.js"
import { Geometry } from "./geometry.js"
import { shader, vertex } from "./material.js"
import type { createTraveler } from "./traveler.js"
import { arrow, bladeTip } from "./weapons.js"

type Actor = ReturnType<typeof createTraveler>
type Shot = Extract<Effect, { kind: "arrow" }>
type Impact = Extract<Effect, { kind: "impact" }>
type Attack = Extract<Effect, { kind: Strike }>
const white = 0xfffce0,
  aqua = 0x32eaff,
  gold = 0xffb437

// A swept ribbon samples actual weapon transforms. Keep the leading edge sharp
// and collapse old samples to the tip to give each swing a tapered tail.
function ribbon(material: Material, actor: Actor, attack: Attack, start: number) {
  const fist = attack.kind === "punch"
  const dash = attack.kind === "dash" || attack.kind === "airDash"
  const source = fist ? actor.hands[attack.variant % 2] : actor.blade
  const mesh = new Mesh(attack.kind + " arc", material.getScene())
  const g = new Geometry()
  const rows = 20
  const accent =
    attack.kind === "spin"
      ? gold
      : dash
        ? aqua
        : fist
          ? 0xff8446
          : [0x44ddff, 0x47ffca, 0xffbb46, 0x8bdfff][attack.variant]
  for (let i = 0; i < rows; i++) {
    const k = g.point(0, 0, 0, accent, 0, 1, 0, -0.12)
    g.point(0, 0, 0, white, 0, 1, 0, -0.89)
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
  const duration = strikeTiming(attack.kind, attack.variant).seconds
  const life = attack.kind === "spin" ? 0.206 : fist ? 0.074 : 0.143
  const edge = new Vector3()
  const localTip = fist ? new Vector3(0, 0.052, 0.059) : new Vector3(0.055, bladeTip, 0)
  const localInside = fist
    ? new Vector3(0, -0.064, 0.016)
    : new Vector3(0, attack.kind === "spin" ? 0.61 : 0.79, 0)
  function update(time: number) {
    const t = (time - start) / duration
    if (!actor.striking(start) || t > 1.15) return false
    const mark = strikeTiming(attack.kind, attack.variant).contact
    if (t > (fist ? mark - 0.23 : 0.17) && t < (fist ? mark + 0.13 : attack.kind === "spin" ? 0.9 : 0.74)) {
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
      if (attack.kind === "spin") edge.y += w * 0.158
      edge.toArray(positions, i * 9 + 6)
    }
    mesh.updateVerticesData("position", positions)
    return true
  }
  return { mesh, update }
}

function tracer(material: Material, parent: TransformNode, charged: boolean) {
  const g = new Geometry()
  const n = charged ? 5 : 2
  const length = charged ? 4.75 : 1.64
  for (let j = 0; j < n; j++) {
    const a = (j * 2 * Math.PI) / n
    for (let i = 0; i <= 16; i++) {
      const t = i / 16
      const angle = a + t * (charged ? 4.58 : 0.19)
      const r = (0.014 + 0.126 * t) * (charged ? 1 : 0.36)
      const w = Math.sin(t * Math.PI) * (charged ? 0.046 : 0.013)
      const z = -0.148 - t * length
      const k = g.point(
        r * Math.sin(angle),
        r * Math.cos(angle),
        z,
        charged ? aqua : white,
        0,
        1,
        0,
        -0.74 * (1 - t),
      )
      g.point((r + w) * Math.sin(angle), (r + w) * Math.cos(angle), z, white, 0, 1, 0, -0.024)
      if (i) g.quad(k - 2, k - 1, k + 1, k)
    }
  }
  return g.mesh("arrow trail", material, parent)
}

// Thin tapered bands carry the direction of travel even when viewed from
// directly behind. The airborne attack rolls its wake around the tucked leg.
function slipstream(material: Material, actor: Actor, air: boolean) {
  const g = new Geometry()
  for (let i = 0; i < (air ? 11 : 8); i++) {
    const a = i * 2.4
    const len = (air ? 5.5 : 4.1) * (0.64 + 0.36 * Math.sin(i * 3.51))
    const radius = 0.26 + 0.057 * i
    for (let j = 0; j <= 12; j++) {
      const t = j / 12
      const b = a + (air ? 2.1 : 0.24) * t
      const r = radius * (0.63 + 0.53 * t)
      const width = (i % 3 === 0 ? 0.074 : 0.039) * Math.sin(t * Math.PI)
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
        -0.12,
      )
      if (j) g.quad(k - 2, k - 1, k + 1, k)
    }
  }
  const mesh = g.mesh("slipstream", material, actor.root)
  mesh.position.set(0, air ? 0.93 : 1.02, 0)
  mesh.isVisible = false
  return mesh
}

export function createEffects(material: Material) {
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
      if(color.a>0.){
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
  const flights = new Map<
    string,
    { shot: Shot; start: number; mesh: Mesh; trail: Mesh; impact?: Impact; contacts: Impact[] }
  >()
  const arcs = new Set<ReturnType<typeof ribbon>>()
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
    burst(
      new Vector3(event.at.x, event.at.y, event.at.z),
      event.hit ? 0xff8332 : event.at.y < 0.08 ? aqua : gold,
      1.05,
      32,
    )
  }

  // Short arcs expand in the plane of the strike, so a head-on thrust is
  // still visible when the shoulder hides the fist or blade.
  function shock(at: Vector3, event: Attack, actor: Actor, start: number) {
    const dash = event.kind === "dash" || event.kind === "airDash"
    const g = new Geometry()
    const radius = dash ? 0.91 : 0.31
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
        point((dash ? 0.17 : 0.045) + 0.026 * w, dash ? -0.04 * w : 0, white)
        point((dash ? 0.17 : 0.045) + 0.058 * w, dash ? -0.23 * w : -0.04 * w, dash ? aqua : gold)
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
    if (event.kind === "arrow") {
      const v = event.velocity
      actor?.loose(event.charged, Math.atan2(v.x, v.z), Math.atan2(v.y, Math.hypot(v.x, v.z)), start)
      const mesh = arrow(event.charged).mesh("flying arrow", material)
      mesh.position.set(event.origin.x, event.origin.y, event.origin.z)
      flights.set(event.id, {
        shot: event,
        start,
        mesh,
        trail: tracer(glow, mesh, event.charged),
        contacts: [],
      })
    } else if (event.kind === "impact") {
      const flight = flights.get(event.id)
      if (flight && event.through) flight.contacts.push(event)
      else if (flight) flight.impact = event
      else impact(event)
    } else if (actor) {
      // The pose and all its trails share one start time so interrupted
      // attacks cannot leave effects attached to a new weapon.
      actor.strike(event.kind, event.yaw, event.variant, start)
      arcs.add(ribbon(glow, actor, event, start))
      accents.add({ actor, event, start })
      if (event.kind === "dash" || event.kind === "airDash") {
        const air = event.kind === "airDash"
        wakes.add({
          actor,
          mesh: slipstream(glow, actor, air),
          start,
          duration: strikeTiming(event.kind, event.variant).seconds,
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
        burst(source.position, 0xd7b589, 0.63, 6, true)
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
      if ((time - start) / timing.seconds < timing.contact) continue
      const punch = event.kind === "punch"
      const source = punch ? actor.hands[event.variant % 2] : actor.blade
      const at = Vector3.TransformCoordinates(
        new Vector3(0, punch ? 0 : bladeTip, punch ? 0.07 : 0),
        source.computeWorldMatrix(true),
      )
      if (punch || event.kind === "dash" || event.kind === "airDash") shock(at, event, actor, time)
      burst(at, punch ? 0xffbc89 : event.kind === "spin" ? gold : aqua, punch ? 0.31 : 0.45, punch ? 5 : 9)
      if (event.kind === "spin" || event.kind === "dash") burst(actor.root.position, 0xdec898, 1.36, 18, true)
      accents.delete(accent)
    }
    for (const [id, flight] of flights) {
      const { mesh, trail, shot, start, impact: hit, contacts } = flight
      const elapsed = time - start
      while (contacts.length && (contacts[0].age ?? 0) <= elapsed) impact(contacts.shift()!)
      if (!hit && elapsed > ARROW_SECONDS) {
        mesh.dispose()
        flights.delete(id)
        continue
      }
      const v = shot.velocity
      // Keep even a very close shot visible over several frames.
      const duration = hit ? Math.max(0.115, hit.age ?? 0) : Infinity
      const t = hit && hit.age !== undefined ? hit.age * Math.min(1, elapsed / duration) : elapsed
      const p = arrowPosition(shot.origin, v, t)
      mesh.position.set(p.x, p.y, p.z)
      mesh.rotation.y = Math.atan2(v.x, v.z)
      mesh.rotation.x = -Math.atan2(v.y, Math.hypot(v.x, v.z))
      trail.scaling.z = Math.min(1, 0.09 + elapsed * 9)
      trail.rotation.z = shot.charged ? 8 * elapsed : 0
      if (hit && elapsed >= duration) {
        impact(hit)
        trail.dispose()
        mesh.position.set(hit.at.x, hit.at.y, hit.at.z)
        if (hit.hit || hit.at.y < 0.08) mesh.dispose()
        else fading.set(mesh, time + 4)
        flights.delete(id)
      }
    }
  }
  return {
    play,
    update,
    dust(actor: Actor, step: "launch" | "land") {
      const launch = step === "launch"
      burst(actor.root.position, launch ? 0xffdf8e : 0xe6bd7a, launch ? 1.18 : 0.85, launch ? 22 : 16, true)
    },
  }
}
