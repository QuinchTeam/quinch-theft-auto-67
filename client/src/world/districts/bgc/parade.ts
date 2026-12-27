import type { Material } from "@babylonjs/core/Materials/material.js"
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer.js"
import { skyStage, paradeDuration } from "../../../../../shared/bgc/blocks.js"
import { smooth } from "../../../../../shared/geography.js"
import { Geometry, TAU } from "../../../rendering/geometry.js"
import { light } from "../../../rendering/frame.js"

type Waypoint = { x: number; y: number; z: number; tint: number }
const fleetSize = 288
const jade = 0x008f8d,
  indigo = 0x272672,
  coral = 0xf53c56,
  saffron = 0xff9509,
  violet = 0x912998
type Pt = [number, number]

// Redistribute the same aircraft along each hand-drawn contour. Sort into
// sixteen flight columns so a change of picture doesn't swap the two wings.
function formation(scene: number): Waypoint[] {
  const strokes: { a: Pt; b: Pt; tint: number; start: number; span: number }[] = []
  let length = 0
  function line(tint: number, ...points: Pt[]) {
    for (const [i, a] of points.slice(0, -1).entries()) {
      const b = points[i + 1],
        span = Math.hypot(b[0] - a[0], b[1] - a[1])
      strokes.push({ a, b, tint, start: length, span })
      length += span
    }
  }
  function circle(tint: number, x: number, y: number, rx: number, ry = rx) {
    line(
      tint,
      ...Array.from(
        { length: 41 },
        (_, i): Pt => [x + rx * Math.cos((i * TAU) / 40), y + ry * Math.sin((i * TAU) / 40)],
      ),
    )
  }
  switch (scene) {
    case 0:
      circle(saffron, 34, 18, 12)
      for (let i = 0; i < 10; i++) {
        const a = (TAU * i) / 10
        line(
          coral,
          [34 + 16 * Math.cos(a), 18 + 16 * Math.sin(a)],
          [34 + 21 * Math.cos(a), 18 + 21 * Math.sin(a)],
        )
      }
      line(coral, [-7, -8], [-38, -8], [-7, 37], [-7, -8])
      line(saffron, [-2, -8], [-2, 28], [23, -8], [-2, -8])
      line(indigo, [-44, -13], [37, -13], [24, -22], [-32, -22], [-44, -13])
      for (const y of [-28, -35])
        line(
          jade,
          ...Array.from({ length: 43 }, (_, i): Pt => [-59 + i * 2.8, y + 2.41 * Math.sin(i * 0.55 + y)]),
        )
      break
    case 1:
      line(
        jade,
        [-54, -12],
        [-54, 4],
        [-45, 4],
        [-45, 15],
        [-36, 15],
        [-36, 6],
        [-26, 6],
        [-26, 24],
        [-14, 31],
        [-14, 6],
        [-8, 6],
        [-8, 30],
        [0, 38],
        [8, 30],
        [8, 9],
        [15, 9],
        [15, 24],
        [25, 24],
        [25, 0],
        [31, 0],
        [31, 14],
        [41, 14],
        [41, 3],
        [53, 3],
        [53, -12],
      )
      line(indigo, [-58, -12], [58, -12])
      for (const x of [-20, -1, 20, 36]) line(saffron, [x, -7], [x, x === 36 ? 8 : 18])
      line(
        indigo,
        [-33, -38],
        [-33, -18],
        [-21, -18],
        [-17, -22],
        [-21, -28],
        [-33, -28],
        [-21, -28],
        [-17, -33],
        [-21, -38],
        [-33, -38],
      )
      line(
        coral,
        [8, -21],
        [4, -18],
        [-4, -18],
        [-9, -23],
        [-9, -33],
        [-4, -38],
        [7, -38],
        [7, -29],
        [1, -29],
      )
      line(violet, [33, -21], [30, -18], [22, -18], [17, -23], [17, -33], [22, -38], [30, -38], [33, -35])
      break
    case 2:
      line(
        saffron,
        [-34, 5],
        [-37, 35],
        [-16, 22],
        [0, 25],
        [16, 22],
        [37, 35],
        [34, 5],
        [38, -8],
        [31, -23],
        [15, -32],
        [0, -34],
        [-15, -32],
        [-31, -23],
        [-38, -8],
        [-34, 5],
      )
      line(coral, [-6, -8], [6, -8], [0, -13], [-6, -8])
      line(indigo, [-11, -16], [-6, -19], [0, -15], [6, -19], [11, -16])
      for (const s of [-1, 1]) {
        circle(indigo, 16 * s, 2, 5, 7)
        line(jade, [16 * s, -1], [16 * s, 5])
        line(coral, [23 * s, 20], [32 * s, 26], [31 * s, 15])
        for (const i of [-1, 0, 1]) line(indigo, [s * 26, -10 + 4 * i], [s * 55, -10 + 10 * i])
      }
      for (const i of [-1, 0, 1]) line(saffron, [i * 8, 21], [i * 6, 13])
      break
    case 3:
      for (let i = 0; i < 8; i++) {
        const arm = (angle: number, r: number): Pt => [
          Math.cos((TAU / 8) * angle) * r,
          Math.sin((TAU / 8) * angle) * r,
        ]
        line(
          i % 2 ? coral : saffron,
          arm(i - 0.49, 14),
          arm(i, 40),
          arm(i + 0.49, 14),
          arm(i, 22),
          arm(i - 0.49, 14),
        )
        line(indigo, arm(i, 31), arm(i, 43))
      }
      circle(jade, 0, 0, 12)
      circle(saffron, 0, 0, 7)
      break
  }
  return Array.from({ length: fleetSize }, (_, i) => {
    const d = ((i + 0.5) * length) / fleetSize
    const { start, span, a, b, tint } = strokes.find((s) => s.start + s.span >= d)!
    const t = (d - start) / span
    const x = a[0] + t * (b[0] - a[0]),
      y = a[1] + t * (b[1] - a[1])
    return { x, y, z: Math.cos(x * 0.069) * 3 + Math.sin(i * 0.236) * 2, tint }
  }).sort((a, b) => a.x - b.x)
}
export function flightPlans() {
  const dock = Array.from({ length: fleetSize }, (_, i) => ({
    x: (Math.floor(i / 18) - 7.5) * 9.6,
    y: -83 - (i % 18) * 2.3,
    z: ((i % 18) - 9) * 4,
    tint: i % 2 ? saffron : jade,
  }))
  const patterns = [0, 1, 2, 3].map(formation).map((points) => {
    const ordered: Waypoint[] = []
    for (let i = 0; i < points.length; i += 18)
      ordered.push(...points.slice(i, i + 18).sort((a, b) => a.y - b.y))
    return ordered
  })
  return [dock, ...patterns, dock]
}

function aircraft(material: Material) {
  const plans = flightPlans()
  const drone = new Geometry()
  // Dark rotor guards and a spherical LED stay legible against the daytime sky.
  drone.oval([0, 0.39, 0], [1.15, 0.31, 0.81], 0x152248, 5)
  for (const s of [-1, 1])
    drone.tube([s * 0.34, 0.38, -0.04], [s * 1.65, 0.59, -0.17], 0.151, 0.127, 0x14263e, 4)
  const lamp = drone.positions.length / 3
  drone.oval([0, 0, -0.23], [1.13, 1.17, 1.09], saffron, 7, light)
  const g = new Geometry()
  for (let i = 0; i < fleetSize; i++) g.append(drone, 0, 0, 0)
  const mesh = g.mesh("Meridian One • Sky Parade", material)
  mesh.position.set(skyStage.x, skyStage.y + 57, skyStage.z + 173)
  mesh.alwaysSelectAsActiveMesh = true
  const points = new Float32Array(g.positions),
    inks = new Float32Array(g.colors)
  mesh.setVerticesData(VertexBuffer.PositionKind, points, true)
  mesh.setVerticesData(VertexBuffer.ColorKind, inks, true, 4)
  const size = drone.positions.length / 3
  function update(t: number) {
    const phase = Math.min(4, Math.floor(t / 9.1))
    const start = phase * 9.1
    for (let k = 0; k < fleetSize; k++) {
      const a = plans[phase][k],
        b = plans[phase + 1][k]
      const delay = (k % 18) * 0.029
      const u = smooth(start + delay, start + delay + (phase === 4 ? 2.95 : 3.9), t)
      const arc = Math.sin(Math.PI * u),
        pulse = 1 + 0.068 * Math.cos(t * 2.2 + k * 0.31)
      const x = a.x + (b.x - a.x) * u + arc * 7 * Math.sin(k) + 0.26 * Math.sin(t + k)
      const y = a.y + (b.y - a.y) * u + arc * (5 + 3 * Math.sin(k * 0.32)) + 0.39 * Math.cos(t * 1.41 + k)
      const z = a.z + (b.z - a.z) * u + arc * 14 * Math.sin(k * 0.71) + 1.22 * Math.cos(t + k * 0.063)
      const tint = u < 0.5 ? a.tint : b.tint
      const r = (tint >> 16) / 255,
        g = ((tint >> 8) & 255) / 255,
        blue = (tint & 255) / 255
      const base = k * size
      for (let i = 0; i < size; i++) {
        const at = (base + i) * 3
        points[at] = x + drone.positions[i * 3] * pulse
        points[at + 1] = y + drone.positions[i * 3 + 1] * pulse
        points[at + 2] = z + drone.positions[i * 3 + 2] * pulse
        if (i < lamp) continue
        const offset = (base + i) * 4
        inks[offset] = r
        inks[offset + 1] = g
        inks[offset + 2] = blue
      }
    }
    mesh.updateVerticesData(VertexBuffer.PositionKind, points)
    mesh.updateVerticesData(VertexBuffer.ColorKind, inks)
  }
  return { mesh, update }
}

export function skyParade(m: Material) {
  let show: ReturnType<typeof aircraft> | undefined
  let clock = 0
  return (x: number, z: number, elapsed: number, dt: number) => {
    if (!elapsed || elapsed >= paradeDuration || Math.hypot(x - skyStage.x, z - skyStage.z) > 1140) {
      show?.mesh.setEnabled(false)
      clock = 0
      return
    }
    show ??= aircraft(m)
    show.mesh.setEnabled(true)
    // Smooth the server's 20 Hz clock locally. Late arrivals join in phase.
    clock =
      !clock || Math.abs(clock - elapsed) > 0.3
        ? elapsed
        : clock + dt + Math.min(1, dt * 6) * (elapsed - clock)
    show.update(clock)
  }
}
