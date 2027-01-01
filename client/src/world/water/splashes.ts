import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { basinAt, springSupport } from "../../../../shared/basins.js"
import type { Auto } from "../../../../shared/driving.js"
import { elevation } from "../../../../shared/terrain.js"
import { waterLevel } from "../../../../shared/baguio/water.js"
import { PLAYER_LIMIT } from "../../../../shared/world.js"
import type { SwimContact } from "../../animation/swimming.js"
import { Geometry } from "../../rendering/geometry.js"
import { common, shader, vertex } from "../../rendering/shaders.js"
import { wheelRadius, type CarView } from "../../vehicles/cars.js"
import { drop, sprayGLSL } from "./spray.js"
import { maxSwell, surfaceHeight } from "./waves.js"

// One reusable draw call for everyone. The same bounded list drives the
// expanding rings in the surface shader and the ballistic droplets above it.
export const splashSlots = 16
export const splashLife = 0.92
export const impactsGLSL = `
uniform vec4 impacts[${splashSlots}];
uniform float strengths[${splashSlots}];
`
type Hit = { x: number; y: number; z: number; born: number; power: number }
type Track = { seen: number; wet: boolean; last: number; side: number }

export class WaterContacts {
  readonly wakes = new Array<number>(PLAYER_LIMIT * 4).fill(0)
  readonly propWash = new Array<number>(PLAYER_LIMIT * 4).fill(0)
  readonly impacts = new Array<number>(splashSlots * 4).fill(0)
  readonly strengths = new Array<number>(splashSlots).fill(0)
  private tracks = new Map<string, Track>()
  private hits: Hit[] = []
  private count = 0
  private time = 0
  private center = Vector3.Zero()
  private tires = Array.from({ length: 4 }, () => Vector3.Zero())

  begin(time: number) {
    this.time = time
    this.count = 0
    this.wakes.fill(0)
    this.propWash.fill(0)
  }

  splash(x: number, y: number, z: number, power: number) {
    if (this.hits.length === splashSlots) this.hits.shift()
    this.hits.push({ x, y, z, born: this.time, power })
  }

  // A combat contact uses the animated surface for drawing, but tests the
  // shared waterline because the server samples a shot in 20 cm steps.
  impact = ({ x, y, z }: { x: number; y: number; z: number }) => {
    const basin = basinAt(x, z, y)
    const level = basin?.level ?? waterLevel(x, z)
    const bottom = Math.max(elevation(x, z), basin?.bed ?? -Infinity, springSupport(x, z))
    if (y > level + 0.05 || bottom >= level) return false
    this.splash(x, surfaceHeight(x, z, bottom, this.time), z, 1.12)
    return true
  }

  // The server can already be on the lake bed while the visible car is still
  // falling. Test the rendered wheel bottoms, including pitch and roll.
  vehicle(id: string, car: CarView, state: Auto) {
    const key = "car/" + id
    if (car.kind !== "car") {
      if (!state.driver) return
      const { position, rotation } = car.root
      const kayak = car.kind === "kayak"
      const speed = Math.abs(state.speed), sign = state.speed < 0 ? -1 : 1
      const dx = sign * Math.sin(rotation.y), dz = sign * Math.cos(rotation.y)
      const x = position.x - dx * (kayak ? 1.35 : 2.08)
      const z = position.z - dz * (kayak ? 1.35 : 2.08)
      const level = (x: number, z: number) => surfaceHeight(x, z, elevation(x, z), this.time)
      const slot = this.count * 4
      const hit = this.track(key, x, z, level(x, z), true, speed, "vehicle")
      if (slot < this.propWash.length) {
        this.propWash[slot] = dx
        this.propWash[slot + 1] = dz
        this.propWash[slot + 2] = kayak ? 2 + speed : 3 + speed * 0.63
        this.propWash[slot + 3] = kayak ? Math.min(0.43, speed * 0.17) : Math.min(1.22, speed * 0.14)
      }
      if (kayak) {
        // Drop a small ring on blade entry, including during a pivot in place.
        for (const p of car.paddles) {
          if (!p.mesh.isEnabled()) continue
          const tip = this.center.set(p.stroke.roll < 0 ? 1.22 : -1.22, 0, 0)
          Vector3.TransformCoordinatesToRef(tip, p.mesh.computeWorldMatrix(true), tip)
          const water = level(tip.x, tip.z)
          if (!p.inWater && tip.y < water) this.splash(tip.x, water, tip.z, 0.48)
          p.inWater = tip.y < water
        }
      } else if (hit) {
        for (const side of [-1, 1]) {
          const u = position.x + dx * 1.28 + dz * side * 1.066
          const v = position.z + dz * 1.28 - dx * side * 1.066
          this.splash(u, level(u, v), v, hit.power)
        }
      }
      return
    }
    const active = !state.submerged && !!(state.driver || state.speed || state.airborne || car.flying)
    const landing = state.submerged && this.tracks.get(key)?.wet === false
    if (!active && !landing) return

    const matrix = car.root.computeWorldMatrix(true)
    const at = this.center.setAll(0)
    let count = 0
    for (const { mesh } of car.wheels) {
      const p = this.tires[count]
      const { x, y, z } = Vector3.TransformCoordinatesToRef(mesh.position, matrix, p)
      if (y - wheelRadius > waterLevel(x, z) + maxSwell) continue
      const bed = elevation(x, z)
      const water = surfaceHeight(x, z, bed, this.time)
      if (bed >= water || y - wheelRadius > water) continue
      p.y = water
      at.addInPlace(p)
      count++
    }
    if (count) at.scaleInPlace(1 / count)
    const hit = this.track(key, at.x, at.z, at.y, count > 0, Math.abs(state.speed), "vehicle")
    if (hit) {
      for (let i = 0; i < count; i++) {
        const p = this.tires[i]
        this.splash(p.x, p.y, p.z, hit.power)
      }
    }
    if (!active && !car.flying) this.tracks.delete(key)
  }

  touch(
    id: string,
    x: number,
    z: number,
    surface: number,
    wet: boolean,
    yaw: number,
    speed: number,
    landed = false,
    stroke?: SwimContact,
  ) {
    const slot = this.count * 4
    const hit = this.track(id, x, z, surface, wet, speed, landed ? "jump" : stroke ? "swim" : "walk")
    // Leave a short taper of churn behind the kicking feet. Keep the body
    // ripples faint so the individual hand entries remain visible.
    if (stroke && wet && !landed && speed > 0.3 && slot < this.propWash.length) {
      const pace = Math.min(5, speed)
      this.propWash[slot] = Math.sin(yaw)
      this.propWash[slot + 1] = Math.cos(yaw)
      this.propWash[slot + 2] = 1.32 + 0.35 * pace
      this.propWash[slot + 3] = 0.083 * pace
    }
    if (hit) {
      const side = 0.17 * hit.side
      this.splash(x + Math.cos(yaw) * side, surface, z - Math.sin(yaw) * side, hit.power)
    } else if (wet && stroke && stroke !== "glide") {
      // The breaststroke catches with both hands. Freestyle enters farther
      // ahead, one hand at a time, in step with the rig's recovery.
      const paired = stroke === "both"
      const reach = paired ? 0.82 : 1.06
      const dx = Math.sin(yaw), dz = Math.cos(yaw)
      const hand = (side: number) =>
        this.splash(x + dx * reach + dz * side, surface, z + dz * reach - dx * side, paired ? 0.48 : 0.91)
      if (stroke !== "left") hand(0.28)
      if (stroke !== "right") hand(-0.28)
    }
  }

  private track(
    id: string,
    x: number,
    z: number,
    surface: number,
    wet: boolean,
    speed: number,
    source: "vehicle" | "jump" | "walk" | "swim",
  ) {
    let track = this.tracks.get(id)
    if (!track) {
      // Loading a saved swimmer at rest is not a water entry.
      track = { seen: this.time, wet, last: this.time, side: 1 }
      this.tracks.set(id, track)
    }
    const entering = !track.wet && wet
    const car = source === "vehicle"
    const landed = source === "jump"
    track.seen = this.time
    track.wet = wet
    if (!wet) return
    if (this.count < PLAYER_LIMIT) {
      const i = 4 * this.count++
      this.wakes[i] = x
      this.wakes[i + 1] = surface
      this.wakes[i + 2] = z
      this.wakes[i + 3] = source === "swim"
        ? Math.min(0.24, 0.065 + speed * 0.035)
        : Math.min(car ? 1.5 : 1, 0.14 + speed * 0.19)
    }
    const interval = car ? 0.14 : Math.max(0.136, 0.33 - speed * 0.022)
    if (!entering && !landed && (source === "swim" || speed < 0.42 || this.time - track.last < interval)) return
    const power = entering || landed ? (car ? 1.78 : 1.33) : Math.min(car ? 1.4 : 1, 0.58 + speed * 0.058)
    const side = track.side
    track.side *= -1
    track.last = this.time
    return { side, power }
  }

  finish() {
    for (const [key, track] of this.tracks) if (track.seen !== this.time) this.tracks.delete(key)
    while (this.hits.length && this.time - this.hits[0].born >= splashLife) this.hits.shift()
    this.impacts.fill(-1)
    this.strengths.fill(0)
    for (let i = 0; i < this.hits.length; i++) {
      const h = this.hits[i]
      this.impacts[4 * i] = h.x
      this.impacts[4 * i + 1] = h.y
      this.impacts[4 * i + 2] = h.z
      this.impacts[4 * i + 3] = this.time - h.born
      this.strengths[i] = h.power
    }
    return this.hits.length
  }
}

const splashVertex =
  common +
  vertex +
  sprayGLSL +
  impactsGLSL +
  `
void main() {
  int i = int(position.x);
  vec4 hit = impacts[i];
  if (hit.w < 0. || distance(cameraPosition, hit.xyz) > 78.) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  vec3 p = droplet(hit.xyz, hit.w, normal.z, strengths[i], normal.xy);
  vColor = vec4(mix(vec3(.49,.87,.94), vec3(.98,1.,.99), fract(normal.z * 9.16)), p.y - hit.y);
  gl_Position = viewProjection * vec4(p, 1.);
}
`
const splashFragment = common + `
varying vec4 vColor;
void main() {
  if (vColor.a < 0.) discard;
  gl_FragColor = vec4(grade(vColor.rgb*ambientTint()), 1.);
}
`

export function splashGeometry(software: boolean) {
  const g = new Geometry()
  const count = software ? 11 : 24
  for (let i = 0; i < splashSlots; i++)
    for (let j = 0; j < count; j++) drop(g, [i, 0, 0], (j + ((i * 0.618) % 1)) / count)
  return g
}

export function createSplashes(scene: Scene, ocean: ShaderMaterial, software: boolean) {
  const contacts = new WaterContacts()
  const material = shader(scene, "water spray", splashVertex, splashFragment)
  const mesh = splashGeometry(software).mesh("surface impacts", material)
  mesh.alwaysSelectAsActiveMesh = true
  mesh.setEnabled(false)
  return {
    contacts,
    draw() {
      const count = contacts.finish()
      mesh.setEnabled(count > 0)
      ocean.setArray4("wakes", contacts.wakes)
      ocean.setArray4("propWash", contacts.propWash)
      for (const m of [ocean, material]) {
        m.setArray4("impacts", contacts.impacts)
        m.setFloats("strengths", contacts.strengths)
      }
    },
  }
}
