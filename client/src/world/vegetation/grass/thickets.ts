import { closestRoute, highway } from "../../../../../shared/baguio/roads.js"
import { noise } from "../../../../../shared/erosion.js"
import { bank, fieldEdge, inland, smooth, trailDistance } from "../../../../../shared/geography.js"
import { fieldAt, fieldRoadMargin } from "../../../../../shared/province/crops.js"
import { sandWidth } from "../../../../../shared/province/relief.js"
import { watercourse } from "../../../../../shared/province/water.js"
import { randomSequence } from "../../../../../shared/random.js"
import { siteClearance } from "../../../../../shared/terrain.js"
import { villageClearance } from "../../../../../shared/village.js"
import { PaintedGeometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import { groundSampler, terrainResolution, type PatchSampler } from "../../terrain/grid.js"
import { between, mixColor, offset } from "../trees/branches.js"
import type { Detail } from "../trees/detail.js"
import { blade, oval, simple } from "../trees/foliage.js"
import { grassSite } from "./lawns.js"

export const thicketSize = 20
type Plant = {
  root: XYZ
  size: number
  angle: number
  seed: number
  kind: "vine" | "shrub" | "talahib" | "fan"
}

// Where a plant can take root. The far stands ask the same questions, so a
// distant hillside carries the brush the player will find on it up close.
export function thicketSite(x: number, z: number, chance: number) {
  const patch = noise(x, z, 15.6)
  const cover = smooth(-0.54, 0.62, patch + 0.61 * noise(x + 3 * patch, z, 4.5))
  if (chance > 0.16 + 0.89 * cover) return
  const site = grassSite(x, z)
  if (site === false || site === "pitch") return
  // The hairpins have rough banks beyond the kerb. Formal parks, pitches,
  // promenades and garden beds use their own clipped plantings.
  const highland = site === "lawn" && z < -300 && closestRoute(x, z, 22).route === highway
  if (site === "lawn" && !highland) return
  const verge = typeof site === "object" ? site.gap : Infinity
  const stream = x < -338 && z < 547 ? (watercourse(x, z)?.edge ?? Infinity) : Infinity
  const waterside = Math.min(bank(x, z), stream)
  const path = trailDistance(x, z)
  if (waterside < 0.55 || path < 0.48 || x * x + z * z < 64 || villageClearance(x, z) < 0.88) return
  if (verge > fieldRoadMargin && (fieldAt(x, z) || fieldEdge(x, z) < 0.6)) return
  const roadside = verge < Infinity || highland
  const margin = roadside || path < 3 || waterside < 5
  if (!margin && chance > 0.026 + 0.42 * cover) return
  const coast = inland(x, z)
  if (coast < 6 + sandWidth(x, z)) return
  if (!roadside && stream >= 8 && siteClearance(x, z, coast) < 0.48) return
  return { cover, verge }
}

// Coherent clumps cross patch boundaries. Separate seeds for the plant and
// its position keep whole stands in place when individual leaves disappear.
export function thicketSites(cx: number, cz: number, software: boolean, sample?: PatchSampler) {
  const half = thicketSize / 2
  const ground = sample?.(cx, cz, half + 1) ?? groundSampler(cx, cz, half + 1, terrainResolution(software))
  const seed = Math.imul(cx, 44249) ^ Math.imul(cz, 316081)
  const random = randomSequence(seed)
  const sites: Plant[] = []
  const count = 15
  for (let i = 0; i < count * count; i++) {
    const x = cx - half + (((i % count) + random()) * thicketSize) / count
    const z = cz - half + ((Math.floor(i / count) + random()) * thicketSize) / count
    const chance = random()
    const site = thicketSite(x, z, chance)
    if (!site) continue
    const { cover, verge } = site
    const y = ground(x, z)
    if (y < 0.28 || y > 117 || Math.abs(ground(x + 0.47, z + 0.47) - y) > 0.95) continue
    const id = seed ^ Math.imul(i + 1, 2654435761)
    const form = randomSequence(id)
    const mass = 0.56 + 0.44 * cover + 0.49 * form()
    const size = mass * (0.59 + 0.41 * smooth(0.12, 1.63, verge))
    const selection = form() + 0.35 * noise(z, x, 9.3)
    const kind = selection < 0.21 ? "talahib" : selection < 0.48 ? "vine" : selection < 0.78 ? "shrub" : "fan"
    sites.push({ root: [x, y - 0.078, z], size, angle: TAU * form(), seed: id, kind })
  }
  return sites
}

function bloom(g: PaintedGeometry, at: XYZ, a: number, radius: number, tint: number) {
  const core = g.point(...at, 0xffb72a, 0, 1, 0, 1, 0, 2)
  for (let i = 0; i < 5; i++) {
    const theta = a + (i * TAU) / 5
    const left = offset(at, theta - 0.51, radius, radius * 0.47)
    const right = offset(at, theta + 0.51, radius, radius * 0.36)
    const edge = g.point(...left, tint, 0, 1, 0, 1, -1, 3)
    g.point(...right, tint, 0, 1, 0, 1, 1, 3)
    g.indices.push(core, edge, edge + 1)
  }
}

const heart = [
  [0.13, 0.91],
  [0.37, 1],
  [0.66, 0.63],
] as const

// Wide basal fans catch the light under the taller, woody scrub.
function fan(g: PaintedGeometry, { root, angle, size, seed }: Plant, detail: Detail) {
  const count = detail === "near" ? 9 : detail === "light" ? 7 : 5
  const dark = seed & 1 ? 0x29734a : 0x446f29
  for (let i = 0; i < count; i++) {
    const a = angle + i * 2.4
    const lift = 0.5 + 0.27 * Math.cos(a * 1.54)
    const stem = offset(root, a, size * 0.19, size * lift)
    const len = size * (0.97 - 0.51 * lift)
    const tint = mixColor(dark, 0x91b74b, lift)
    if (detail !== "middle") g.tube(root, stem, 0.028, 0.019, dark, 3)
    const base = detail === "middle" ? root : stem
    const rise = size * (lift * 0.38 - 0.22) + stem[1] - base[1]
    blade(
      g,
      base,
      a,
      len,
      len * (detail === "near" ? 0.39 : 0.54),
      rise,
      0.52 * Math.sin(a),
      tint,
      detail === "near" ? heart : simple,
    )
  }
}

// A climbing vine rises on a woody host then drapes over its neighbour.
// The tips double back and the heart-shaped leaves alternate at each node.
function broadleaf(g: PaintedGeometry, plant: Plant, detail: Detail) {
  const { root, angle, size, seed, kind } = plant
  const vine = kind === "vine"
  const near = detail === "near",
    middle = detail === "middle"
  const flower = [0xfff4de, 0xffc432, 0xfb764d, 0xd6b4ff][(seed >>> 8) & 3]
  const green = [0x497d30, 0x7a942b, 0x2f7142, 0x588e33][(seed >>> 4) & 3]
  const shoots = near ? 4 : 3
  for (let i = 0; i < shoots; i++) {
    const a = angle + i * 2.4
    const tall = size * ((vine ? 0.81 : 1.1) + 0.34 * Math.cos(a * 2.27))
    const reach = size * ((vine ? 0.65 : 0.5) + 0.15 * Math.sin(a))
    const knee = offset(root, a, reach * 0.3, tall * 0.54)
    const end = offset(root, a + 0.21, reach, tall)
    const stalk = 0x516937
    if (middle) g.tube(root, end, 0.034, 0.016, stalk, 3)
    else {
      g.tube(root, knee, 0.031, 0.022, stalk, 3)
      g.tube(knee, end, 0.022, 0.011, stalk, 3)
    }
    const leaves = near ? 5 : middle ? 3 : 4
    for (let j = 0; j < leaves; j++) {
      const t = (j + 1) / leaves
      const start = middle
        ? between(root, end, t)
        : t < 0.54
          ? between(root, knee, t / 0.54)
          : between(knee, end, (t - 0.54) / 0.46)
      const heading = a + (j % 2 ? -1 : 1) * (1.44 - t) + 0.53 * Math.sin(a + j)
      const length = size * (middle ? 0.87 : 0.7) * (1 - 0.33 * t)
      const tint = mixColor(green, 0xa8c835, 0.53 * t * t)
      const rise = size * (0.068 + 0.174 * Math.cos(j + a))
      blade(g, start, heading, length, length * (near ? 0.38 : 0.52), rise, 0.31, tint, near ? oval : simple)
    }
    if ((seed & 7) <= 2 && i < (middle ? 1 : 3)) bloom(g, end, a, size * 0.097, flower)
    if (!vine || i > 0 || middle) continue
    let node = end
    const n = near ? 7 : 4
    for (let j = 1; j <= n; j++) {
      const t = j / n
      const tip = offset(end, a + 0.57 * t, size * 0.8 * Math.sin(2.4 * t), tall * (0.39 * t - t * t))
      g.tube(node, tip, 0.014, 0.011, 0x62782f, 3)
      blade(
        g,
        tip,
        a + (j % 2 ? -1 : 1),
        size * 0.34,
        size * 0.16,
        -0.19 * t,
        0.53,
        j % 2 ? 0x779938 : 0x528e3e,
        near ? heart : simple,
      )
      node = tip
    }
  }
}

function talahib(g: PaintedGeometry, { root, angle, size, seed }: Plant, detail: Detail) {
  const middle = detail === "middle"
  const leaves = detail === "near" ? 16 : middle ? 7 : 11
  for (let i = 0; i < leaves; i++) {
    const a = angle + i * 2.4
    const height = size * (1.03 + 0.37 * Math.cos(i * 1.79 + angle))
    const reach = size * (0.68 + 0.28 * Math.sin(a * 2.57))
    const tint = [0x6f972d, 0x9aaf3d, 0x5e8528, 0x9eb659, 0xb59849][(i + (seed & 3)) % 5]
    const sections = detail === "near" ? 4 : middle ? 2 : 3
    for (let j = 0; j <= sections; j++) {
      const t = j / sections
      const p = offset(root, a, reach * t * t, height * (2.36 * t - 1.62 * t * t))
      const w = (middle ? 0.119 : 0.068) * (1 - 0.65 * t)
      if (j === sections) {
        const k = g.point(...p, tint, Math.cos(a), 0.56, Math.sin(a), t, 0, t)
        g.indices.push(k - 2, k - 1, k)
      } else {
        const k = g.point(...offset(p, a + Math.PI / 2, w, 0), tint, Math.sin(a), 1, -Math.cos(a), t, -1, t)
        g.point(...offset(p, a - Math.PI / 2, w, 0), tint, -Math.sin(a), 1, Math.cos(a), t, 1, t)
        if (j) g.quad(k - 2, k - 1, k + 1, k)
      }
    }
  }
  if ((seed & 3) === 0) return
  // Loose ivory panicles extend above the arching strap leaves.
  const heads = middle ? 1 : 1 + ((seed >>> 5) % 3)
  const straw = [0xffedc1, 0xd6bb86, 0xf2d494, 0xe9dbb8][(seed >>> 11) & 3]
  for (let i = 0; i < heads; i++) {
    const a = angle + i * 2.41
    const neck = offset(root, a, size * 0.32, size * (1.49 + 0.24 * Math.sin(a)))
    const end = offset(neck, a, 0.15, 0.37)
    g.tube(root, neck, 0.017, 0.011, 0x9d9a46, 3)
    g.tube(neck, end, 0.015, 0.008, straw, 3)
    const count = detail === "near" ? 12 : middle ? 4 : 7
    for (let j = 0; j < count; j++) {
      const t = j / count
      const base = between(neck, end, t)
      const tip = offset(base, a + j * 2.4, (1 - 0.68 * t) * 0.11, 0.17)
      const width = middle ? 0.046 : 0.023
      const k = g.point(...base, 0xc1975a, 0, 1, 0, 1, 0, 2.55)
      for (const s of [-1, 1])
        g.point(...offset(between(base, tip, 0.55), a + 1.57, s * width, 0), straw, 0, 1, 0, 1, s, 2.8)
      g.point(...tip, 0xffedcb, 0, 1, 0, 1, 0, 3)
      g.quad(k, k + 1, k + 3, k + 2)
    }
  }
}

export function thicketPatch(x: number, z: number, detail: Detail, software = false, sample?: PatchSampler) {
  const g = new PaintedGeometry()
  for (const plant of thicketSites(x, z, software, sample)) {
    const first = g.positions.length / 3
    if (plant.kind === "talahib") talahib(g, plant, detail)
    else if (plant.kind === "fan") fan(g, plant, detail)
    else broadleaf(g, plant, detail)
    // UV rows 4–7 share the meadow blade and petal paint but live longer.
    // Wind and footsteps displace each joint equally on its leaf and stem.
    for (let i = first; i < g.positions.length / 3; i++) {
      g.uvs[i * 2 + 1] += 4
      g.colors[i * 4 + 3] = Math.max(0, Math.min(1, (g.positions[i * 3 + 1] - plant.root[1]) / 2.55))
    }
  }
  return g
}
