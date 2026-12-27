import type { ViaductMember } from "../../../../../shared/metro/viaducts.js"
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
import { manilaAvenues, avenueX } from "../../../../../shared/metro/roads.js"
import { Geometry, type XYZ } from "../../../rendering/geometry.js"
import { Frame, concrete, glass, light, metal } from "../../../rendering/frame.js"
import type { Detail } from "../../../rendering/lod.js"
import { finish } from "./material.js"
import { label } from "./signs.js"
import { drain, gallery, sluice } from "./waterworks.js"
import { flyover, paint, barrier, pier, footbridge } from "./viaduct.js"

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
  // Waterfront piers have their own pilings, fenders and decking.
  if (p.kind === "pier") return
  if (p.kind === "flyover") {
    place(g, p.x, p.y, p.z, p.angle, (f) => flyover(f, p, d), p.slope)
    return
  }
  const w = p.width,
    t = p.depth,
    road = p.kind === "bridge"
  const deck = road ? 0x3a4352 : p.kind === "drain" ? 0x474553 : p.kind === "concourse" ? 0x776772 : 0x64646d
  if (p.kind === "stairs") {
    place(g, p.x, p.y, p.z, p.angle, (f) => ramp(f, p, d), d === 2 ? 0 : p.slope)
    if (d === 2)
      place(
        g,
        p.x,
        p.y,
        p.z,
        p.angle,
        (f) => {
          for (const s of [-1, 1]) {
            const z = s * (t * 0.5 - 0.31)
            f.box(0, -0.48, z, w, 0.29, 0.14, steel, metal)
            f.box(0, -0.54, z, w, 0.065, 0.28, 0x766958, metal)
            f.box(0, -0.285, z, w, 0.078, 0.33, zinc, metal)
            if (p.y > 11) f.box(0, -0.568, z, w * 0.65, 0.044, 0.12, ivory, light)
          }
        },
        p.slope,
      )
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
      if (p.nosings)
        for (const side of p.nosings) f.box(side * (w * 0.5 + 0.28), -0.36, 0, 0.56, 0.36, t, steel, metal)
      if (p.kind === "walk" && p.name === "Tawiran") footbridge(f, p, d)
      if (!d) return
      if (road) {
        const half = (manilaAvenues.find((a) => "Tulay " + a.name === p.name)?.width ?? t - 8) * 0.5
        for (const side of [-1, 1]) {
          // The raised walk and tactile strip continue over the canal.
          f.box(0, 0, side * (half * 0.5 + t * 0.25), w, 0.036, t * 0.5 - half, 0x69625e, concrete)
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
          for (const side of [-1, 1]) {
            f.box(0, -p.slab - 0.38, side * t * 0.27, w, 0.18, 0.18, ivory, light)
            const u = side * (w * 0.5 - 4.24)
            // Abutments at the existing flood walls. Keep the towpath
            // below the brackets and the entire navigation channel open.
            f.box(u, -1.56, 0, 1.13, 0.67, t - 0.21, 0x766e65, finish.cement)
            for (const edge of [-1, 1]) {
              const v = edge * t * 0.361
              f.g.tube(
                [u + side * 0.49, -4.82, v],
                [u - side * 5.35, -1.24, v],
                0.41,
                0.33,
                steel,
                4,
                metal,
                metal,
              )
              f.box(u - side * 5.25, -1.54, v, 1.11, 0.39, 0.86, 0x897967, finish.cement)
              f.box(u, -1.22, v, 1.3, 0.37, 1.33, 0x373641, metal)
            }
            const v = side * t * 0.414
            f.box(0, -1.46, v, w, 0.56, 0.21, 0x603e3a, metal)
            f.box(0, -1.51, v, w, 0.09, 0.51, steel, metal)
          }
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
  place(g, p.x, p.y, p.z, p.angle, (f) => barrier(f, p, d), p.slope)
}
export function concretePier(g: Geometry, p: ViaductMember, d: Detail) {
  const y = Number.isFinite(p.bottom) ? p.bottom : streetHeight
  place(g, p.x, y, p.z, Math.atan2(p.sin, p.cos), (f) => pier(f, p, p.y - y, d))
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
      if (d === 2) {
        f.box(x, h - 1.11, 0, size + 0.12, 0.23, size + 0.073, zinc, metal)
        f.box(x, h - 0.8, 0, size + 0.21, 0.29, p.depth + 0.14, charcoal, metal)
        if (!p.gateway) {
          f.g.tube([x, h - 1.68, 0], [x - s * 1.67, h - 0.53, 0], 0.088, 0.074, zinc, 4, metal, metal)
          f.box(x, 0.86, 0, 0.39, 0.23, 0.42, ivory, metal)
          f.box(x, 1.14, 0, 0.29, 0.13, 0.31, safety, light)
        }
      }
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
    // Catwalk and a triangulated service frame above the cladding.
    if (d === 2) {
      const y = h + faceHeight + 0.2
      const n = Math.ceil(faceWidth / 1.08)
      f.box(0, y + 0.49, 0, faceWidth, 0.089, 0.16, steel, metal)
      for (let i = 0; i < n; i++) {
        const x = faceWidth * (i / n - 0.5)
        f.g.tube(
          [x, y + (i % 2) * 0.51, 0],
          [x + faceWidth / n, y + ((i + 1) % 2) * 0.51, 0],
          0.062,
          0.062,
          zinc,
          4,
          metal,
          metal,
        )
      }
      for (const s of [-1, 1]) {
        f.box(s * faceWidth * 0.5, y - 0.52, 0, 0.117, 1.08, p.depth + 0.16, steel, metal)
        f.box(s * faceWidth * 0.5, y + 0.51, 0, 0.14, 0.18, 0.14, 0xff6557, finish.warning)
      }
      f.box(0, h - 0.18, 0, faceWidth + 0.46, 0.14, p.depth + 0.63, zinc, finish.vent)
    }
    for (const side of [0, 2]) {
      const front = new Frame(f.g, side, p.depth * 0.5)
      if (p.exit) {
        const direction = (side === 0 ? 1 : -1) * p.exit.side
        const left = -direction * faceWidth * 0.302
        label(front, p.exit.name, left, h + 0.12, -0.045, faceWidth * 0.365, faceHeight)
        label(
          front,
          side === 0 ? p.name : "MERGE",
          direction * faceWidth * 0.07,
          h + 0.12,
          -0.045,
          faceWidth * 0.334,
          faceHeight,
        )
        const offset = direction * faceWidth * 0.369
        const point = (u: number, v: number): XYZ => [
          offset + direction * u * faceWidth * 0.105,
          h + v,
          -0.055,
        ]
        front.face(
          [point(-1, 0.47), point(-0.72, 0.31), point(0.62, 1.54), point(0.34, 1.71)],
          [0, 0, -1],
          p.stripe,
          light,
        )
        front.face([point(-0.26, 1.91), point(0.89, 1.91), point(0.89, 0.87)], [0, 0, -1], p.stripe, light)
      } else if (p.name === "ARAW" || p.name === "LUNA") {
        label(front, p.name, -faceWidth * 0.165, h + 0.12, -0.045, faceWidth * 0.65, faceHeight)
        label(front, "SLOW 40", faceWidth * 0.329, h + 0.12, -0.045, faceWidth * 0.315, faceHeight)
      } else label(front, p.name, 0, h + 0.12, -0.045, faceWidth, faceHeight)
      if (d === 2)
        for (const s of [-1, 1]) {
          const x = s * faceWidth * 0.295
          front.box(x, h + faceHeight + 0.26, -0.11, 0.087, 0.156, 0.94, steel, metal)
          front.box(x, h + faceHeight + 0.19, -0.58, 1.43, 0.261, 0.28, steel, metal)
          front.box(x, h + faceHeight + 0.15, -0.56, 1.239, 0.073, 0.18, ivory, light)
        }
      if (p.gateway) {
        for (const s of [-1, 1]) {
          for (const u of [-1, 1]) front.box(14 * s + u * 3, h - 0.55, 0.17, 0.24, 3.78, 0.52, zinc, metal)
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
      for (const s of [-1, 1]) front.box(s * 4.4, 4.44, 0.15, 0.12, 0.58, 0.72, zinc, metal)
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
          for (const post of [-1, 1])
            front.box(21 * n + post * 1.73, 0.01, 0.14, 0.14, 4.83, 0.52, steel, metal)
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
