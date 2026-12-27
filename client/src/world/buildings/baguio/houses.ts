import type { Property } from "../../../../../shared/baguio/city.js"
import { Frame, fabric, glass, light, metal, planks, wood } from "../../../rendering/frame.js"
import { arch, beam, brass, cream, iron, multiPane, planter, ring, signboard } from "../../props/fixtures.js"
import type { Detail } from "../../../rendering/lod.js"

// The small upper streets have family homes, with the shop windows and projecting
// marquees of the commercial blocks replaced by a deep porch and a name plate.
export function porch(f: Frame, b: Property, detail: Detail) {
  const { width: w, trim, paint, facade: style, name } = b
  const gable = ["log", "chalet", "halfTimber", "mansard", "mill"].includes(style)
  const curved = style === "arcade" || style === "portico" || style === "bay"
  const sash = style === "log" || style === "bay" ? cream : trim
  const close = detail === 2
  const bays = w < 22 ? 1 : w < 33 ? 2 : 3
  const spacing = (w / 2 - 3.5) / bays
  const glassW = spacing * (style === "ribbon" || style === "streamline" ? 0.83 : 0.61)
  f.panel(0, 0, -0.11, 2.91, 3.36, sash)
  f.panel(0, 0.08, -0.17, 2.53, 3.09, trim, planks)
  for (const s of [-1, 1]) {
    f.panel(s * 0.56, 1.63, -0.19, 0.87, 1.29, 0x3a5b60, glass)
    if (detail) {
      f.box(s * 2.39, -0.36, -1.39, 0.24, 4.39, 0.26, sash, wood)
      f.box(s * 2.39, -0.3, -1.39, 0.51, 1.08, 0.58, trim)
      f.beam([s * 2.39, 2.86, -1.39], [s * 1.34, 3.89, -1.39], 0.095, sash)
    }
    if (close) {
      f.oval([0.27 * s, 1.35, -0.26], [0.08, 0.08, 0.12], brass)
      f.box(s * 1.74, 2.33, -0.24, 0.38, 0.71, 0.38, iron)
      f.box(s * 1.74, 2.4, -0.26, 0.42, 0.55, 0.41, 0xffda6e, light)
    }
    for (let i = 0; i < bays; i++) {
      const x = s * (2.95 + spacing * (0.5 + i))
      if (!detail) {
        f.panel(x, 1.23, -0.1, glassW, 2.27, 0x405962)
        continue
      }
      multiPane(f, x, 1.23, -0.1, glassW, 2.27, sash, close, curved)
      if (!close) continue
      if (gable || name === "Angelica")
        for (const side of [-1, 1]) {
          const u = x + side * (glassW / 2 + 0.38)
          f.box(u, 1.17, -0.17, 0.56, 2.36, 0.18, name === "Angelica" ? 0xb73139 : trim, wood)
          for (let j = 0; j < 6; j++) f.box(u, 1.27 + j * 0.396, -0.29, 0.53, 0.072, 0.061, cream)
        }
      if (i === 0) planter(f, x, 0.34, -0.5, Math.min(3.43, glassW), s < 0 ? 0xf67e4e : 0xfecc43)
    }
  }
  if (!detail) return
  f.box(0, 3.78, -0.78, 5.97, 0.33, 1.99, trim, wood)
  if (gable) {
    f.face(
      [
        [-2.92, 4.1, -1.62],
        [0, 5.53, -1.62],
        [2.92, 4.1, -1.62],
      ],
      [0, 0, -1],
      paint,
    )
    for (const s of [-1, 1]) {
      f.beam([s * 3.08, 4.04, -1.81], [0, 5.55, -1.81], 0.15, trim)
      f.face(
        [
          [s * 3.08, 4.04, -1.81],
          [0, 5.55, -1.81],
          [0, 5.55, 0.12],
          [s * 3.08, 4.04, 0.12],
        ],
        [s * 0.44, 0.9, 0],
        trim,
      )
    }
    if (close) ring(f, 0, 4.61, -1.71, 0.35, 0.057, cream, true, 12)
  } else if (curved) arch(f, 0, 3.22, -1.57, 2.39, 0.72, cream, 0.15)
  else for (const k of [0, 1, 2]) f.box(0, 3.93 + 0.22 * k, -0.96, 6.11 - 0.63 * k, 0.099, 2.12, cream)
  if (close) {
    signboard(f, name, 0, 3.21, -0.36, 3.56, 0.77, beam)
    f.box(-2.4, 1.34, -1.69, 0.89, 0.62, 0.43, trim, metal)
    f.box(-2.4, 1.78, -1.93, 0.59, 0.08, 0.07, brass)
  }
}

function birdhouse(f: Frame, x: number, y: number, z: number, tint: number) {
  f.box(x, y, z, 0.13, 1.18, 0.13, beam)
  f.box(x, y + 1.18, z, 1.52, 1.43, 1.28, cream, wood)
  f.oval([x, y + 2, z - 0.651], [0.36, 0.36, 0.042], iron, 8)
  f.box(x, y + 1.42, z - 0.8, 0.44, 0.11, 0.59, beam)
  for (const s of [-1, 1]) {
    f.face(
      [
        [x + s * 0.97, y + 2.53, z - 0.91],
        [x, y + 3.33, z - 0.91],
        [x, y + 3.33, z + 0.91],
        [x + s * 0.97, y + 2.53, z + 0.91],
      ],
      [s * 0.66, 0.75, 0],
      tint,
    )
  }
  f.face(
    [
      [x - 0.76, y + 2.6, z - 0.64],
      [x, y + 3.27, z - 0.64],
      [x + 0.76, y + 2.6, z - 0.64],
    ],
    [0, 0, -1],
    tint,
  )
}

export function roofGarden(f: Frame, b: Property, detail: Detail) {
  const { name, width: w, height: h, depth: d, trim } = b
  if (name === "Cobalt") {
    const y = h + 5.26
    f.g.loft(
      [
        [y, 4.72, 4.72],
        [y + 1.4, 4.6, 4.6],
        [y + 3, 3.5, 3.5],
        [y + 4.21, 1.78, 1.78],
        [y + 4.55, 0.02, 0.02],
      ],
      0x91b9c4,
      16,
      metal,
    )
    f.g.tube([0, y + 1, 0], [2.8, y + 5.38, -5.43], 0.62, 0.78, trim, 10)
    f.g.tube([2.74, y + 5.3, -5.3], [2.87, y + 5.46, -5.57], 0.89, 0.89, brass, 10)
    f.oval([2.85, y + 5.48, -5.62], [0.73, 0.57, 0.33], 0x34455e, 9, glass)
    return
  }
  if (!detail) return
  if (["The Aviary", "Maya", "Birdsong"].includes(name)) {
    for (const i of [-1, 0, 1]) birdhouse(f, w * 0.21 * i, h, -d * 0.27, i ? trim : 0xc45646)
  }
  if (["Cloudbreak", "Wild Mint", "Treetop", "Carmine"].includes(name)) {
    for (const s of [-1, 1]) {
      for (const z of [-0.31, -0.1, 0.11, 0.32])
        planter(f, s * w * 0.37, h, z * d, w * 0.18, 0xfec448, detail === 2)
      f.box(s * w * 0.35, h, -d * 0.31, 0.17, 2.93, 0.17, beam)
      f.box(s * w * 0.35, h, d * 0.31, 0.17, 2.93, 0.17, beam)
    }
    for (let i = -4; i <= 4; i++) f.box(0, h + 2.92, i * d * 0.084, w * 0.77, 0.18, 0.47, beam)
  }
  if (["Apo", "Miras", "Cypress", "Luz", "Milagros", "Pag-asa", "Gumamela"].includes(name)) {
    const edge = -d * 0.42
    for (const s of [-1, 1]) f.box(s * 4.7, h, edge, 0.13, 3.19, 0.13, iron)
    f.beam([-4.7, h + 3, edge], [4.7, h + 3, edge], 0.033, iron)
    for (const [x, col, drop] of [
      [-3.7, cream, 1.6],
      [-2.1, 0xef8259, 1],
      [-0.27, trim, 1.5],
      [2, cream, 0.9],
      [3.38, b.paint, 1.46],
    ]) {
      f.panel(x, h + 3 - drop, edge, 1.27, drop, col, fabric)
      f.panel(x, h + 3.14 - drop, edge - 0.02, 1.27, 0.096, 0xdda749, fabric)
    }
  }
}
