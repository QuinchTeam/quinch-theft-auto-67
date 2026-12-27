import type { Solid } from "../../../../../shared/baguio/city.js"
import {
  lineZ,
  stations,
  trackY,
  type Barrier,
  type ManilaDeck,
  type Quay,
  type RoadSign,
} from "../../../../../shared/metro/transit.js"
import { streetHeight } from "../../../../../shared/metro/estero.js"
import { crossingAt } from "../../../../../shared/metro/crossings.js"
import {
  inDiagonal,
  manilaAvenues,
  manilaStreets,
  avenueX,
  streetZ,
} from "../../../../../shared/metro/roads.js"
import { plot } from "../../../../../shared/plots.js"
import { Geometry } from "../../../rendering/geometry.js"
import { Frame, concrete, glass, light, metal } from "../../../rendering/frame.js"
import type { Detail } from "../../../rendering/lod.js"
import { finish } from "./material.js"
import { label } from "./signs.js"
import { drain, gallery, sluice } from "./waterworks.js"

const charcoal = 0x232a37,
  zinc = 0x656777,
  steel = 0x545263,
  ivory = 0xffdfaa,
  safety = 0xf4ad40
export function place(
  g: Geometry,
  x: number,
  y: number,
  z: number,
  angle: number,
  draw: (f: Frame) => void,
  slope = 0,
) {
  const part = new Geometry()
  draw(new Frame(part))
  if (slope)
    for (let i = 0; i < part.positions.length; i += 3) {
      part.positions[i + 1] += slope * part.positions[i]
      part.normals[i] -= slope * part.normals[i + 1]
    }
  g.append(part, x, y, z, angle)
}

export function paint(f: Frame, u: number, v: number, w: number, d: number, tint: number, h = 0.031) {
  f.face(
    [
      [u - w * 0.5, h, v - d * 0.5],
      [u + w * 0.5, h, v - d * 0.5],
      [u + w * 0.5, h, v + d * 0.5],
      [u - w * 0.5, h, v + d * 0.5],
    ],
    [0, 1, 0],
    tint,
    finish.lane,
  )
}

function ramp(f: Frame, p: ManilaDeck, d: Detail) {
  const steps = Math.round((p.width * Math.abs(p.slope ?? 0)) / 0.184)
  if (!steps || d < 2) {
    f.box(0, -p.slab, 0, p.width, p.slab, p.depth, zinc, concrete)
    return
  }
  const w = p.width / steps
  for (let i = 0; i < steps; i++) {
    const u = (i + 0.5) * w - p.width * 0.5
    const level = (p.slope ?? 0) * u
    f.box(u, level - 0.34, 0, w + 0.006, 0.35, p.depth, zinc, concrete)
    f.box(u - w * 0.5 + 0.05, level - 0.024, 0, 0.108, 0.048, p.depth - 0.14, i % 4 ? ivory : safety, metal)
  }
}

export function platform(g: Geometry, p: ManilaDeck, d: Detail) {
  const w = p.width,
    t = p.depth,
    road = p.kind === "flyover" || p.kind === "bridge"
  const deck = road ? 0x3a4352 : p.kind === "drain" ? 0x474553 : p.kind === "concourse" ? 0x776772 : 0x64646d
  if (p.kind === "stairs") {
    place(g, p.x, p.y, p.z, p.angle, (f) => ramp(f, p, d), d === 2 ? 0 : p.slope)
    return
  }
  place(
    g,
    p.x,
    p.y,
    p.z,
    p.angle,
    (f) => {
      const h = p.kind === "bridge" || p.kind === "drain" ? 0.018 : 0.008
      f.box(
        0,
        -p.slab,
        0,
        w,
        p.slab + h,
        t,
        deck,
        road ? finish.asphalt : p.kind === "platform" || p.kind === "concourse" ? finish.tiles : finish.panel,
      )
      if (!d) return
      if (road) {
        const half =
          p.kind === "bridge"
            ? (manilaAvenues.find((a) => "Tulay " + a.name === p.name)?.width ?? t - 8) * 0.5
            : t * 0.5
        for (const side of [-1, 1]) {
          if (p.kind === "bridge")
            f.box(0, 0, side * (half * 0.5 + t * 0.25), w, 0.089, t * 0.5 - half, 0x8e8178, concrete)
          paint(f, 0, side * (half - 0.57), w, 0.15, ivory)
          paint(f, 0, side * 0.144, w, 0.097, safety)
          if (half > 5.8)
            for (let i = 0; i < w - 1.3; i += 6.45)
              paint(f, -w * 0.5 + i + 1.51, side * half * 0.49, Math.min(3, w - i), 0.115, 0xe4e2ce)
          f.box(0, -0.76, side * t * 0.494, w, 0.69, 0.31, steel, concrete)
          f.box(0, -0.25, side * (t * 0.5 + 0.09), w, 0.125, 0.23, p.stripe, finish.neon)
        }
        if (d === 2) {
          f.box(0, -p.slab - 0.34, 0, w, 0.34, t * 0.74, 0x463e4c, concrete)
          for (const side of [-1, 1]) f.box(0, -p.slab - 0.38, side * t * 0.27, w, 0.18, 0.18, ivory, light)
        }
      } else if (p.kind === "rail") {
        for (const side of [-1, 1]) {
          for (const u of [-0.86, 0.86]) f.box(0, 0.015, side * 2.19 + u, w, 0.17, 0.16, 0x9a8874, metal)
          f.box(0, -0.54, side * t * 0.5, w, 0.32, 0.3, 0xd27b29, metal)
        }
        if (d === 2)
          for (let u = -w * 0.5 + 0.56; u < w * 0.5; u += 1.23)
            f.box(u, 0.011, 0, 0.23, 0.094, t * 0.97, charcoal, concrete)
      } else if (p.kind === "drain") {
        if (Math.abs(p.z - 1320) < 1) {
          for (const side of [-1, 1]) paint(f, 0, side * 10.49, w, 0.14, ivory, 0.052)
        } else {
          const path = avenueX.find((x) => Math.abs(x - p.x) < w * 0.5)
          if (path) for (const side of [-1, 1]) paint(f, path - p.x + side * 0.18, 0, 0.114, t, safety, 0.057)
        }
        drain(f, p, d)
      } else if (p.kind === "quay") {
        sluice(f, w, d)
      } else if (p.kind === "platform") {
        for (const s of [-1, 1]) paint(f, 0, s * (t * 0.5 - 0.44), w, 0.38, safety, 0.048)
      } else if (p.kind === "concourse") {
        for (let k = -3; k <= 3; k++) paint(f, 0, k * 7.77, w, 0.13, 0xb8a884, 0.055)
        for (const side of [-1, 1]) f.box(0, -0.61, side * t * 0.5, w, 0.31, 0.33, 0xff608c, finish.neon)
      }
    },
    p.slope,
  )
}

export function parapet(g: Geometry, p: Barrier, d: Detail) {
  place(
    g,
    p.x,
    p.y,
    p.z,
    p.angle,
    (f) => {
      f.box(0, -0.96, 0, p.width, 0.92, 0.29, 0x666473, concrete)
      f.box(0, -0.104, 0, p.width, 0.14, 0.32, p.stripe, finish.neon)
      if (d === 2) {
        f.box(0, -0.76, 0, p.width, 0.113, 0.32, 0x2b2a34, metal)
        f.box(-p.width * 0.43, -0.82, 0, 0.116, 0.78, 0.34, zinc, metal)
      }
    },
    p.slope,
  )
}
export function concretePier(g: Geometry, p: Solid, d: Detail) {
  const y = Number.isFinite(p.bottom) ? p.bottom : streetHeight
  const h = p.y - y
  place(g, p.x, y, p.z, Math.atan2(p.sin, p.cos), (f) => {
    f.box(0, 0, 0, p.width, h, p.depth, zinc, concrete)
    if (!d || h < 2) return
    f.box(0, h - 0.63, 0, p.width + 0.7, 0.63, p.depth + 0.76, steel, concrete)
    f.box(0, 0, 0, p.width + 0.26, 0.42, p.depth + 0.26, charcoal, concrete)
    if (d === 2) {
      for (let i = 0; i < 4; i++)
        f.box(
          0,
          0.44 + i * 0.28,
          0,
          p.width + 0.03,
          0.28,
          p.depth + 0.03,
          i % 2 ? charcoal : safety,
          concrete,
        )
    }
  })
}

export function quay(g: Geometry, p: Quay, d: Detail) {
  place(g, p.x, 0, p.z, p.angle, (f) => {
    const w = p.width
    f.box(0, -0.31, 0, w, 8.31, p.depth, 0x525359, finish.algae)
    // Cap the gap between the wall and the sampled terrain at every LOD.
    if (!p.covered) f.box(0, 7.64, p.landward * 1.66, w, 0.371, 3.5, 0x807573, finish.tiles)
    if (!d) return
    gallery(new Frame(f.g, p.landward > 0 ? 0 : 2, 0.21), p, d)
    if (!p.covered) f.box(0, 7.83, 0, w, 0.24, 0.74, 0x887463, concrete)
  })
}

export function overhead(g: Geometry, p: RoadSign, d: Detail) {
  if (!d && !p.gateway) return
  place(g, p.x, p.y, p.z, p.angle, (f) => {
    const w = p.width,
      h = p.gateway ? 9.2 : 5.8
    const size = p.gateway ? 1.18 : 0.27
    for (const s of [-1, 1]) {
      const x = s * w * 0.5
      f.box(x, -0.18, 0, size, h + 0.18, size, steel, metal)
      f.box(x, 0.23, 0, size + 0.04, h - 0.12, size * 0.33, p.stripe, finish.neon)
      if (p.gateway) {
        f.g.tube([x, 4, 0], [x * 0.59, h + 0.46, 0], 0.31, 0.31, charcoal, 6, metal, metal)
        f.box(x, 0, 0, 1.56, 1.23, 1.59, zinc, concrete)
        f.box(x, h - 0.82, 0, 1.37, 4.69, 1.37, steel, metal)
        f.box(x, h + 3.61, 0, 1.04, 0.46, 1.04, 0xff6557, finish.warning)
      }
    }
    f.box(0, h - 0.57, 0, w, 0.69, p.depth, midnight, metal)
    f.box(0, h - 0.48, 0, w, 0.14, p.depth + 0.05, p.stripe, finish.neon)
    const faceWidth = p.gateway ? 18.12 : w * 0.86,
      faceHeight = p.gateway ? 5.36 : 2.18
    f.box(0, h, 0, faceWidth + 0.41, faceHeight + 0.24, p.depth, charcoal, metal)
    for (const side of [0, 2]) {
      const front = new Frame(f.g, side, p.depth * 0.5)
      label(front, p.name, 0, h + 0.12, -0.045, faceWidth, faceHeight)
      if (p.gateway) {
        for (const s of [-1, 1]) {
          front.box(14 * s, h + 0.31, 0, 8.6, 2.81, 0.38, midnight, metal)
          label(front, s > 0 ? "Avenida Central" : "Mabuhay Skyway", 14 * s, h + 0.46, -0.21, 8.38, 2.5)
        }
      }
    }
  })
}

export function station(g: Geometry, p: (typeof stations)[number], d: Detail) {
  place(g, p.x, p.y, lineZ, 0, (f) => {
    for (const side of [-1, 1]) {
      f.box(0, 4.81, side * 8.95, 69, 0.41, 9.4, 0x245066, metal)
      f.box(0, 4.68, side * 13.59, 69, 0.3, 0.31, 0xffb92c, finish.neon)
      if (!d) continue
      for (let i = -3; i <= 3; i++) if (i) f.box(i * 10.13, 0, side * 10.4, 0.39, 4.95, 0.4, zinc, metal)
      for (let i = -2; i <= 2; i++) {
        f.box(i * 12.5, 4.57, side * 7.7, 8.42, 0.26, 0.28, ivory, light)
        if (i) {
          f.box(i * 12.5, 0, side * 11.12, 4.41, 0.51, 0.82, 0xd38645, concrete)
          f.box(i * 12.5, 0.51, side * 11.49, 4.41, 0.42, 0.14, 0xc77331, concrete)
        }
      }
      const front = new Frame(f.g, side === 1 ? 2 : 0, 13.84)
      front.box(0, 2.46, 0, 11, 2.22, 0.21, midnight, metal)
      label(front, "L2 " + p.name, 0, 2.57, -0.139, 10.78, 1.95)
      const hall = new Frame(f.g, side === 1 ? 0 : 2, -12.04)
      for (const sign of [-1, 1]) {
        const u = sign * 14.33
        hall.box(u, 2.67, 0, 7.85, 1.44, 0.23, midnight, metal)
        hall.box(u, 4.09, 0, 0.12, 0.72, 0.18, steel, metal)
        label(hall, "L2 " + p.name, u, 2.73, -0.139, 7.54, 1.3)
      }
      if (d === 2) {
        for (const n of [-1, 1]) {
          front.box(21 * n, 1.04, 0, 4.43, 1.83, 0.24, 0x323544, metal)
          label(front, "HULING BIYAHE", 21 * n, 1.15, -0.15, 4.24, 1.62)
        }
      }
    }
    f.box(0, 4.81, 0, 7.4, 0.4, 9.2, 0x294152, concrete)
  })
}
const midnight = 0x192436

export function train(g: Geometry, coaches = 4) {
  for (let i = 0; i < coaches; i++) {
    const x = (i - (coaches - 1) * 0.5) * 13.58
    place(g, x, 0, 0, 0, (f) => {
      f.box(0, 0.44, 0, 13.28, 3.12, 3.27, 0x88898d, finish.panel)
      f.box(0, 1.52, 0, 13.31, 1.42, 3.3, 0x172738, finish.windshield)
      f.box(0, 2.99, 0, 13.43, 0.45, 3.45, 0xe7b549, metal)
      f.box(0, 1.24, 0, 13.31, 0.26, 3.42, 0x359c99, finish.neon)
      f.box(0, 3.54, 0, 6.13, 0.33, 2.33, zinc, finish.vent)
      for (const s of [-1, 1]) {
        f.box(s * 4.13, 0.16, 0, 2.13, 0.49, 2.73, charcoal, metal)
        f.box(s * 3.4, 0.74, 0, 1.58, 2.26, 3.34, 0x626979, metal)
        f.box(s * 3.4, 1.89, 0, 1.26, 0.93, 3.41, 0x293747, glass)
        f.box(s * 3.4, 0.74, 0, 0.084, 2.26, 3.43, charcoal, metal)
        f.box(s * 6.56, 0.83, 0, 0.27, 0.37, 2.96, 0xffeda6, light)
      }
      for (let n = -4; n <= 4; n++) f.box(n * 1.58, 1.48, 0, 0.12, 1.51, 3.32, steel, metal)
      for (const side of [0, 2]) label(new Frame(f.g, side, 1.662), "L2", 0, 1.75, -0.04, 2.58, 0.9)
    })
  }
}

// Accelerate out of the station, coast, then brake into the next stop.
export function trainAt(time: number) {
  const hold = 5.2,
    rate = 20
  const stops = [...stations, ...stations.slice(1, -1).reverse(), stations[0]]
  const elapsed = stops.slice(1).map((b, i) => hold + Math.abs(b.x - stops[i].x) / rate)
  let t = time % elapsed.reduce((a, b) => a + b, 0)
  for (const [i, leg] of elapsed.entries()) {
    if (t < leg) {
      const u = Math.max(0, (t - hold) / (leg - hold))
      const a = stops[i],
        b = stops[i + 1]
      return { x: a.x + (b.x - a.x) * u * u * (3 - 2 * u), y: trackY, z: lineZ }
    }
    t -= leg
  }
  return { x: stations[0].x, y: trackY, z: lineZ }
}

export function junction(g: Geometry, i: number, j: number, d: Detail) {
  const x = avenueX[i],
    z = streetZ[j]
  const w = manilaAvenues[i].width,
    depth = manilaStreets[j].width
  if (!d) return
  place(g, x, streetHeight + 0.041, z, 0, (f) => {
    for (const s of [-1, 1]) {
      const u = s * (w * 0.5 + 1.07),
        v = s * (depth * 0.5 + 1.27)
      if (crossingAt(x + u, z + v, 1.5) || inDiagonal(plot(x + u, z + v, 0.25, 0.25))) continue
      f.box(u, 0, v, 0.18, 5.63, 0.19, charcoal, metal)
      f.box(u - s * 1.98, 5.41, v, 4.18, 0.14, 0.17, charcoal, metal)
      f.box(u - s * 3.74, 4.34, v, 0.59, 1.19, 0.46, charcoal, metal)
      f.box(u - s * 3.74, 4.63, v, 0.32, 0.23, 0.48, (i + j) % 2 ? 0xff6334 : 0x61f384, finish.neon)
      if (d === 2) {
        const front = new Frame(f.g, s > 0 ? 0 : 2)
        front.box(w * 0.5 - 0.64, 3.56, depth * 0.5 + 1.18, 3.6, 0.84, 0.16, 0x24404a, metal)
        label(front, manilaStreets[j].name, w * 0.5 - 0.64, 3.59, depth * 0.5 + 1.075, 3.45, 0.76)
        const avenue = new Frame(f.g, s > 0 ? 1 : 3)
        avenue.box(depth * 0.5 + 0.39, 2.72, -w * 0.5 - 1.07, 2.64, 0.79, 0.14, 0x203944, metal)
        label(avenue, manilaAvenues[i].name, depth * 0.5 + 0.39, 2.74, -w * 0.5 - 1.16, 2.53, 0.72)
      }
    }
    if (d === 2)
      for (const s of [-1, 1]) {
        for (let n = -Math.floor(w * 0.42); n <= Math.floor(w * 0.42); n++)
          paint(f, n, s * (depth * 0.5 + 2.17), 0.52, 3.45, 0xd2c2a4)
        for (let n = -Math.floor(depth * 0.42); n <= Math.floor(depth * 0.42); n++)
          paint(f, s * (w * 0.5 + 2.17), n, 3.45, 0.52, 0xd2c2a4)
      }
  })
}
