import type { Estate } from "../../../../../shared/bgc/estates.js"
import { TAU, type XYZ } from "../../../rendering/geometry.js"
import { fan, leaf, shrub } from "../../vegetation/foliage.js"
import { finish } from "../metro/material.js"
import type { Studio } from "./estate-style.js"

type Plant = Estate["trees"][number]

function palm(s: Studio, t: Plant) {
  const { g, f, d } = s
  const { x, z, h, spread } = t
  const y = h - 0.71
  g.tube([x, -0.16, z], [x, y, z], 0.248, 0.134, 0x937450, d ? 7 : 4, finish.boards, finish.boards)
  if (d === 2) {
    for (let i = 1; i < 11; i++) {
      const r = 0.241 - 0.009 * i
      g.tube(
        [x, (y * i) / 11, z],
        [x, (y * i) / 11 + 0.089, z],
        r + 0.024,
        r,
        0x705940,
        6,
        finish.boards,
        finish.boards,
      )
    }
  }
  const turn = (x + z) * 1.644
  const count = [7, 12, 18][d]
  for (let i = 0; i < count; i++) {
    const a = turn + 2.4 * i
    const length = spread * (i % 3 === 0 ? 0.69 : 1.08)
    const rise = (i % 3 === 0 ? 1.62 : i % 3 === 1 ? -1.37 : -0.57) + Math.sin(a) * 0.38
    const tint = [0x77a434, 0x315e2e, 0x4b8336][i % 3]
    leaf(f, [x, y, z], a, length, spread * (d === 0 ? 0.323 : 0.19), rise, tint, d ? 1 : 0)
    if (d === 2 && i % 3 !== 0) {
      for (const k of [-1, 1]) {
        const tip: XYZ = [
          x + Math.cos(a) * length * 0.54,
          y + rise * 0.5 + 0.15 * length,
          z + Math.sin(a) * length * 0.54,
        ]
        leaf(f, tip, a + k * 0.69, length * 0.423, length * 0.068, rise * 0.47 - 0.27, tint, 0)
      }
    }
  }
}

function cypress(s: Studio, t: Plant) {
  const { x, z, h, spread } = t
  const { d, g, f } = s
  g.tube([x, -0.13, z], [x, h * 0.73, z], 0.173, 0.078, 0x544134, 4, finish.boards, finish.boards)
  const rings = [2, 3, 5][d],
    blades = [4, 5, 7][d]
  const angle = (x - z) * 0.97
  for (let j = 0; j < rings; j++) {
    const height = h * (0.15 + (j * 0.68) / rings)
    const radius = Math.min(1.1, spread) * (0.94 - (0.39 * j) / rings)
    for (let i = 0; i < blades; i++) {
      const a = (i * TAU) / blades + j * 2.73 + angle
      const rise = Math.min(h - height, (h * 2.14) / rings) * (0.94 + 0.096 * Math.cos(a * 2))
      leaf(
        f,
        [x, height, z],
        a,
        radius * 0.65,
        radius * (d ? 0.668 : 0.92),
        rise,
        [0x264a36, 0x416839, 0x568445, 0x3f663b][(j + i) % 4],
        0,
      )
    }
  }
}

function crown(s: Studio, t: Plant) {
  const { f, g, d, b } = s
  const { x, z, h, spread } = t
  const root: XYZ = [x, h * 0.46, z]
  g.tube([x, -0.14, z], root, 0.221, 0.146, 0x795637, 6, finish.boards, finish.boards)
  const bloom = b.p.seed % 3 === 0 ? 0xec8fc4 : 0xffd27d
  for (let i = 0; i < (d === 2 ? 13 : 5); i++) {
    const a = i * 2.4 + z
    const r = spread * (i === 0 ? 0 : i < 6 ? 0.421 : 0.68)
    const tip: XYZ = [
      x + r * Math.cos(a),
      h * ((i === 0 ? 0.94 : i < 6 ? 0.793 : 0.688) + 0.063 * Math.sin(a)),
      z + r * Math.sin(a),
    ]
    g.tube(root, tip, 0.117, 0.056, 0x77502d, 4, finish.boards, finish.boards)
    const radius = spread * (d === 2 ? 0.379 : 0.57)
    shrub(
      f,
      tip,
      [radius, 1.17, radius],
      i % 2 ? 0x688f2c : 0x4a8433,
      d ? 1 : 0,
      d === 2 && i % 2 === 0 ? bloom : undefined,
    )
  }
}

export function planting(s: Studio) {
  const { f, b, d } = s
  for (const t of b.trees) {
    if (t.kind === "palm") palm(s, t)
    else if (t.kind === "cypress") cypress(s, t)
    else crown(s, t)
  }
  if (!d) return
  const flower = [0xf8b444, 0xe06576, 0xe9acd1, 0xffe8ba][b.p.seed % 4]
  const edge = -b.p.depth / 2 + 0.83
  for (let i = 0; i < 5; i++) {
    const x = -b.side * (b.half + 1.04 + (i * (b.w - b.half - 2)) / 4)
    const z = edge + 1.27 + (i % 2) * 0.35
    shrub(
      f,
      [x, 0.637, z],
      [0.811, 0.794, 0.681],
      i % 2 ? 0x679148 : 0x497331,
      d === 2 ? 1 : 0,
      i % 2 ? flower : undefined,
    )
  }
  for (let i = 0; i < 7; i++) {
    const x = -b.side * (b.half + 1.32 + (i * (b.w - b.half - 2.1)) / 6)
    fan(f, [x, 0.082, b.front - 0.65], [0.66, 0.97, 0.67], 0x699943, d === 2 ? 2 : 0, i * 0.83)
  }
  if (d < 2) return
  for (const k of [-1, 1]) {
    const x = k * (b.w - 0.82)
    f.box(x, b.level + 0.2, b.front - 0.184, 1.16, 0.426, 0.49, s.stone, finish.stone)
    shrub(f, [x, b.level + 0.89, b.front - 0.184], [0.73, 0.593, 0.53], 0x679537, 1, flower)
    for (let i = 0; i < 5; i++)
      fan(
        f,
        [x + Math.sin(i) * 0.41, 0.072, b.rear + 0.64 + i * 0.72],
        [0.504, 0.76, 0.519],
        0x4c8842,
        1,
        k * i,
      )
  }
}
