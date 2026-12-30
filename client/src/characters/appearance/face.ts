import type { Material } from "@babylonjs/core/Materials/material.js"
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Geometry as VertexBuffers } from "@babylonjs/core/Meshes/geometry.js"
import { Geometry, reuseMesh, type XYZ } from "../../rendering/geometry.js"
import { mix } from "../../animation/motion.js"
import type { Character } from "../../../../shared/characters.js"
import { glasses } from "./eyewear.js"
import { camieFace } from "./camie-face.js"
import { quinchFace } from "./quinch-face.js"
import { denielFace } from "./deniel-face.js"

export const skin = 0xefaf86
const ink = 0x21181d
const black = 0x12151e
const cheek = 0xdf916e
const skull: [number, number, number, number, number][] = [
  [-0.138, 0.009, 0.017, 0, 0.061],
  [-0.132, 0.034, 0.037, 0, 0.052],
  [-0.111, 0.064, 0.069, 0, 0.025],
  [-0.087, 0.086, 0.087, 0, 0.011],
  [-0.058, 0.097, 0.099, 0, 0.005],
  [-0.032, 0.105, 0.106, 0, 0.001],
  [0.001, 0.106, 0.106, 0, 0],
  [0.035, 0.108, 0.111, 0, 0],
  [0.082, 0.102, 0.106, 0, -0.005],
  [0.116, 0.073, 0.081, 0, -0.007],
  [0.142, 0, 0, 0, -0.012],
]

// Follow the curve of the cheek so features hold their shape in profile.
function front(x: number, y: number) {
  const i = skull.findIndex((row) => row[0] >= y)
  const [lo, rx, rz, , cz] = skull[i - 1]
  const [hi, a, b, , z] = skull[i]
  const t = (y - lo) / (hi - lo)
  return mix(cz, z, t) + mix(rz, b, t) * Math.sqrt(Math.max(0, 1 - (x / mix(rx, a, t)) ** 2))
}

function line(g: Geometry, points: [number, number, number][], color: number, offset: number) {
  for (let i = 0; i < points.length; i++) {
    const [x, y, r] = points[i]
    const k = g.point(x, y - r, front(x, y - r) + offset, color, x * 6, -0.2, 1)
    g.point(x, y + r, front(x, y + r) + offset, color, x * 6, 0.2, 1)
    if (i) g.quad(k - 2, k - 1, k + 1, k)
  }
}

function eyes(g: Geometry, side: number) {
  const sx = (x: number) => side * x
  // Flatten the upper lid and taper both corners of the eye.
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    const x = sx(0.016 + t * 0.058)
    const fullness = Math.pow(Math.sin(t * Math.PI), 0.8)
    const center = -0.005 + 0.008 * t
    const upper = center + 0.012 * fullness
    const lower = center - 0.011 * fullness
    const k = g.point(x, lower, front(x, lower) + 0.002, 0xfff4f0, x * 6, 0, 1)
    g.point(x, upper - 0.005 * fullness, front(x, upper) + 0.002, 0xfffbf7, x * 6, 0, 1)
    g.point(x, upper, front(x, upper) + 0.002, 0xab8b82, x * 6, 0, 1)
    if (i) {
      g.quad(k - 3, k - 2, k + 1, k)
      g.quad(k - 2, k - 1, k + 2, k + 1)
    }
  }
  // Clip the iris to the lids, with a warm reflected crescent below the pupil.
  for (const [r, h, color, dy] of [
    [0.0143, 0.012, 0x301d28, -0.0004],
    [0.0122, 0.0106, 0xb9763c, -0.001],
    [0.009, 0.0048, 0xecac5a, -0.006],
    [0.0062, 0.0095, 0x211725, 0.001],
  ]) {
    for (let i = 0; i <= 16; i++) {
      const t = i / 8 - 1
      const x = sx(0.044 + t * r)
      const z = front(x, 0) + 0.0068 - r * 0.2
      const extent = Math.sqrt(Math.max(0, 1 - t * t)) * h
      const k = g.point(x, dy - extent, z, color, x * 6, 0, 1)
      g.point(x, dy + extent, z, color === 0xb9763c ? 0x542f31 : color, x * 6, 0, 1)
      if (i) g.quad(k - 2, k - 1, k + 1, k)
    }
  }
  const light = sx(0.044) - 0.005
  g.oval([light, 0.005, front(light, 0) + 0.007], [0.0037, 0.0037, 0.001], 0xfffbe9, 8)
  line(
    g,
    [
      [sx(0.013), -0.005, 0.0006],
      [sx(0.026), 0.005, 0.0019],
      [sx(0.045), 0.011, 0.0033],
      [sx(0.064), 0.011, 0.0036],
      [sx(0.079), 0.006, 0.001],
    ],
    ink,
    0.006,
  )
  line(
    g,
    [
      [sx(0.026), -0.012, 0.0001],
      [sx(0.048), -0.012, 0.0009],
      [sx(0.063), -0.007, 0.0009],
      [sx(0.074), 0.002, 0.0014],
    ],
    0x854e40,
    0.0035,
  )
}

// A lock has a soft ridge and a pointed end. Its width follows a tangent
// around the skull rather than facing the camera.
function lock(g: Geometry, a: XYZ, b: XYZ, c: XYZ, width: number, angle: number, color: number) {
  const sin = Math.sin(angle),
    cos = Math.cos(angle)
  for (let j = 0; j <= 8; j++) {
    const t = j / 8,
      u = 1 - t
    const x = a[0] * u * u + 2 * b[0] * u * t + c[0] * t * t
    const y = a[1] * u * u + 2 * b[1] * u * t + c[1] * t * t
    const z = a[2] * u * u + 2 * b[2] * u * t + c[2] * t * t
    const r = width * (0.8 + 0.24 * Math.sin(Math.PI * t)) * (1 - t ** 2.7)
    for (let i = 0; i < 6; i++) {
      const k = (i * Math.PI) / 3 + 0.36
      const lateral = Math.sin(k),
        depth = Math.cos(k)
      const dx = lateral * cos + depth * sin,
        dz = depth * cos - lateral * sin
      const first = g.point(
        x + r * (lateral * cos + 0.49 * depth * sin),
        y + r * depth * 0.19,
        z + r * (depth * 0.49 * cos - lateral * sin),
        i === 0 && j === 3 ? 0x333946 : depth > 0 ? color : black,
        dx,
        t < 0.4 ? 0.48 : -0.09,
        dz,
      )
      if (j && i) g.quad(first - 7, first - 6, first, first - 1)
      if (j && i === 5) g.quad(first - 6, first - 11, first - 5, first)
    }
  }
}

function hair(g: Geometry) {
  g.oval([0.001, 0.05, -0.033], [0.122, 0.116, 0.124], black, 24)
  g.oval([0, 0.005, -0.063], [0.105, 0.093, 0.069], 0x10131a, 18)
  // Slightly off-centre part, swept out above the brows, loose at the nape.
  const shades = [0x191d28, 0x202532, 0x131722, 0x242938]
  for (let i = 0; i < 22; i++) {
    const a = 1.13 + 4.02 * (i / 21),
      x = Math.sin(a),
      z = Math.cos(a)
    const w = 0.027 + 0.007 * Math.cos(5 * i)
    const bottom = -0.045 + 0.011 * Math.sin(i * 1.87) + 0.039 * z
    const dx = 0.021 * Math.sin(i * 0.8)
    lock(
      g,
      [0.081 * x, 0.104, 0.069 * z - 0.014],
      [x * 0.151, 0.014, 0.192 * z - 0.02],
      [x * 0.102 + dx, bottom, 0.106 * z - 0.002],
      w,
      a,
      shades[i % 3],
    )
    lock(
      g,
      [0.06 * x, 0.112, 0.053 * z - 0.023],
      [0.154 * x, 0.063, 0.18 * z - 0.024],
      [0.119 * x + 0.023 * Math.cos(a), bottom * 0.63 + 0.016 * Math.cos(i * 2.7), 0.122 * z - 0.024],
      w * 1.32,
      a,
      shades[(i + 1) % 4],
    )
    lock(
      g,
      [0.01 + 0.022 * x, 0.164, 0.025 * z - 0.024],
      [0.137 * x, 0.128 + 0.023 * Math.cos(i * 2.7), 0.179 * z - 0.025],
      [0.12 * x + 0.027 * Math.cos(a), 0.015 + 0.041 * Math.cos(i * 2.7), 0.14 * z - 0.027],
      0.034,
      a,
      shades[(i + 1) % 4],
    )
  }
  for (let i = 0; i < 9; i++) {
    const x = i / 8 - 0.5
    lock(
      g,
      [0.019, 0.167, -0.033],
      [0.222 * x, 0.195 - 0.133 * x * x, 0.065],
      [0.237 * x, 0.047 + 0.026 * Math.sin(i * 2.4), 0.126 - x * x * 0.27],
      0.033,
      1.5 * x,
      shades[i % 3],
    )
  }
  lock(g, [0.045, 0.114, -0.002], [-0.018, 0.189, 0.003], [-0.092, 0.086, 0.093], 0.038, -0.54, 0x1a1d28)
  lock(g, [-0.002, 0.143, 0.034], [-0.076, 0.14, 0.159], [-0.048, 0.013, 0.106], 0.016, -0.57, 0x191d27)
  lock(g, [0.025, 0.148, 0.052], [0.088, 0.136, 0.14], [0.081, -0.022, 0.091], 0.022, 0.52, 0x181b29)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = 0.108 + i * 0.005
      lock(
        g,
        [s * 0.058, 0.118, 0.04 - i * 0.018],
        [s * 0.141, 0.082, 0.087 - i * 0.013],
        [s * x, -0.027 + i * 0.005, 0.068 - i * 0.009],
        0.023,
        1.24 * s,
        shades[i],
      )
    }
  }
  for (const [x0, x1, x2, y, z, w, i] of [
    [-0.03, -0.126, -0.106, -0.044, 0.069, 0.031, 0],
    [-0.015, -0.115, -0.093, -0.022, 0.094, 0.031, 2],
    [0.012, -0.108, -0.081, -0.011, 0.096, 0.031, 1],
    [0.022, -0.071, -0.071, 0.017, 0.117, 0.028, 0],
    [0.012, -0.035, -0.042, 0.044, 0.125, 0.023, 3],
    [0.041, 0.126, 0.107, -0.04, 0.068, 0.031, 0],
    [0.025, 0.126, 0.086, -0.006, 0.094, 0.032, 1],
    [0.019, 0.093, 0.07, 0.014, 0.109, 0.027, 2],
    [0.022, 0.067, 0.051, 0.037, 0.12, 0.021, 0],
    [0.025, 0.044, 0.02, 0.015, 0.119, 0.017, 1],
    [0.016, 0.011, -0.016, 0.025, 0.119, 0.015, 0],
    [0.001, -0.038, -0.031, 0.002, 0.112, 0.01, 2],
  ]) {
    lock(g, [x0, 0.134, 0.047], [x1, 0.123, 0.169 - Math.abs(x1) * 0.24], [x2, y, z], w, x2 * 6, shades[i])
  }
}

function shabuFace(g: Geometry, lids: Geometry) {
  const tone = skin
  g.loft(skull, tone, 36)
  for (const s of [-1, 1]) {
    g.oval([s * 0.104, -0.035, -0.008], [0.019, 0.035, 0.022], tone, 10)
    g.oval([s * 0.115, -0.034, 0.001], [0.01, 0.022, 0.012], cheek, 9)
    eyes(lids, s)
    line(
      g,
      [
        [s * 0.016, 0.025, 0.0007],
        [s * 0.041, 0.029, 0.001],
        [s * 0.066, 0.026, 0.0008],
      ],
      0xcf805d,
      0.003,
    )
    line(
      g,
      [
        [s * 0.012, 0.029, 0.002],
        [s * 0.026, 0.033, 0.0047],
        [s * 0.059, 0.043, 0.005],
        [s * 0.085, 0.035, 0.0006],
      ],
      ink,
      0.0036,
    )
    g.oval([s * 0.113, -0.057, 0.002], [0.008, 0.008, 0.008], 0xd6dbe3, 8)
    // Nose bridge, side plane and nostril.
    const tip = g.point(0, -0.049, 0.126, 0xf9b98a, 0, 0.2, 1)
    g.point(0, 0.011, 0.106, tone, 0, 0.12, 1)
    g.point(s * 0.014, -0.055, 0.105, tone, s * 0.76, -0.08, 0.82)
    g.point(0, -0.061, 0.106, 0xbd7358, 0, -0.78, 0.56)
    g.quad(tip, tip + 1, tip + 2, tip + 3)
    line(
      g,
      [
        [s * 0.005, -0.057, 0.0003],
        [s * 0.012, -0.055, 0.001],
      ],
      0x995641,
      0.006,
    )
  }
  line(
    g,
    [
      [-0.029, -0.086, 0.0006],
      [-0.017, -0.084, 0.0017],
      [0, -0.0845, 0.0016],
      [0.018, -0.084, 0.0016],
      [0.029, -0.085, 0.0004],
    ],
    0x773f39,
    0.0026,
  )
  line(
    g,
    [
      [-0.014, -0.093, 0.0001],
      [0, -0.095, 0.0017],
      [0.014, -0.093, 0.0001],
    ],
    0xc57757,
    0.0017,
  )
  hair(g)
}

const faces = new WeakMap<Material, Map<Character, { face: VertexBuffers; gaze: VertexBuffers }>>()

function portrait(material: Material, parent: TransformNode, character: Character) {
  let portraits = faces.get(material)
  if (!portraits) faces.set(material, portraits = new Map())
  const cached = portraits.get(character)
  if (cached && !cached.face.isDisposed()) {
    const face = reuseMesh("traveler", material, cached.face, parent)
    return { face, gaze: reuseMesh("almond eyes", material, cached.gaze, face) }
  }
  const camie = character === "Camie"
  const g = new Geometry()
  const lids = new Geometry()
  if (character === "Quinch") quinchFace(g, lids)
  else if (character === "Deniel") denielFace(g, lids)
  else {
    if (camie) camieFace(g, lids)
    else shabuFace(g, lids)
    glasses(g, camie)
  }
  const face = g.mesh("traveler", material, parent)
  const gaze = lids.mesh("almond eyes", material, face)
  portraits.set(character, { face: face.geometry!, gaze: gaze.geometry! })
  return { face, gaze }
}

export function head(material: Material, parent: TransformNode, character: Character) {
  const { face, gaze } = portrait(material, parent, character)
  face.scaling.setAll(character === "Camie" ? 1.02 : character === "Shabu" ? 1.035 : 1)
  if (character === "Quinch") face.position.set(0, -0.017, 0.047)
  return { face, gaze }
}
