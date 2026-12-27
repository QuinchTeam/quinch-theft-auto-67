import type { Material } from "@babylonjs/core/Materials/material.js"
import { ARCH, BEACON, MILL, archPiers } from "../../../../../shared/geography.js"
import { Frame, glass, light, masonry, tile, wood } from "../../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import { shrub } from "../../vegetation/foliage.js"

const cream = 0xffe7b5,
  ochre = 0xf8b843,
  dark = 0x493127,
  oak = 0x835237

function towerDoor(f: Frame, trim: number) {
  f.box(0, -0.18, 0.1, 2.36, 3.24, 0.75, 0xa69076, masonry)
  f.panel(0, 0.12, -0.301, 1.8, 2.68, dark)
  f.panel(0, 0.14, -0.337, 1.51, 2.51, trim, wood)
  f.box(0, -0.16, -0.47, 2.52, 0.33, 0.79, 0xcbb190, masonry)
  f.box(0, 2.98, 0.02, 2.74, 0.22, 1.12, dark)
  for (const x of [-0.47, -0.16, 0.16, 0.47]) f.panel(x, 0.19, -0.36, 0.028, 2.42, dark)
  for (const y of [0.48, 2.34]) f.panel(0, y, -0.378, 1.55, 0.124, dark)
  f.oval([0.53, 1.26, -0.433], [0.108, 0.109, 0.112], ochre, 7)
}

function balcony(g: Geometry, r: number, y: number) {
  g.loft(
    [
      [y - 0.74, r - 0.95, r - 0.95],
      [y - 0.25, r, r],
      [y, r, r],
      [y, 0, 0],
    ],
    dark,
    24,
    wood,
  )
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24,
      b = ((i + 1) * TAU) / 24
    const x = (r - 0.11) * Math.sin(a),
      z = (r - 0.11) * Math.cos(a)
    g.tube([x, y, z], [x, y + 1.11, z], 0.071, 0.066, dark, 5)
    for (const h of [y + 0.31, y + 1.08])
      g.tube([x, h, z], [(r - 0.11) * Math.sin(b), h, (r - 0.11) * Math.cos(b)], 0.072, 0.072, oak, 5)
  }
}

function towerWindows(g: Geometry, level: number, r: number, count: number) {
  for (let i = 0; i < count; i++) {
    const f = new Frame(g, (4 * i) / count, r)
    f.box(0, level, 0.06, 1.04, 1.58, 0.43, dark)
    f.panel(0, level + 0.115, -0.179, 0.845, 1.35, 0x477089, glass)
    f.panel(0, level + 0.115, -0.199, 0.085, 1.35, cream)
    f.panel(0, level + 0.87, -0.204, 0.84, 0.091, cream)
    f.box(0, level - 0.11, -0.07, 1.32, 0.169, 0.48, 0xaa8775, masonry)
  }
}

function windmill(material: Material) {
  const g = new Geometry(),
    r = MILL.radius
  g.loft(
    [
      [-0.52, r + 0.18, r + 0.18],
      [1.65, r, r],
      [6.1, 4.21, 4.21],
    ],
    0xb09778,
    20,
    masonry,
  )
  g.loft(
    [
      [6.1, 4.21, 4.21],
      [12, 3.41, 3.41],
    ],
    cream,
    20,
  )
  g.loft(
    [
      [11.8, 3.55, 3.55],
      [12.18, 4.45, 4.45],
    ],
    dark,
    20,
    wood,
  )
  g.loft(
    [
      [12.16, 4.5, 4.5],
      [13.3, 2.57, 2.57],
      [15.8, 0.08, 0.08],
    ],
    0xb4482b,
    20,
    tile,
  )
  g.oval([0, 15.82, 0], [0.23, 0.29, 0.23], ochre, 8, light)
  towerDoor(new Frame(g, 2, r), 0x23625d)
  towerWindows(g, 3.74, 4.53, 8)
  balcony(g, 5.1, 6.34)
  towerWindows(g, 7.54, 3.94, 8)
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16,
      s = Math.sin(a),
      c = Math.cos(a)
    g.tube([s * 4.21, 6.24, c * 4.21], [s * 3.42, 11.94, c * 3.42], 0.107, 0.123, oak, 6, wood)
    g.tube([s * 4.4, 4.9, c * 4.4], [s * 5.02, 6.18, c * 5.02], 0.105, 0.087, dark, 6, wood)
  }
  g.tube([0, 11.28, 2], [0, 11.28, 5.66], 0.59, 0.34, dark, 12)
  const body = g.mesh("west field mill", material)
  body.position.set(MILL.x, MILL.height, MILL.z)
  body.freezeWorldMatrix()

  // Build four rigid sail frames around one axle. The lowest spar clears the path.
  const sails = new Geometry()
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4,
      c = Math.cos(a),
      s = Math.sin(a)
    const p = (x: number, y: number, z = 0): XYZ => [x * c - y * s, x * s + y * c, z]
    sails.tube(p(0, 0), p(0, 9.04), 0.23, 0.109, oak, 7, wood)
    sails.tube(p(-1.54, 2.16), p(-1.54, 8.84), 0.061, 0.063, dark, 5)
    sails.tube(p(0.54, 2.16), p(0.54, 8.84), 0.047, 0.047, dark, 5)
    for (let j = 0; j <= 10; j++) {
      const d = 2.16 + j * 0.668
      sails.tube(p(-1.65, d), p(0.62, d), 0.058, 0.057, dark, 5)
      if (j === 10) break
      const k = sails.point(...p(-1.49, d, 0.04), cream, 0, 0.3, 1)
      sails.point(...p(0, d, 0.04), cream, 0, 0.3, 1)
      sails.point(...p(0, d + 0.633, 0.04), cream, 0, 0.3, 1)
      sails.point(...p(-1.49, d + 0.633, 0.04), j % 4 === 1 ? 0xf3b852 : cream, 0, 0.3, 1)
      sails.quad(k, k + 1, k + 2, k + 3)
    }
  }
  sails.oval([0, 0, 0], [0.652, 0.652, 0.42], 0x664331, 12)
  sails.oval([0, 0, 0.329], [0.303, 0.303, 0.179], ochre, 9)
  const blades = sails.mesh("windmill sails", material)
  blades.position.set(MILL.x, MILL.height + 11.28, MILL.z + 5.54)
  return blades
}

function lighthouse(material: Material) {
  const g = new Geometry(),
    r = BEACON.radius
  g.loft(
    [
      [-1, r, r],
      [1.12, r, r],
      [3.9, 4.73, 4.73],
    ],
    0x9e8c79,
    24,
    masonry,
  )
  for (let i = 0; i < 5; i++) {
    const y = 3.9 + 3.7 * i,
      radius = 4.73 - i * 0.343
    g.loft(
      [
        [y, radius, radius],
        [y + 3.7, radius - 0.343, radius - 0.343],
      ],
      i % 2 ? 0xb63b30 : 0xf4e3c4,
      24,
    )
    if (!(i % 2)) towerWindows(g, y + 0.94, radius - 0.065, 4)
  }
  towerDoor(new Frame(g, 1, r), 0x275872)
  g.loft(
    [
      [22.4, 3.02, 3.02],
      [23.2, 3.24, 3.24],
    ],
    0x675349,
    24,
    masonry,
  )
  balcony(g, 4.11, 23.68)
  g.loft(
    [
      [23.68, 2.48, 2.48],
      [24.56, 2.48, 2.48],
    ],
    0x27424c,
    16,
    wood,
  )
  g.loft(
    [
      [24.56, 2.27, 2.27],
      [27.87, 2.27, 2.27],
    ],
    0xffda72,
    16,
    light,
  )
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12,
      x = 2.33 * Math.sin(a),
      z = 2.33 * Math.cos(a)
    g.tube([x, 24.51, z], [x, 27.92, z], 0.102, 0.102, 0x293b44, 6)
  }
  for (const h of [24.56, 26.2, 27.85])
    g.loft(
      [
        [h - 0.082, 2.43, 2.43],
        [h + 0.098, 2.43, 2.43],
      ],
      0x29454a,
      24,
    )
  g.loft(
    [
      [27.83, 2.48, 2.48],
      [28.1, 2.98, 2.98],
      [29.77, 1.23, 1.23],
      [31.4, 0.064, 0.064],
    ],
    0x275862,
    16,
    tile,
  )
  g.oval([0, 31.57, 0], [0.36, 0.48, 0.36], ochre, 9, light)
  const mesh = g.mesh("western lighthouse", material)
  mesh.position.set(BEACON.x, BEACON.height, BEACON.z)
  mesh.freezeWorldMatrix()
}

function seaArch(stone: Material, material: Material) {
  const g = new Geometry()
  const f = new Frame(new Geometry())
  for (const pier of archPiers) {
    const x = pier.x - ARCH.x,
      side = Math.sign(x)
    g.loft(
      [
        [-1.4, 6.4, 6.1, x],
        [4, 5.8, 5.68, x],
        [9.6, 5.27, 4.9, x + 0.82 * side, 0.41],
        [14, 5.28, 4.43, x - 0.6 * side],
        [19.6, 6.28, 4.91, x - 1.44 * side],
        [23, 4.22, 4.14, x - 1.67 * side],
        [24, 0, 0, x - 1.73 * side],
      ],
      0xa37656,
      9,
    )
    for (let j = 0; j < 8; j++) {
      const a = (j * TAU) / 8,
        u = x + 4.47 * Math.cos(a),
        v = 4.23 * Math.sin(a)
      const h = 8 + ((j * 53) % 11)
      g.loft(
        [
          [-1, 2.36, 2.12, u, v],
          [2.4, 1.95, 1.89, u, v],
          [h * 0.67, 1.36, 1.35, u, v],
          [h, 0.21, 0.24, u - 0.95 * side, v * 0.7],
        ],
        j % 2 ? 0xba8962 : 0x895e48,
        6,
      )
    }
  }
  // Interlocking sandstone blocks leave a clear passage down to the beach.
  for (let j = -3; j <= 3; j++) {
    const x = j * 4.02,
      y = 15.1 + 0.56 * Math.cos(j * 1.61),
      h = 23.5 + Math.sin(j * 2)
    g.loft(
      [
        [y, 0, 0, x],
        [y + 0.87, 3.25, 4.24, x - 0.12, 0.23],
        [h - 1.44, 3.16, 4.77, x + 0.187],
        [h, 2.82, 3.51, x],
        [h + 0.1, 0, 0, x],
      ],
      j % 2 ? 0xb8865f : 0xaa7a52,
      8,
    )
    for (const s of [-1, 1])
      shrub(f, [x + s * 0.41, h + 0.52, s * 1.35], [2.92, 0.87, 2.11], s > 0 ? 0x829d3e : 0x628139, 2)
  }
  const mesh = g.mesh("sandstone arch", stone)
  mesh.position.set(ARCH.x, ARCH.height, ARCH.z)
  mesh.freezeWorldMatrix()
  const bushes = f.g.mesh("arch scrub", material)
  bushes.position.copyFrom(mesh.position)
  bushes.addLODLevel(175, null)
  bushes.freezeWorldMatrix()
}

export function createDestinations(material: Material, stone: Material) {
  const blades = windmill(material)
  lighthouse(material)
  seaArch(stone, material)
  return (time: number) => {
    blades.rotation.z = time * 0.32
  }
}
