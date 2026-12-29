import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import { carPaint, vessels, type Auto, type BoatKind } from "../../../shared/driving.js"
import { smooth } from "../../../shared/geography.js"
import { hullMotion } from "../../../shared/watercraft.js"
import { paddleStroke } from "../animation/paddling.js"
import { Frame, light, plaster, planks, wood } from "../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../rendering/geometry.js"

const enamel = 33
const cream = 0xfff5db, white = 0xf6fbfa, steel = 0xc0d1d1
const navy = 0x163449, rubber = 0x14222b, teak = 0xbc7e45
type Station = [z: number, beam: number, rim: number, keel: number]

// Sweep the keel, chines, boot stripe, rub rail and inside wall through
// the same sections. The uncovered middle leaves a real cockpit recess.
function hull(g: Geometry, kind: BoatKind, paint: number, stations: Station[]) {
  const f = new Frame(g)
  const kayak = kind === "kayak"
  const floor = kayak ? 0.059 : 0.133
  const after = kayak ? -1.12 : -1.65, forward = kayak ? 1.49 : 1.16
  const colors = kayak
    ? [navy, paint, cream, paint, rubber, paint, paint, paint]
    : [navy, white, paint, white, navy, white, cream, teak]
  for (const side of [-1, 1]) {
    function ring([z, beam, rim, keel]: Station): XYZ[] {
      const half = side * beam, lip = half * (kayak ? 0.74 : 0.86)
      const h = rim - keel
      return [
        [0, keel, z],
        [half * 0.81, keel + h * 0.28, z],
        [half * 0.924, keel + h * 0.54, z],
        [half * 0.98, keel + h * 0.79, z],
        [half, rim - h * 0.15, z],
        [half, rim - h * 0.075, z],
        [half * 0.978, rim, z],
        [lip, rim, z],
        [lip * 0.96, floor, z],
      ]
    }
    for (let i = 1; i < stations.length; i++) {
      const a = ring(stations[i - 1]), b = ring(stations[i])
      const deck = a[0][2] >= forward || b[0][2] <= after
      const dz = b[0][2] - a[0][2]
      for (let j = 0; j < (deck ? 7 : 8); j++) {
        const dx = a[j + 1][0] - a[j][0], dy = a[j + 1][1] - a[j][1]
        const nx = side * dy, ny = -side * dx
        const nz = -(nx * (b[j][0] - a[j][0]) + ny * (b[j][1] - a[j][1])) / dz
        f.face([a[j], a[j + 1], b[j + 1], b[j]], [nx, ny, nz], colors[j], j === 7 ? plaster : enamel)
      }
      const left = a[deck ? 7 : 8], right = b[deck ? 7 : 8]
      f.face([left, right, [0, right[1], right[2]], [0, left[1], left[2]]],
        [0, 1, (left[1] - right[1]) / dz], deck ? (kayak ? paint : white) : kayak ? navy : teak,
        kayak || deck ? enamel : planks)
      if (a[0][2] === after || a[0][2] === forward) {
        f.face([a[7], a[8], [0, floor, a[0][2]], [0, a[7][1], a[0][2]]],
          [0, 0, a[0][2] === after ? 1 : -1], kayak ? paint : white, enamel)
      }
      if (i === 1 || i === stations.length - 1) {
        const cap = i === 1 ? a : b, sign = i === 1 ? -1 : 1
        for (let j = 1; j < 6; j++) f.face([cap[0], cap[j], cap[j + 1]], [0, 0, sign], colors[j], enamel)
        f.face([cap[0], cap[6], [0, cap[6][1], cap[6][2]]], [0, 0, sign], kayak ? paint : white, enamel)
      }
    }
  }
}

function wheel(g: Geometry) {
  const { x, z } = vessels.speedboat.seats[0]
  const y = vessels.speedboat.seatLift + 0.896
  const center: XYZ = [x, y, z + 0.478]
  const rim = (i: number): XYZ => [x + Math.sin(i * TAU / 18) * 0.169, y + Math.cos(i * TAU / 18) * 0.159, center[2]]
  for (let i = 0; i < 18; i++) g.tube(rim(i), rim(i + 1), 0.016, 0.016, rubber, 5)
  for (const i of [3, 9, 15]) g.tube(center, rim(i), 0.026, 0.013, steel, 5)
  g.tube(center, [x, y - 0.082, z + 0.8], 0.041, 0.051, navy, 8)
  g.oval(center, [0.046, 0.046, 0.025], steel, 8)
}

export function speedboat(paint: number) {
  const body = new Geometry(), glass = new Geometry(), motor = new Geometry()
  const f = new Frame(body), windows = new Frame(glass), engine = new Frame(motor)
  hull(body, "speedboat", paint, [
    [-2.24, 1.03, 0.57, -0.42], [-1.65, 1.115, 0.59, -0.45],
    [-0.4, 1.17, 0.62, -0.48], [0.61, 1.18, 0.67, -0.42],
    [1.16, 1.145, 0.72, -0.32], [1.79, 0.986, 0.79, -0.2],
    [2.36, 0.67, 0.86, 0.029], [2.76, 0.285, 0.93, 0.32], [2.95, 0.038, 0.98, 0.68],
  ])

  // Color-matched piping, individual bolsters and a recessed footwell.
  for (const { x, z } of vessels.speedboat.seats) {
    f.box(x, 0.13, z, 0.33, 0.26, 0.32, steel, plaster)
    f.box(x, 0.36, z + 0.052, 0.645, 0.13, 0.488, cream, plaster)
    f.box(x, 0.38, z - 0.193, 0.628, 0.544, 0.15, cream, plaster)
    f.box(x, 0.51, z - 0.11, 0.487, 0.35, 0.025, 0xd6bb96, plaster)
    f.box(x, 0.872, z - 0.2, 0.635, 0.05, 0.173, paint, enamel)
    f.box(x, 0.45, z - 0.272, 0.517, 0.292, 0.02, 0xcbb497, plaster)
    f.box(x, 0.693, z - 0.286, 0.538, 0.029, 0.018, navy, enamel)
    for (const side of [-1, 1]) {
      f.oval([x + side * 0.265, 0.49, z + 0.035], [0.055, 0.073, 0.236], cream, 7)
      f.oval([x + side * 0.26, 0.72, z - 0.13], [0.068, 0.206, 0.063], cream, 7)
    }
  }
  f.box(0, 0.13, 1.039, 1.92, 0.66, 0.267, cream, plaster)
  f.box(0, 0.738, 1.021, 1.918, 0.162, 0.3, navy, enamel)
  f.box(-0.475, 0.866, 0.999, 0.68, 0.208, 0.2, navy, enamel)
  for (const x of [-0.702, -0.52, -0.338]) {
    f.oval([x, 0.972, 0.894], [0.075, 0.076, 0.015], steel, 9)
    f.oval([x, 0.972, 0.882], [0.059, 0.061, 0.009], rubber, 9)
    f.beam([x, 0.972, 0.868], [x + 0.046, 1.004, 0.868], 0.007, 0xff6b43)
  }
  f.box(0.037, 0.906, 0.993, 0.258, 0.17, 0.13, rubber, plaster)
  f.panel(0.037, 0.924, 0.924, 0.215, 0.126, 0x51ccd6, light)
  wheel(body)

  // Raked windscreen with narrow stainless frames and wraparound wings.
  for (const side of [-1, 1]) {
    const a: XYZ = [side * 0.97, 0.79, 1.12], b: XYZ = [side * 0.933, 1.27, 0.878]
    const c: XYZ = [side * 1.035, 0.68, -0.01]
    windows.face([[0, 0.79, 1.19], a, b, [0, 1.27, 0.94]], [side * 0.075, 0.46, 1], 0x91c9ce)
    windows.face([a, b, c], [side, 0.15, 0], 0x91c9ce)
    for (const spot of [a, c, [0, 1.27, 0.94] as XYZ]) body.tube(spot, b, 0.022, 0.022, steel, 6)
    // The bow rails taper to a single anchor eye.
    const rail: XYZ[] = [[side * 1.069, 0.94, 1.245], [side * 0.858, 1.048, 1.95],
      [side * 0.53, 1.118, 2.45], [0, 1.15, 2.858]]
    for (let i = 0; i < rail.length - 1; i++) {
      const [x, y, z] = rail[i]
      body.tube(rail[i], rail[i + 1], 0.022, 0.022, steel, 6)
      body.tube(rail[i], [x * 0.98, y - 0.247, z], 0.018, 0.023, steel, 6)
    }
    f.oval([side * 1.119, 0.662, 0.96], [0.052, 0.049, 0.138], side < 0 ? 0xff362a : 0x17f3a5, 8, light)
    for (const z of [-1.89, 0.08, 1.39]) {
      const x = side * (z > 1 ? 0.981 : z > 0 ? 1.074 : 0.98)
      const y = z > 1 ? 0.75 : z > 0 ? 0.64 : 0.58
      for (const dz of [-0.047, 0.047]) f.box(x, y, z + dz, 0.036, 0.055, 0.036, steel, plaster)
      body.tube([x, y + 0.054, z - 0.112], [x, y + 0.054, z + 0.112], 0.023, 0.023, steel, 6)
    }
    f.box(side * 0.67, 0.123, -2.395, 0.63, 0.093, 0.54, white, enamel)
    f.box(side * 0.67, 0.206, -2.404, 0.564, 0.027, 0.44, teak, planks)
    for (const dz of [-0.18, 0.18])
      body.tube([side * 0.68 + dz, 0.215, -2.57], [side * 0.68 + dz, 0.273, -2.76], 0.026, 0.026, steel, 6)
    body.tube([side * 0.68 - 0.18, 0.273, -2.76], [side * 0.68 + 0.18, 0.273, -2.76], 0.026, 0.026, steel, 6)
  }
  f.box(0, 0.569, -1.898, 1.67, 0.057, 0.466, teak, planks)
  f.box(0, 0.16, -2.27, 0.627, 0.235, 0.225, navy, enamel)
  for (const side of [-1, 1]) {
    body.tube([side * 0.22, 0.337, -2.327], [side * 0.158, -0.16, -2.517], 0.039, 0.028, steel, 7)
    body.tube([side * 0.054, 0.35, -2.206], [side * 0.15, 0.48, -2.463], 0.028, 0.021, rubber, 6)
    f.face([[side * 0.53, 0.723, 1.16], [side * 0.68, 0.723, 1.16],
      [side * 0.567, 0.793, 1.79], [side * 0.455, 0.793, 1.79]], [0, 1, -0.1], paint, enamel)
    f.face([[side * 0.455, 0.793, 1.79], [side * 0.567, 0.793, 1.79],
      [side * 0.212, 0.863, 2.36], [side * 0.163, 0.863, 2.36]], [0, 1, -0.11], paint, enamel)
  }
  f.oval([0, 0.812, 1.853], [0.427, 0.066, 0.374], navy, 12, enamel)
  f.oval([0, 0.831, 1.853], [0.386, 0.057, 0.341], 0x518392, 12, enamel)
  body.tube([0, 0.785, 1.19], [0, 1.27, 0.94], 0.018, 0.018, steel, 6)

  // The outboard pivots at the transom independently of the hull.
  motor.loft([[0.18, 0.145, 0.177], [0.319, 0.266, 0.246], [0.76, 0.263, 0.267],
    [0.892, 0.198, 0.196], [0.909, 0.001, 0.001]], rubber, 10, enamel)
  engine.box(0, 0.499, -0.243, 0.284, 0.114, 0.053, steel, plaster)
  engine.box(0, 0.433, -0.251, 0.273, 0.04, 0.035, paint, enamel)
  for (let j = 0; j < 3; j++)
    engine.box(0, 0.655 + j * 0.04, -0.244, 0.259, 0.018, 0.03, 0x485763, enamel)
  engine.box(0, -0.315, 0.012, 0.156, 0.633, 0.285, rubber, enamel)
  engine.box(0, -0.156, -0.051, 0.367, 0.042, 0.382, navy, enamel)
  motor.tube([0, -0.323, -0.264], [0, -0.323, 0.194], 0.057, 0.091, steel, 8)
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3
    motor.tube([0, -0.323, -0.196], [Math.sin(a) * 0.148, -0.323 + Math.cos(a) * 0.148, -0.223],
      0.017, 0.052, rubber, 6)
  }
  return { body, glass, motor }
}

export function kayak(paint: number) {
  const g = new Geometry(), f = new Frame(g)
  hull(g, "kayak", paint, [
    [-2.25, 0.033, 0.3, 0.146], [-2.02, 0.139, 0.228, -0.023],
    [-1.6, 0.29, 0.212, -0.135], [-1.12, 0.4, 0.194, -0.174],
    [-0.54, 0.447, 0.177, -0.201], [0.13, 0.455, 0.183, -0.208],
    [0.71, 0.426, 0.178, -0.186], [1.18, 0.372, 0.19, -0.15],
    [1.49, 0.295, 0.224, -0.095], [1.98, 0.125, 0.291, 0.04], [2.25, 0.017, 0.34, 0.186],
  ])
  for (const { z } of vessels.kayak.seats) {
    f.box(0, 0.051, z + 0.038, 0.502, 0.087, 0.451, rubber, plaster)
    f.box(0, 0.127, z + 0.039, 0.451, 0.031, 0.41, 0x446372, plaster)
    f.box(0, 0.125, z - 0.181, 0.456, 0.359, 0.086, rubber, plaster)
    f.box(0, 0.152, z - 0.132, 0.406, 0.288, 0.032, 0x3d5360, plaster)
    for (const side of [-1, 1]) {
      g.tube([side * 0.206, 0.413, z - 0.221], [side * 0.346, 0.161, z - 0.355], 0.013, 0.013, navy, 5)
      for (let i = 0; i < 3; i++)
        f.box(side * 0.165, 0.06, z + 0.535 + i * 0.113, 0.134, 0.046, 0.048, paint, enamel)
    }
  }
  // Deck bungees, sealed hatches, lifting loops and an orange dry bag.
  for (const s of [-1, 1]) {
    f.oval([0, s > 0 ? 0.243 : 0.209, s > 0 ? 1.641 : -1.815], [0.154, 0.042, 0.171], rubber, 10)
    f.oval([0, s > 0 ? 0.26 : 0.228, s > 0 ? 1.641 : -1.815], [0.117, 0.037, 0.135], navy, 10)
    for (const x of [-1, 1]) {
      g.tube([x * 0.186, s > 0 ? 0.241 : 0.214, s * 1.48],
        [-x * 0.116, s > 0 ? 0.301 : 0.25, s * 1.91], 0.01, 0.01, rubber, 5)
      g.tube([x * 0.036, s > 0 ? 0.321 : 0.265, 2.145 * s],
        [x * 0.079, s > 0 ? 0.39 : 0.339, 2.225 * s], 0.012, 0.012, rubber, 5)
    }
    const height = s > 0 ? 0.39 : 0.339
    g.tube([-0.079, height, 2.225 * s], [0.079, height, 2.225 * s], 0.024, 0.024, rubber, 6)
  }
  g.tube([-0.183, 0.302, -1.345], [0.183, 0.302, -1.345], 0.102, 0.117, 0xf69d31, 9)
  for (const side of [-1, 1]) {
    f.oval([side * 0.183, 0.302, -1.345], [0.03, 0.107, 0.105], 0xd86823, 8)
    g.tube([side * 0.091, 0.203, -1.194], [side * 0.091, 0.423, -1.345], 0.013, 0.013, navy, 5)
    g.tube([side * 0.091, 0.423, -1.345], [side * 0.091, 0.21, -1.49], 0.013, 0.013, navy, 5)
  }
  return g
}

export function paddle() {
  const g = new Geometry(), f = new Frame(g)
  g.tube([-0.92, 0, 0], [0.92, 0, 0], 0.019, 0.019, rubber, 7)
  for (const side of [-1, 1]) {
    g.tube([side * 0.226, 0, 0], [side * 0.389, 0, 0], 0.025, 0.025, 0x425d64, 7)
    g.tube([side * 0.642, 0, 0], [side * 0.671, 0, 0], 0.054, 0.054, rubber, 7)
    f.oval([side * 1.011, 0, 0], [0.261, 0.1, 0.017], 0xffcb44, 10, enamel)
    g.tube([side * 0.76, 0, -0.009], [side * 1.153, 0, -0.015], 0.018, 0.006, 0xd36e26, 6, wood, wood)
  }
  return g
}

export function boatModel(kind: BoatKind, c: Auto, m: Material, tint: Material, marker: Geometry) {
  const root = new TransformNode(kind === "kayak" ? "Tandem kayak" : "Island speedboat", m.getScene())
  const paint = carPaint[c.paint]
  const key = marker.mesh("Board boat", m, root)
  root.position.set(c.x, c.y, c.z)
  root.rotation.y = c.yaw
  let motor
  const paddles = []
  if (kind === "speedboat") {
    const hull = speedboat(paint)
    hull.body.mesh("Deep V hull", m, root)
    hull.glass.mesh("Wraparound windshield", tint, root)
    motor = hull.motor.mesh("Outboard", m, root)
    motor.position.z = -2.493
  } else {
    kayak(paint).mesh("Sit-on-top hull", m, root)
    const shaft = paddle()
    for (const seat of vessels.kayak.seats) {
      const mesh = shaft.mesh("Double blade", m, root)
      paddles.push({ mesh, seat, stroke: paddleStroke(0, 0, 0, seat.z), inWater: false })
    }
  }
  return { root, key, kind, paddles, motor, flying: false, occupied: false }
}

export function floatBoat(view: ReturnType<typeof boatModel>, c: Auto, time: number, distance: number) {
  const { root, kind, motor } = view
  const { x, z } = root.position
  const field = hullMotion({ x, z, yaw: root.rotation.y, speed: c.speed, steer: c.steer }, kind, time)
  // Match the ocean mesh as it flattens into the distant LOD.
  const gain = 1 - smooth(52, 119, distance)
  root.position.y = field.y * gain
  root.rotation.x = field.pitch * gain
  root.rotation.z = field.roll * gain
  if (motor) motor.rotation.y = c.steer * 0.45
  for (const p of view.paddles) {
    const active = view.occupied && !!c[p.seat.key]
    p.mesh.setEnabled(active)
    if (!active) {
      p.inWater = false
      continue
    }
    p.stroke = paddleStroke(time, c.speed, c.steer, p.seat.z)
    p.mesh.position.set(0, vessels.kayak.seatLift + p.stroke.y, p.seat.z + p.stroke.z)
    p.mesh.rotation.set(0, p.stroke.yaw, p.stroke.roll)
  }
}
