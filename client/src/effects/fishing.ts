import type { Material } from "@babylonjs/core/Materials/material.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import type { Player } from "../../../server/state.js"
import { waterLevel } from "../../../shared/baguio/water.js"
import { smooth } from "../../../shared/geography.js"
import { elevation } from "../../../shared/terrain.js"
import { waveField } from "../../../shared/waves.js"
import { fixedMesh, Geometry, TAU, type XYZ } from "../rendering/geometry.js"

const white = 0xfff5d8, red = 0xff482c, ink = 0x332e3e

// Keep the high-visibility markings legible after dark, including at the
// lower resolution used for software rendering. Reuse the character shader.
function reflective(g: Geometry, strength: number) {
  for (let i = 3; i < g.colors.length; i += 4) g.colors[i] = -strength
}

const bobber = fixedMesh("Fishing float", () => {
  const g = new Geometry()
  g.tube([0, -0.22, 0], [0, 0.34, 0], 0.025, 0.024, ink, 8)
  g.loft([[-0.158, 0.025, 0.025], [-0.035, 0.14, 0.14], [0.044, 0.14, 0.14]], white, 10)
  g.loft([[0.044, 0.14, 0.14], [0.145, 0.11, 0.11], [0.18, 0.022, 0.022]], red, 10)
  g.tube([0, 0.193, 0], [0, 0.263, 0], 0.03, 0.03, white, 8)
  g.oval([0, 0.34, 0], [0.064, 0.079, 0.064], 0xffd333, 8)
  reflective(g, 0.97)
  return g
})

// One reusable vertex buffer for a slack line. The endpoints stay attached
// to the moving rod and bobber, including throughout the airborne cast.
function createLine(material: Material) {
  const thread = new Geometry()
  for (let i = 0; i < 10; i++)
    thread.tube([0, 0, i / 10], [0, 0, (i + 1) / 10], 0.011, 0.011, 0xffedbb, 4)
  reflective(thread, 0.45)
  const mesh = thread.mesh("Fishing line", material)
  const source = thread.positions
  const positions = new Float32Array(source)
  mesh.setVerticesData("position", positions, true, 3)
  function draw(a: Vector3, b: Vector3, tension: boolean) {
    const dx = b.x - a.x, dy = b.y + 0.2 - a.y, dz = b.z - a.z
    const span = Math.hypot(dx, dz) || 1
    const sag = span * (tension ? 0.008 : 0.042)
    mesh.position.copyFrom(a)
    for (let j = 0; j < source.length; j += 3) {
      const t = source[j + 2]
      positions[j] = dx * t + source[j] * dz / span
      positions[j + 1] = dy * t + source[j + 1] - sag * 4 * t * (1 - t)
      positions[j + 2] = dz * t - source[j] * dx / span
    }
    mesh.updateVerticesData("position", positions, true)
  }
  return { mesh, draw }
}

// A string of bubbles turns into an expanding crown of spray at the bite.
// The burst and its reflections share a draw call, independent of the number
// of droplets. Coordinates are local to the moving surface beneath the shoal.
function bubbleTrail(material: Material) {
  const g = new Geometry()
  const drops = Array.from({ length: 16 }, (_, i) => {
    const start = g.positions.length
    g.oval([0, 0, 0], [0.093, 0.082, 0.093], i % 3 ? 0x71edff : 0xf5ffff, 5)
    g.oval([-0.023, 0.049, 0.017], [0.044, 0.04, 0.044], 0xffffff, 4)
    return { start, end: g.positions.length, phase: (i * 0.618) % 1, angle: (i * TAU) / 16 }
  })
  reflective(g, 0.88)
  const mesh = g.mesh("Approaching bubbles", material)
  const positions = new Float32Array(g.positions)
  mesh.setVerticesData("position", positions, true, 3)
  function draw(x: number, z: number, heading: number, progress: number, biteAge: number, seaTime: number) {
    if (progress <= 0 && biteAge < 0) {
      mesh.isVisible = false
      return
    }
    mesh.isVisible = true
    const bite = biteAge >= 0
    const remaining = bite ? 0 : 1 - progress
    const advance = 4.4 * remaining
    const sway = 0.28 * Math.sin(progress * TAU * 1.5) * remaining
    const u = x + advance * Math.sin(heading) + sway * Math.cos(heading)
    const v = z + advance * Math.cos(heading) - sway * Math.sin(heading)
    const surface = waveField(u, v, elevation(u, v), seaTime)
    mesh.position.set(u, surface.y + 0.012, v)
    mesh.rotation.set(-Math.atan(surface.dz), 0, Math.atan(surface.dx))
    const size = bite ? 1 : smooth(0, 0.11, progress)
    for (const { start, end, phase, angle } of drops) {
      const age = bite ? (biteAge * 1.92 + phase * 0.22) % 1 : (seaTime * 1.62 + phase) % 1
      const radius = bite ? 0.13 + 0.74 * age : 0.09 + 0.19 * age
      const tail = bite ? 0 : phase * 1.16
      const lateral = radius * Math.sin(angle)
      const forward = radius * Math.cos(angle) + tail
      const dx = forward * Math.sin(heading) + lateral * Math.cos(heading)
      const dz = forward * Math.cos(heading) - lateral * Math.sin(heading)
      const dy = Math.sin(age * Math.PI) * (bite ? 0.19 + 0.38 * phase : 0.095)
      const r = size * Math.sin(age * Math.PI) * (bite ? 1.42 : 1.25 - phase * 0.53)
      for (let i = start; i < end; i += 3) {
        positions[i] = dx + r * g.positions[i]
        positions[i + 1] = dy + r * g.positions[i + 1] * (bite ? 1.7 : 1)
        positions[i + 2] = dz + r * g.positions[i + 2]
      }
    }
    mesh.updateVerticesData("position", positions, true)
  }
  return { mesh, draw }
}

// At narrow bends, start the approach along the river instead of on the
// opposing bank. Prefer routes that stay on the same pool or reach.
function approachBearing(p: Player) {
  const yaw = Math.atan2(p.floatX - p.x, p.floatZ - p.z)
  for (const turn of [0.72, -0.72, 1.57, -1.57, 2.45, -2.45, Math.PI]) {
    const angle = yaw + turn
    if ([2, 4.4, 5.6].every((distance) => {
      const x = p.floatX + Math.sin(angle) * distance, z = p.floatZ + Math.cos(angle) * distance
      const level = waterLevel(x, z)
      return Math.abs(level - p.floatY) < 0.6 && level - elevation(x, z) > 0.18
    })) return angle
  }
  return yaw + Math.PI
}

export function createFloat(material: Material, tip: XYZ) {
  const point = new Vector3(...tip), start = new Vector3()
  const float = bobber(material)
  const line = createLine(material)
  const trail = bubbleTrail(material)
  let lastX = NaN, lastZ = NaN, bed = 0, bearing = 0
  return {
    update(rod: Mesh, p: Player, castAge: number, biteAge: number, seaTime: number) {
      const { floatX: x, floatZ: z } = p
      if (x !== lastX || z !== lastZ) {
        lastX = x
        lastZ = z
        bed = elevation(x, z)
        bearing = approachBearing(p)
      }
      const surface = waveField(x, z, bed, seaTime)
      const bite = biteAge >= 0
      const dip = bite ? 0.215 + 0.115 * Math.cos(biteAge * 22) : 0.018 * Math.sin(seaTime * 6)
      Vector3.TransformCoordinatesToRef(point, rod.computeWorldMatrix(true), start)
      const flight = smooth(0.15, 0.57, castAge)
      float.position.set(x, surface.y + 0.045 - dip, z)
      if (flight < 1) {
        Vector3.LerpToRef(start, float.position, flight, float.position)
        float.position.y += 1.28 * Math.sin(flight * Math.PI)
      }
      float.rotation.set(-Math.atan(surface.dz), 0, Math.atan(surface.dx) + (bite ? 0.46 * Math.sin(21 * biteAge) : 0))
      float.isVisible = line.mesh.isVisible = flight > 0
      line.draw(start, float.position, bite)
      trail.draw(x, z, bearing, p.approach, biteAge, seaTime)
    },
    hide() {
      float.isVisible = line.mesh.isVisible = trail.mesh.isVisible = false
    },
    dispose() {
      float.dispose()
      line.mesh.dispose()
      trail.mesh.dispose()
    },
  }
}
