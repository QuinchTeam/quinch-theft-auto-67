import { Frame, concrete, fabric, glass, metal, plaster } from "../../../rendering/frame.js"
import { bloom, hoop } from "../../props/crafts.js"
import { gold, scarlet } from "../../palettes/pantalan.js"
import { type Geometry, type XYZ } from "../../../rendering/geometry.js"
import { charcoal, ivory, timber } from "../../props/household.js"
import { sign } from "../../props/signs/panel.js"
import type { Building } from "../../../../../shared/terrain.js"
import { roads } from "../../../../../shared/streets.js"

const steel = 0x30495b,
  red = 0xaa392e,
  oxidized = 0x753a27

const flooded = new Set(["Lumang Daan", "Tanda", "Baha", "Kanlungan", "Alon"])

// Salt stains and painted gauges all record the same water level. The houses
// along Bagong Daan were built after the storm.
export function highWater(f: Frame, b: Building, side: number, w: number) {
  const name = roads[b.road].name
  if (!flooded.has(name)) return
  const y = 5.47 - b.y
  const width = side ? w : (w - 2.14) / 2
  for (const s of side ? [0] : [-1, 1]) {
    const x = (s * (w - width)) / 2
    f.panel(x, 0.146, -0.036, width, y - 0.134, 0x83765e, concrete)
    for (let i = 0; i < 11; i++) {
      const v = y - 0.21 + 0.225 * Math.cos(i * 8.73 + b.x)
      f.panel(
        x + ((i + 0.5) / 11 - 0.5) * width,
        0.124,
        -0.041,
        width / 11,
        Math.max(0.054, v - 0.124),
        0x746957,
        concrete,
      )
    }
    f.panel(x, y - 0.083, -0.051, width, 0.11, 0xb29773)
  }
  if (side) return
  const sideOfDoor = b.household === "wash" ? (b.seed % 2 ? -1 : 1) : b.wing
  const left = sideOfDoor * (w / 2 - 0.33)
  f.box(left, 0.128, -0.211, 0.21, 2.207, 0.131, ivory)
  for (let j = 0; j < 12; j++)
    f.panel(left + 0.027, y + (j - 4) * 0.16, -0.283, j % 2 ? 0.102 : 0.157, 0.039, steel)
  f.panel(left, y - 0.039, -0.292, 0.234, 0.084, red)
  if (
    (name === "Tanda" && b.household === "rattan") ||
    (name === "Baha" && b.household === "wash") ||
    (name === "Lumang Daan" && b.household === "signs")
  ) {
    const x = left - sideOfDoor * 0.64
    f.box(x, 2.781, -0.29, 1.99, 0.83, 0.185, oxidized)
    sign(f, 64, x, 2.812, -0.397, 1.92, 0.769)
  }
}

function marker(g: Geometry) {
  const f = new Frame(g, 2)
  // The dashed centre line runs under the hull. The newer road detours east.
  f.face(
    [
      [12.49, 0.031, -14.5],
      [7.488, 0.031, -14.5],
      [-3.55, 0.031, 3],
      [1.59, 0.031, 3],
    ],
    [0, 1, 0],
    0x696461,
    concrete,
  )
  for (let j = 0; j < 4; j++) {
    const x = 9 - j * 2.12,
      z = -13 + j * 3.35
    f.face(
      [
        [x, 0.05, z],
        [x + 0.19, 0.05, z],
        [x - 0.97, 0.05, z + 1.84],
        [x - 1.16, 0.05, z + 1.84],
      ],
      [0, 1, 0],
      0xe2be78,
    )
  }
  for (let j = 0; j < 5; j++) {
    const x = 4.2 + j * 0.9,
      z = -8.2 - j * 0.54
    f.face(
      [
        [x, 0.068, z],
        [x + 0.52, 0.068, z + 0.341],
        [x + 1.426, 0.068, z - 0.582],
        [x + 0.769, 0.068, z + 0.082],
      ],
      [0, 1, 0],
      0x352d30,
    )
  }
  for (const s of [-1, 1]) {
    f.box(8.7 + s * 1.97, 0, -11, 0.141, 2.44, 0.156, timber)
    f.box(8.7 + s * 1.97, 0, -11, 0.226, 0.36, 0.516, 0x99938a, concrete)
  }
  f.box(8.7, 1.06, -11, 4.262, 1.25, 0.154, steel)
  sign(f, 56, 8.7, 1.133, -11.123, 4.129, 1.113)
  for (let i = 0; i < 10; i++)
    f.box(6.801 + i * 0.419, 0.652, -11.082, 0.419, 0.236, 0.161, i % 2 ? gold : charcoal)
  f.box(4.84, 0, -9.078, 1.975, 0.476, 1.116, 0x635a53, concrete)
  f.box(4.84, 0.45, -9.076, 1.708, 0.136, 0.935, ivory, concrete)
  for (let j = -3; j <= 3; j++) {
    const x = 4.84 + j * 0.206
    f.beam([x, 0.587, -9.104], [x + j * 0.063, 1.14 + (j % 2) * 0.128, -9.146], 0.023, 0x597a45)
    bloom(f, x + j * 0.063, 1.14 + (j % 2) * 0.128, -9.178, 0.179, j % 3 ? ivory : scarlet)
    f.box(x, 0.541, -9.432, 0.087, 0.284, 0.093, ivory)
    f.oval([x, 0.87, -9.432], [0.043, 0.081, 0.043], gold)
  }
}

export function anod(g: Geometry) {
  const f = new Frame(g)
  const stations = [
    [-6.5, 5.501],
    [-3, 5.797],
    [1, 5.63],
    [4.5, 4.391],
    [7, 2.69],
    [9.291, 0.189],
  ]
  for (const s of [-1, 1]) {
    const hull = (j: number, y: number): XYZ => {
      const [z, w] = stations[j]
      return [s * w * (0.78 + (0.22 * y) / 7.1), y, z - (7.1 - y) * (j > 2 ? 0.19 : 0.023)]
    }
    for (let j = 0; j < stations.length - 1; j++) {
      const a = hull(j, 7.1),
        b = hull(j + 1, 7.1)
      const normal: XYZ = [s * (b[2] - a[2]), -0.48, Math.abs(b[0] - a[0])]
      const levels = [-0.41, 0.81, 1.06, 3.5, 4.79, 6.71, 7.1]
      for (let i = 1; i < levels.length; i++) {
        const lo = levels[i - 1],
          hi = levels[i]
        const c = [red, ivory, steel, 0x354855, 0x334453, oxidized][i - 1]
        f.face(
          [hull(j, lo), hull(j + 1, lo), hull(j + 1, hi), hull(j, hi)],
          normal,
          c,
          i === 2 ? plaster : metal,
        )
      }
      f.face([a, b, [0, 7.1, b[2]], [0, 7.1, a[2]]], [0, 1, 0], 0x93604b, concrete)
      f.beam(hull(j, 0.1), a, 0.062, oxidized)
      f.beam(a, b, 0.111, ivory)
      const next: XYZ = [b[0], 7.932, b[2]]
      if (j !== 1 || s > 0) {
        f.beam(a, [a[0], 8.03, a[2]], 0.053, ivory)
        f.beam([a[0], 7.937, a[2]], next, 0.056, ivory)
      }
      for (let k = 1; k <= 3; k++) {
        const t = k / 4
        const u = a[0] * (1 - t) + b[0] * t,
          v = a[2] * (1 - t) + b[2] * t
        if (j === 1 && s < 0) f.beam([u, 7.094, v], [u - 0.43, 7.63 - k * 0.119, v - 0.36], 0.042, oxidized)
        else f.beam([u, 7.096, v], [u, 7.95, v], 0.032, ivory)
      }
    }
    const side = new Frame(g, s)
    side.box(s * -1.33, 4.61, -5.556, 6.526, 1.96, 0.477, steel, metal)
    sign(side, 55, s * -1.33, 4.698, -5.861, 6.324, 1.73)
    for (let i = 0; i < 4; i++) {
      side.oval([-3.9 + i * 1.804, 3.956, -5.232], [0.295, 0.306, 0.219], 0x1c2324, 8)
      hoop(side, -3.9 + i * 1.804, 3.956, -5.366, 0.331, 0.067, oxidized, 12)
    }
    f.oval([s * 3.157, 5.319, 6.337], [0.816, 0.713, 0.638], oxidized, 9)
    f.oval([s * 3.239, 5.318, 6.591], [0.527, 0.578, 0.599], 0x242b31, 8)
  }
  f.face(
    [
      [-0.153, -0.41, 7.864],
      [0.153, -0.41, 7.864],
      [0.189, 7.1, 9.291],
      [-0.189, 7.1, 9.291],
    ],
    [0, -0.19, 1],
    oxidized,
    metal,
  )
  f.beam([0, 0, 7.96], [0, 7.1, 9.291], 0.202, oxidized)
  f.box(0, 0, -6.43, 9.08, 7.12, 0.367, 0x573528, metal)
  for (let j = -4; j <= 4; j++) {
    const y = 5.731 + 1.34 * Math.cos(j * 4.6)
    f.box(j * 1.067, 0.027, -6.733, 0.197, y, 0.382, oxidized, metal)
    f.beam([j * 1.067, y, -6.721], [j * 1.067 + 0.51, y + 0.81, -7.561], 0.101, oxidized)
  }
  f.box(0, 7.008, -2.787, 6.52, 3.28, 4.582, 0xddc9a3, metal)
  f.box(0, 10.264, -2.863, 7.41, 0.285, 5.29, steel)
  for (const s of [-1, 1]) {
    const side = new Frame(g, s)
    for (let i = -1; i <= 1; i++)
      side.box(-2.787 * s + i * 1.336, 8.586, -3.264, 1.154, 1.227, 0.117, 0x25404b, glass)
    const bridge = new Frame(g, s === 1 ? 0 : 2)
    for (let i = -2; i <= 2; i++)
      bridge.box(i * 1.226, 8.586, -2.787 * s - 2.323, 1.029, 1.227, 0.112, 0x25404b, glass)
    hoop(bridge, 2.638, 7.887, -2.787 * s - 2.473, 0.44, 0.098, scarlet)
  }
  const mast: XYZ = [2.19, 15.439, -3.62]
  f.beam([0, 10.24, -2.685], mast, 0.134, steel)
  f.beam([-1.133, 13.756, -3.273], [4.27, 13.47, -3.26], 0.096, steel)
  f.beam(mast, [0.166, 7.912, 9.23], 0.036, charcoal)
  f.beam(mast, [-5.1, 7.969, -6.405], 0.029, charcoal)
  f.face([mast, [2, 14.68, -3.52], [4.43, 14.173, -3.41], [3.79, 14.733, -3.529]], [0, 0, 1], scarlet, fabric)
  f.beam([3.01, 5.253, 6.448], [4.381, 0, 10.217], 0.111, charcoal)
  for (let i = 0; i < 12; i++) {
    const t = i / 12
    const p: XYZ = [3.021 + 1.394 * t, 5.34 - 5.281 * t, 6.614 + 3.771 * t]
    f.oval(p, i % 2 ? [0.202, 0.25, 0.172] : [0.083, 0.313, 0.149], charcoal)
  }
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4,
      x = 6.09 * Math.sin(a),
      z = 7.969 * Math.cos(a)
    f.oval([x, 0.114, z], [0.754, 0.246 + (i % 4) * 0.203, 0.716], i % 2 ? 0x8b8177 : 0x796c62, 6, concrete)
  }
  marker(g)
}
