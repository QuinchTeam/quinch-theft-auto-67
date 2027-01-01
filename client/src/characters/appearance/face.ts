import type { Material } from "@babylonjs/core/Materials/material.js"
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Geometry as VertexBuffers } from "@babylonjs/core/Meshes/geometry.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import type { Knot } from "./strand.js"
import { Geometry, reuseMesh, type XYZ } from "../../rendering/geometry.js"
import { inkPart } from "../../rendering/character-ink.js"
import { mix } from "../../animation/motion.js"
import type { Character } from "../../../../shared/characters.js"
import { glasses } from "./eyewear.js"
import { camieFace } from "./camie-face.js"
import { quinchFace } from "./quinch-face.js"
import { denielFace } from "./deniel-face.js"

export const skin = 0xffbf8e
const ink = 0x21181d
const black = 0x0d0c1a
const cheek = 0xdf916e
const skull: [number, number, number, number, number][] = [
  [-0.138, 0.006, 0.017, 0, 0.061],
  [-0.132, 0.023, 0.037, 0, 0.052],
  [-0.111, 0.055, 0.069, 0, 0.025],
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

function spike(g: Geometry, angle: number, path: Knot[]) {
  const outward = new Vector3(Math.sin(angle), 0.22, Math.cos(angle))
  const centers = path.map(([x, y, z]) => new Vector3(x, y, z))
  const cross = [[-1, 0], [-0.82, 0.27], [-0.24, 0.54], [0.64, 0.4], [1, 0], [0, -0.54]]
  const sections = centers.map((center, i) => {
    const tangent = centers[Math.min(i + 1, path.length - 1)].subtract(centers[Math.max(0, i - 1)])
    const across = Vector3.Cross(outward, tangent).normalize()
    const normal = Vector3.Cross(tangent, across).normalize()
    const radius = path[i][3]
    return cross.map(([u, v]) => center.add(across.scale(radius * u)).addInPlace(normal.scale(radius * v)))
  })
  const palette = [black, 0x29273f, 0x1c1b30, black, 0x141223, black]
  for (let i = 1; i < path.length; i++) {
    const previous = sections[i - 1]
    const current = sections[i]
    for (let j = 0; j < cross.length; j++) {
      const next = (j + 1) % cross.length
      const glint = i === 2 && path.length > 3
      const tone = glint && j === 1 ? 0x645d7a : glint && j === 2 ? 0x38374d : palette[j]
      const n = Vector3.Cross(current[j].subtract(previous[j]), previous[next].subtract(previous[j])).normalize()
      const start = g.positions.length / 3
      for (const p of [previous[j], previous[next], current[next], current[j]])
        g.point(p.x, p.y, p.z, tone, n.x, n.y, n.z)
      g.quad(start, start + 1, start + 2, start + 3)
    }
  }
}

function hair(g: Geometry) {
  g.oval([0.001, 0.05, -0.033], [0.122, 0.116, 0.124], black, 24)
  g.oval([0, 0.005, -0.063], [0.105, 0.093, 0.069], 0x10131a, 18)
  // Slightly off-centre part, swept out above the brows, loose at the nape.
  const shades = [0x161526, 0x28243b, 0x111222, 0x353149]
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
      [0.137 * x + 0.033 * Math.cos(a), 0.015 + 0.041 * Math.cos(i * 2.7), 0.155 * z - 0.027],
      0.034,
      a,
      shades[(i + 1) % 4],
    )
  }
  // Break up the outline above the part and at the temples. Each clump
  // has an ink edge, a broad plane and a short band of reflected skylight.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = 0.032 - i * 0.037
      spike(g, s * (1.13 + i * 0.33), [
        [s * 0.043, 0.149, z * 0.54, 0.019],
        [s * 0.104, 0.128, z, 0.035],
        [s * 0.128, 0.089 - i * 0.008, z, 0.028],
        [s * (0.146 + i % 2 * 0.016), 0.057 - i * 0.009, z - 0.008, 0],
      ])
    }
    spike(g, s * 1.04, [
      [s * 0.047, 0.137, 0.028, 0.024], [s * 0.1, 0.109, 0.069, 0.034],
      [s * 0.119, 0.064, 0.066, 0.03], [s * 0.123, 0.021, 0.065, 0.018],
      [s * 0.107, -0.029, 0.059, 0],
    ])
  }
  spike(g, -0.6, [
    [-0.012, 0.147, -0.025, 0.021], [-0.048, 0.178, -0.032, 0.022],
    [-0.079, 0.174, -0.016, 0.016], [-0.112, 0.15, -0.01, 0],
  ])
  spike(g, 0.3, [
    [-0.037, 0.145, -0.007, 0.029], [-0.022, 0.184, 0.001, 0.026],
    [0.001, 0.2, 0.009, 0.021], [0.071, 0.217, 0.008, 0],
  ])
  spike(g, 0.5, [
    [-0.018, 0.153, 0.019, 0.02], [0.021, 0.183, 0.035, 0.025],
    [0.066, 0.165, 0.051, 0.022], [0.117, 0.18, 0.035, 0],
  ])
  // Taper the fringe into separate wedges, deliberately leaving a gap
  // above one lens. Their ridges sit in front of the round cap in profile.
  spike(g, 0.76, [
    [-0.014, 0.151, 0.022, 0.018], [0.05, 0.156, 0.065, 0.036],
    [0.113, 0.118, 0.073, 0.03], [0.166, 0.117, 0.044, 0],
  ])
  spike(g, -0.64, [
    [-0.01, 0.16, 0.041, 0.019], [-0.065, 0.15, 0.075, 0.033],
    [-0.104, 0.102, 0.088, 0.03], [-0.124, 0.062, 0.066, 0.018], [-0.137, 0.027, 0.052, 0],
  ])
  spike(g, -0.38, [
    [-0.024, 0.158, 0.034, 0.017], [-0.069, 0.133, 0.083, 0.034],
    [-0.085, 0.096, 0.103, 0.034], [-0.091, 0.058, 0.101, 0.021], [-0.082, 0.008, 0.096, 0],
  ])
  spike(g, 0.56, [
    [-0.013, 0.148, 0.043, 0.026], [0.061, 0.139, 0.094, 0.034],
    [0.095, 0.095, 0.11, 0.031], [0.121, 0.058, 0.092, 0.02], [0.139, 0.032, 0.075, 0],
  ])
  spike(g, 0.36, [
    [-0.03, 0.151, 0.052, 0.017], [0.021, 0.135, 0.095, 0.034],
    [0.063, 0.101, 0.126, 0.032], [0.089, 0.061, 0.116, 0.016], [0.094, 0.014, 0.104, 0],
  ])
  spike(g, -0.18, [
    [-0.021, 0.163, 0.055, 0.012], [-0.042, 0.137, 0.103, 0.025],
    [-0.053, 0.101, 0.126, 0.026], [-0.055, 0.072, 0.126, 0.016], [-0.036, 0.028, 0.126, 0],
  ])
  spike(g, 0.04, [
    [-0.032, 0.158, 0.062, 0.009], [-0.024, 0.13, 0.115, 0.023],
    [-0.016, 0.097, 0.14, 0.024], [0.004, 0.054, 0.137, 0.012], [0.022, 0.016, 0.124, 0],
  ])
  spike(g, 0.1, [
    [-0.026, 0.157, 0.052, 0.01], [0.009, 0.142, 0.106, 0.024],
    [0.035, 0.111, 0.134, 0.025], [0.05, 0.075, 0.132, 0.016], [0.05, 0.037, 0.118, 0],
  ])
}

function shabuFace(g: Geometry, lids: Geometry) {
  const tone = skin
  g.loft(skull, tone, 48)
  // Keep a single bright cheek plane from the temple to the jaw.
  for (let i = 0; i < g.normals.length; i += 3) {
    const front = Math.max(0, g.normals[i + 2])
    g.normals[i] *= 1 - 0.53 * front
    g.normals[i + 1] = 0.32 * front - Math.max(0, -0.103 - g.positions[i + 1]) * 16
  }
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
      [-0.017, -0.084, 0.0037],
      [0, -0.0845, 0.0038],
      [0.018, -0.084, 0.0035],
      [0.029, -0.085, 0.0004],
    ],
    0x5c2c35,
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

export function headScale(character: Character) {
  return character === "Camie" ? 1.15 : character === "Shabu" ? 1.075 : 1
}

export function head(material: Material, parent: TransformNode, character: Character) {
  const { face, gaze } = portrait(material, parent, character)
  inkPart(face, true)
  inkPart(gaze, true)
  face.scaling.setAll(headScale(character))
  if (character === "Quinch") face.position.set(0, -0.017, 0.047)
  return { face, gaze }
}
