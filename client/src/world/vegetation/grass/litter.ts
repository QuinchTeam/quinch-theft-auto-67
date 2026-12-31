import { noise } from "../../../../../shared/erosion.js"
import { bank, fieldEdge, inland, smooth, trailDistance } from "../../../../../shared/geography.js"
import { fieldAt } from "../../../../../shared/province/crops.js"
import { sandWidth } from "../../../../../shared/province/relief.js"
import { watercourse } from "../../../../../shared/province/water.js"
import { randomSequence } from "../../../../../shared/random.js"
import { ashCover } from "../../../../../shared/smokey/grade.js"
import { nearby, siteClearance } from "../../../../../shared/terrain.js"
import { villageClearance } from "../../../../../shared/village.js"
import { Geometry, TAU } from "../../../rendering/geometry.js"
import { meadowSite } from "./clumps.js"
import { grassSite } from "./lawns.js"

// A single small mesh per form. Colour alpha is flexibility, zero for litter.
function grass() {
  const g = new Geometry()
  const random = randomSequence(0x51ade)
  // Three bent blades break the silhouette. Shorter shoots fill the gaps
  // with one triangle each, keeping the entire fan within 24 triangles.
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4 + random() * 0.5
    const x = Math.cos(a), z = Math.sin(a)
    const root = 0.008 + 0.148 * random()
    const h = (i < 3 ? 0.23 : 0.15) + 0.105 * random()
    const lean = 0.091 + 0.117 * random()
    const w = 0.034 + 0.022 * random()
    const tip = i % 5 === 0 ? 0xb7da61 : i % 2 ? 0x98cc4a : 0x78b049
    const k = g.point(x * root - z * w, -0.023, z * root + x * w, 0x0b261a, x, 1, z)
    g.point(x * root + z * w, -0.023, z * root - x * w, 0x183819, x, 1, z)
    if (i < 3) {
      const knee = root + lean * 0.3
      g.point(x * knee - z * w * 0.66, h * 0.63, z * knee + x * w * 0.66, 0x416e29, x, 1, z, 0.42)
      g.point(x * knee + z * w * 0.66, h * 0.63, z * knee - x * w * 0.66, 0x75a536, x, 1, z, 0.42)
      g.quad(k, k + 1, k + 3, k + 2)
    }
    const t = g.point(x * (root + lean), h, z * (root + lean), tip, x, 1.5, z, 1)
    g.indices.push(t - 2, t - 1, t)
  }
  return g
}

function pebble() {
  const g = new Geometry()
  const top = g.point(-0.042, 0.108, 0.016, 0xb2a994)
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6,
      x = Math.cos(a),
      z = Math.sin(a)
    const radius = 0.13 + 0.04 * Math.sin(a * 2 + 0.5)
    g.point(x * radius, -0.028, z * 0.107, 0x594f48, x, 0.17, z)
    g.point(x * radius * 0.83, i % 3 ? 0.063 : 0.034, z * 0.081, i % 2 ? 0x988f7b : 0x867e73, x, 0.81, z)
  }
  for (let i = 1; i <= 11; i += 2) {
    const next = i === 11 ? 1 : i + 2
    g.quad(i, next, next + 1, i + 1)
    g.indices.push(i + 1, next + 1, top)
  }
  return g
}

function weed() {
  const g = new Geometry()
  const base = g.point(0, -0.02, 0, 0x304e21)
  for (let i = 0; i < 6; i++) {
    const a = 2.4 * i,
      x = Math.cos(a),
      z = Math.sin(a)
    const r = 0.22 - 0.018 * i,
      h = 0.067 + i * 0.041
    const k = g.point(x * r, h, z * r, i % 2 ? 0x90ad4c : 0xb2be47, x, 1, z, 0.65)
    g.point(x * r * 0.53, h * 0.7, z * r * 0.53, 0x84aa48, 0, 1, 0, 0.36)
    for (const side of [-1, 1]) {
      const edge = g.point(
        x * r * 0.59 + z * side * 0.064,
        h * 0.54,
        z * r * 0.59 - x * side * 0.064,
        i % 2 ? 0x4b802e : 0x376d34,
        z * side,
        1,
        -x * side,
        0.32,
      )
      g.quad(base, edge, k, k + 1)
    }
  }
  return g
}

function leaf() {
  const g = new Geometry()
  // Curled, dry margins sit above a dark crease and a protruding petiole.
  const tip = g.point(0.174, 0.04, 0, 0xe3b556)
  const fold = g.point(-0.012, 0.009, 0, 0x8d4c23)
  const stem = g.point(-0.128, 0.025, 0, 0xb9702c)
  for (const side of [-1, 1]) {
    const front = g.point(0.045, 0.034, 0.058 * side, 0xedb54e, 0, 1, -0.38 * side)
    const back = g.point(-0.081, 0.047, 0.047 * side, 0xc88835, 0, 1, -0.61 * side)
    g.indices.push(tip, front, fold, fold, front, back, fold, back, stem)
  }
  const tail = g.point(-0.178, 0.017, -0.013, 0x845029)
  const root = g.point(-0.121, 0.023, 0.014, 0x9a5a25)
  g.indices.push(stem, root, tail)
  return g
}

export const coverForms = { grass, pebble, weed, leaf }
export type CoverKind = keyof typeof coverForms
export const coverSize = 10
export const tuftSize = 5
export type Batch = { matrices: number[]; colors: number[] }
const empty = (): Batch => ({ matrices: [], colors: [] })

// Shear the two ground axes into the local tangent plane. Stems still
// grow upright on a bank. Babylon uploads the four columns per instance.
function plant(
  batch: Batch, x: number, y: number, z: number,
  dx: number, dz: number, a: number, width: number, h: number,
) {
  const c = Math.cos(a) * width, s = Math.sin(a) * width
  batch.matrices.push(c, c * dx + s * dz, s, 0, 0, h, 0, 0, -s, -s * dx + c * dz, c, 0, x, y, z, 1)
}

// Jitter one fan per small cell. Continuous noise varies whole swathes of
// grass across tile boundaries without leaving gaps in open pasture.
export function tuftPatch(cx: number, cz: number, ground: (x: number, z: number) => number, software: boolean) {
  const grass = empty()
  const random = randomSequence(Math.imul(cx * 2, 37139) ^ Math.imul(cz * 2, 901211) ^ 0x473a51)
  const side = software ? 12 : 16
  for (let i = 0; i < side * side; i++) {
    // Interleave lower, spreading shoots with the upright tufts. Only
    // the taller half needs to reach the edge of the streaming radius.
    const col = i % side, row = Math.floor(i / side)
    const short = ((col + row) & 1) === 1
    const x = cx - tuftSize / 2 + (col + 0.21 + 0.58 * random()) * tuftSize / side
    const z = cz - tuftSize / 2 + (row + 0.21 + 0.58 * random()) * tuftSize / side
    const size = random(), yaw = random() * TAU
    const site = meadowSite(x, z, ground, "grass")
    if (!site || site.cover < 0.2 || site.y < 0.4) continue
    if (ashCover(x, z) > 0.5) continue
    const stream = watercourse(x, z)
    if (stream && (stream.edge < 0.56 || (stream.edge < 7 && site.y <= stream.level))) continue
    const dx = (ground(x + 0.16, z) - ground(x - 0.16, z)) / 0.32
    const dz = (ground(x, z + 0.16) - ground(x, z - 0.16)) / 0.32
    const slope = Math.hypot(dx, dz)
    if (slope > 1.1) continue
    const stand = smooth(-0.8, 0.8, noise(x, z, 3.7) + 0.52 * noise(z, x, 1.37))
    const growth = (0.72 + 0.39 * stand + 0.27 * size) * site.cover * (1 - smooth(0.55, 1.2, slope))
    const height = short ? growth * 0.69 : growth
    if (height < 0.17) continue
    const width = (1.1 + 0.22 * size + 0.09 * stand) * (software ? 1.31 : 1)
    const pitch = site.habitat === "pitch"
    plant(grass, x, site.y, z, dx, dz, yaw, pitch ? width * 0.8 : width, height)
    const light = (short ? 0.7 : 0.87) + 0.17 * size + 0.08 * stand
    const warm = site.habitat === "upland" ? -0.22 : pitch ? -0.09 : 0.08 * site.patch
    // The sign selects the player-centred fade in the shared cover shader.
    const reach = short
      ? (software ? 0.53 : 0.43) + 0.16 * size
      : software ? 0.7 + 0.3 * size : 0.6 + 0.4 * size
    grass.colors.push(light + warm, light, light - warm, -reach)
  }
  return { grass }
}

// Jitter potential roots, then mask whole communities with world-space noise.
// The random stream for neighbouring cells never depends on site rejection.
export function coverPatch(cx: number, cz: number, ground: (x: number, z: number) => number) {
  const batches = { pebble: empty(), weed: empty(), leaf: empty() }
  const random = randomSequence(Math.imul(cx, 24571) ^ Math.imul(cz, 155921) ^ 0x7fe3d)
  for (let i = 0; i < coverSize * coverSize; i++) {
    const x = cx - coverSize / 2 + (i % coverSize) + random()
    const z = cz - coverSize / 2 + Math.floor(i / coverSize) + random()
    const chance = random(),
      pick = random(),
      size = random(),
      yaw = random() * TAU
    const stand = smooth(-0.46, 0.51, noise(x, z, 3.7) + 0.58 * noise(z, x, 1.85))
    if (chance > 0.16 + 0.81 * stand || x * x + z * z < 22) continue
    const site = grassSite(x, z)
    if (site === false || site === "pitch") continue
    const lawn = site === "lawn",
      verge = typeof site === "object" ? site.gap : Infinity
    if (verge < 0.41 || (lawn && chance > 0.17)) continue
    const coast = inland(x, z)
    if (coast < 2 || bank(x, z) < 0.55 || villageClearance(x, z) < 0.54) continue
    if (!site && siteClearance(x, z, coast) < 0.4) continue
    if (x < 130 && z < 780 && (fieldEdge(x, z) < 0.5 || fieldAt(x, z))) continue
    if (x < -338 && z < 547 && (watercourse(x, z)?.edge ?? Infinity) < 0.56) continue
    const y = ground(x, z)
    if (y < 0.26 || y > 132) continue
    const dx = (ground(x + 0.14, z) - ground(x - 0.14, z)) / 0.28
    const dz = (ground(x, z + 0.14) - ground(x, z - 0.14)) / 0.28
    const slope = Math.hypot(dx, dz)
    if (slope > 1.1) continue
    const path = trailDistance(x, z)
    if (path < 0.32 && chance > 0.1 + 0.24 * stand) continue
    const exposed = Math.max(
      smooth(0.38, 0.9, slope),
      ashCover(x, z),
      1 - smooth(1, 6, coast - sandWidth(x, z)),
    )
    const dry = Math.max(exposed, 1 - smooth(0.3, 1.7, Math.min(path, verge)))
    const shade = nearby(x, z).trees.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 53)
    const stone = !lawn && pick < 0.12 + 0.78 * dry
    const fallen = lawn ? pick < 0.35 : pick < (shade ? 0.67 : 0.21) || path < 0
    if (!stone && !fallen && (lawn || pick < 0.79)) continue
    const kind = stone ? "pebble" : fallen ? "leaf" : "weed"
    const batch = batches[kind]
    const variant = noise(x + 24, z, 0.68)
    const scale = stone ? 0.23 + 0.67 * size ** 1.5 : (0.48 + 0.85 * size) * (lawn ? 0.58 : 1)
    const warm = stone
      ? -0.087 + variant * 0.11
      : kind === "leaf"
        ? 0.6 * size - 0.38
        : dry * 0.23 + (shade ? -0.12 : 0)
    // Small stones collect together on exposed soil. Leaves lodge in loose
    // drifts beneath a tree. Each neighbour follows the ground independently.
    const group = !lawn && verge > 0.7 && (stone || (kind === "leaf" && shade))
    const count = group && variant > 0.12 ? (variant > 0.54 ? 3 : 2) : 1
    for (let j = 0; j < count; j++) {
      const a = yaw + j * (2.36 + variant)
      const u = x + (j ? 0.19 * Math.cos(a) : 0)
      const v = z + (j ? 0.19 * Math.sin(a) : 0)
      if (j && fieldAt(u, v)) continue
      const width = scale * (j ? 0.46 + 0.24 * variant : 1)
      const h = width * (stone ? 0.58 + 0.21 * variant : 0.74 + 0.51 * stand)
      plant(batch, u, j ? ground(u, v) : y, v, dx, dz, a, width, h)
      const light = 0.79 + 0.32 * stand - 0.075 * j
      batch.colors.push(light + warm, light - 0.28 * warm, light - 0.5 * warm, 0.66 + 0.34 * size - 0.05 * j)
    }
  }
  return batches
}
