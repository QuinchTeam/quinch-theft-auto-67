import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import { availableCar, carPaint, carSeats, isBoat, wheelbase, chassisY as ground, type Auto } from "../../../shared/driving.js"
import { flyoverHeight } from "../../../shared/metro/transit.js"
import { Geometry, TAU, type XYZ } from "../rendering/geometry.js"
import { Frame, light, plaster } from "../rendering/frame.js"
import { common, shader, vertex } from "../rendering/shaders.js"
import { glassReflections } from "../rendering/materials/fenestration.js"
import { board } from "../world/props/signs/bgc.js"
import { ink, marble } from "../world/palettes/bgc.js"
import { boatModel, floatBoat } from "./boats.js"

export const wheelRadius = 0.367
const tyre = 0x141e29,
  chrome = 0xb8c6cc,
  glazing = 0x193649,
  finish = 33

// Sections run from tail to nose. The waist, shoulder, belt line and glass
// have independent widths so the wheel arches and fenders keep their profile.
function body(g: Geometry, panes: Geometry, tint: number) {
  const f = new Frame(g)
  const glass = new Frame(panes)
  const profiles = [
    [-2.28, 0.74, 0.73, 0.88],
    [-2.04, 0.92, 0.88, 0.96],
    [-1.53, 0.986, 1, 1.01],
    [-1.24, 0.976, 0.973, 1.02],
    [-0.88, 0.962, 0.94, 1.03],
    [0.05, 0.945, 0.9, 0.97],
    [0.78, 0.961, 0.944, 0.92],
    [1.36, 0.975, 0.98, 0.88],
    [1.86, 0.923, 0.86, 0.81],
    [2.27, 0.79, 0.73, 0.68],
  ]
  const section = ([z, a, b, h]: number[]): XYZ[] => [
    [-a * 0.93, 0.26, z],
    [-a, 0.57, z],
    [-b * 0.93, h - 0.088, z],
    [-b * 0.75, h, z],
    [b * 0.75, h, z],
    [b * 0.93, h - 0.088, z],
    [a, 0.57, z],
    [a * 0.93, 0.26, z],
  ]
  for (let j = 1; j < profiles.length; j++) {
    const a = section(profiles[j - 1]),
      b = section(profiles[j])
    for (let i = 0; i < 7; i++) {
      if (i === 3 && a[i][2] >= -1.24 && b[i][2] <= 0.78) continue
      const dx = a[i + 1][0] - a[i][0],
        dy = a[i + 1][1] - a[i][1]
      f.face([a[i], a[i + 1], b[i + 1], b[i]], [-dy, dx, a[i][1] - b[i][1]], tint, finish)
    }
  }
  // Recess the cockpit between the fenders. The two ranks of headrests
  // sit below the glass so passengers can see over the row in front.
  f.box(0, 0.24, -0.23, 1.52, 0.12, 2.08, ink, plaster)
  f.box(0, 0.44, 0.872, 1.44, 0.5, 0.28, tyre, plaster)
  f.box(0, 0.41, -1.29, 1.44, 0.6, 0.16, tyre, plaster)
  for (const { x, z } of carSeats) {
    f.box(x, 0.32, z + 0.11, 0.55, 0.118, 0.53, tyre, plaster)
    f.box(x, 0.41, z - 0.174, 0.555, 0.568, 0.103, 0x253544, plaster)
    f.box(x, 0.978, z - 0.183, 0.298, 0.123, 0.103, 0x344852, plaster)
  }
  const rim = (i: number): XYZ => [
    carSeats[0].x + Math.sin((TAU * i) / 16) * 0.169,
    0.896 + Math.cos((TAU * i) / 16) * 0.159,
    0.62,
  ]
  for (let i = 0; i < 16; i++) g.tube(rim(i), rim(i + 1), 0.018, 0.018, tyre, 5)
  g.tube([-0.39, 0.896, 0.613], [-0.39, 0.796, 0.78], 0.049, 0.035, ink, 8)
  for (const i of [4, 8, 12]) g.tube([-0.39, 0.896, 0.62], rim(i), 0.026, 0.016, chrome, 5)
  f.box(0, 0.185, 0, 1.67, 0.21, 4.45, tyre, plaster)
  f.box(0, 0.256, -2.21, 1.59, 0.58, 0.166, tint, finish)
  f.box(0, 0.244, 2.18, 1.59, 0.398, 0.202, tint, finish)
  f.box(0, 0.276, 2.302, 1.34, 0.231, 0.053, ink, plaster)
  f.box(0, 0.309, -2.315, 1.56, 0.245, 0.04, ink, plaster)
  f.box(0, 0.644, -2.315, 1.45, 0.083, 0.062, 0x882b2d)
  board(f, "Drive", 0, 0.351, -2.352, 0.585, 0.172)
  f.box(0, 0.48, 2.33, 0.42, 0.115, 0.025, marble, plaster)
  f.box(0, 0.918, -2.01, 1.73, 0.062, 0.247, ink, plaster)
  for (const s of [-1, 1]) {
    f.box(s * 0.59, 0.546, 2.291, 0.386, 0.134, 0.031, 0xf8f9ec, light)
    f.box(s * 0.58, 0.636, -2.345, 0.447, 0.129, 0.047, 0xa32632, light)
    f.box(s * 0.784, 0.345, 2.29, 0.13, 0.1, 0.039, 0xffb244, light)
    f.box(s * 0.66, 0.194, -2.345, 0.213, 0.141, 0.084, chrome)
    f.box(s * 0.931, 0.266, 0, 0.077, 0.113, 2.28, ink, plaster)
    f.box(s * 0.935, 0.722, -0.42, 0.028, 0.053, 0.32, chrome)
    f.box(s * 1.039, 1.026, 0.61, 0.254, 0.146, 0.223, tint, finish)
    f.box(s * 1.052, 1.047, 0.484, 0.192, 0.102, 0.023, glazing)
    f.beam([s * 0.71, 0.924, 0.57], [s * 1.03, 1.054, 0.62], 0.043, ink)
  }
  // Shallow windshield and fastback.
  const shell = [
    [-1.71, 0.966, 0.788],
    [-0.91, 1.434, 0.68],
    [-0.54, 1.503, 0.688],
    [0.314, 1.49, 0.68],
    [1.18, 0.897, 0.824],
  ]
  for (let i = 1; i < shell.length; i++) {
    const [za, ya, wa] = shell[i - 1],
      [zb, yb, wb] = shell[i]
    glass.face(
      [
        [-wa, ya, za],
        [wa, ya, za],
        [wb, yb, zb],
        [-wb, yb, zb],
      ],
      [0, zb - za, ya - yb],
      i === 2 || i === 3 ? tint : glazing,
      i === 2 || i === 3 ? finish : 23,
    )
    for (const s of [-1, 1]) {
      glass.face(
        [
          [s * wa, ya, za],
          [s * wb, yb, zb],
          [s * 0.835, 0.876, zb],
          [s * 0.835, 0.876, za],
        ],
        [s, 0.28, 0],
        glazing,
        23,
      )
      g.tube([s * wa, ya, za], [s * wb, yb, zb], 0.054, 0.054, tint, 6, finish, finish)
    }
  }
  for (const index of [1, 3]) {
    const [z, y, w] = shell[index]
    g.tube([-w, y, z], [w, y, z], 0.036, 0.036, tint, 6, finish, finish)
  }
  for (const s of [-1, 1]) {
    f.beam([s * 0.667, 1.486, -0.43], [s * 0.856, 0.92, -0.32], 0.072, ink)
    f.beam([s * 0.83, 0.969, -1.42], [s * 0.848, 0.94, 0.89], 0.045, chrome)
  }
  f.box(0, 0.94, -1.72, 0.73, 0.069, 0.061, 0xb43231)
}
function wheel(side: number) {
  const g = new Geometry()
  const axis = (u: number): XYZ => [side * u, 0, 0]
  g.tube(axis(-0.138), axis(0.125), wheelRadius, wheelRadius, tyre, 18)
  g.oval(axis(0.118), [0.044, 0.363, 0.363], tyre, 18)
  g.oval(axis(0.154), [0.031, 0.261, 0.261], chrome, 14)
  g.oval(axis(0.178), [0.024, 0.222, 0.222], ink, 14)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    g.tube(axis(0.202), [side * 0.203, Math.sin(a) * 0.241, Math.cos(a) * 0.241], 0.041, 0.024, chrome, 5)
  }
  g.oval(axis(0.226), [0.024, 0.062, 0.062], 0xd5ab59, 8)
  return g
}
// The dealership uses the same fastback silhouette and enamel as drivable
// cars. Stationary wheels only need their outer tyre, hub and five spokes.
export function showroomGT(tint: number) {
  const g = new Geometry()
  // The showroom batches the parked body and its fixed glazing as one exhibit.
  body(g, g, tint)
  for (const side of [-1, 1])
    for (const z of [-wheelbase / 2, wheelbase / 2]) {
      const axle = (x: number): XYZ => [side * x, 0.372, z]
      g.tube(axle(0.72), axle(1.009), wheelRadius, wheelRadius, tyre, 12)
      g.oval(axle(1.009), [0.026, wheelRadius, wheelRadius], tyre, 8)
      g.oval(axle(1.038), [0.024, 0.26, 0.26], chrome, 7)
      for (let i = 0; i < 5; i++) {
        const a = (i * TAU) / 5
        g.tube(axle(1.066), [side * 1.057, 0.372 + Math.sin(a) * 0.24, z + Math.cos(a) * 0.24], 0.032, 0.063, ink, 4)
      }
    }
  return g
}
function marker(aqua = 0x53ffde) {
  const g = new Geometry(),
    f = new Frame(g)
  for (let i = 0; i < 18; i++) {
    const point = (n: number): XYZ => [
      -0.32 + 0.21 * Math.cos((n * TAU) / 18),
      0.03 + 0.21 * Math.sin((n * TAU) / 18),
      0,
    ]
    g.tube(point(i), point(i + 1), 0.067, 0.067, aqua, 6, light, light)
  }
  f.box(0.155, -0.017, 0, 0.577, 0.12, 0.132, aqua, light)
  for (const x of [0.184, 0.387]) f.box(x, -0.17, 0, 0.113, 0.23, 0.132, aqua, light)
  f.box(0, -0.525, 0, 0.33, 0.33, 0.12, ink, plaster)
  for (const s of [-1, 1]) g.tube([s * 0.188, -0.343, 0], [0, -0.561, 0], 0.049, 0.043, aqua, 6, light, light)
  return g
}
function carModel(car: Auto, m: Material) {
  const root = new TransformNode("Quinchy GT", m.getScene())
  const g = new Geometry()
  const panes = new Geometry()
  body(g, panes, carPaint[car.paint])
  g.mesh("Enamel body", m, root)
  const windows = panes.mesh("Panoramic glass", m, root)
  const brakes = new Geometry()
  const tail = new Frame(brakes)
  for (const s of [-1, 1]) tail.box(s * 0.58, 0.641, -2.38, 0.42, 0.128, 0.041, 0xff3933, light)
  tail.box(0, 0.955, -1.748, 0.78, 0.098, 0.094, 0xfe3b26, light)
  const brake = brakes.mesh("Brake lights", m, root)
  const wheels = []
  for (const side of [-1, 1])
    for (const front of [false, true]) {
      const mesh = wheel(side).mesh("Wheel", m, root)
      mesh.position.set(side * 0.852, 0.372, ((front ? 1 : -1) * wheelbase) / 2)
      wheels.push({ mesh, front })
    }
  const key = marker().mesh("Key", m, root)
  const shadow = new Geometry()
  shadow.oval([0, 0.026, 0], [1.256, 0.028, 2.38], 0x27353a, 14)
  const shade = shadow.mesh("Chassis shade", m, root)
  root.position.set(car.x, car.y + 0.042, car.z)
  root.rotation.y = car.yaw
  return { root, kind: "car" as const, wheels, brake, key, shade, windows, flying: false, occupied: false }
}
export type CarView = ReturnType<typeof carModel> | ReturnType<typeof boatModel>
export function createCars(m: Material) {
  const scene = m.getScene()
  // Keep the painted reflections on empty cars. Light tint lets the crew
  // stay visible from the chase camera and through the side windows.
  const tint = shader(scene, "GT glass", common + vertex + `
    void main() {
      vec4 p = world * vec4(position, 1.);
      vPosition = p.xyz;
      vNormal = normalize(mat3(world) * normal);
      gl_Position = viewProjection * p;
    }
  `, common + glassReflections + `
    varying vec3 vPosition;
    varying vec3 vNormal;
    void main() {
      vec3 eye = normalize(cameraPosition - vPosition);
      float side = dot(normalize(vNormal), eye);
      if (side <= 0.) discard;
      float sheen = pow(1. - side, 3.);
      vec3 reflected = mix(vec3(.12,.29,.38), vec3(.58,.81,.93), sheen);
      vec3 ray = reflect(-eye, normalize(vNormal));
      gl_FragColor = vec4(skyReflection(reflected, ray) + .43 * skyGlint(ray, 56.), .13 + .31 * sheen);
    }
  `)
  tint.alpha = 0.25
  const active = new Map<string, CarView>()
  return (x: number, z: number, cars: ReadonlyMap<string, Auto>, t: number, blend: number) => {
    const eye = scene.activeCamera?.position
    for (const [key, c] of cars) {
      const distance = Math.hypot(c.x - x, c.z - z)
      let car = active.get(key)
      if (distance > (car ? 248 : 214)) {
        if (car) {
          car.root.dispose()
          active.delete(key)
        }
        continue
      }
      if (!car) {
        car = isBoat(c)
          ? boatModel(c.kind, c, m, tint, marker(c.kind === "kayak" ? 0xffdc72 : 0x9ee7ff))
          : carModel(c, m)
        active.set(key, car)
      }
      const { root, key: indicator } = car
      const p = root.position
      const dx = c.x - p.x,
        dz = c.z - p.z
      p.x += dx * blend
      p.z += dz * blend
      root.rotation.y +=
        Math.atan2(Math.sin(c.yaw - root.rotation.y), Math.cos(c.yaw - root.rotation.y)) * blend
      indicator.setEnabled(availableCar(c) && distance < 94)
      indicator.position.y = (car.kind === "kayak" ? 1.65 : 2.68) + 0.11 * Math.sin(t * 3 + c.paint)
      // A driver standing beside the door should still see a whole key.
      indicator.rotation.y = Math.atan2((eye?.x ?? x) - p.x, (eye?.z ?? z) - p.z) - root.rotation.y
      const occupied = !!c.driver && distance < 64
      if (car.kind !== "car") {
        car.occupied = occupied
        floatBoat(car, c, t, distance)
        continue
      }
      const { brake, wheels } = car
      const sin = Math.sin(root.rotation.y),
        cos = Math.cos(root.rotation.y)
      if (c.airborne) {
        // Follow the same ballistic arc for local and remote drivers.
        p.y += (c.y + 0.042 - p.y) * blend
        const pitch = c.speed ? -Math.atan(c.vy / c.speed) : 0
        root.rotation.x += (Math.max(-0.8, Math.min(0.8, pitch)) - root.rotation.x) * blend * 0.48
        root.rotation.z *= 1 - blend * 0.35
        car.flying = true
      } else if (dx || dz || car.flying || !root.metadata) {
        const last = p.y - 0.042
        const floor = flyoverHeight(p.x, p.z, last + (c.y - last) * blend) ?? c.y
        const end = ground(p.x + sin * 1.38, p.z + cos * 1.38, floor),
          back = ground(p.x - sin * 1.38, p.z - cos * 1.38, floor)
        const left = ground(p.x - cos * 0.86, p.z + sin * 0.86, floor),
          right = ground(p.x + cos * 0.86, p.z - sin * 0.86, floor)
        const contact = (end + back + left + right) / 4 + 0.042
        p.y = car.flying ? Math.max(contact, p.y + (contact - p.y) * blend) : contact
        const suspension = root.metadata ? blend : 1
        root.rotation.x += (Math.atan2(back - end, wheelbase) - root.rotation.x) * suspension
        root.rotation.z += (Math.atan2(right - left, 1.72) - root.rotation.z) * suspension
        car.flying = p.y - contact > 0.006
        root.metadata = true
      }
      car.shade.setEnabled(!car.flying)
      if (occupied !== car.occupied) {
        car.occupied = occupied
        car.windows.material = occupied ? tint : m
      }
      brake.setEnabled(c.braking)
      for (const { mesh, front } of wheels) {
        mesh.rotation.x += ((dx * sin + dz * cos) * blend) / wheelRadius
        if (front) mesh.rotation.y = c.steer
      }
    }
    return active
  }
}
