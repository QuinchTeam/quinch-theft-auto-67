import { halls, stalls } from "../../../../../shared/passages.js"
import {
  Frame,
  concrete,
  fabric,
  glass,
  light,
  masonry,
  metal,
  planks,
  plaster,
  sawali,
} from "../../../rendering/frame.js"
import { basket, bloom, fish } from "../../props/crafts.js"
import { cane, gold, lagoon, scarlet } from "../../palettes/pantalan.js"
import { type Geometry, type XYZ } from "../../../rendering/geometry.js"
import { charcoal, ivory, timber } from "../../props/household.js"
import { sign } from "../../props/signs/panel.js"

// Enter from the gardens for flowers, rice and fruit. The fishmongers unload
// at the opposite end, with a separate lane for carts between the two sheds.
const sellers = [
  [60, 24, 61, 60, 26],
  [24, 60, 26, 61, 24],
  [5, 58, 59, 1, 12],
  [2, 59, 5, 58, 11],
]

function counter(f: Frame, u: number, board: number, accent: number) {
  const wet = board === 60 || board === 24 || board === 26
  f.box(u, 0, 5.97, 5.18, 1.045, 4.81, wet ? 0x729994 : timber, wet ? masonry : planks)
  f.box(u, 1.01, 5.97, 5.285, 0.116, 4.94, wet ? 0xe5eade : cane, concrete)
  f.box(u, 0, 3.553, 5.17, 0.18, 0.07, wet ? 0x256675 : 0x613a2d)
  // A short valance keeps the high vent above the service window open.
  for (let i = -4; i <= 4; i++) {
    const x = u + i * 0.598
    f.face(
      [
        [x - 0.3, 3.67, 4.71],
        [x + 0.3, 3.67, 4.71],
        [x + 0.3, 3.16, 2.865],
        [x - 0.3, 3.16, 2.865],
      ],
      [0, 1, -0.31],
      i % 2 ? ivory : accent,
    )
    f.panel(x, 2.91, 2.864, 0.595, 0.26, i % 2 ? ivory : accent, fabric)
    f.oval([x, 2.91, 2.84], [0.296, 0.101, 0.03], i % 2 ? ivory : accent, 5)
  }
  f.box(u, 3.317, 3.79, 3.66, 1.074, 0.11, ivory)
  sign(f, board, u, 3.365, 3.723, 3.52, 0.959)
  for (const x of [u - 1.5, u + 1.5]) f.beam([x, 4.36, 3.81], [x, 5.59, 3.81], 0.024, charcoal)
  f.box(u, 2.19, 7.61, 5, 0.139, 0.68, ivory)
  f.box(u, 3.38, 7.61, 5, 0.139, 0.68, ivory)
  for (let i = -3; i <= 3; i++) {
    const x = u + 0.68 * i
    f.box(x, 2.33, 7.64, 0.583, 0.741 - (i % 2) * 0.16, 0.489, i % 2 ? 0x995834 : cane, planks)
    f.panel(x, 2.55, 7.387, 0.36, 0.176, ivory)
    f.box(x, 3.52, 7.59, 0.59, 0.528, 0.55, i % 2 ? accent : ivory)
  }
  if (wet) {
    f.box(u, 1.125, 4.58, 4.16, 0.131, 1.91, 0xa0cad1, glass)
    for (let i = -6; i <= 6; i++) {
      const x = u + i * 0.307
      if (board === 26) {
        f.box(x, 1.26, 4.27, 0.29, 0.464 + Math.abs(i % 3) * 0.166, 1.08, 0xc1e2e7, glass)
      } else {
        fish(f, x, 1.285, 4.01, i % 2 ? 1.24 : 1.08, board === 24 ? 0xbc8981 : 0x55859a)
        fish(f, x, 1.303, 4.969, 1.39, board === 24 ? 0xe99682 : 0x76a7b1)
      }
    }
    for (const side of [-1, 1]) {
      const x = u + side * 2.27
      f.g.tube(f.at(x, 1.12, 4.41), f.at(x, 1.782, 4.41), 0.24, 0.32, accent, 9, plaster)
      f.oval([x, 1.782, 4.41], [0.31, 0.02, 0.31], 0x3f5960, 8)
    }
  } else if (board === 61) {
    for (let i = -6; i <= 6; i++) {
      f.box(u + i * 0.334, 1.128, 4.38, 0.314, 0.27, 1.37, i % 2 ? 0xbe8749 : 0xb37641, sawali)
      f.box(u + i * 0.334, 1.426, 4.38, 0.074, 0.016, 1.39, ivory)
    }
    f.beam([u - 2, 2.58, 5.54], [u + 2, 2.58, 5.54], 0.043, cane)
    for (let i = 0; i < 19; i++) {
      const x = u - 1.85 + i * 0.21
      f.oval(
        [x, 2.22 - (i % 3) * 0.087, 5.54],
        [0.096, 0.348 + (i % 3) * 0.088, 0.072],
        i % 2 ? 0xc4884f : 0xf5d095,
        6,
      )
    }
  } else if (board === 2 || board === 11) {
    for (let i = -2; i <= 2; i++) {
      const x = u + i * 0.96
      f.g.tube(f.at(x, 1.12, 4.34), f.at(x, 1.5, 4.34), 0.31, 0.45, 0x869495, 10, plaster)
      f.oval(
        [x, 1.48, 4.34],
        [0.478, 0.147, 0.471],
        board === 11 ? [0xdf95bd, 0xffdd88, 0xabba82, 0xffcb53, 0x9965a4][i + 2] : 0xb1bfbe,
        8,
        plaster,
      )
      f.oval([x, 1.644, 4.34], [0.123, 0.067, 0.091], charcoal)
    }
  } else {
    const colors =
      board === 59
        ? [0xffc737, 0x7c9a42, 0xf29930, 0xd24531, 0xf5dc45]
        : board === 58
          ? [0x5a8640, 0xcc4934, 0x71395c, 0x94b849, 0xfa8a23]
          : [0xee7040, 0xf97eaa, ivory, gold, scarlet]
    for (let i = -2; i <= 2; i++) {
      const x = u + i * 0.965
      basket(f, x, 1.124, 4.125, 0.487, board === 12 || board === 5)
      const color = colors[i + 2]
      if (board === 12) {
        for (let k = -1; k <= 1; k++) {
          f.beam([x, 1.62, 4.12], [x + k * 0.246, 2.23 - 0.2 * Math.abs(k), 4.13], 0.028, 0x2a683d)
          bloom(f, x + k * 0.246, 2.239 - 0.2 * Math.abs(k), 4.115, 0.215, k ? color : ivory)
        }
      } else if (board === 5) {
        f.oval([x, 1.824, 4.13], [0.466, 0.229, 0.46], i % 2 ? 0xf5e6c8 : 0xe6c29c, 7)
      } else {
        for (let k = 0; k < 10; k++) {
          const a = k * 1.04,
            r = k < 6 ? 0.276 : 0.132
          f.oval(
            [x + r * Math.cos(a), k < 6 ? 1.49 : 1.683, 4.13 + r * Math.sin(a)],
            [0.141, 0.142, board === 1 ? 0.251 : 0.169],
            board === 1 ? 0xe6af6d : color,
            5,
          )
        }
      }
      f.box(x, 1.124, 5.585, 0.92, 0.463, 0.85, i % 2 ? 0xb6753d : accent, sawali)
      f.box(x, 1.596, 5.585, 0.865, 0.378, 0.82, i % 2 ? accent : cane, sawali)
    }
  }
}

function truss(f: Frame, z: number, c: number) {
  f.box(0, 5.367, z, 18.02, 0.201, 0.246, c, plaster)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = i * side * 1.712
      f.beam([x, 5.48, z], [x + side * 1.712, 6.136, z], 0.059, c)
      f.beam([x, 6.136, z], [x + side * 1.712, 5.48, z], 0.059, c)
    }
    f.box(side * 8.411, 0, z, 0.215, 5.651, 0.204, c, plaster)
    f.beam([side * 8.417, 4.371, z], [side * 7.106, 5.48, z], 0.114, c)
  }
  f.beam([0, 4.735, z], [0, 5.46, z], 0.043, charcoal)
  f.g.loft(
    [
      [4.571, 0.477, 0.477, 0, z],
      [4.831, 0.118, 0.118, 0, z],
    ],
    c,
    10,
    plaster,
  )
  f.oval([0, 4.527, z], [0.305, 0.178, 0.305], 0xffe2a3, 8, light)
}

export function palengke(g: Geometry) {
  const f = new Frame(g)
  f.box(0, -0.24, 0, 22, 0.283, 64.6, 0xc0aa87, concrete)
  f.box(0, 0.04, 0, 21.6, 0.018, 4.55, 0xd1ae7b, masonry)
  for (const hall of halls) {
    const wet = hall < 0
    const c = wet ? 0x266572 : 0x226054
    f.box(0, 0.04, hall, 17.2, 0.023, 28.98, wet ? 0x91a9ad : 0xc6b999, masonry)
    for (const s of [-1, 1]) {
      f.box(s * 3.27, 0.06, hall, 0.175, 0.018, 28.96, wet ? 0x2f6572 : 0x804a37)
      f.box(s * 3.057, 0.06, hall, 0.108, 0.017, 28.96, ivory)
      f.box(s * 8.44, 0, hall, 0.239, 4.37, 26.91, wet ? 0x8fadb2 : 0xcaac78, wet ? masonry : sawali)
      f.box(s * 8.44, 4.31, hall, 0.251, 0.16, 27.4, c)
      for (let i = -16; i <= 16; i++) f.box(s * 8.44, 4.46, hall + i * 0.82, 0.12, 1.07, 0.067, c)
      f.box(s * 4.996, 5.79, hall, 9.703, 0.47, 29, c, metal)
      f.box(s * 9.795, 5.542, hall, 0.098, 0.364, 29, ivory)
      f.box(s * 2.21, 5.536, hall, 0.155, 0.676, 29, c)
      f.box(s * 2.197, 5.882, hall, 0.172, 0.093, 29, ivory)
    }
    for (let i = -2; i <= 2; i++) {
      const z = hall + i * 5.42
      truss(f, z, c)
      if (i % 2 === 0) {
        const p = (t: number, d = 0): XYZ => [(t - 0.5) * 7.6, 4.72 - 2.76 * t * (1 - t) - d, z - 1.61]
        for (let j = 0; j < 15; j++) {
          f.beam(p(j / 15), p((j + 1) / 15), 0.013, charcoal)
          f.face(
            [p(j / 15), p((j + 0.864) / 15), p((j + 0.432) / 15, 0.318)],
            [0, 0, -1],
            j % 3 === 0 ? scarlet : j % 3 === 1 ? gold : lagoon,
            fabric,
          )
        }
      }
    }
    const front = new Frame(g, wet ? 0 : 2, 31.5)
    front.box(0, 5.52, 0, 19.79, 0.721, 0.36, c)
    for (const s of [-1, 1]) {
      front.box(s * 8.43, 0, 0, 0.45, 6.311, 0.449, c, concrete)
      front.box(s * 8.43, 0, 0, 0.72, 0.897, 0.736, ivory, masonry)
      for (let j = 0; j < 3; j++) front.box(s * (4.67 + j * 0.968), 5.401, -0.237, 0.379, 1.02, 0.248, ivory)
    }
    front.box(0, 4.41, -0.263, 8.22, 2.569, 0.235, ivory, concrete)
    sign(front, 31, 0, 4.503, -0.396, 8.028, 2.351)
    for (const s of [-1, 1]) front.beam([s * 4.27, 6.23, 0], [0, 7.51, 0], 0.16, c)
  }
  f.box(0, 4.94, 0, 9, 0.19, 5.26, 0xa8d8d0, glass)
  for (const s of [-1, 1]) {
    f.box(s * 4.43, 4.81, 0, 0.26, 0.546, 5.66, lagoon)
    f.box(s * 4.43, 5.282, 0, 0.21, 0.528, 5.49, ivory)
  }
  for (const { side, index, hall, z } of stalls) {
    const row = (hall > 0 ? 2 : 0) + (side > 0 ? 1 : 0)
    const accent = [0xb63e30, 0x057d76, 0xc77d2c, 0x285e7a, 0x953c53][(index + row * 2) % 5]
    counter(new Frame(g, -side), -z * side, sellers[row][index], accent)
  }
}
