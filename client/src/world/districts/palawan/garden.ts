import { elevation } from "../../../../../shared/terrain.js"
import { palms } from "../../../../../shared/palawan/resort.js"
import { resort, resortPools } from "../../../../../shared/palawan/survey.js"
import { Frame, foliage, metal, planks, sawali, tile } from "../../../rendering/frame.js"
import type { Detail } from "../../../rendering/lod.js"
import type { XYZ } from "../../../rendering/geometry.js"
import { fan, shrub } from "../../vegetation/foliage.js"
import type { RegionalSite } from "../../sites.js"
import { board, brass, canopy, coral, dark, jade, lantern, local, lounger, pandan, parasol,
  pearl, rattan, teak, teal } from "./kit.js"

function grade(x: number, z: number) {
  return elevation(resort.x + x, resort.z + z) - resort.y
}

// The trunks curve toward the water. Each frond opens along a stiff
// midrib, the older leaves drooping below the fruit.
function coconut(f: Frame, { x, z, height: h }: (typeof palms)[number], d: Detail) {
  const seed = 0.5 * x + 2.4 * z, y = grade(x, z)
  const trunk = (t: number): XYZ => [
    x + 0.98 * Math.sin(seed) * t * t,
    y + h * t,
    z + 0.62 * Math.sin(2.7 * t) + 1.2 * Math.cos(z * x) * t,
  ]
  const n = [2, 5, 14][d]
  for (let i = 0; i < n; i++) {
    const a = trunk(i / n), b = trunk((i + 1) / n)
    const radius = 0.29 - 0.092 * i / n
    if (!i) a[1] -= 0.53
    f.g.tube(a, b, !i ? 0.39 : radius, radius - 0.092 / n, i % 3 === 0 ? 0x957657 : 0xac8b67, 4 + 2 * d, 1, 1)
    if (d === 2) f.g.tube(b, [b[0], b[1] - 0.06, b[2]], radius, radius + 0.015, teak, 8, 1, 1)
  }
  const [u, v, w] = trunk(1)
  const count = [9, 13, 16][d], parts = [3, 5, 11][d]
  for (let j = 0; j < count; j++) {
    const a = seed + j * 2.4, dx = Math.cos(a), dz = Math.sin(a), layer = j % 4
    const reach = h * (0.46 - 0.036 * layer), drop = 2.48 - layer * 1.17
    const colour = [0x396534, 0x477e39, 0x6d982f, 0x90ac34][layer]
    const midrib = (t: number, side = 0): XYZ => {
      const bend = side * (0.27 + 0.55 * Math.sin(3.1 * t))
      const l = reach * t + Math.abs(bend) * 0.5
      return [u + dx * l - dz * bend,
        v + Math.sin(Math.PI * t) * 1.61 - drop * t - Math.abs(bend) * (0.51 + t * 0.45),
        w + dz * l + dx * bend]
    }
    for (let i = 0; i < parts; i++) {
      const t = i / parts, next = (i + 1) / parts, p = midrib(t), q = midrib(next)
      for (const side of [-1, 1]) {
        const end = midrib(next, side * (next === 1 ? 0 : 1))
        const outer = midrib(t + (d === 2 ? 0.022 : 0), side)
        const normal: XYZ = [dx * (t - 0.43) - side * dz * 0.61, 0.72, dz * (t - 0.43) + side * dx * 0.61]
        f.face(next === 1 ? [p, q, outer] : [p, q, end, outer], normal, colour, foliage + 0.0625 + 0.026 * t)
      }
    }
    if (d && j < 5) f.oval([u + dx * 0.33, v - 0.34 - j * 0.075, w + dz * 0.33], [0.26, 0.34, 0.26],
      j % 2 ? 0x9a9829 : 0xb67b24, 5 + d)
  }
  if (d && z < 44) fan(f, [x, y, z], [0.99, 0.83, 1.03], 0x638f34, d, seed)
}

function garden(side: number, d: Detail) {
  return local((f) => {
    for (const p of palms) if (p.x * side > 0) coconut(f, p, d)
    if (d === 2) {
      for (const [x, z] of [[64, 41], [59, 43], [43, 46], [17, 45], [12, 58]])
        pandan(f, side * x, grade(side * x, z), z, 1.36, x, d)
    }
  })
}

function poolside(d: Detail) {
  return local((f) => {
    const { rx, rz } = resortPools[0]
    for (const s of [-1, 1]) {
      f.box(0, -0.16, s * (rz + 2.97), rx * 2 + 11, 0.226, 5.94, 0xcd9b69, planks)
      f.box(s * (rx + 2.75), -0.16, 0, 5.5, 0.226, rz * 2, 0xcd9b69, planks)
      f.box(0, -0.18, (rz + 0.11) * s, rx * 2 + 1, 0.285, 0.65, pearl, tile)
      f.box((rx + 0.11) * s, -0.18, 0, 0.65, 0.285, rz * 2 - 0.42, pearl, tile)
      const a = rx - 2.25, b = rz - 2.25
      f.face([[-rx, 0.075, s * rz], [rx, 0.075, s * rz], [a, -1.64, s * b], [-a, -1.64, s * b]],
        [0, 0.8, -0.6 * s], 0x78d2ce, tile)
      f.face([[s * rx, 0.075, -rz], [s * rx, 0.075, rz], [s * a, -1.64, b], [s * a, -1.64, -b]],
        [-0.6 * s, 0.8, 0], 0x78d2ce, tile)
    }
    f.box(0, -1.83, 0, 19.79, 0.191, 6.78, 0x56c3ba, tile)
    for (const s of [-1, 1]) {
      f.box(0, -1.69, 3.25 * s, 20.14, 0.19, 0.42, 0x146882, tile)
      f.box(9.75 * s, -1.69, 0, 0.42, 0.19, 6.1, 0x146882, tile)
    }
    for (let i = -1; i <= 1; i++) {
      const tint = i === 0 ? coral : teal
      parasol(f, i * 8.34, -8.57, 2.17, tint, d)
      if (!d) continue
      for (const s of [-1, 1]) lounger(f, i * 8.34 + s * 1.24, -8.39, tint, d)
      if (d === 2) {
        f.box(i * 8.34, 0.05, -7.66, 0.67, 0.47, 0.51, dark, sawali)
        f.oval([i * 8.34, 0.68, -7.66], [0.15, 0.164, 0.146], 0x88952c)
        f.beam([i * 8.34, 0.79, -7.66], [i * 8.34 - 0.07, 1.01, -7.66], 0.012, coral)
      }
    }
    if (d) for (const s of [-1, 1]) {
      for (const a of [-1, 1]) {
        const x = s * 10.76 + 0.38 * a
        f.beam([x, -0.36, 5.97], [x, 0.73, 5.97], 0.042, pearl)
        f.beam([x, 0.73, 5.97], [x, 0.73, 4.66], 0.042, pearl)
        f.beam([x, 0.73, 4.66], [x, -0.89, 4.66], 0.042, pearl)
      }
      if (d === 2) for (let i = 0; i < 3; i++)
        f.box(10.76 * s, -0.07 - i * 0.32, 4.66, 0.78, 0.06, 0.14, 0x9ec1b9, metal)
    }
  })
}

function court(d: Detail) {
  return local((f) => {
    f.box(0, -0.15, 27.89, 8.44, 0.18, 28.28, 0xf0dbb7, tile)
    f.box(0, -0.1, 23.94, 31.3, 0.142, 5.8, 0xe7c799, tile)
    for (let i = 0; i < 13; i++) {
      const z = 41.99 + i * 2.27
      const p = (u: number, v: number): XYZ => [u, grade(u, v) + 0.049, v]
      f.face([p(-2.19, z), p(2.19, z), p(2.19, z + 2.2), p(-2.19, z + 2.2)], [0, 1, 0.12], rattan, planks)
    }
    for (const s of [-1, 1]) {
      const x = 10 * s
      f.box(x, -0.05, 29.1, 3.2, 1.02, 0.79, jade, sawali)
      f.box(x, 0.96, 29.1, 3.38, 0.079, 0.87, rattan)
      canopy(f, x, 2.81, 28.92, 4.76, 3.97, 1.14, 0xb9834e, d)
      for (const a of [-1, 1]) f.box(x + 1.54 * a, 0, 29.12, 0.13, 2.87, 0.13, teak)
      if (d) {
        const port = s < 0 ? "PANTALAN" : "BAGUIO"
        board(f, port, x, 2.18, 27.22, 0.094, -1)
        board(f, port, x, 2.18, 30.62, 0.094, 1)
        lantern(f, x + s * 1.54, 2.86, 28.6, 0.62, 0.16, d)
        for (const z of [15.8, 19.2, 28.8, 35.2, 41.2, 49, 57, 65]) {
          const u = s * (z > 42 ? 2.5 : 4.6), y = grade(u, z)
          f.box(u, y - 0.16, z, 0.29, 0.91, 0.29, teak)
          f.box(u, y + 0.75, z, 0.33, 0.062, 0.33, brass, metal)
          lantern(f, u, y + 0.95, z, 0.02, 0.156, d)
        }
      }
      if (d === 2) for (const u of [6.65, 9.41, 12.17]) {
        for (const z of [18.8, 38.1])
          shrub(f, [s * u, 0.64, z], [1.46, 0.62, 1.11], 0x4a7839, 2, u < 9 ? coral : 0xff8c96)
      }
    }
  })
}

export const gardenSites: RegionalSite[] = [
  { ...resort, name: "Palawan Grand • Palm court", radius: 69, model: court },
  ...[-1, 1].map((s) => ({
    ...resort, name: "Palawan Grand • Coconuts", radius: 74, model: (d: Detail) => garden(s, d),
  })),
  ...resortPools.map(({ x, z }) => ({
    x, z, y: resort.y, name: "Palawan Grand • Sun deck", radius: 21, model: poolside,
  })),
]
