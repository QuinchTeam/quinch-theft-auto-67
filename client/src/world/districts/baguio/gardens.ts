import { fernBeds, nursery, trellises } from "../../../../../shared/baguio/city.js"
import { landmarks } from "../../../../../shared/baguio/grade.js"
import { Frame, concrete, glass, masonry, metal } from "../../../rendering/frame.js"
import { bloom, fan, leaf, shrub, stem, vine } from "../../vegetation/foliage.js"
import type { XYZ } from "../../../rendering/geometry.js"
import {
  arch,
  at,
  beam,
  bench,
  brass,
  cream,
  disc,
  iron,
  lamp,
  ring,
  roses,
  signboard,
  site,
} from "../../props/fixtures.js"
import type { Detail } from "../../../rendering/lod.js"
import { border, bright, green } from "../../vegetation/flowers/bed.js"

const copper = 0xb97943

// Only the masonry is static. The shared water system draws the three pools,
// jets, spillways and splashes, including ripples from travelers.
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
  disc(f, 0, 0.49, 0, 9.5, 0x73ac9f, concrete, 40)
  f.g.loft(
    [
      [0.58, 2.31, 2.31],
      [1.25, 1.85, 1.85],
      [1.42, 0.95, 0.95],
      [2.4, 0.77, 0.77],
      [2.86, 2.85, 2.85],
      [3.27, 3.26, 3.26],
      [3.36, 3.34, 3.34],
      [3.36, 3.23, 3.23],
      [3.18, 3.06, 3.06],
    ],
    0x41847a,
    20,
    metal,
  )
  disc(f, 0, 3.18, 0, 3.09, 0x42887d, concrete, 20)
  f.g.loft(
    [
      [3.18, 0.98, 0.98],
      [4.53, 0.36, 0.36],
      [4.89, 1.49, 1.49],
      [5.12, 1.51, 1.51],
      [5.12, 1.42, 1.42],
      [4.97, 1.38, 1.38],
    ],
    copper,
    14,
    metal,
  )
  disc(f, 0, 4.97, 0, 1.42, 0x41847a, concrete, 14)
  if (!detail) return
  for (const [y, r] of [
    [0.88, 9.94],
    [3.38, 3.36],
    [5.14, 1.5],
  ])
    ring(f, 0, y, 0, r, 0.086, brass, false, 40)
}

function roseGarden(f: Frame, detail: Detail) {
  const close = detail === 2
  fountain(f, detail)
  for (const [x, z, angle] of trellises)
    at(f.g, x, 0, z, angle, (t) => {
      for (const s of [-1, 1]) {
        t.box(4.1 * s, -0.18, 0, 0.56, 4.74, 0.54, green)
        t.box(4.1 * s, 0, 0, 1.2, 0.83, 1.24, 0xd9b287, concrete)
        if (detail) vine(t, [4.1 * s, 0.72, 0], [4.1 * s, 4.61, 0], 0.72, green, detail, roses[s + 2])
      }
      for (const d of detail ? [-0.4, 0.4] : [0]) arch(t, 0, 4.4, d, 4.13, 2.2, green, 0.157)
      for (let i = 0; i <= 14; i += detail ? 1 : 2) {
        const a = (i * Math.PI) / 14,
          u = 4.09 * Math.cos(a),
          v = 4.42 + 2.23 * Math.sin(a)
        const tint = i % 3 ? 0xd53f5b : cream
        fan(t, [u, v, 0], [0.91, 0.59, 0.91], i % 2 ? bright : green, detail, a)
        if (!detail) continue
        for (const s of [-1, 1]) {
          const head: XYZ = [u, v + 0.15, s * 0.68]
          stem(t, [u, v, 0], head, 0.033, green)
          bloom(t, head, 0.41, (s * Math.PI) / 2, tint)
        }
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
  const root: XYZ = [x, y + 0.55, z]
  fan(f, root, [0.95, 0.61, 0.9], green, 2, t)
  const h = 1.89 + 0.47 * Math.sin(t * 2.62),
    u = 0.64 * Math.cos(t * 2.61)
  let node = root
  for (let j = 2; j >= 0; j--) {
    const cx = x + u * (1 - 0.14 * j),
      cy = y + h - j * 0.27,
      cz = z + 0.33 - 0.12 * j
    const joint: XYZ = [cx, cy, cz]
    const petal: XYZ = [cx + (j % 2 ? 0.21 : -0.21), cy + 0.08, cz - 0.11]
    stem(f, node, joint, 0.038, green)
    stem(f, joint, petal, 0.031, bright)
    bloom(f, petal, 0.4, -1.43 + 0.56 * j, orchids[i], j === 0 && i % 3 === 1)
    node = joint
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
          vine(b, [x, 0.04, 0], [x, 8.03, 0], 0.83, 0x488139, detail, x < 0 ? orchids[3] : orchids[0])
      }
      signboard(b, "Orchidarium", 0, 7.63, -0.67, 12.5, 2.48, green)
    })
  if (!detail) return
  for (const [index, [x, z]] of nursery.entries()) {
    const i = index % 6
    f.box(x, 0.08, z, 3.77, 0.77, 14.83, beam)
    f.box(x, 0.78, z, 4, 0.14, 15, 0xcc8e4f)
    for (const s of [-1, 1])
      for (let j = -3; j <= 3; j++) {
        const u = x + s * 0.91,
          v = z + j * 2.13
        if (index < 6) {
          if (close) spray(f, u, 0.91, v, i, j * 2 + s)
          else {
            fan(f, [u, 0.91, v], [1.2, 1.27, 1.18], green, 1, j * 2 + s)
            stem(f, [u, 0.91, v], [u, 2.56, v], 0.082, green)
            bloom(f, [u, 2.56, v], 0.72, j * 2 + s, orchids[i])
          }
        } else fern(f, u, 0.91, v, 0.77 + 0.27 * Math.sin(j * 2 + s), orchids[i], detail)
      }
    if (!close) continue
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
        const tint = orchids[((z + 30) / 6) % 6]
        shrub(f, [x, y + 0.53, z], [0.92, 0.54, 0.93], 0x397a47, 2, tint)
        vine(f, [x + 0.54, y + 0.23, z], [x + 0.82, y - 0.67, z], 0.29, green, 1, tint)
      }
}

// A bending stalk carries paired leaflets. Keep the same trunk and tip
// locations when the middle tier merges each pair into a larger blade.
function fern(f: Frame, x: number, y: number, z: number, r: number, tint: number, detail: Detail) {
  const root: XYZ = [x, y + r * 1.14, z]
  f.g.tube([x, y, z], root, 0.14 * r, 0.087 * r, beam, detail ? 6 : 3)
  if (!detail) {
    fan(f, root, [1.69 * r, 1.51 * r, 1.69 * r], green, 0, x + z)
    return
  }
  const count = detail === 2 ? 5 : 4
  const steps = detail === 2 ? 4 : 2
  for (let j = 0; j < count; j++) {
    const a = j * 2.4 + x * 0.31 + z,
      c = Math.cos(a) * r,
      s = Math.sin(a) * r
    let p = root
    for (let k = 1; k <= steps; k++) {
      const t = k / steps
      const h = r * ((0.59 + (j % 3) * 0.21) * Math.sin(t * 2.84) + t * 0.23)
      const node: XYZ = [x + c * t * 1.41, root[1] + h, z + s * t * 1.41]
      stem(f, p, node, 0.051 * r * (1 - t * 0.54), green)
      const len = (detail === 2 ? 0.78 : 1.12) * r * (1 - 0.42 * t)
      for (const side of [-1, 1])
        leaf(
          f,
          p,
          a + side * (0.98 - 0.37 * t),
          len,
          len * (detail === 2 ? 0.24 : 0.47),
          node[1] - p[1] - r * 0.13,
          j % 2 ? 0x458948 : 0x6b9f3b,
          0,
        )
      p = node
    }
  }
  const head: XYZ = [x + 0.21 * r, y + 2.31 * r, z]
  stem(f, root, head, 0.081 * r, green)
  bloom(f, head, 0.48 * r, z, tint)
}
function botanical(f: Frame, detail: Detail) {
  for (const [i, [x, z, w, d]] of fernBeds.entries()) {
    f.box(x, -0.42, z, w, 0.96, d, 0xad8456, masonry)
    for (let j = -1; j <= 1; j++) {
      const r = 1.69 + Math.cos(3 * i + j) * 0.71
      fern(f, x + j * w * 0.29, 0.54, z + Math.sin(i + j), r, orchids[i], detail)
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
