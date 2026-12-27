import { intersectsStructure } from "../../../../../shared/passages.js"
import { streetHeight } from "../../../../../shared/metro/estero.js"
import {
  avenueX,
  streetZ,
  manilaAvenues,
  manilaStreets,
  manilaRoad,
  surveyPoint,
} from "../../../../../shared/metro/roads.js"
import { sidewalkHeight } from "../../../../../shared/metro/sidewalks.js"
import { manilaDeck } from "../../../../../shared/metro/transit.js"
import { Frame, metal } from "../../../rendering/frame.js"
import type { Geometry, XYZ } from "../../../rendering/geometry.js"
import { finish } from "./material.js"
import { label } from "./signs.js"
import { place } from "./transport.js"

const charcoal = 0x232a37
type Post = { x: number; y: number; z: number; arm: number; sign: number }

// Follow the same local street tangents used to paint each junction in
// the ground atlas. At a skew crossing the distance to each curb grows.
function survey(i: number, j: number) {
  const u = avenueX[i],
    v = streetZ[j]
  const { x, z } = surveyPoint(u, v),
    a = surveyPoint(u + 1, v),
    b = surveyPoint(u, v + 1)
  const east = Math.atan2(a.z - z, a.x - x),
    north = Math.atan2(b.z - z, b.x - x)
  const scale = 1 / Math.sin(north - east)
  const w = manilaAvenues[i].width * scale,
    depth = manilaStreets[j].width * scale
  const corner = (u: number, v: number) => ({
    x: x + Math.cos(east) * u + Math.cos(north) * v,
    z: z + Math.sin(east) * u + Math.sin(north) * v,
  })
  const posts: Post[] = []
  // Prefer opposing corners. A T or a station entrance may only have
  // room on the other side. Check the actual walk, columns and stalls.
  for (const [sx, sz] of [
    [1, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
  ]) {
    if (posts.length === 2) break
    if (!manilaStreets[j + sz]) continue
    for (const [dx, dz] of [
      [1.07, 1.27],
      [2.04, 1.31],
      [1.62, 2.15],
      [2.67, 2.43],
      [1.35, 4.05],
      [1.47, 5.5],
    ]) {
      const p = corner(sx * (w / 2 + dx * scale), sz * (depth / 2 + dz * scale))
      const y = sidewalkHeight(p.x, p.z)
      if (
        !Number.isFinite(y) ||
        manilaRoad(p.x, p.z).gap < 0.46 ||
        intersectsStructure(p.x, p.z, y + 0.05, y + 5.7, 0.42)
      )
        continue
      const arm = east + (sx < 0 ? Math.PI : 0)
      const sign = north + (sz < 0 ? Math.PI : 0)
      if (
        intersectsStructure(p.x - Math.cos(arm) * 3.74, p.z - Math.sin(arm) * 3.74, y + 4.31, y + 5.56, 0.42)
      )
        continue
      posts.push({ ...p, y, arm, sign })
      break
    }
  }
  const reach = Math.max(
    Math.hypot(w / 2, depth / 2) + 6,
    ...posts.map((p) => Math.hypot(p.x - x, p.z - z) + 4),
  )
  return { x, z, i, j, w, depth, corner, reach, posts }
}

export const junctions = avenueX.flatMap((_, i) => streetZ.map((_, j) => survey(i, j)))
export type Junction = (typeof junctions)[number]

export function junction(g: Geometry, site: Junction, d: 1 | 2) {
  const { i, j, w, depth, corner } = site
  for (const p of site.posts)
    place(g, p.x, p.y, p.z, p.arm, (f) => {
      f.box(0, -0.09, 0, 0.18, 5.72, 0.19, charcoal, metal)
      f.box(-1.98, 5.41, 0, 4.18, 0.14, 0.17, charcoal, metal)
      f.box(-3.74, 4.34, 0, 0.59, 1.19, 0.46, charcoal, metal)
      const stop = (i + j) % 2 === 1
      for (let n = -1; n <= 1; n++) {
        const lit = n === (stop ? 1 : -1)
        f.box(
          -3.74,
          4.85 + n * 0.32,
          0,
          0.295,
          0.216,
          0.492,
          lit ? (stop ? 0xff6334 : 0x61f384) : 0x323345,
          lit ? finish.neon : metal,
        )
      }
      if (d === 1) return
      f.g.tube([0, 4.34, 0], [-2.28, 5.5, 0], 0.071, 0.059, 0x656777, 4, metal, metal)
      f.box(0, -0.078, 0, 0.39, 0.38, 0.41, 0x918378, finish.cement)
      f.box(0, 0.376, 0, 0.218, 0.817, 0.229, 0x545263, metal)
      f.box(0, 1.44, 0, 0.431, 0.63, 0.39, charcoal, metal)
      f.box(0, 1.58, 0, 0.254, 0.29, 0.43, stop ? 0x68ffd7 : 0xff7056, finish.neon)
      for (let n = -1; n <= 1; n++) f.box(-3.74, 4.99 + n * 0.32, 0, 0.47, 0.043, 0.722, 0x242634, metal)
      f.box(0, 3.86, 0, 0.254, 0.16, 0.31, 0x656777, metal)
      f.box(-1.6, 3.56, -0.172, 3.6, 0.84, 0.16, 0x24404a, metal)
      label(f, manilaStreets[j].name, -1.6, 3.59, -0.276, 3.45, 0.76)
      const avenue = new Frame(f.g, ((p.sign - p.arm) * 2) / Math.PI)
      avenue.box(0, 3.02, 0, 0.254, 0.16, 0.31, 0x656777, metal)
      avenue.box(-0.88, 2.72, -0.161, 2.64, 0.79, 0.14, 0x203944, metal)
      label(avenue, manilaAvenues[i].name, -0.88, 2.74, -0.254, 2.53, 0.72)
    })
  if (d === 1) return
  const f = new Frame(g)
  // A stencil in the basis of the two streets. Do not deform the steel
  // poles and lettering with the crossing, or paint the ramp above it.
  function stripe(u: number, v: number, a: number, b: number, color = 0xd2c2a4) {
    const center = corner(u, v)
    if (manilaDeck(center.x, center.z) > streetHeight + 0.02) return
    const points: XYZ[] = []
    for (const [dx, dz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const q = corner(u + (a * dx) / 2, v + (b * dz) / 2)
      if (manilaRoad(q.x, q.z).gap > 0.02) return
      points.push([q.x, streetHeight + 0.057, q.z])
    }
    f.face(points, [0, 1, 0], color, finish.lane)
  }
  for (const s of [-1, 1]) {
    if (manilaStreets[j + s]) {
      stripe(s * w * 0.247, s * (depth * 0.5 + 4.62), w * 0.432, 0.29, 0xffdfaa)
      for (let n = -Math.floor(w * 0.42); n <= Math.floor(w * 0.42); n++)
        stripe(n, s * (depth * 0.5 + 2.17), 0.52, 3.45)
    }
    if (manilaAvenues[i + s]) {
      stripe(-s * (w * 0.5 + 4.62), s * depth * 0.247, 0.29, depth * 0.432, 0xffdfaa)
      for (let n = -Math.floor(depth * 0.42); n <= Math.floor(depth * 0.42); n++)
        stripe(s * (w * 0.5 + 2.17), n, 3.45, 0.52)
    }
  }
}
