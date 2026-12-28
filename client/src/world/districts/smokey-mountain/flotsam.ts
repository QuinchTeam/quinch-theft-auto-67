import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { randomSequence } from "../../../../../shared/random.js"
import {
  mats,
  riverCells,
  shelf,
  unpackDrift,
  type DriftCell,
  type Mat,
  type Scrap,
} from "../../../../../shared/smokey/river.js"
import { concrete, glass, metal, plaster, planks } from "../../../rendering/frame.js"
import { TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { Kit, type Patch } from "../../props/smokey-mountain/kit.js"
import { scrap } from "../../props/smokey-mountain/salvage.js"
import { surfaceHeight } from "../../water/waves.js"

const labels = [0xdd472d, 0xe3cf85, 0x4195a0, 0xd9ddc9, 0x37755d, 0xe79138]
const bags = [0x25292c, 0x393e3c, 0x3d514a, 0x68685a, 0x684738]
const tyre = 0x222426

function debris(detail: Detail, seed: number, r: number) {
  const g = new Kit(detail)
  const tint = labels[(seed >> 4) % labels.length]
  const bag = bags[(seed >> 5) % bags.length]
  const kind = seed % 9
  if (!detail) {
    g.face(
      [
        [-r, 0.019, -r],
        [r, 0.024, -r * 0.41],
        [r * 0.72, 0.04, r],
        [-r, 0.04, r * 0.64],
      ],
      [0, 1, 0],
      kind < 3 ? bag : tint,
    )
  } else if (kind <= 2) {
    // Air trapped below the knot holds the neck of a split sack above water.
    g.g.loft(
      [
        [-0.24, r * 0.78, r * 0.57],
        [0.02, r, r * 0.77],
        [r * 0.46, r * 0.76, r * 0.49, 0.03],
        [r * 0.69, 0.046, 0.046, r * 0.41],
        [r * 0.89, 0.083, 0.074, r * 0.43],
      ],
      bag,
      detail === 2 ? 6 : 4,
      plaster,
    )
    if (detail === 2) {
      g.box(r * 0.41, r * 0.66, 0, 0.12, 0.044, 0.12, tint, plaster)
      g.panel(0, 0.01, -r * 0.73, 0.17, 0.054, 0x666761)
    }
  } else if (kind === 3) {
    // Keep the hole open and the inside sidewall visible at water level.
    const n = detail === 2 ? 10 : 6
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        b = ((i + 1) * TAU) / n
      const at = (theta: number, u: number, y: number): XYZ => [Math.sin(theta) * u, y, Math.cos(theta) * u]
      g.face(
        [at(a, r, 0.079), at(b, r, 0.079), at(b, r * 0.57, 0.115), at(a, r * 0.57, 0.115)],
        [0, 1, 0],
        tyre,
      )
      for (const side of [1, -1]) {
        const u = side > 0 ? r : r * 0.57,
          y = side > 0 ? 0.079 : 0.115
        g.face([at(a, u, y), at(b, u, y), at(b, u, -0.15), at(a, u, -0.15)], at(a, side, 0), tyre)
      }
    }
  } else if (kind === 4 || kind === 5) {
    // Sun-faded detergent and drink bottles, with collars and foil labels.
    const point = (t: number): XYZ => [t * r, 0.043 + t * 0.044, 0]
    const c = kind === 4 ? 0x9ac6bd : 0xc6c6a9
    const w = r * 0.39
    g.g.tube(point(-1), point(0.43), w, w, c, 6, glass, glass)
    g.g.tube(point(0.43), point(0.78), w, w * 0.45, c, 6, glass, glass)
    g.g.tube(point(0.78), point(1), w * 0.49, w * 0.49, tint, 5)
    if (detail === 2) {
      g.g.tube(point(-0.75), point(0.11), w + 0.004, w + 0.004, tint, 6)
      g.g.tube(point(-0.59), point(-0.5), w + 0.007, w + 0.007, 0xfff7cc, 6)
      g.g.tube(point(-1), point(-1.01), w, 0, c, 6)
      g.g.tube(point(1), point(1.01), w * 0.49, 0, tint, 5)
    }
  } else if (kind === 6) {
    g.box(0, -0.12, 0, r * 2, 0.19, r * 1.36, 0xe6e0c7, concrete)
    for (const s of [-1, 1]) g.box(0, 0.07, s * r * 0.59, r * 2, 0.12, 0.064, 0xdbdcc7, concrete)
    if (detail === 2) g.box(0, 0.076, 0, 0.18, 0.02, r * 1.08, tint, plaster)
  } else if (kind === 7) {
    g.box(0, -0.11, 0, r * 3.17, 0.21, 0.25, 0x956e4e, planks)
    if (detail === 2) for (const s of [-1, 1]) g.box(s * r, 0.093, 0, 0.043, 0.045, 0.19, 0x95a19a, metal)
  } else {
    g.box(0, -0.16, 0, r * 1.45, 0.26, r * 1.21, tint, plaster)
    g.box(0, 0.098, 0, r * 1.47, 0.019, 0.11, 0xeee1ba, plaster)
    if (detail === 2) g.box(r * 0.37, 0.121, 0, r * 0.29, 0.014, 0.059, bag, plaster)
  }
  return g
}

function raft(m: Mat, detail: Detail) {
  const g = new Kit(detail)
  const random = randomSequence(87814 + m.seed)
  const w = m.width,
    d = m.depth
  g.box(0, -1.31, 0, w, 1.27, d, 0x3a3730, concrete)
  const count = detail === 0 ? 28 : detail === 1 ? 72 : 141
  for (let j = 0; j < count; j++) {
    const x = (random() - 0.5) * w,
      z = (random() - 0.5) * d
    const r = 0.26 + 0.32 * random()
    const variant = Math.floor(random() * 16384)
    const bit = debris(detail, variant, r)
    g.join(bit, x, -0.082 + 0.079 * random(), z, TAU * random())
  }
  // Bruised paper, bottles and plastic woven into the margin soften the
  // silhouette. The walkable shelves underneath descend in 32 cm steps.
  for (let i = 0; i < 4; i++) {
    const span = i % 2 ? d : w,
      offset = i % 2 ? w : d
    const n = Math.ceil(span * (detail === 2 ? 1.69 : 0.89))
    for (let j = 0; j < n; j++) {
      const u = span * ((j + 0.5) / n - 0.5)
      const height = 0.074 + 0.17 * random()
      const shade = scrap[Math.floor(random() * scrap.length)]
      const length = (0.59 + random() * 0.61) * shelf
      const x = i % 2 ? (offset * 0.5 + length * 0.22) * (i === 1 ? 1 : -1) : u
      const z = i % 2 ? u : (offset * 0.5 + length * 0.22) * (i === 2 ? 1 : -1)
      g.box(x, -0.32, z, i % 2 ? length : span / n, height + 0.31, i % 2 ? span / n : length, shade, concrete)
      if (detail === 2 && j % 2) g.join(debris(1, j + 17 * i, 0.4), x, height, z, u)
    }
  }
  return g
}

type Piece = { item: Scrap; first: number; end: number; x: number; z: number }
export class DriftMesh extends Kit {
  readonly spans: Piece[] = []
  constructor(cell: DriftCell, detail: Detail) {
    super(detail)
    for (const item of cell.pieces) {
      const first = this.g.positions.length
      this.join(
        debris(detail, item.seed, item.radius),
        item.x - cell.x,
        0,
        item.z - cell.z,
        item.seed * 0.119,
      )
      this.spans.push({ item, first, end: this.g.positions.length, x: 0, z: 0 })
    }
  }

  // Move a whole item around its surveyed anchor, including caps and labels.
  // Only one vertex stream is updated per active patch, regardless of count.
  animate(mesh: Mesh) {
    const original = this.g.positions
    const spans = this.spans
    const vertices = new Float32Array(original)
    mesh.setVerticesData("position", vertices, true)
    let last = -Infinity
    return (now: number, drift: ReadonlyMap<string, number>) => {
      const blend = 1 - Math.exp(-18 * (now - last))
      last = now
      for (const p of spans) {
        const n = drift.get(p.item.key)
        const delta = n === undefined ? undefined : unpackDrift(n)
        p.x += ((delta?.x ?? 0) - p.x) * blend
        p.z += ((delta?.z ?? 0) - p.z) * blend
        const y = surfaceHeight(p.item.x + p.x, p.item.z + p.z, -3.34, now)
        for (let j = p.first; j < p.end; j += 3) {
          vertices[j] = original[j] + p.x
          vertices[j + 1] = original[j + 1] + y
          vertices[j + 2] = original[j + 2] + p.z
        }
      }
      mesh.updateVerticesData("position", vertices)
    }
  }
}

export const riverPatches: Patch[] = [
  ...mats.map((mat): Patch => ({
    name: mat.bank ? "Compacted rubbish bank" : "Refuse raft",
    x: mat.x,
    y: mat.y,
    z: mat.z,
    angle: mat.angle,
    radius: Math.hypot(mat.width, mat.depth) / 2 + 1,
    model: (detail) => raft(mat, detail),
  })),
  ...riverCells.map((cell): Patch => ({
    name: "Drifting debris",
    x: cell.x,
    y: 0,
    z: cell.z,
    radius: 19,
    model: (detail) => new DriftMesh(cell, detail),
  })),
]
