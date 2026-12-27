import type { BaySite } from "../../../../../shared/metro/bay.js"
import { Frame, light } from "../../../rendering/frame.js"
import { Geometry } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { hull, rod } from "./bay-harbor.js"
import { finish } from "./material.js"
import { label } from "./signs.js"
import { seller } from "./streetscape.js"

const ice = 0xb7dbd8,
  pearl = 0xffefd4,
  rope = 0xca9454,
  pine = 0x935336,
  iron = 0x304359
const paint = [0x258e90, 0xbb532f, 0x3871ac, 0xa15a44]

export function banca(f: Frame, s: BaySite, d: Detail) {
  const tint = paint[s.variant]
  hull(f, s.width, s.depth, 1.15, tint)
  // Paired bamboo floats, arched braces and transverse ties.
  for (const k of [-1, 1]) {
    const z = 4.85 * k
    rod(f, [-4.8, 0.18, z], [4.8, 0.18, z], 0.18, pearl, 7)
    for (const i of [-1, 1]) {
      rod(f, [i * 4.8, 0.18, z], [i * 5.66, 0.62, z], 0.14, tint)
      rod(f, [i * 3, 1.15, 0], [i * 3, 1.28, k * 3.26], 0.11, rope)
      rod(f, [i * 3, 1.28, k * 3.26], [i * 3, 0.29, z], 0.11, rope)
      rod(f, [i * 2.2, 1.1, k], [i * 2.2, 3.36, k], 0.07, pine)
      if (d) rod(f, [i * 3, 0.37, z], [0, 1.22, k * 1.1], 0.035, pearl)
    }
    f.face(
      [
        [-2.68, 3.68, 0],
        [2.68, 3.68, 0],
        [2.68, 3.14, 1.52 * k],
        [-2.68, 3.14, 1.52 * k],
      ],
      [0, 1, 0.34 * k],
      tint,
      finish.panel,
    )
    f.box(0, 3, k * 1.48, 5.4, 0.17, 0.14, pearl, finish.frame)
  }
  if (!d) return
  f.box(0, 1.14, 0, 1.8, 0.7, 1.9, pearl, finish.boards)
  f.box(-5.94, 0.76, 0, 1, 0.92, 0.77, iron, finish.sheet)
  rod(f, [-5.93, 1, 0], [-7.5, -0.28, 0], 0.082, iron)
  rod(f, [3.8, 1.12, 0], [3.8, 4.64, 0], 0.06, rope)
  f.face(
    [
      [3.8, 4.6, 0],
      [2.3, 4.04, 0.1],
      [3.8, 3.73, 0],
    ],
    [0, 0, -1],
    0xdb5a3b,
    finish.panel,
  )
  label(f, "BANCA", 0, 1.24, -0.96, 1.72, 0.57)
}

function fish(f: Frame, x: number, y: number, z: number, color: number) {
  f.oval([x, y, z], [0.26, 0.089, 0.093], color, 6, finish.lacquer)
  f.face(
    [
      [x + 0.14, y, z],
      [x + 0.36, y + 0.094, z],
      [x + 0.36, y - 0.073, z],
    ],
    [0, 0, -1],
    color,
    finish.frame,
  )
  f.oval([x - 0.163, y + 0.016, z - 0.071], [0.023, 0.023, 0.015], iron, 4, finish.frame)
}

function staff(f: Frame, i: number) {
  const booth = new Geometry(),
    g = new Frame(booth)
  seller(g, i + 10)
  const x = (i - 2) * 0.21
  for (const s of [-1, 1]) g.box(x + s * 0.14, -0.12, 0.41, 0.2, 1.2, 0.22, iron, finish.boards)
  g.box(x, 0.72, 0.25, 0.54, 0.78, 0.1, pearl, finish.panel)
  g.box(x, 1.19, 0.19, 0.45, 0.096, 0.015, paint[i], finish.frame)
  f.g.append(booth, i % 2 === 0 ? 1.27 : -0.93, 0.14, -1.72, i % 2 ? 0.13 : -0.17)
}

export function fishmonger(f: Frame, s: BaySite, d: Detail) {
  const i = s.variant,
    tint = paint[i]
  f.box(0, 0, 2.86, 7.5, 3.46, 0.18, pine, finish.boards)
  f.box(0, 0.04, -2.36, 7.74, 1.17, 0.92, tint, finish.boards)
  for (const k of [-1, 1]) {
    f.box(k * 3.75, 0, 0.44, 0.17, 3.63, 5.1, i < 2 ? pine : pearl, i < 2 ? finish.boards : finish.sheet)
    f.box(k * 3.73, 0, -2.36, 0.19, 3.69, 0.21, tint, finish.frame)
    f.face(
      [
        [-4.5, 4.53, 0],
        [4.5, 4.53, 0],
        [4.5, 3.39, k * 3.5],
        [-4.5, 3.39, k * 3.5],
      ],
      [0, 1, k * 0.32],
      tint,
      finish.sheet,
    )
    f.box(0, 3.24, k * 3.5, 9.16, 0.19, 0.21, pearl, finish.frame)
    f.face(
      [
        [k * 3.75, 3, 3],
        [k * 3.75, 4.52, 0],
        [k * 3.75, 3, -3],
      ],
      [k, 0, 0],
      pine,
      finish.boards,
    )
  }
  f.box(0, 4.43, 0, 9.16, 0.23, 0.24, iron, finish.frame)
  f.box(-3, 0.01, -3.39, 1.4, 0.8, 0.86, 0x487f90, finish.panel)
  if (!d) return
  f.box(0, 2.8, -2.27, 7.55, 0.67, 0.16, tint, finish.frame)
  f.box(0, 1.17, -2.36, 7.98, 0.12, 1.06, pearl, finish.stone)
  f.box(0, 0.21, -2.85, 7.83, 0.13, 0.09, pearl, finish.frame)
  f.box(0, 3.06, -3.54, 5.54, 1.44, 0.16, iron, finish.frame)
  label(f, ["BANGUS", "SARIWANG ISDA", "LUTONG DAGAT", "KAPENG BARAKO"][i], 0, 3.12, -3.64, 5.43, 1.32)
  for (let x = -3; x <= 3; x += 1.5) {
    f.box(x, 1.21, 2.6, 1.38, 1.41, 0.33, iron, finish.louvers)
    f.box(x, 2.87, -2.44, 1.23, 0.075, 0.21, pearl, light)
  }
  f.box(-3, 0.78, -3.39, 1.45, 0.087, 0.91, pearl, finish.sheet)
  for (let j = -3; j <= 3; j++) {
    const x = j * 1.04
    if (i < 2) {
      f.box(x, 1.28, -2.36, 0.98, 0.13, 0.88, iron, finish.frame)
      f.box(x, 1.4, -2.36, 0.89, 0.042, 0.81, ice, finish.stone)
      if (d === 2)
        for (let r = 0; r < 3; r++)
          fish(f, x - 0.08, 1.51, -2.64 + 0.24 * r, [0x9eacb8, 0xc67465, 0x609caa][(j + 3 + i) % 3])
    } else {
      const r = i === 2 ? 0.35 : 0.19
      f.g.tube([x, 1.25, -2.22], [x, 1.68, -2.22], r, r, iron, 8, finish.pipe, finish.pipe)
      f.oval([x, 1.67, -2.22], [r + 0.08, 0.063, r + 0.08], pearl, 7, finish.pipe)
      if (d === 2)
        for (let k = -1; k < 2; k++)
          f.box(x + k * 0.25, 1.28, -2.71, 0.19, 0.21, 0.21, k ? pearl : tint, finish.stucco)
    }
  }
  if (d !== 2) return
  staff(f, i)
  if (i >= 2) {
    for (let n = -5; n <= 5; n++) {
      const x = n * 0.77
      const fabric = n % 2 ? tint : pearl
      f.face(
        [
          [x - 0.39, 3.24, -3.4],
          [x + 0.39, 3.24, -3.4],
          [x + 0.39, 2.79, -4.14],
          [x - 0.39, 2.79, -4.14],
        ],
        [0, 1, -0.55],
        fabric,
        finish.panel,
      )
      f.panel(x, 2.54, -4.14, 0.77, 0.25, fabric, finish.panel)
    }
    f.box(-1.65, 4.24, 1.12, 0.81, 1.12, 0.74, iron, finish.vent)
    f.box(-1.65, 5.36, 1.12, 1.17, 0.13, 1.1, pearl, finish.sheet)
  }
  for (let n = 0; n < 2; n++) {
    const y = 1.28 + n * 0.64
    f.box(0, y, 2.19, 6.25, 0.08, 0.52, rope, finish.boards)
    for (let j = -6; j <= 6; j++) {
      const color = [0x8ba99b, 0xe9c18d, 0xef9969, 0x74acd3][(j + n + i + 8) % 4]
      f.box(j * 0.46, y + 0.08, 2.16, 0.34, 0.21 + ((j + 8 + n) % 3) * 0.076, 0.36, color, finish.panel)
    }
  }
  for (const side of [-1, 1]) {
    f.box(side * 3.74, 2.68, -2.71, 0.23, 0.19, 1.47, rope, finish.frame)
    rod(f, [side * 3.74, 1.77, -2.34], [side * 3.74, 2.74, -3.39], 0.068, rope)
    for (let n = 0; n < 4; n++) {
      const x = side * (3.02 + n * 0.27)
      rod(f, [x, 3.27, -3.56], [x, 2.43, -3.56], 0.018, rope)
      f.oval([x, 2.34, -3.56], [0.127, 0.28, 0.127], n % 2 ? pearl : tint, 6, finish.lacquer)
    }
  }
  for (const k of [-1, 1]) f.box(-3 + k * 0.31, 0.01, -3.4, 0.057, 0.89, 0.97, rope, finish.frame)
}
