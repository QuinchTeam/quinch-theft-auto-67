import { bayCoaster, parkDeck } from "../../../../../shared/by-the-bay/layout.js"
import {
  coasterPose,
  rideOffset,
  trackLength,
  trackPose,
  trainCars,
  trainCount,
  type RidePose,
} from "../../../../../shared/by-the-bay/coaster.js"
import { Frame, concrete, light, plaster } from "../../../rendering/frame.js"
import { Geometry, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { at, disc } from "../../props/fixtures.js"
import { fan } from "../../vegetation/foliage.js"
import {
  bar,
  bulb,
  coral,
  gold,
  ivory,
  navy,
  ocean,
  plaque,
  shadow,
  sky,
  steel,
  turquoise,
  white,
  type Part,
  type Show,
} from "./kit.js"

function offset(p: RidePose, side: number, height: number): XYZ {
  const q = rideOffset(p, side, height)
  return [q.x - bayCoaster.x, q.y - parkDeck, q.z - bayCoaster.z]
}

// Two ornamental pools below the dives, with tiled coping, planted
// islands and short strokes of reflected sky on the water.
function lagoon(f: Frame, center: number, d: Detail) {
  const n = d === 2 ? 56 : 28
  const edge = (j: number, border: number, y: number): XYZ => {
    const a = (j * Math.PI * 2) / n
    const r = 0.91 + 0.08 * Math.sin(3 * a + center)
    return [1 + Math.cos(a) * (25 * r - border), y, center + Math.sin(a) * (41 * r - border)]
  }
  for (let i = 0; i < n; i++) {
    const a = edge(i, 0, 0.286),
      b = edge(i + 1, 0, 0.286)
    const c = edge(i, 0.74, 0.286),
      e = edge(i + 1, 0.74, 0.286)
    const u = edge(i, 0.74, 0.184),
      v = edge(i + 1, 0.74, 0.184)
    const normal: XYZ = [(a[0] - 1) / 25, 0, (a[2] - center) / 41]
    f.face([a, b, edge(i + 1, 0, 0), edge(i, 0, 0)], normal, ocean)
    f.face([a, b, e, c], [0, 1, 0], i % 2 ? white : sky, concrete)
    f.face([c, e, v, u], [-normal[0], 0, -normal[2]], ocean)
    f.face([u, v, [1, 0.175, center]], [0, 1, 0], 0x2eafbf)
    if (d === 2) {
      const k = 0.13 + 0.811 * ((i * 0.618) % 1)
      const x = u[0] * k
      for (let j = 0; j < 3; j++) {
        const z = center + (u[2] - center) * k + 0.29 * j
        const w = 0.6 + 0.48 * Math.cos(i + 3 * j)
        f.face(
          [
            [x - w, 0.211, z],
            [x + w, 0.211, z],
            [x + w, 0.211, z + 0.073],
            [x - w, 0.211, z + 0.073],
          ],
          [0, 1, 0],
          j % 2 ? 0x5acbc7 : sky,
        )
      }
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 7,
      z = center + s * 12
    f.g.tube([x, 0.18, z], [x, 0.55, z], 3.52, 3.137, 0xbf9863, 14)
    disc(f, x, 0.551, z, 3.14, 0x6baf58, plaster, 14)
    if (d === 2)
      for (let j = 0; j < 11; j++) {
        const p: XYZ = [x + 1.879 * Math.cos(j * 2.399), 0.552, z + 1.877 * Math.sin(j * 2.399)]
        fan(f, p, [1.544, 1.177, 1.37], j % 2 ? 0x398354 : 0x79b947, d, j)
        bulb(f, [p[0], 1.537, p[2]], 0.189, j % 3 ? gold : coral)
      }
  }
}

function track(d: Detail) {
  const g = new Geometry(),
    f = new Frame(g)
  if (d) for (const z of [-40, 43]) lagoon(f, z, d)
  const samples = [92, 172, 418][d]
  for (let i = 0; i < samples; i++) {
    const a = trackPose((i * trackLength) / samples)
    const b = trackPose(((i + 1) * trackLength) / samples)
    if (!d) {
      bar(f, offset(a, 0, -0.17), offset(b, 0, -0.17), 0.36, coral, 4)
      continue
    }
    for (const s of [-1, 1]) {
      bar(f, offset(a, s * 0.682, 0), offset(b, s * 0.682, 0), 0.094, coral, d === 1 ? 3 : 6)
    }
    bar(f, offset(a, 0, -0.346), offset(b, 0, -0.346), 0.171, coral, d === 1 ? 4 : 6)
    bar(f, offset(a, -0.726, -0.107), offset(a, 0.726, -0.107), 0.071, gold, 4)
    if (d === 2) {
      for (const s of [-1, 1]) bar(f, offset(a, s * 0.56, -0.107), offset(a, 0, -0.36), 0.051, coral, 4)
      if (i % 4 === 0) bulb(f, offset(a, 0, -0.536), 0.104, ivory)
    }
  }
  // A split support can take a banked turn without touching the wheel bogies.
  const columns = d ? 61 : 35
  for (let i = 0; i < columns; i++) {
    const a = trackPose((i * trackLength) / columns)
    const top = offset(a, 0, -0.51)
    const h = top[1]
    if (h < 0.6) continue
    const sway = Math.min(3.33, h * 0.19)
    const foot = (s: number): XYZ => [
      top[0] + sway * Math.cos(a.yaw) * s,
      0.15,
      top[2] - sway * Math.sin(a.yaw) * s,
    ]
    if (h < 4 || !d) {
      bar(f, foot(0), top, 0.245, ocean)
      continue
    }
    for (const s of [-1, 1]) {
      const p = foot(s)
      bar(f, p, top, 0.227, s > 0 ? ocean : turquoise, d === 2 ? 7 : 4)
      f.box(p[0], 0, p[2], 1.06, 0.49, 1.06, steel, concrete)
      if (d === 2) {
        const bridle = (side: number, k: number): XYZ => {
          const q = foot(side)
          return [q[0] * k + top[0] * (1 - k), h * (1 - k), q[2] * k + top[2] * (1 - k)]
        }
        bar(f, bridle(s, 0.83), bridle(-s, 0.4), 0.076, sky)
        if (h > 10) bar(f, bridle(s, 0.39), bridle(-s, 0.156), 0.081, ivory)
      }
    }
  }
  return g
}

function platform(d: Detail) {
  const g = new Geometry(),
    f = new Frame(g)
  for (const s of [-1, 1]) {
    const x = -21 + 3.1 * s
    f.box(x, 0, 0, 4.14, 1.17, 20, navy, concrete)
    f.box(x, 1.17, 0, 4.166, 0.085, 20.04, ivory, concrete)
    f.box(-21 + 1.31 * s, 1.258, 0, 0.18, 0.01, 19.95, gold, light)
    for (const z of [-9, -4.5, 4.5, 9]) {
      bar(f, [x + s * 1.75, 0, z], [x + s * 1.75, 5.4, z], 0.149, turquoise)
      bar(f, [x + s * 1.75, 3.94, z], [x - s * 1.5, 5.42, z], 0.106, sky)
    }
    f.box(x, 5.38, 0, 4.91, 0.279, 20.47, coral, plaster)
    if (d) {
      f.box(x + s * 2.491, 5.41, 0, 0.107, 0.11, 20.58, gold, light)
      for (let i = -10; i <= 10; i++) {
        if (i % 2 === 0) f.box(x, 5.661, i * 0.963, 4.96, 0.048, 0.856, ivory, plaster)
        bulb(f, [x + s * 2.49, 5.307, i * 0.972], 0.11, ivory)
        if (Math.abs(i) >= 3)
          bar(f, [x + s * 1.75, 1.18, i * 0.972], [x + s * 1.75, 2.26, i * 0.972], 0.045, ocean)
      }
      for (const end of [-1, 1])
        bar(f, [x + s * 1.75, 2.26, end * 2.91], [x + s * 1.75, 2.26, end * 9.83], 0.063, ocean)
      at(g, x + s * 2.43, 5.81, 0, (s * Math.PI) / 2, (frame) => plaque(frame, "BAY COASTER", 0, 0, 11.56))
    }
  }
  for (let i = 0; i < 6; i++) f.box(-26.21 - i * 0.34, 0, 0, 0.36, 1.061 - i * 0.18, 4.1, steel, concrete)
  return g
}

function carriage(d: Detail, head: boolean, tint: number) {
  const g = new Geometry(),
    f = new Frame(g)
  f.box(0, 0.105, 0, 1.83, 0.224, 2.027, shadow, plaster)
  for (const s of [-1, 1]) {
    f.box(s * 0.867, 0.31, 0, 0.117, 0.433, 2.066, tint, plaster)
    f.box(s * 0.929, 0.467, 0, 0.027, 0.13, 2.028, ivory, light)
    f.box(s * 0.42, 0.326, -0.068, 0.743, 0.266, 0.642, navy, plaster)
    f.box(s * 0.42, 0.511, -0.375, 0.746, 0.814, 0.16, ocean, plaster)
    if (d === 2) {
      f.box(s * 0.42, 1.32, -0.41, 0.39, 0.152, 0.151, gold, plaster)
      for (const end of [-1, 1]) {
        const z = 0.661 * end
        bar(f, [s * 0.585, 0.194, z], [s * 0.786, 0.194, z], 0.142, navy, 8)
        bar(f, [s * 0.807, 0.191, z], [s * 0.807, -0.198, z], 0.053, steel)
        bar(f, [s * 0.66, -0.171, z], [s * 0.833, -0.171, z], 0.1, navy, 7)
      }
      bar(f, [s * 0.811, 0.65, 0.554], [s * 0.811, 0.944, 0.152], 0.047, steel)
    }
  }
  bar(f, [-0.825, 0.944, 0.152], [0.825, 0.944, 0.152], 0.052, gold)
  f.box(0, 0.321, 0.924, 1.663, 0.37, 0.148, tint, plaster)
  if (head) {
    f.oval([0, 0.634, 0.913], [0.889, 0.335, 0.381], tint, 9)
    for (const s of [-1, 1]) f.oval([s * 0.434, 0.689, 1.221], [0.162, 0.114, 0.077], white, 6, light)
  }
  return g
}

export const rollerCoaster: Show = {
  ...bayCoaster,
  radius: 89,
  draw(d) {
    const parts: Part[] = [
      { name: "Bay Coaster • track", g: track(d) },
      { name: "Bay Coaster • station", g: platform(d) },
    ]
    if (d)
      for (let i = 0; i < trainCount; i++) {
        const tint = [gold, turquoise, coral][i]
        const coach = carriage(d, false, tint)
        for (let j = 0; j < trainCars; j++) {
          parts.push({
            name: "Bay Coaster • train " + (i + 1) + " • car " + (j + 1),
            g: j ? coach : carriage(d, true, tint),
            animate(mesh, time) {
              const p = coasterPose(time, i, j)
              mesh.position.set(p.x, p.y, p.z)
              mesh.rotation.set(p.pitch, p.yaw, p.roll)
            },
          })
        }
      }
    return parts
  },
}
