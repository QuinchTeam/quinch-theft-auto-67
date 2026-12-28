import {
  venues,
  gardenY,
  performanceY,
  type Fixture,
  type Venue,
} from "../../../../shared/moa/entertainment.js"
import { levelY } from "../../../../shared/moa/site.js"
import { Frame, foliage, glass, light, metal, plaster, planks, wood } from "../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import {
  aqua,
  bright,
  gold,
  ink,
  navy,
  pearl,
  porcelain,
  rod,
  screen,
  sign,
  terrazzo,
  turf,
  type Detail,
  type Exhibit,
} from "./kit.js"

const sides = [-1, 1] as const
const ebony = 0x151925,
  charcoal = 0x272a41,
  silver = 0xb6c8d2,
  brass = 0xe1ac49
const cyan = 0x44efea,
  pink = 0xff5396,
  coral = 0xf17855,
  purple = 0x895adf
const berry = 0x93244c,
  orange = 0xfeb045,
  walnut = 0x73412a,
  timber = 0xc68456
const sea = 0x087c89,
  lime = 0x82aa48,
  fern = 0x238055
const palette = [cyan, pink, orange, purple]
const Y = gardenY

function rectangle(
  f: Frame,
  x: number,
  h: number,
  z: number,
  w: number,
  d: number,
  tint: number,
  finish = plaster,
) {
  f.face(
    [
      [x - w / 2, h, z - d / 2],
      [x + w / 2, h, z - d / 2],
      [x + w / 2, h, z + d / 2],
      [x - w / 2, h, z + d / 2],
    ],
    [0, 1, 0],
    tint,
    finish,
  )
}

function circle(
  f: Frame,
  x: number,
  h: number,
  z: number,
  rx: number,
  rz: number,
  tint: number,
  finish = plaster,
  n = 16,
) {
  const c = f.g.point(x, h, z, tint, 0, 1, 0, finish)
  for (let j = 0; j <= n; j++) {
    const a = (j * TAU) / n
    const k = f.g.point(x + rx * Math.cos(a), h, z + rz * Math.sin(a), tint, 0, 1, 0, finish)
    if (j) f.g.indices.push(c, k - 1, k)
  }
}

// A vertical disc facing the audience at the west end of the Music Hall.
function cone(f: Frame, x: number, h: number, z: number, r: number, color: number, finish: number, n = 12) {
  const c = f.g.point(x, h, z, color, -1, 0, 0, finish)
  for (let j = 0; j <= n; j++) {
    const a = (j * TAU) / n
    const k = f.g.point(x, h + r * Math.cos(a), z + r * Math.sin(a), color, -1, 0, 0, finish)
    if (j) f.g.indices.push(c, k - 1, k)
  }
}

function concertScreen(f: Frame, part: Fixture, d: Detail) {
  const { w, h, d: depth } = part
  const face = new Frame(f.g, -1)
  f.box(0, 0, 0, w, h, depth, ebony, metal)
  face.panel(0, 0.32, -w / 2 - 0.021, depth - 0.64, h - 0.64, 0x2b1648, screen)
  const a = -w / 2 - 0.046
  sign(f.g, "MOA MUSIC HALL", a - 0.056, 5.62, 0, 16.95, 2.76, -Math.PI / 2, 0x2b1648, bright, "sport")
  sign(f.g, "MUSIC HALL", w / 2 + 0.011, 4.42, 0, 11.4, 2.21, Math.PI / 2, ebony, bright, "sans")
  const n = d === 2 ? 68 : d ? 34 : 16
  for (let j = 0; j < n; j++) {
    const r = j / n,
      z = (r - 0.5) * 17.81
    const size = 0.48 + 3.51 * Math.pow(0.5 + 0.28 * Math.cos(28 * r) + 0.22 * Math.sin(12 * r), 2)
    const tint = palette[Math.floor(8 * r) % 4]
    face.panel(z, 0.63, a, 16.88 / n, size, tint, screen)
    if (d) {
      face.panel(z, 0.77 + size, a, 16.88 / n, 0.12, bright, light)
      if (d === 2)
        for (let y = 0.88; y < size + 0.6; y += 0.31)
          face.panel(z, y, a - 0.012, 16.9 / n, 0.024, 0x34184d, screen)
    }
  }
  if (!d) return
  for (const s of sides) {
    f.box(a, 0.03, s * (depth / 2 - 0.19), 0.12, h - 0.06, 0.16, s > 0 ? cyan : pink, light)
    for (const y of [0.15, h - 0.21])
      f.box(0.451, y, (s * depth) / 4, 0.13, 0.13, depth * 0.49, s > 0 ? cyan : pink, light)
    if (d === 2)
      for (let j = 0; j < 9; j++) {
        const z = (0.66 + j) * s
        f.box(0.456, 0.4, z, 0.082, h - 0.83, 0.063, 0x505468, metal)
      }
  }
}

function truss(f: Frame, part: Fixture, d: Detail) {
  const { w, h, d: depth } = part,
    vertical = h > w
  if (!d) {
    f.box(0, 0, 0, w, h, depth, 0x414558, metal)
    return
  }
  const length = vertical ? h : w,
    radius = 0.327
  // Along the local length of a box truss, with diagonal webs wrapping
  // the two outside faces instead of a solid wall across the light rig.
  const at = (t: number, a: number, b: number): XYZ =>
    vertical ? [a * radius, t, b * radius] : [t - w / 2, h / 2 + a * radius, b * radius]
  for (const s of sides)
    for (const k of sides) rod(f.g, at(0, s, k), at(length, s, k), 0.052, silver, metal, 4)
  const count = Math.round(length / (d === 2 ? 0.82 : 1.62))
  for (const s of sides)
    for (let j = 0; j < count; j++) {
      const k = j % 2 ? 1 : -1
      const a = (j * length) / count,
        b = ((j + 1) * length) / count
      const points = [at(a, k, s), at(b, -k, s), at(b, -k * 0.75, s), at(a, k * 0.75, s)]
      f.face(points, [0, 0, s], silver, metal)
      if (d === 2)
        f.face(
          [at(a, s, k), at(b, s, -k), at(b, s, -k * 0.75), at(a, s, k * 0.75)],
          vertical ? [s, 0, 0] : [0, s, 0],
          silver,
          metal,
        )
    }
  if (vertical) {
    f.box(0, 0.02, 0, w, 0.12, depth, ebony, metal)
    if (d === 2)
      for (let j = 0; j < 6; j++) f.box(-0.37, 0.64 + j * 1.58, 0, 0.029, 0.23, 0.52, palette[j % 4], light)
  }
}

function speaker(f: Frame, part: Fixture, d: Detail) {
  const { w, h, d: depth } = part
  f.box(0, 0, 0, w, h, depth, ebony, metal)
  const count = part.kind === "amp" ? 1 : 4
  const r = Math.min(0.51, depth * 0.36)
  for (let j = 0; j < count; j++) {
    const y = (h * (j + 0.5)) / count,
      x = -w / 2
    f.box(x - 0.012, y - h / count / 2 + 0.017, 0, 0.06, h / count - 0.06, depth - 0.09, charcoal, plaster)
    if (!d) continue
    cone(f, x - 0.053, y, 0, r, 0x0e1321, plaster)
    cone(f, x - 0.067, y, 0, r * 0.79, 0x30394f, metal)
    cone(f, x - 0.081, y, 0, r * 0.33, ebony, metal)
    if (d === 2) {
      for (const k of sides)
        f.box(x - 0.035, y - 0.074, k * (depth / 2 - 0.127), 0.029, 0.15, 0.082, brass, metal)
      if (part.kind === "amp")
        for (let i = 0; i < 8; i++)
          cone(f, x - 0.055, h - 0.11, (i - 3.5) * 0.19, 0.04, i ? bright : pink, light, 7)
    }
  }
}

function drums(f: Frame, d: Detail) {
  f.box(0, 0, 0, 3.46, 0.24, 4.63, charcoal, metal)
  f.box(-1.729, 0.094, 0, 0.047, 0.046, 4.51, cyan, light)
  const n = d === 2 ? 14 : d ? 9 : 6
  rod(f.g, [-1.39, 0.853, 0], [-0.48, 0.853, 0], 0.6, berry, metal, n)
  cone(f, -1.4, 0.853, 0, 0.61, silver, metal, n)
  cone(f, -1.42, 0.853, 0, 0.54, ebony, plaster, n)
  if (d === 2) sign(f.g, "SKY", -1.438, 0.71, 0, 0.72, 0.24, -Math.PI / 2, ebony, bright, "sport")
  for (const [x, z, r, h] of [
    [-0.76, -0.44, 0.38, 1.66],
    [-0.78, 0.42, 0.36, 1.55],
    [0.44, -1.04, 0.416, 1.13],
    [0.46, 1.04, 0.45, 1.09],
  ]) {
    const point = (a: number): XYZ => [x, a, z]
    rod(f.g, point(0.23), point(h), 0.045, silver, metal, 4)
    rod(f.g, point(h - 0.41), point(h), r, berry, metal, n)
    circle(f, x, h + 0.006, z, r, r, pearl, plaster, n)
    if (d === 2) {
      for (const y of [h - 0.4, h - 0.055]) rod(f.g, point(y), point(y + 0.041), r + 0.02, silver, metal, n)
      for (let j = 0; j < 7; j++) {
        const a = (j * TAU) / 7
        f.box(x + r * Math.sin(a), h - 0.42, z + r * Math.cos(a), 0.036, 0.41, 0.036, silver, metal)
      }
    }
  }
  if (!d) return
  for (const [x, z, h] of [
    [0, 1.58, 1.95],
    [-0.8, -1.53, 1.86],
    [0.8, -1.65, 1.61],
  ]) {
    rod(f.g, [x, 0.24, z], [x, h + 0.18, z], 0.038, silver, metal, 5)
    f.g.loft(
      [
        [h, 0.54, 0.54, x, z],
        [h + 0.054, 0.19, 0.19, x, z],
        [h + 0.138, 0.033, 0.033, x, z],
      ],
      brass,
      n,
      metal,
    )
    if (d === 2)
      for (let j = 0; j < 3; j++) {
        const a = (j * TAU) / 3
        rod(
          f.g,
          [x, 0.57, z],
          [x + 0.42 * Math.sin(a), 0.25, z + 0.42 * Math.cos(a)],
          0.028,
          silver,
          metal,
          4,
        )
      }
  }
  f.box(1.03, 0.26, 0, 0.46, 0.52, 0.46, ebony, metal)
  circle(f, 1.03, 0.81, 0, 0.39, 0.39, ebony)
}

function keyboard(f: Frame, d: Detail) {
  f.box(0, 0.94, 0, 1.08, 0.174, 2.88, ebony, metal)
  for (const s of sides) {
    rod(f.g, [0, 0.074, s * 1.18], [0, 0.96, -s * 1.18], 0.073, silver, metal, 5)
    f.box(0, 0, s * 1.18, 0.89, 0.078, 0.083, ebony, metal)
  }
  rectangle(f, 0.197, 1.123, 0, 0.59, 2.77, bright)
  if (!d) return
  for (let j = 0; j < 29; j++) {
    const z = (j - 14) * 0.091
    rectangle(f, 0.196, 1.129, z, 0.59, 0.009, ebony)
    if (![2, 6].includes(j % 7)) f.box(0.09, 1.12, z, 0.32, 0.044, 0.04, ebony, metal)
  }
  for (let j = 0; j < 7; j++) f.box(-0.308, 1.114, (j - 3) * 0.314, 0.175, 0.039, 0.17, palette[j % 4], light)
}

function guitars(f: Frame, d: Detail) {
  for (const s of sides) {
    const tint = s > 0 ? coral : navy,
      z = s * 0.548
    f.box(0, 0.05, z, 0.79, 0.106, 0.63, ebony, metal)
    f.box(0.13, 0.14, z, 0.093, 0.92, 0.051, ink, metal)
    f.oval([-0.02, 0.42, z], [0.152, 0.29, 0.408], tint, d === 2 ? 10 : 6)
    f.oval([-0.02, 0.67, z], [0.148, 0.19, 0.324], tint, d === 2 ? 9 : 5)
    f.box(-0.093, 0.61, z, 0.099, 1.05, 0.133, walnut, wood)
    f.box(-0.1, 1.59, z, 0.119, 0.218, 0.192, tint, wood)
    if (!d) continue
    f.box(-0.17, 0.45, z, 0.038, 0.065, 0.209, bright, metal)
    f.box(-0.16, 0.57, z, 0.064, 0.146, 0.178, ebony, metal)
    if (d === 2) {
      for (let j = 0; j < 12; j++) f.box(-0.15, 0.804 + j * 0.06, z, 0.019, 0.019, 0.139, brass, metal)
      for (let j = 0; j < 4; j++) {
        f.box(-0.194, 0.488, z + (j - 1.5) * 0.024, 0.013, 1.241, 0.008, silver, metal)
        f.box(-0.108, 1.601 + j * 0.05, z + (j % 2 ? 0.125 : -0.125), 0.05, 0.032, 0.079, bright, metal)
      }
    }
  }
}

function chairs(f: Frame, part: Fixture, d: Detail) {
  const { w, h, d: depth, variant } = part
  const shade = variant % 2 ? 0x79356b : berry
  if (!d) {
    f.box(0, 0, 0, w, h, depth, shade, plaster)
    return
  }
  const pitch = depth / 7
  for (let j = -3; j <= 3; j++) {
    const z = j * pitch
    f.box(0, 0.397, z, w, 0.13, pitch - 0.13, shade, plaster)
    const point = (a: number, k: number): XYZ => [-0.252 - 0.11 * a, 0.442 + a * (h - 0.442), z + k * 0.36]
    f.face([point(0, -1), point(0, 1), point(1, 1), point(1, -1)], [-1, -0.19, 0], shade)
    if (d === 2) {
      for (const s of sides) {
        f.box(0, 0.59, z + s * 0.402, 0.66, 0.065, 0.064, ebony, metal)
        rod(f.g, [-0.27, 0.021, z + s * 0.314], [0.199, 0.469, z + s * 0.314], 0.034, silver, metal, 4)
        rod(f.g, [0.233, 0.021, z + s * 0.314], [-0.32, 0.458, z + s * 0.314], 0.031, silver, metal, 4)
      }
    } else f.box(-0.02, 0, z, 0.31, 0.4, 0.51, ebony, metal)
  }
}

function lamps(f: Frame, d: Detail) {
  const h = performanceY + 10.44
  for (let i = -4; i <= 4; i++) {
    const z = i * 2.18,
      tint = palette[(i + 4) % 4]
    const pivot: XYZ = [251, h - 0.66, z]
    const front: XYZ = [250.68, h - 1.174, z + Math.sin(i) * 0.316]
    rod(f.g, [251, h, z], pivot, 0.081, ebony, metal, 4)
    rod(f.g, pivot, front, 0.346, ebony, metal, d === 2 ? 10 : 5)
    const lens: XYZ = [front[0] - 0.047, front[1] - 0.063, front[2] + Math.sin(i) * 0.039]
    rod(f.g, front, lens, 0.346, tint, light, 8)
    if (d === 2) {
      f.oval(lens, [0.29, 0.18, 0.3], tint, 7, light)
      for (const k of sides) f.box(251, h - 0.7, z + k * 0.393, 0.22, 0.69, 0.082, silver, metal)
      // Coloured pools of light keep the centre staircase visible.
      circle(f, 251.1 + Math.cos(i), performanceY + 0.031, z, 0.64, 0.78, tint, screen, 10)
    }
  }
  for (const s of sides) {
    const v = performanceY
    f.box(249.483, v - 0.082, 8.75 * s, 0.044, 0.056, 6.51, s > 0 ? cyan : pink, light)
    for (let j = 0; j < 4; j++)
      f.box(
        247.492 + j * 0.5,
        levelY(1) + (j + 1) * 0.23 - 0.069,
        s * 3.41,
        0.034,
        0.044,
        3.95,
        s > 0 ? cyan : pink,
        light,
      )
  }
}

function sofa(f: Frame, p: Fixture, d: Detail) {
  const { w, h, d: depth, variant } = p
  const tint = [0x57c3c5, 0xe38b54, 0x4287b3][variant]
  f.box(0, 0.065, 0, w, 0.37, depth, walnut, planks)
  f.box(0, 0.43, -depth * 0.386, w, h - 0.434, depth * 0.22, tint, plaster)
  if (!d) {
    f.box(0, 0.426, 0.104, w, 0.19, depth * 0.74, pearl, plaster)
    return
  }
  const count = Math.round(w / 1.35)
  const size = (w - 0.49) / count
  for (let j = 0; j < count; j++) {
    const x = (j - (count - 1) * 0.5) * size
    f.box(x, 0.43, depth * 0.113, size - 0.038, 0.21, depth * 0.749, bright, plaster)
    if (d === 2) {
      f.box(x, 0.64, -depth * 0.236, size - 0.046, h - 0.657, 0.166, pearl, plaster)
      f.box(x, 0.499, depth * 0.49, size - 0.046, 0.023, 0.025, tint, plaster)
    }
  }
  for (const k of sides) {
    f.box(k * (w / 2 - 0.11), 0.423, 0, 0.21, 0.39, depth, timber, wood)
    if (d === 2) f.oval([k * (w / 2 - 0.61), 0.817, -0.074], [0.415, 0.325, 0.214], k > 0 ? tint : gold, 7)
  }
}

function bed(f: Frame, p: Fixture, d: Detail) {
  const { w, d: depth, h, variant } = p
  f.box(0, 0, 0, w, h * 0.82, depth, pearl, terrazzo)
  f.box(0, h * 0.807, 0, w + 0.056, 0.098, depth + 0.056, bright, porcelain)
  f.box(0, h * 0.82 + 0.054, 0, w - 0.19, 0.154, depth - 0.19, fern, foliage)
  if (!d) return
  const n = Math.round((w + depth) * (d === 2 ? 1.65 : 0.87))
  for (let i = 0; i < n; i++) {
    const a = i * 2.399962,
      c = Math.cos(a),
      s = Math.sin(a)
    const x = (w / 2 - 0.46) * c,
      z = (depth / 2 - 0.46) * s
    const t = i % 3 ? fern : lime
    const y = h + 0.21 + 0.12 * Math.cos(6.43 * i)
    f.oval([x, y - 0.204, z], [0.425, 0.35, 0.427], t, 4, foliage)
    if (d === 2 && i % 2 === 0) {
      const tint = [0xffcb51, 0xff80aa, 0xfff1ce, 0xd29aff][variant % 4]
      for (let k = 0; k < 5; k++) {
        const b = (k * TAU) / 5,
          c = Math.cos(b),
          s = Math.sin(b)
        const petal = (r: number, w: number, h: number): XYZ => [x + r * c - s * w, y + h, z + r * s + c * w]
        f.face(
          [petal(0.03, 0, 0.11), petal(0.19, 0.093, 0.18), petal(0.258, 0, 0.21), petal(0.19, -0.093, 0.18)],
          [c, 1, s],
          tint,
        )
      }
      circle(f, x, y + 0.193, z, 0.081, 0.082, gold, plaster, 5)
    }
  }
}

function palmTree(f: Frame, p: Fixture, d: Detail) {
  const { h, variant } = p,
    tilt = Math.sin(variant * 2.4)
  f.g.tube([0, 0, 0], [tilt * 0.17, h, 0], 0.255, 0.17, walnut, d === 2 ? 8 : 5, wood, wood)
  const count = d === 2 ? 14 : d ? 9 : 5
  for (let i = 0; i < count; i++) {
    const a = i * 2.399 + variant,
      c = Math.cos(a),
      s = Math.sin(a),
      r = 2.89 + 0.52 * c
    const tint = [fern, lime, 0x44944e, 0x26735e][(i + variant) % 4]
    const at = (t: number, w: number): XYZ => [
      tilt * 0.17 + r * t * c - w * s,
      h + 3.7 * t * (1 - t) + (i % 3 ? 0.274 : -1.25) * t,
      r * t * s + w * c,
    ]
    const root = at(0, 0),
      tip = at(1, 0)
    f.face([root, at(0.47, -0.411), tip, at(0.47, 0.411)], [c, 1, s], tint, foliage)
    if (d === 2)
      for (let j = 0; j < 5; j++) {
        const t = 0.22 + 0.136 * j
        f.face(
          [at(t, 0), at(t + 0.081, -0.496), at(t + 0.171, 0), at(t + 0.081, 0.496)],
          [c, 1, s],
          i % 2 ? 0x499653 : tint,
          foliage,
        )
      }
  }
  if (d === 2)
    for (let j = 0; j < 4; j++)
      f.oval(
        [0.24 * Math.cos(j * 1.57), h - 0.16, 0.24 * Math.sin(j * 1.57)],
        [0.17, 0.231, 0.16],
        0x98772d,
        5,
      )
}

function sail(f: Frame, p: Fixture, d: Detail) {
  const { w, h, d: depth, variant } = p
  const tint = variant ? 0x56bed0 : 0xffb05e
  const at = (a: number, b: number): XYZ => [(a * w) / 2, (h * (a * a + b * b)) / 2, (b * depth) / 2]
  const n = d === 2 ? 12 : d ? 6 : 2
  for (let i = 0; i < n; i++) {
    const a = (i * 2) / n - 1,
      b = a + 2 / n
    for (let k = 0; k < n; k++) {
      const s = (k * 2) / n - 1,
        t = s + 2 / n
      f.face(
        [at(a, s), at(b, s), at(b, t), at(a, t)],
        [(-a * h) / w, 1, (-s * h) / depth],
        i % 3 ? pearl : tint,
      )
    }
    if (d)
      for (const s of sides) {
        rod(f.g, at(a, s), at(b, s), 0.068, timber, wood, 4)
        rod(f.g, at(s, a), at(s, b), 0.068, timber, wood, 4)
        if (d === 2 && i % 2) {
          const bulb = at(a, s)
          f.oval([bulb[0], bulb[1] - 0.16, bulb[2]], [0.117, 0.178, 0.117], 0xffe9ac, 6, light)
        }
      }
  }
}

function sculpture(f: Frame, p: Fixture, d: Detail) {
  const { w, h, variant } = p
  const at = (a: number, b: number, c: number): XYZ => [w * a, h * b, w * c]
  rod(f.g, at(0, 0, 0), at(0, 0.87, 0), 0.144, brass, metal, 6)
  if (!variant) {
    // Twin sails rising above the mosaic court.
    for (const k of sides) {
      const n = d === 2 ? 13 : d ? 7 : 3
      const tip = at(0.019 * k, k > 0 ? 1 : 0.76, 0)
      for (let i = 0; i < n; i++) {
        const point = (t: number) => at(0.46 * k * t, 0.11 + 0.146 * t, 0.31 * Math.sin(Math.PI * t) * k)
        const a = point(i / n),
          b = point((i + 1) / n)
        f.face([a, b, tip], [k * 0.32, 0.22, 1], i % 3 ? bright : k > 0 ? sea : coral, metal)
        if (d) rod(f.g, a, b, 0.071, brass, metal, 4)
      }
      rod(f.g, at(0.46 * k, 0.256, 0), tip, 0.069, brass, metal, 5)
    }
  } else if (variant === 1) {
    const vertex = (i: number, z: number): XYZ => {
      const a = (i * TAU) / 10,
        r = i % 2 ? 0.201 : 0.481
      return at(Math.sin(a) * r, 0.641 + Math.cos(a) * r * 0.738, z)
    }
    for (let j = 0; j < 10; j++) {
      const a = vertex(j, 0),
        b = vertex(j + 1, 0)
      for (const s of sides) f.face([a, b, at(0, 0.641, s * 0.303)], [0, 0.3, s], palette[j % 4], metal)
      if (d) rod(f.g, a, b, 0.065, bright, light, 4)
    }
    for (const k of sides)
      for (let j = 0; j < 4; j++) {
        const z = 0.11 * j * k
        f.face(
          [vertex(k * 4, 0), at(0.22 * k, 0.079, z), at(0.34 * k, 0.03, z + 0.073)],
          [0, 0.39, 1],
          j % 2 ? gold : pink,
          metal,
        )
      }
  } else {
    // Fan-shaped orchid petals with folded faces.
    for (let j = 0; j < 7; j++) {
      const a = (j * TAU) / 7,
        c = Math.cos(a),
        s = Math.sin(a)
      const petal = (r: number, b: number, y: number) => at(r * c - b * s, y, r * s + b * c)
      const tip = petal(0.446, 0, j === 3 ? 1 : 0.81 + 0.15 * Math.sin(j * 2.2))
      for (const k of sides) {
        f.face(
          [at(0, 0.49, 0), petal(0.348, k * 0.17, 0.65), tip, petal(0.28, 0, 0.69)],
          [c, 1, s],
          k > 0 ? 0xeb6cb3 : 0xa55fb4,
          metal,
        )
        if (d) rod(f.g, petal(0.348, k * 0.17, 0.65), tip, 0.043, pearl, metal, 4)
      }
    }
    f.oval(at(0, 0.81, 0), [0.54, 0.67, 0.54], gold, d === 2 ? 11 : 6, metal)
  }
}

function bar(f: Frame, p: Fixture, d: Detail) {
  const { w, h, d: depth } = p
  f.box(0, 0, 0, w - 0.43, h - 0.16, depth - 0.31, sea, metal)
  f.box(0, h - 0.16, 0, w, 0.16, depth, pearl, porcelain)
  sign(f.g, "FRESH FRUIT", 0, 0.24, -depth / 2 + 0.137, 5.41, 0.54, 0, sea, bright, "serif")
  if (!d) return
  for (let i = 0; i < 38; i++) {
    const x = w * ((i + 0.5) / 38 - 0.5)
    if (Math.abs(x) > 2.84) f.box(x, 0.06, -depth / 2 + 0.107, 0.091, h - 0.22, 0.13, timber, wood)
  }
  for (const s of sides) {
    f.box(s * 5.4, h, 0, 4.94, 0.17, 1.33, walnut, planks)
    for (let j = 0; j < (d === 2 ? 17 : 7); j++) {
      const x = s * (3.27 + (j % 7) * 0.68),
        z = Math.floor(j / 7) * 0.386 - 0.37
      f.oval([x, h + 0.37, z], [0.199, 0.231, 0.198], [coral, lime, gold][j % 3], d === 2 ? 7 : 4)
      if (d === 2) f.box(x, h + 0.54, z, 0.053, 0.11, 0.042, fern, foliage)
    }
    for (let j = 0; j < 4; j++) {
      const x = s * (0.93 + j * 0.317)
      f.g.tube([x, h, 0], [x, h + 0.346, 0], 0.09, 0.137, 0xd3f4ff, 6, glass, glass)
      circle(f, x, h + 0.312, 0, 0.125, 0.125, j % 2 ? pink : orange, plaster, 7)
    }
  }
}

function pergola(f: Frame, p: Fixture, d: Detail) {
  const { w, h, d: depth } = p
  f.box(0, 0.087, 0, w, 0.26, depth, 0xb78661, planks)
  f.box(0, -0.81, -depth / 2, 14.6, 1.43, 0.34, sea, metal)
  sign(f.g, "BAY LOUNGE", 0, -0.711, -depth / 2 - 0.186, 14.26, 1.23, 0, sea, bright, "serif")
  if (!d) return
  for (const k of sides) f.box(0, 0, k * (depth / 2 - 0.167), w, h, 0.31, walnut, planks)
  const count = d === 2 ? 34 : 15
  for (let i = 0; i < count; i++) {
    const x = w * ((i + 0.5) / count - 0.5)
    f.box(x, 0, 0, 0.151, h, depth - 0.41, timber, wood)
    if (i % 4 === 0)
      for (const s of sides) {
        rod(f.g, [x, 0, s * 4.06], [x, -0.67, s * 4.06], 0.031, walnut, metal, 4)
        f.oval([x, -0.79, s * 4.06], [0.244, 0.315, 0.244], i % 3 ? 0xffdeb5 : aqua, 6, light)
      }
  }
}

function scope(f: Frame, d: Detail) {
  f.box(0, 0, 0, 0.58, 0.071, 0.57, silver, metal)
  f.box(0, 0.071, 0, 0.117, 1.249, 0.108, ink, metal)
  f.box(0, 1.21, 0, 0.22, 0.168, 0.47, brass, metal)
  for (const k of sides) {
    const z = k * 0.141
    rod(f.g, [-0.29, 1.423, z], [0.263, 1.496, z], 0.116, navy, metal, d === 2 ? 8 : 5)
    if (d) {
      rod(f.g, [0.19, 1.49, z], [0.304, 1.51, z], 0.131, brass, metal, 6)
      cone(f, -0.295, 1.42, z, 0.094, ebony, plaster, 7)
      cone(f, 0.311, 1.51, z, 0.122, aqua, metal, 7)
    }
  }
}

function model(f: Frame, p: Fixture, d: Detail) {
  const { w, h, d: depth } = p
  switch (p.kind) {
    case "screen":
      return concertScreen(f, p, d)
    case "truss":
      return truss(f, p, d)
    case "chair":
      return chairs(f, p, d)
    case "lineArray":
    case "amp":
      return speaker(f, p, d)
    case "drums":
      return drums(f, d)
    case "keys":
      return keyboard(f, d)
    case "guitars":
      return guitars(f, d)
    case "microphone":
      circle(f, 0, 0.013, 0, 0.281, 0.281, ebony, metal, 8)
      rod(f.g, [0, 0.012, 0], [0, h - 0.087, 0], 0.032, silver, metal, 5)
      rod(f.g, [-0.22, h - 0.03, 0], [0.13, h - 0.17, 0], 0.042, ebony, metal, 6)
      f.oval([0.13, h - 0.17, 0], [0.097, 0.074, 0.071], silver, 6, metal)
      break
    case "sofa":
      return sofa(f, p, d)
    case "bed":
      return bed(f, p, d)
    case "palm":
      return palmTree(f, p, d)
    case "sail":
      return sail(f, p, d)
    case "sculpture":
      return sculpture(f, p, d)
    case "bar":
      return bar(f, p, d)
    case "pergola":
      return pergola(f, p, d)
    case "scope":
      return scope(f, d)
    case "stool":
      if (!d) {
        f.box(0, 0, 0, w, h, depth, sea, plaster)
        break
      }
      circle(f, 0, 0.018, 0, w * 0.48, w * 0.48, ink, metal, 9)
      rod(f.g, [0, 0, 0], [0, h - 0.087, 0], 0.09, silver, metal, 5)
      rod(f.g, [0, h - 0.18, 0], [0, h, 0], w * 0.48, sea, plaster, 9)
      circle(f, 0, h, 0, w * 0.482, w * 0.482, pearl, plaster, 9)
      break
    case "table":
      f.box(0, h - 0.127, 0, w, 0.127, depth, timber, planks)
      for (const s of sides)
        f.box(
          w > depth ? s * w * 0.33 : 0,
          0,
          w > depth ? 0 : s * depth * 0.33,
          w > depth ? 0.17 : w * 0.81,
          h - 0.116,
          w > depth ? depth * 0.81 : 0.17,
          walnut,
          planks,
        )
      if (d) {
        f.g.tube([0, h, 0], [0, h + 0.27, 0], 0.136, 0.18, pearl, 6, porcelain, porcelain)
        f.oval([0, h + 0.36, 0], [0.218, 0.219, 0.219], fern, 5, foliage)
      }
      break
    case "post":
      f.box(0, 0, 0, w, h, depth, timber, wood)
      if (d) f.box(0, 0.19, 0, w + 0.031, 0.24, depth + 0.031, brass, metal)
      break
    case "pedestal":
      f.box(0, 0, 0, w, h - 0.16, depth, pearl, terrazzo)
      f.box(0, h - 0.16, 0, w, 0.16, depth, sea, metal)
      if (d) {
        f.box(0, h - 0.228, 0, w + 0.043, 0.054, depth + 0.043, gold, light)
        sign(f.g, "SKY", 0, 0.17, -depth / 2 - 0.019, 2.46, 0.53, 0, pearl, navy, "serif")
      }
      break
    case "step":
    case "deck":
      f.box(0, 0, 0, w, h, depth, timber, planks)
      f.box(0, h - 0.071, depth / 2, w, 0.044, 0.056, 0xffe5a0, light)
      if (p.kind === "deck") {
        sign(f.g, "SUNSET DECK", 12, 0.76, depth / 2 + 0.041, 9.5, 1.36, Math.PI, walnut, bright, "serif")
        if (d)
          for (let i = -7; i <= 7; i++) f.box(i * 2.33, 0.14, depth / 2, 0.125, h - 0.32, 0.061, walnut, wood)
      }
      break
    case "rail": {
      const along = w > depth
      const n = Math.ceil(Math.max(w, depth) / 2.26)
      f.box(0, h - 0.12, 0, w, 0.12, depth, timber, wood)
      f.box(0, 0, 0, w, 0.13, depth, ink, metal)
      if (d) {
        const x = along ? w / 2 : 0,
          z = along ? 0 : depth / 2
        f.face(
          [
            [-x, 0.13, -z],
            [x, 0.13, z],
            [x, h - 0.12, z],
            [-x, h - 0.12, -z],
          ],
          [along ? 0 : 1, 0, along ? 1 : 0],
          0x69c6db,
          glass,
        )
        for (let i = 0; i <= n; i++) {
          const t = (i * 2) / n - 1
          f.box(x * t, 0.12, z * t, 0.081, h - 0.19, 0.081, silver, metal)
        }
      }
      break
    }
  }
}

export function drawFixture(g: Geometry, p: Fixture, d: Detail) {
  const piece = new Geometry()
  model(new Frame(piece), p, d)
  g.append(piece, p.u, p.y, p.v, p.angle)
}

function grounds(f: Frame, e: Venue, d: Detail) {
  const { u, v } = e
  if (e.zone === "inside") {
    if (e.fixtures[0].kind === "screen") lamps(f, d)
    if (e.fixtures[0].kind === "chair") {
      for (const s of sides) {
        rectangle(f, u, levelY(1) + 0.018, 12 * s, 8.96, 17.68, 0x562647)
        rectangle(f, u, levelY(1) + 0.026, 3.37 * s, 8.96, 0.131, 0xf7b35a, light)
      }
    }
    return
  }
  if (e.fixtures.some((p) => p.kind === "deck")) {
    rectangle(f, u, Y + 0.025, v, 39.61, 36.4, 0xad8658, planks)
    return
  }
  if (e.fixtures.some((p) => p.kind === "bar")) {
    rectangle(f, u, Y + 0.021, v, 41, 44, timber, planks)
    for (const k of sides) rectangle(f, u + 19.81 * k, Y + 0.035, v, 1.32, 43.86, fern, turf)
    return
  }
  const seats = e.fixtures.some((p) => p.kind === "sail")
  if (seats) {
    rectangle(f, u, Y + 0.022, v, 35.12, 21.98, timber, planks)
    rectangle(f, u, Y + 0.031, v, 22.44, 16.23, 0x85bfc0, terrazzo)
    if (d) for (let i = -7; i <= 7; i++) rectangle(f, u, Y + 0.042, v + i, 20.81, 0.061, bright)
    return
  }
  const court = e.fixtures.some((p) => p.kind === "pedestal")
  const wide = e.radius > 30
  const rx = wide ? 23 : 14.6,
    rz = wide ? 18.56 : 20.03
  circle(f, u, Y + 0.023, v, rx, rz, 0x62a95b, turf, d ? 42 : 18)
  if (court) {
    for (let i = 0; i < 4; i++) {
      const r = 8.07 - i * 0.48
      circle(f, u, Y + 0.034 + i * 0.006, v, r, r, [sea, bright, gold, pearl][i], terrazzo, d ? 39 : 16)
    }
    if (d)
      for (let j = 0; j < 16; j++) {
        const a = (j * TAU) / 16
        circle(
          f,
          u + 5.77 * Math.cos(a),
          Y + 0.066,
          v + 5.77 * Math.sin(a),
          0.29,
          0.29,
          j % 2 ? sea : coral,
          terrazzo,
          6,
        )
      }
  } else if (d) {
    for (const k of sides)
      for (let i = 0; i < 14; i++) {
        rectangle(
          f,
          u + 5.6 * k,
          Y + 0.045,
          v + (i - 6.5) * 1.82,
          2.14,
          1.53,
          i % 2 ? pearl : 0xe0ccae,
          terrazzo,
        )
      }
  }
}

export const entertainmentExhibits: Exhibit[] = venues.map((e) => ({
  name: e.name,
  u: e.u,
  v: e.v,
  y: e.y,
  radius: e.radius,
  zone: e.zone,
  draw(g, d) {
    grounds(new Frame(g), e, d)
    for (const item of e.fixtures) drawFixture(g, item, d)
  },
}))
