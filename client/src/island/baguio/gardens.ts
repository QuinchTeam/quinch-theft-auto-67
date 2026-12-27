import { fernBeds, nursery, trellises } from "../../../../shared/baguio/city.js"
import { landmarks } from "../../../../shared/baguio/grade.js"
import { Frame, concrete, glass, masonry, metal, springWater } from "../architecture.js"
import { TAU, type XYZ } from "../geometry.js"
import {
  arch,
  at,
  beam,
  bench,
  brass,
  cream,
  disc,
  flower,
  iron,
  lamp,
  ring,
  roses,
  signboard,
  site,
  type Detail,
} from "./details.js"

const green = 0x256656,
  bright = 0x659845,
  copper = 0xb97943,
  water = 0x4ec5d2

// A low bed with a curved stone edge. Use coloured flower heads in the middle distance.
export function border(f: Frame, x: number, z: number, w: number, d: number, color: number, close: boolean) {
  f.g.loft(
    [
      [-0.65, w * 0.5, d * 0.5, x, z],
      [0.31, w * 0.5, d * 0.5, x, z],
      [0.32, w * 0.46, d * 0.46, x, z],
    ],
    0xae8664,
    14,
    masonry,
  )
  f.oval([x, 0.34, z], [w * 0.483, 0.73, d * 0.482], 0x397039, 9)
  const count = Math.ceil((w + d) * 0.65)
  for (let j = 0; j < count; j++) {
    const a = (j * TAU) / count
    const u = x + Math.cos(a) * w * 0.39,
      v = z + Math.sin(a) * d * 0.37,
      y = 0.91 + Math.sin(3 * a) * 0.19
    f.oval([u, y - 0.14, v], [0.86, 0.56, 0.81], j % 2 ? bright : green, 5)
    f.oval([u, y + 0.26, v], [0.51, 0.41, 0.51], j % 5 ? color : 0xffe391, 5)
    if (close) {
      const i = x + (u - x) * 0.68,
        k = z + (v - z) * 0.58
      f.oval([i, y, k], [0.76, 0.66, 0.75], 0x457943, 5)
      flower(f, i, y + 0.63, k, 0.46, j % 3 ? color : cream)
      f.oval([u + 0.46, y + 0.47, v], [0.29, 0.26, 0.31], j % 2 ? 0xf79295 : color, 4)
    }
  }
}

function jet(f: Frame, a: number, from: number, to: number, y: number, h: number, detail: boolean) {
  const n = detail ? 13 : 6
  const point = (t: number): XYZ => [
    (from + (to - from) * t) * Math.cos(a),
    y + 4 * h * t * (1 - t) + (0.67 - y) * t,
    (from + (to - from) * t) * Math.sin(a),
  ]
  for (let i = 0; i < n; i++) {
    const r = 0.119 - (i / n) * 0.061
    f.g.tube(point(i / n), point((i + 1) / n), r, r, 0xa4edf2, 5, springWater, springWater)
  }
  if (detail) {
    f.oval(point(1), [0.52, 0.22, 0.54], 0xc4fcff, 6, springWater)
    f.oval(point(0.6), [0.17, 0.17, 0.17], 0xd5faff, 4, springWater)
  }
}
function fountain(f: Frame, detail: Detail) {
  const stone = 0xe4c6a0
  f.g.loft(
    [
      [-0.41, 9.9, 9.9],
      [0.56, 9.9, 9.9],
      [0.65, 10.1, 10.1],
      [0.86, 10.1, 10.1],
      [0.86, 9.4, 9.4],
      [0.45, 9.4, 9.4],
    ],
    stone,
    40,
    concrete,
  )
  disc(f, 0, 0.67, 0, 9.5, water, springWater, 40)
  f.g.loft(
    [
      [0.58, 2.31, 2.31],
      [1.25, 1.85, 1.85],
      [1.42, 0.95, 0.95],
      [2.4, 0.77, 0.77],
      [2.86, 2.85, 2.85],
      [3.27, 3.26, 3.26],
      [3.36, 3.34, 3.34],
    ],
    0x41847a,
    20,
    metal,
  )
  disc(f, 0, 3.39, 0, 3.39, water, springWater)
  f.g.loft(
    [
      [3.32, 0.98, 0.98],
      [4.53, 0.36, 0.36],
      [4.89, 1.49, 1.49],
      [5.12, 1.51, 1.51],
    ],
    copper,
    14,
    metal,
  )
  disc(f, 0, 5.13, 0, 1.52, water, springWater)
  f.g.tube([0, 5, 0], [0, 9.6, 0], 0.38, 0.08, 0xacfcff, 8, springWater, springWater)
  if (!detail) return
  for (const [y, r] of [
    [0.88, 9.94],
    [3.38, 3.36],
    [5.14, 1.5],
  ])
    ring(f, 0, y, 0, r, 0.086, brass, false, 40)
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16
    jet(f, a, 8.63, 4.88, 0.73, i % 2 ? 1.57 : 2.22, detail === 2)
    if (i % 2) jet(f, a, 1.22, 5.89, 5.1, 3.37, detail === 2)
    f.g.tube(
      [3.31 * Math.cos(a), 3.39, 3.31 * Math.sin(a)],
      [3.74 * Math.cos(a), 0.62, 3.74 * Math.sin(a)],
      0.115,
      0.21,
      0x6ddbdf,
      4,
      springWater,
      springWater,
    )
  }
}

function roseGarden(f: Frame, detail: Detail) {
  const close = detail === 2
  fountain(f, detail)
  for (const [x, z, angle] of trellises)
    at(f.g, x, 0, z, angle, (t) => {
      for (const s of [-1, 1]) {
        t.box(4.1 * s, -0.18, 0, 0.56, 4.74, 0.54, green)
        t.box(4.1 * s, 0, 0, 1.2, 0.83, 1.24, 0xd9b287, concrete)
        if (detail)
          for (let j = 0; j < 5; j++) {
            t.oval([4.1 * s, 1.08 + 0.86 * j, 0], [0.68, 0.79, 0.63], green, 5)
            t.oval(
              [4.1 * s + 0.53 * Math.sin(j * 2), 1.41 + 0.85 * j, -0.42],
              [0.36, 0.31, 0.38],
              roses[j],
              5,
            )
          }
      }
      if (!detail) {
        t.box(0, 4.43, 0, 8.9, 1, 1.29, green)
        return
      }
      for (const d of [-0.4, 0.4]) arch(t, 0, 4.4, d, 4.13, 2.2, green, 0.157)
      for (let i = 0; i <= 14; i++) {
        const a = (i * Math.PI) / 14,
          u = 4.09 * Math.cos(a),
          v = 4.42 + 2.23 * Math.sin(a)
        t.oval([u, v, 0], [0.64, 0.71, 0.79], i % 2 ? bright : green, 5)
        for (const s of [-1, 1])
          t.oval([u, v + 0.11, s * 0.68], [0.47, 0.47, 0.43], i % 3 ? 0xd53f5b : cream, 5)
      }
      if (x === 0 && z < 0) signboard(t, "Rose Garden", 0, 5.43, -0.72, 5.5, 1.51, green)
    })
  if (!detail) return
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const c = s > 0 ? (t > 0 ? 0xee869b : 0xcf2336) : t > 0 ? 0xe6702e : 0xefa42a
      border(f, 13 * s, 21 * t, 15, 6, c, close)
      border(f, 29 * s, 9 * t, 11, 6, c, close)
      at(f.g, 18 * s, 0, 11 * t, Math.atan2(-s, t), (b) => {
        border(b, 0, 0, 11, 5.2, t > 0 ? 0xb8529a : 0xffefd4, close)
        bench(b, 0, 0, -3.84)
      })
      at(f.g, 35 * s, 0, 16 * t, Math.atan2(-s, t), (b) => lamp(b, close, true))
      at(f.g, 8 * s, 0, 28 * t, t > 0 ? 0 : Math.PI, (b) => bench(b, 0, 0, 0, 0x975033, 4.67))
    }
}

const varieties = ["Phalaenopsis", "Cattleya", "Dendrobium", "Vanda", "Cymbidium", "Oncidium"]
const orchids = [0xfff2de, 0xc461ae, 0xfd8a66, 0x7657b5, 0xccdf7d, 0xffc42e]

function spray(f: Frame, x: number, y: number, z: number, i: number, t: number) {
  f.g.tube([x, y, z], [x, y + 0.6, z], 0.31, 0.48, copper, 6)
  for (let k = 0; k < 5; k++) {
    const a = (TAU * k) / 5
    const point: XYZ = [x + 0.74 * Math.cos(a), y + 1.01 + 0.36 * Math.sin(k * 5 + t), z + 0.77 * Math.sin(a)]
    f.face([[x - 0.2, y + 0.45, z], [x + 0.2, y + 0.47, z], point], [0, 0.8, 1], k % 2 ? green : bright)
  }
  const h = 1.89 + 0.47 * Math.sin(t * 2.62),
    u = 0.64 * Math.cos(t * 2.61)
  f.beam([x, y + 0.48, z], [x + u, y + h, z + 0.37], 0.035, green)
  for (let j = 0; j < 3; j++) {
    const cx = x + u * (1 - 0.14 * j),
      cy = y + h - j * 0.27,
      cz = z + 0.33 - 0.12 * j
    for (let k = 0; k < 4; k++) {
      const a = 1.57 * k + 0.51
      f.oval([cx + 0.209 * Math.cos(a), cy + 0.22 * Math.sin(a), cz], [0.19, 0.159, 0.129], orchids[i], 4)
    }
    f.oval([cx, cy, cz - 0.082], [0.117, 0.111, 0.14], i === 5 ? 0xb45f35 : 0xffc930, 4)
  }
}
function orchidarium(f: Frame, detail: Detail) {
  const close = detail === 2
  for (const x of [-22, 22]) {
    f.box(x, 0, 0, 0.27, 0.52, 73, 0xb38665, masonry)
    f.box(x, 8.85, 0, 0.42, 0.75, 73, green)
    for (let z = -36; z <= 36; z += 12) {
      f.box(x, -0.32, z, 0.51, 9.76, 0.51, green)
      if (detail) {
        f.box(x, 0, z, 0.78, 1.36, 0.78, cream, concrete)
        f.beam([x, 6, z], [0.83 * x, 9.4, z], 0.192, green)
        if (z !== 36) f.box(x, 1.72, z + 6, 0.18, 0.17, 12, green)
      }
    }
  }
  // Three parallel glazed ridges with a taller vent down the middle.
  for (const x of [-14.7, 0, 14.7]) {
    const h = x ? 3.7 : 5.6
    for (const s of [-1, 1]) {
      const u = x + s * 7.38
      f.face(
        [
          [u, 9.44, -36.5],
          [x, 9.44 + h, -36.5],
          [x, 9.44 + h, 36.5],
          [u, 9.44, 36.5],
        ],
        [s * h, 7, 0],
        x ? 0x82cabb : 0x95daca,
        glass,
      )
      f.box(u, 9.24, 0, 0.26, 0.34, 73, green)
      for (let z = -36; z <= 36; z += detail ? 6 : 36) {
        f.beam([u, 9.57, z], [x, 9.57 + h, z], 0.142, green)
        if (detail) {
          f.beam([u, 9.25, z], [x, 9.25 + h, z], 0.164, cream)
          f.beam([x, 9.3, z], [x, 9.5 + h, z], 0.09, green)
        }
      }
    }
    f.box(x, 9.39 + h, 0, 0.38, 0.42, 73, green)
    for (const z of [-36, 36]) f.box(x, 9.14, z, 14.9, 0.39, 0.39, green)
  }
  for (const s of [-1, 1])
    at(f.g, 0, 0, s * 36.2, s === -1 ? 0 : Math.PI, (b) => {
      arch(b, 0, 5, 0, 5.7, 4.11, green, 0.31)
      for (const x of [-5.7, 5.7]) {
        b.box(x, -0.11, 0, 0.52, 9.65, 0.51, green)
        if (detail)
          for (let i = 0; i < 5; i++)
            b.oval([x, 1.46 * i + 1, 0], [0.72, 1.32, 0.92], i % 2 ? green : bright, 6)
      }
      signboard(b, "Orchidarium", 0, 7.63, -0.67, 12.5, 2.48, green)
    })
  if (!detail) return
  for (const [index, [x, z]] of nursery.entries()) {
    const i = index % 6
    f.box(x, 0.08, z, 3.77, 0.77, 14.83, beam)
    f.box(x, 0.78, z, 4, 0.14, 15, 0xcc8e4f)
    if (!close) {
      f.box(x, 0.88, z, 3, 1.31, 14, green)
      f.box(x, 2.13, z, 2.36, 0.49, 13.34, orchids[i])
      continue
    }
    for (const s of [-1, 1])
      for (let j = -3; j <= 3; j++) {
        const u = x + s * 0.91,
          v = z + j * 2.13
        if (index < 6) spray(f, u, 0.91, v, i, j * 2 + s)
        else fern(f, u, 0.91, v, 0.77 + 0.27 * Math.sin(j * 2 + s), orchids[i])
      }
    at(f.g, x, 0, z - 7.59, 0, (b) => {
      b.box(0, 0, 0, 0.17, 1.87, 0.17, green)
      signboard(b, index < 6 ? varieties[i] : "Botanical Garden", 0, 1.21, -0.11, 3.56, 1.04, green)
    })
  }
  if (close)
    for (const x of [-11.6, 11.6])
      for (let z = -30; z <= 30; z += 6) {
        const y = 5.32 + Math.sin(z)
        f.beam([x, y, z], [x, 10.87, z], 0.042, iron)
        f.g.tube([x, y - 0.3, z], [x, y + 0.27, z], 0.38, 0.66, beam, 9)
        f.oval([x, y + 0.34, z], [0.83, 0.55, 0.86], green, 6)
        for (let i = 0; i < 4; i++)
          f.oval(
            [x + 0.65 * Math.sin(i * 1.56), y + 0.39, z + 0.65 * Math.cos(i * 1.56)],
            [0.37, 0.36, 0.38],
            orchids[((z + 30) / 6) % 6],
            5,
          )
      }
}

function fern(f: Frame, x: number, y: number, z: number, r: number, tint: number) {
  f.g.tube([x, y, z], [x, y + 1.37 * r, z], 0.18 * r, 0.14 * r, beam, 6)
  for (let j = 0; j < 8; j++) {
    const a = j * 2.4,
      c = Math.cos(a) * r,
      s = Math.sin(a) * r
    const h = y + (1.7 + (j % 3) * 0.42) * r
    const stem: XYZ = [x, y + r * 1.15, z],
      end: XYZ = [x + c * 1.58, h - 0.54 * r, z + s * 1.58]
    for (const side of [-1, 1])
      f.face(
        [stem, [x + c - 0.4 * s * side, h, z + s + 0.4 * c * side], end],
        [c, 1, s],
        j % 2 ? green : bright,
      )
  }
  f.oval([x, y + 1.91 * r, z], [0.35 * r, 0.78 * r, 0.35 * r], tint, 6)
}

function botanical(f: Frame, detail: Detail) {
  for (const [i, [x, z, w, d]] of fernBeds.entries()) {
    f.box(x, -0.42, z, w, 0.96, d, 0xad8456, masonry)
    for (let j = -1; j <= 1; j++) {
      const r = 1.69 + Math.cos(3 * i + j) * 0.71
      if (detail) fern(f, x + j * w * 0.29, 0.54, z + Math.sin(i + j), r, orchids[i])
      else f.oval([x + j * w * 0.29, 2, z], [2, r * 1.5, 2], green, 6)
    }
    if (detail === 2) border(f, x, z - d * 0.51, w * 0.76, 1.7, orchids[i], true)
  }
  for (const s of [-1, 1]) {
    if (detail) bench(f, s * 7, 0, 2)
    if (s < 0) f.box(-25, -0.74, -6, 0.56, 5.3, 0.56, beam)
  }
  signboard(f, "Botanical Garden", -20, 3, -6, 11.21, 2.31, green)
  f.box(-15, -0.74, -6, 0.56, 5.3, 0.56, beam)
}

export function gardenFeatures() {
  return [
    site(landmarks.roses, roseGarden),
    site(landmarks.orchids, orchidarium),
    site(landmarks.botanical, botanical),
  ]
}
