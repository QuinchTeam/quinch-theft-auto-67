import { noise } from "../../../../../shared/erosion.js"
import { bank, fieldEdge, inland, smooth, trailDistance } from "../../../../../shared/geography.js"
import { crops, fieldAt } from "../../../../../shared/province/crops.js"
import { sandWidth } from "../../../../../shared/province/relief.js"
import { watercourse } from "../../../../../shared/province/water.js"
import { randomSequence } from "../../../../../shared/random.js"
import { ashCover } from "../../../../../shared/smokey/grade.js"
import { nearby, siteClearance } from "../../../../../shared/terrain.js"
import { villageClearance } from "../../../../../shared/village.js"
import { PaintedGeometry, TAU } from "../../../rendering/geometry.js"
import { mixColor } from "../trees/branches.js"
import { meadowSite } from "./clumps.js"
import { grassSite } from "./lawns.js"
import { cropHeight, farRows } from "./rows.js"
import { thicketSite, thicketSize } from "./thickets.js"

// A single small mesh per form. Colour alpha is flexibility, zero for litter.
// U runs across each blade and narrows to zero at its tip. V is 1 for
// grass, 2 for crops and 0 for loose litter. Its sign selects inked blades.
function grass() {
  const g = new PaintedGeometry()
  const random = randomSequence(0x51ade)
  // Three bent blades break the silhouette. Shorter shoots fill the gaps
  // with one triangle each, keeping the entire fan within 24 triangles.
  for (let i = 0; i < 18; i++) {
    // Three rooted fans read as little painted clumps. A loose radial ring
    // makes each blade look detached from the soil and turns into confetti
    // when the mesh is seen from above.
    const clump = i % 3
    const center = clump * TAU / 3 + 0.24
    const a = center + (i < 3 ? 0 : (Math.floor(i / 3) - 3) * 0.17) + (random() - 0.5) * 0.24
    const x = Math.cos(a), z = Math.sin(a)
    const root = (i < 3 ? 0.012 : 0.036) + 0.046 * random()
    const h = (i < 3 ? 0.23 : 0.15) + 0.105 * random()
    const lean = 0.091 + 0.117 * random()
    const w = 0.034 + 0.022 * random()
    const tip = i % 5 === 0 ? 0xc5d773 : i % 2 ? 0x9fc057 : 0x85ad51
    const ink = i === 0 || i === 2 || i === 7 || i === 12 ? 1 : -1
    const k = g.point(x * root - z * w, -0.023, z * root + x * w, 0x243c25, x, 1, z, 0, -1, ink)
    g.point(x * root + z * w, -0.023, z * root - x * w, 0x17382c, x, 1, z, 0, 1, ink)
    if (i < 3) {
      const knee = root + lean * 0.3
      g.point(x * knee - z * w * 0.66, h * 0.63, z * knee + x * w * 0.66, 0x82a03d, x, 1, z, 0.42, -.58, ink)
      g.point(x * knee + z * w * 0.66, h * 0.63, z * knee - x * w * 0.66, 0x456933, x, 1, z, 0.42, .58, ink)
      g.quad(k, k + 1, k + 3, k + 2)
    }
    const t = g.point(x * (root + lean), h, z * (root + lean), tip, x, 1.5, z, 1, 0, ink)
    g.indices.push(t - 2, t - 1, t)
  }
  return g
}

// Several tufts merged into one for the outer rings. Each blade is a single
// upright triangle, with a long root to bridge dips in the coarser terrain.
// The root is paler than up close, where shade between blades is visible.
function sward() {
  const g = new PaintedGeometry()
  const random = randomSequence(0x5ea5)
  // Wider marks cover the same ground with a third fewer distant blades.
  const blades = 32
  for (let i = 0; i < blades; i++) {
    const a = i * 2.4 + random() * 0.5
    const x = Math.cos(a), z = Math.sin(a)
    const root = 0.2 * Math.sqrt((i + random()) / blades)
    const h = (i % 6 ? 0.15 : 0.23) + 0.105 * random()
    const lean = 0.03 + 0.04 * random()
    const w = 0.029 + 0.016 * random()
    const tip = i % 5 === 0 ? 0xc5d773 : i % 2 ? 0x9fc057 : 0x85ad51
    const ink = i % 6 === 0 ? 1 : -1
    const k = g.point(x * root - z * w, -0.15, z * root + x * w, 0x4a702d, x, 1, z, 0, -1, ink)
    g.point(x * root + z * w, -0.15, z * root - x * w, 0x365e31, x, 1, z, 0, 1, ink)
    g.point(x * (root + lean), h, z * (root + lean), tip, x, 1.5, z, 1, 0, ink)
    g.indices.push(k, k + 1, k + 2)
  }
  return g
}

// A stand of brush seen from afar. It mixes the leaves of the near shrubs
// and vines with arching talahib, its ivory plumes and a few open flowers.
function scrub() {
  const g = new PaintedGeometry()
  const random = randomSequence(0x5c2b)
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4 + random() * 0.5
    const x = Math.cos(a), z = Math.sin(a)
    const root = 0.62 * Math.sqrt((i + random()) / 20)
    const h = (0.6 + 0.5 * random()) * (1.1 - 0.5 * root)
    const reach = 0.28 + 0.2 * random(), w = 0.15 + 0.07 * random()
    const green = [0x497d30, 0x7a942b, 0x2f7142, 0x588e33][i & 3]
    const k = g.point(x * root, -0.25, z * root, mixColor(green, 0x10291d, 0.62), x, 1, z)
    const knee = root + reach * 0.5
    g.point(x * knee - z * w, h * 0.6, z * knee + x * w, green, x - z, 1.4, z + x, 0.5)
    g.point(x * knee + z * w, h * 0.66, z * knee - x * w, mixColor(green, 0xa8c835, 0.2), x + z, 1.4, z - x, 0.5)
    g.point(x * (root + reach), h, z * (root + reach), mixColor(green, 0xc3dc55, 0.5), x, 1.6, z, 1)
    g.quad(k, k + 1, k + 3, k + 2)
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + 1.1, x = Math.cos(a), z = Math.sin(a)
    const root = 0.45 * random(), h = 0.95 + 0.4 * random(), w = 0.035
    const k = g.point(x * root - z * w, -0.2, z * root + x * w, 0x3f5c24, x, 1, z)
    g.point(x * root + z * w, -0.2, z * root - x * w, 0x4a6828, x, 1, z)
    g.point(x * (root + 0.3), h, z * (root + 0.3), i & 1 ? 0x9eb659 : 0x9aaf3d, x, 1.5, z, 1)
    g.indices.push(k, k + 1, k + 2)
    if (i > 1) continue
    const j = g.point(x * root * 1.2, h, z * root * 1.2, 0xc1975a, x, 1.5, z, 1)
    for (const side of [-1, 1])
      g.point(x * root * 1.4 - z * side * 0.045, h + 0.24, z * root * 1.4 + x * side * 0.045, 0xf2dcae, x, 1.5, z, 1)
    g.point(x * root * 1.6, h + 0.5, z * root * 1.6, 0xffedcb, x, 1.5, z, 1)
    g.quad(j, j + 1, j + 3, j + 2)
  }
  for (const [i, tint] of [0xfff4de, 0xffc432, 0xfb764d, 0xd6b4ff].entries()) {
    const a = i * 1.7 + 0.4, x = 0.6 * Math.cos(a), z = 0.6 * Math.sin(a), h = 0.75 + 0.2 * random()
    const k = g.point(x - 0.06, h, z - 0.05, tint, 0, 1, 0, 1)
    g.point(x + 0.06, h + 0.02, z - 0.03, tint, 0, 1, 0, 1)
    g.point(x, h + 0.09, z + 0.06, tint, 0, 1, 0, 1)
    g.indices.push(k, k + 1, k + 2)
  }
  return g
}

// One length of planted row, in neutral shades that take any crop's colour.
function crop() {
  const g = new PaintedGeometry()
  const random = randomSequence(0xc409)
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4 + random() * 0.5, x = Math.cos(a), z = Math.sin(a)
    const u = ((i + random()) / 20 - 0.5) * 1.6, v = 0.24 * (random() - 0.5)
    const h = 0.75 + 0.35 * random(), lean = 0.2 + 0.12 * random(), w = 0.055 + 0.03 * random()
    const ink = i % 4 === 0 ? 2 : -2
    const k = g.point(u - z * w, -0.15, v + x * w, 0x74908a, x, 1, z, 0, -1, ink)
    g.point(u + z * w, -0.15, v - x * w, 0x637d74, x, 1, z, 0, 1, ink)
    g.point(u + x * lean, h, v + z * lean, i & 1 ? 0xfff6d8 : 0xc9cbaa, x, 1.5, z, 1, 0, ink)
    g.indices.push(k, k + 1, k + 2)
  }
  return g
}

function pebble() {
  const g = new PaintedGeometry()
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
  const g = new PaintedGeometry()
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
  const g = new PaintedGeometry()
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

export const coverForms = { grass, sward, scrub, crop, pebble, weed, leaf }
export type CoverKind = keyof typeof coverForms
export const coverSize = 10
export const tuftSize = 5
export type Batch = { matrices: number[]; colors: number[] }
const empty = (): Batch => ({ matrices: [], colors: [] })

// Shear the two ground axes into the local tangent plane. Stems still
// grow upright on a bank. Babylon uploads the four columns per instance.
// Two spare slots carry the curve of the ground under the widest tufts.
function plant(
  batch: Batch, x: number, y: number, z: number,
  dx: number, dz: number, a: number, width: number, h: number, bendX = 0, bendZ = 0,
) {
  const c = Math.cos(a) * width, s = Math.sin(a) * width
  batch.matrices.push(c, c * dx + s * dz, s, bendX, 0, h, 0, 0, -s, -s * dx + c * dz, c, bendZ, x, y, z, 1)
}

// The tangent plane and curve of the ground across the foot of one plant.
function lie(ground: (x: number, z: number) => number, x: number, y: number, z: number, base: number) {
  const east = ground(x + base, z), west = ground(x - base, z)
  const north = ground(x, z + base), south = ground(x, z - base)
  return {
    dx: (east - west) / (2 * base), dz: (north - south) / (2 * base),
    bendX: (east + west - 2 * y) / (2 * base * base), bendZ: (north + south - 2 * y) / (2 * base * base),
  }
}

// Jitter one fan per small cell. Continuous noise varies whole swathes of
// grass across tile boundaries without leaving gaps in open pasture. Each
// level out doubles the tile and the width of its tufts, not their number.
export function tuftPatch(
  cx: number, cz: number, ground: (x: number, z: number) => number, software: boolean, level = 0,
) {
  const grass = empty()
  const scale = 2 ** level, span = tuftSize * scale
  const random = randomSequence(Math.imul(cx * 2, 37139) ^ Math.imul(cz * 2, 901211) ^ 0x473a51)
  const side = software ? 12 : 16
  // A distant tuft can reach across the kerb, chalk line or ledge beside it.
  // Survey one extra cell all round to find the ones that need trimming.
  const rim = level ? 1 : 0, row = side + 2 * rim
  const base = level ? 0.26 * scale : 0.16
  const roots = Array.from({ length: row * row }, (_, i) => {
    const col = (i % row) - rim, line = Math.floor(i / row) - rim
    const x = cx - span / 2 + (col + 0.21 + 0.58 * random()) * span / side
    const z = cz - span / 2 + (line + 0.21 + 0.58 * random()) * span / side
    const size = random(), yaw = random() * TAU
    const site = meadowSite(x, z, ground, "grass")
    if (!site || site.cover < 0.2 || site.y < 0.4) return
    if (ashCover(x, z) > 0.5) return
    const stream = watercourse(x, z)
    if (stream && (stream.edge < 0.56 || (stream.edge < 7 && site.y <= stream.level))) return
    const foot = lie(ground, x, site.y, z, base)
    const slope = Math.hypot(foot.dx, foot.dz)
    // Wide blades stand out like fallen leaves against a bare rock face.
    if (slope > (level ? 0.5 : 1.1)) return
    return { ...site, ...foot, x, z, size, yaw, slope, col, line }
  })
  const around = [-row - 1, -row, 1 - row, -1, 1, row - 1, row, row + 1]
  roots.forEach((root, i) => {
    if (!root || Math.min(root.col, root.line) < 0 || Math.max(root.col, root.line) >= side) return
    const { x, y, z, size, yaw, dx, dz, slope, bendX, bendZ, cover, patch, habitat } = root
    // Interleave lower, spreading shoots with the upright tufts. Only
    // the taller half needs to reach the edge of the streaming radius.
    const short = ((root.col + root.line) & 1) === 1
    const stand = smooth(-0.8, 0.8, noise(x, z, 3.7) + 0.52 * noise(z, x, 1.37))
    const growth = (0.72 + 0.39 * stand + 0.27 * size) * cover * (1 - smooth(0.55, 1.2, slope))
    // A broad low area lets the painted soil show through, with taller,
    // broken fringes where the grass thickens. Retain every rooted fan.
    const shoot = short ? growth * 0.69 : growth
    if (shoot < 0.17) return
    const height = shoot * (0.52 + 0.48 * stand)
    const width = (1.1 + 0.22 * size + 0.09 * stand) * (software ? 1.31 : 1)
    const pitch = habitat === "pitch"
    let light = (short ? 0.7 : 0.87) + 0.17 * size + 0.08 * stand
    const warm = habitat === "upland" ? -0.22 : pitch ? -0.09 : 0.08 * patch
    if (level) {
      // Clipped or thin turf is too low for its few blades to overlap.
      const gap = 1 - cover
      light *= 0.9 - 0.13 * gap
      const spread = around.some((j) => !roots[i + j]) ? 0.55 : width * (1 + 0.5 * gap)
      plant(grass, x, y, z, dx, dz, yaw, scale * spread, height * (1 + gap), bendX, bendZ)
    } else plant(grass, x, y, z, dx, dz, yaw, pitch ? width * 0.8 : width, height)
    // The sign selects the player-centred fade in the shared cover shader.
    const reach = short
      ? (software ? 0.53 : level ? 0.55 : 0.43) + 0.16 * size
      : software ? 0.7 + 0.3 * size : 0.6 + 0.4 * size
    grass.colors.push(light + warm, light, light - warm, -reach * scale)
  })
  return { grass }
}

// Brush past the near thickets grows by the same rules, in stands as wide as
// several plants. Beside a road, field or wall a stand narrows until it fits.
export function scrubPatch(
  cx: number, cz: number, ground: (x: number, z: number) => number, scale: number, reach: number,
) {
  const scrub = empty()
  const random = randomSequence(Math.imul(cx, 44249) ^ Math.imul(cz, 316081) ^ scale)
  const count = 15, cell = (thicketSize * scale) / count
  for (let i = 0; i < count * count; i++) {
    const x = cx + ((i % count) + random() - count / 2) * cell
    const z = cz + (Math.floor(i / count) + random() - count / 2) * cell
    const chance = random(), size = random(), yaw = random() * TAU, hue = random()
    const site = thicketSite(x, z, chance)
    if (!site) continue
    const y = ground(x, z)
    if (y < 0.28 || y > 117) continue
    const mass = 0.56 + 0.44 * site.cover + 0.49 * size
    let spread = scale
    while (spread > 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => !thicketSite(x + u * spread, z + v * spread, 0)))
      spread /= 2
    const width = mass * spread
    const { dx, dz, bendX, bendZ } = lie(ground, x, y, z, 0.6 * width)
    if (Math.hypot(dx, dz) > 1.4) continue
    plant(scrub, x, y, z, dx, dz, yaw, width, mass, bendX, bendZ)
    const light = 0.86 + 0.26 * size, warm = 0.24 * (hue - 0.5)
    scrub.colors.push(light + warm, light, light - warm, -reach * (0.85 + 0.15 * hue))
  }
  return { scrub }
}

export function cropPatch(
  cx: number, cz: number, ground: (x: number, z: number) => number, scale: number, reach: number,
) {
  const crop = empty()
  farRows(cx, cz, 10 * scale, scale, (x, z, field, width, random) => {
    const y = ground(x, z)
    const { dx, dz, bendX, bendZ } = lie(ground, x, y, z, 0.8 * width)
    const tint = crops[field.crop].blade, light = 0.95 + 0.2 * random()
    plant(crop, x, y, z, dx, dz, Math.atan2(field.cos, -field.sin), width,
      cropHeight[field.crop] * (0.84 + 0.29 * random()), bendX, bendZ)
    crop.colors.push(...[16, 8, 0].map((shift) => (light * ((tint >> shift) & 255)) / 255), -reach * (0.85 + 0.15 * random()))
  })
  return { crop }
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
