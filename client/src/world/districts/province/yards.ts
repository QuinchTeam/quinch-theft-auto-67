import {
  fabric,
  Frame,
  glass,
  jalousie,
  light,
  masonry,
  metal,
  planks,
  sawali,
  wood,
  woven,
} from "../../../rendering/frame.js"
import type { XYZ } from "../../../rendering/geometry.js"
import { at, bench, column, cycle, disc, ring } from "../../props/fixtures.js"
import { text } from "../../props/pixel-letters.js"
import { fan } from "../../vegetation/foliage.js"
import { bark, brass, jar, rattan, shadow, shell, type Model } from "./walls.js"

const dye = [0xbb4632, 0x278095, 0xdd8d35, 0x698357, 0xddbe62, 0x386755, 0x9f5360, 0xb2c8be]
function sacks(f: Frame, x: number, y: number, z: number, full: boolean) {
  for (let j = 0; j < (full ? 3 : 2); j++)
    for (const sign of [-1, 1]) {
      const u = x + 0.48 * sign + 0.071 * Math.sin(j + z)
      const v = z + sign * 0.093
      const h = y + 0.249 + 0.452 * j
      f.oval([u, h, v], [0.556, 0.28, 0.66], j % 2 ? 0xceb58a : 0xe4d3b2, full ? 7 : 5, sawali)
      if (!full) continue
      f.oval([u + 0.083, h, v - 0.48], [0.346, 0.184, 0.16], j % 2 ? 0x9c3029 : 0x4a6c5c, 6, woven)
      f.oval([u + 0.23, h + 0.138, v + 0.593], [0.222, 0.12, 0.164], rattan, 5, sawali)
    }
}
function shelf(f: Frame, m: Model) {
  const { x, door, floor, front, detail, top, w, seed } = m
  const tone = dye[seed % 6]
  const counter = front + 0.57
  f.box(x, floor, counter, w - 0.29, 1.04, 1.18, tone, planks)
  f.box(x, floor + 1.036, counter, w - 0.16, 0.098, 1.47, rattan)
  f.box(x, top - 0.127, m.apron + 0.01, 7.48, 1.03, 0.246, 0x255847, wood)
  const name = ["SARI SARI", "TITA NENA", "ALING LUZ", "NAY ROSA"][seed % 4]
  if (!detail) return
  text(f, name, x, top + 0.03, m.apron - 0.129, 0.141)
  for (const sign of [-1, 1]) {
    const u = x + sign * (door * 0.5 - 0.36)
    f.box(u, floor + 1.14, front, 0.709, 1.196, 0.18, 0xb1aaa0, jalousie)
    f.box(x + sign * door * 0.187, floor + 1.1, front, 0.079, 1.29, 0.078, shadow)
  }
  for (const a of [-1, 0, 1]) {
    const u = x + a * 1.98
    f.box(u, floor + 1.189, front + 0.259, 1.74, 0.246, 0.62, jar, planks)
    if (detail === 2)
      for (let i = 0; i < 6; i++)
        f.oval(
          [u - 0.68 + i * 0.27, floor + 1.505, front + 0.115],
          [0.154, 0.159, 0.166],
          dye[(a + 1) * 2],
          7,
        )
    f.box(u, floor + 1.04, front + 1.63, 1.83, 1.879, 0.37, shadow)
    for (let k = 0; k < 3; k++) {
      const y = floor + 1.28 + k * 0.519
      f.box(u, y, front + 1.41, 1.91, 0.072, 0.384, rattan)
      if (detail === 2)
        for (let i = 0; i < 5; i++) {
          const v = u - 0.657 + i * 0.324
          f.box(v, y + 0.08, front + 1.432, 0.245, 0.346, 0.217, dye[(seed + k + i) % 8])
        }
    }
  }
  if (detail !== 2) return
  // Chains of shampoo packets hung from the awning. Keep an open space
  // in the middle for customers, with a price board and weighing scale.
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const u = x + side * (2.16 + i * 0.248)
      const colour = dye[(seed + i) % 8]
      const row = (j: number): XYZ => [u, floor + 2.39 - j * 0.174, front - 0.291]
      f.beam(row(-1), row(4), 0.011, bark)
      for (let j = 0; j < 4; j++) {
        const [, v, z] = row(j)
        f.panel(u, v, z, 0.219, 0.161, colour, fabric)
        f.panel(u, v + 0.062, z - 0.013, 0.18, 0.051, shell, fabric)
      }
    }
  for (let j = 0; j < 8; j++) {
    const u = x - 1.39 + j * 0.389
    const z = front + 0.023
    column(f, u, floor + 1.42, z, 0.298, 0.067, 0x2b6447, glass)
    column(f, u, floor + 1.718, z, 0.133, 0.035, 0x2b6447, glass)
    column(f, u, floor + 1.855, z, 0.041, 0.051, brass, metal)
    column(f, u, floor + 1.493, z, 0.099, 0.073, dye[j])
  }
  f.box(x - 2.42, floor + 0.216, front - 0.096, 1.62, 0.718, 0.087, shadow)
  text(f, "ICE", x - 2.42, floor + 0.319, front - 0.145, 0.091)
  for (let i = 0; i < 3; i++) {
    f.box(x + 0.4 + i * 0.97, floor + 0.201, front - 0.103, 0.731, 0.727, 0.081, dye[i])
    f.oval([x + 0.4 + i * 0.97, floor + 0.58, front - 0.147], [0.22, 0.247, 0.045], shell, 7)
  }
}
function pot(f: Frame, x: number, y: number, z: number, seed: number) {
  f.g.loft(
    [
      [y, 0.25, 0.25, x, z],
      [y + 0.39, 0.397, 0.397, x, z],
      [y + 0.52, 0.388, 0.388, x, z],
      [y + 0.57, 0.294, 0.294, x, z],
    ],
    seed % 2 ? jar : 0x6e7566,
    8,
  )
  disc(f, x, y + 0.521, z, 0.314, bark, wood, 8)
  fan(f, [x, y + 0.51, z], [1.14, 0.94, 1.09], seed % 3 ? 0x4a8639 : 0x377259, 2, seed)
}
export function furnishings(f: Frame, m: Model) {
  const { kind, detail, w, x, service, rear, front, apron, floor, d, trim, sign, native } = m
  if (kind === "tindahan") shelf(f, m)
  if (!detail) return
  if (detail === 2) bench(f, x - sign * (w / 2 - 1.45), floor, apron + 0.73, bark, 1.91)
  else f.box(x - sign * (w / 2 - 1.45), floor, apron + 0.73, 1.91, 0.61, 0.71, bark)
  if (detail === 2) pot(f, x + sign * (w / 2 - 0.81), floor, apron + 0.85, m.seed)
  if (kind === "bodega") {
    for (const side of [-1, 1]) {
      const u = x + side * (w / 2 - 1.49)
      for (let j = 0; j < (detail === 2 ? 4 : 1); j++) {
        const v = rear - d * 0.58 + j * d * 0.143
        if ((m.seed + j + side) % 2) sacks(f, u, floor, v, detail === 2)
        else {
          f.box(u, floor, v, 2.02, 1.47, 1.28, bark, planks)
          f.box(u, floor + 1.48, v, 1.49, 0.68, 1.12, jar, planks)
          for (const a of [-0.83, 0.83]) f.box(u + a, floor, v, 0.085, 1.504, 1.306, shadow)
        }
      }
    }
    const n = m.seed % 4
    f.box(x, m.top - 0.55, apron - 0.379, 5.78, 1.01, 0.209, shadow)
    text(f, ["BIGAS", "PALAY", "MAIS", "KOPRA"][n], x, m.top - 0.354, apron - 0.495, 0.128)
    return
  }
  if (kind === "tindahan") return
  const u = x - sign * (w / 2 - 1.67)
  const z = rear - 1.59
  f.box(u, floor, z, 2.76, 0.91, 1.39, trim, planks)
  f.box(u, floor + 0.91, z, 2.83, 0.13, 1.44, rattan)
  f.box(u - 0.792, floor + 1.06, z, 0.928, 0.413, 0.782, 0x675143, masonry)
  if (detail !== 2) return
  f.g.loft(
    [
      [floor + 1.43, 0.219, 0.219, u - 0.793, z],
      [floor + 1.67, 0.363, 0.363, u - 0.793, z],
      [floor + 1.756, 0.306, 0.306, u - 0.793, z],
    ],
    shadow,
    8,
    metal,
  )
  disc(f, u - 0.793, floor + 1.759, z, 0.333, 0x868474, metal, 8)
  f.oval([u - 0.793, floor + 1.846, z], [0.077, 0.08, 0.077], shadow, 6)
  for (const i of [-1, 0, 1]) {
    const q = u + 0.62 + 0.354 * i
    f.oval([q, floor + 1.21, z], [0.152, 0.222, 0.154], i ? jar : 0x688781, 7)
    disc(f, q, floor + 1.43, z, 0.114, brass, metal, 8)
  }
  const mat = front + (rear - front) * 0.45
  f.box(x, floor + 0.006, mat, w * 0.416, 0.012, 2.427, native ? rattan : m.tint, sawali)
  for (const j of [-1, 1]) f.box(x, floor + 0.02, mat + j * 1.02, w * 0.417, 0.01, 0.079, trim)
  if (Math.abs(service - x) > 4) {
    const u = x + sign * 2.61
    f.box(u, floor + 1.685, rear - 0.209, 1.21, 0.83, 0.034, shell)
    f.box(u, floor + 2.348, rear - 0.231, 1.21, 0.167, 0.024, jar)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++)
        f.box(
          u + (i - 2.5) * 0.17,
          floor + 2.173 - 0.132 * j,
          rear - 0.229,
          0.077,
          0.07,
          0.022,
          i ? shadow : jar,
        )
  }
}

export function backYard(f: Frame, m: Model) {
  const { x, w, detail, service: u, apron, rear, seed, sign, top } = m
  const z = rear - 1.5
  const tone = m.native ? rattan : seed % 2 ? 0x3e7580 : 0x827c6b
  if (!detail) {
    f.box(u, -0.12, z, 1.57, 2.8, 1.53, tone)
    return
  }
  // Roof runoff feeds an elevated cistern through a bent downpipe.
  const support = 0.87
  for (const a of [-1, 1])
    for (const b of [-1, 1]) f.box(u + 0.531 * a, -0.32, z + 0.541 * b, 0.135, 1.26, 0.149, bark)
  f.box(u, support - 0.091, z, 1.831, 0.14, 1.828, shadow)
  f.g.loft(
    [
      [0.917, 0.711, 0.711, u, z],
      [1.056, 0.836, 0.836, u, z],
      [2.47, 0.836, 0.836, u, z],
      [2.773, 0.539, 0.539, u, z],
      [2.814, 0.06, 0.06, u, z],
    ],
    tone,
    detail === 2 ? 12 : 7,
    metal,
  )
  f.beam([x + sign * (w / 2 - 0.092), top - 0.11, z], [u, top - 0.271, z], 0.076, shadow)
  f.beam([u, top - 0.271, z], [u, 2.63, z], 0.072, shadow)
  if (detail === 2) {
    for (const y of [1.16, 1.751, 2.42]) ring(f, u, y, z, 0.841, 0.049, shadow, false, 12)
    f.beam([u, 1.148, z - 0.8], [u, 1.113, z - 1.12], 0.059, brass)
    f.beam([u, 1.113, z - 1.12], [u, 0.932, z - 1.12], 0.061, brass)
  }
  const rack = apron + 1.21
  if (seed % 3 === 0 && detail === 2)
    at(f.g, u, 0.011, rack, Math.PI / 2, (item) => cycle(item, 0, 0, 0, m.trim))
  else if (seed % 3 === 1) at(f.g, u, 0.013, rack, Math.PI / 2, (item) => sacks(item, 0, 0, 0, false))
  else {
    f.box(u, 0.051, rack, 1.19, 0.913, 2.18, jar, planks)
    f.box(u, 0.97, rack, 1.27, 0.09, 2.27, rattan)
    for (let i = -2; i <= 2; i++) f.box(u, 0.08, rack + i * 0.501, 1.25, 0.968, 0.063, shadow)
  }
  if (detail !== 2) return
  // Drying rack in the service strip beside the house. The clothes hang
  // clear of the porch and of the cistern at the other end of the yard.
  const a = rack + 1.44,
    b = z - 1.44
  if (b - a < 1.2) return
  for (const v of [a, b]) {
    f.box(u, -0.126, v, 0.098, 2.233, 0.13, rattan)
    f.box(u, 1.948, v, 1.26, 0.099, 0.088, bark)
  }
  for (const side of [-1, 1]) {
    const v = u + side * 0.471
    f.beam([v, 1.995, a], [v, 1.996, b], 0.018, shadow)
    const n = Math.floor((b - a) / 0.85)
    for (let j = 0; j < n; j++) {
      const p = a + 0.29 + ((j + 0.21) * (b - a)) / n
      const h = 0.76 + 0.269 * Math.sin(seed + 2 * j)
      const tint = dye[(seed + j + side + 8) % 8]
      f.box(v, 1.981 - h, p, 0.035, h, 0.654, tint, fabric)
      if (j % 2 === 1) f.box(v, 1.739, p, 0.039, 0.214, 0.826, tint, fabric)
      for (const i of [-1, 1]) f.box(v, 1.954, p + 0.21 * i, 0.056, 0.109, 0.057, bark)
    }
  }
  const lamp = x - sign * (w * 0.5 - 0.48)
  f.oval([lamp, top - 0.729, apron + 0.35], [0.114, 0.164, 0.114], 0xffe2a9, 7, light)
}
