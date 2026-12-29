import { caveSection, type Cave } from "../../../../../shared/palawan/caves.js"
import { worldPoint } from "../../../../../shared/plots.js"
import { randomSequence } from "../../../../../shared/random.js"
import { PaintedGeometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import type { RegionalSite } from "../../sites.js"
import { finish, mineral } from "../../terrain/scenery.js"
import { geodes } from "../../terrain/grotto.js"
import { mixColor } from "../../vegetation/trees/branches.js"
import { fan, vine } from "../../vegetation/foliage.js"
import { rockFace } from "./limestone.js"
import { local } from "./kit.js"

function point(c: Cave, u: number, y: number, v: number): XYZ {
  const p = worldPoint(c, u, v)
  return [p.x, y, p.z]
}

// The inner and outer profiles have paired vertices. Joining each pair
// at the two mouths closes the cliff face but leaves the arch open.
function section(c: Cave, u: number) {
  const { half: w, vault: y, crest: h } = caveSection(c, u)
  const r = c.depth / 2
  const t = Math.sin(0.87 * u) + 0.6 * Math.cos(0.43 * u)
  const inner: XYZ[] = [], outer: XYZ[] = []
  for (const s of [-1, 1]) {
    const ribs = 0.12 * Math.cos(1.45 * u + s)
    const a = (v: number, height: number) => point(c, u, height, s * v)
    const inWall = [a(w - 0.18, -17), a(w - 0.14, -9.15), a(w + ribs, -7.5),
      a(w - 0.21, y - 2.13 + ribs), a(w - 0.63, y - 1.6), a(w - 1.63, y - 1.42 + ribs),
      a(w - 2.01, y - 0.54 - ribs), a(1.58, y - 0.19 + ribs)]
    const outside = [a(r, -17), a(r + 0.26, -3.1), a(r - 0.35, 0.31), a(r + 0.24, 1.03),
      a(r - 0.54 + t * 0.27, h * 0.53), a(w + 1.79, h * 0.76), a(w - 0.36, h * 0.81),
      a(2.43 + s * t, h * (0.927 + ribs * 0.41))]
    if (s < 0) {
      inner.push(...inWall, point(c, u, y, 0))
      outer.push(...outside, point(c, u, h, t))
    } else {
      inner.push(...inWall.reverse())
      outer.push(...outside.reverse())
    }
  }
  return { inner, outer }
}

// Weather exposes the bedding planes around each mouth. Keep the innermost
// ring on the collision profile, then break up the face with projecting ribs.
function portal(g: PaintedGeometry, c: Cave, u: number, inner: XYZ[], outer: XYZ[], d: Detail) {
  const side = Math.sign(u)
  const normal: XYZ = [c.cos * side, 0, c.sin * side]
  const random = randomSequence(c.x * 31 + u)
  const ribs = inner.map(() => random())
  let prev = inner
  const layers = d ? [0.25, 0.51, 0.68, 0.86, 1] : [0.51, 1]
  for (const t of layers) {
    const next = t === 1 ? outer : inner.map((a, j): XYZ => {
      const b = outer[j]
      const w = t + 0.1 * (random() - 0.5)
      const ridge = (t === 0.68 ? 0.25 : 0.54) + ribs[j] * 0.64 + 0.24 * Math.sin(21 * t + j)
      return [a[0] + (b[0] - a[0]) * w + normal[0] * ridge,
        a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w + normal[2] * ridge]
    })
    for (let j = 1; j < inner.length; j++) {
      const a = prev[j - 1], b = prev[j], e = next[j - 1], f = next[j]
      const tone = mixColor(t <= 0.51 ? 0x485658 : 0x687669, 0xb4ae97, ribs[j] * 0.53)
      rockFace(g, [a, b, f], normal, tone, ribs[j])
      rockFace(g, [a, f, e], normal, mixColor(tone, 0x293d34, random() * 0.35), ribs[j])
    }
    prev = next
  }
}

function vault(c: Cave, d: Detail) {
  const g = new PaintedGeometry()
  const half = c.width / 2, n = Math.ceil(c.width / [5.1, 2.76, 1.35][d])
  let prev = section(c, -half)
  const gray = [0x767975, 0x818984, 0x676c63, 0x68766a]
  for (let i = 0; i <= n; i++) {
    const u = i * c.width / n - half
    const { inner, outer } = section(c, u)
    const salt = 0.5 + Math.sin(u) * 0.5
    const center = point(c, u, -6.78, 0)
    if (!i || i === n) portal(g, c, u, inner, outer, d)
    for (let j = 0; j < inner.length - 1; j++) {
      const tone = gray[(j * 3 + Math.floor(i / 2)) % gray.length]
      if (!i) continue
      const direction = (p: XYZ) => {
        const dx = center[0] - p[0], dz = center[2] - p[2]
        return [dx, center[1] - p[1], dz] as XYZ
      }
      const [a, b, v] = direction(outer[j])
      const innerTone = mixColor(tone, 0x344951, 0.59)
      rockFace(g, [inner[j], inner[j + 1], prev.inner[j + 1], prev.inner[j]],
        direction(inner[j]), innerTone, salt, finish.pebble)
      rockFace(g, [outer[j], outer[j + 1], prev.outer[j + 1], prev.outer[j]],
        [-a, -b, -v], j === 2 || j === 13 ? 0x465753 : tone, salt)
    }
    prev = { inner, outer }
  }
  return g
}

// Irregular dripstone and six-sided prisms share just their ring layout.
// Keep hanging tips and crystal fans clear of the central dive lane.
function spike(g: PaintedGeometry, c: Cave, u: number, y: number, v: number,
  radius: number, rise: number, lean: number, tint: number, gem: boolean, d: Detail) {
  const n = gem ? 6 : d === 2 ? 7 : 4
  const seed = u * 4.7 + v
  const ring = (t: number, width: number) => Array.from({ length: n }, (_, i) => {
    const angle = seed + TAU * i / n
    const r = width * radius * (gem ? 1 : 1 + 0.19 * Math.sin(seed + i * 3.43))
    return point(c, u + Math.cos(angle) * r, y + t * rise, v + t * lean + Math.sin(angle) * r)
  })
  const foot = ring(0, 1), edge = ring(gem ? 0.73 : 0.32, gem ? 0.91 : 0.53)
  const tip = point(c, u, y + rise, v + lean)
  for (let j = 0; j < n; j++) {
    const angle = seed + TAU * (j + 0.5) / n + c.angle
    const normal: XYZ = [Math.cos(angle), Math.sign(rise) * 0.09, Math.sin(angle)]
    const k = (j + 1) % n
    const tone = mixColor(tint, j % 2 ? 0xfff5ce : 0x071523, gem ? 0.14 + 0.07 * (j % 4) : 0.13)
    const kind = gem ? mineral : finish.pebble
    rockFace(g, [foot[j], foot[k], edge[k], edge[j]], normal, tone, 0.47, kind)
    rockFace(g, [edge[j], edge[k], tip], normal, gem ? mixColor(tone, 0xffffff, 0.43) : tone, 0.63, kind)
  }
}

function ornaments({ cave: c, count, colour, spacing }: (typeof geodes)[number], d: Detail) {
  const g = new PaintedGeometry()
  const random = randomSequence(c.x)
  for (let i = 0; i < c.width * (d === 2 ? 2.65 : 0.81); i++) {
    const u = (random() - 0.5) * (c.width - 0.75)
    const { vault, half } = caveSection(c, u)
    const s = random() < 0.5 ? 1 : -1
    const v = random() * (half - 0.83), wall = v > half - 2.08
    const length = wall ? 1.71 + random() * 2.36 : 0.65 + random() * 1.19
    const y = wall ? vault - 0.72 : vault + 0.19
    const low = wall ? -7.43 : -4.94
    spike(g, c, u, y, s * v, 0.19 + random() * 0.39, Math.max(low - y, -length),
      0.13 * s, random() < 0.6 ? 0xb49878 : 0x998e78, false, d)
    if (wall) spike(g, c, u, -11.31, s * v, 0.6, 1.76 + random() * 2.71, -0.31 * s, 0x766d5f, false, d)
  }
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) * spacing - c.width / 2, s = i % 2 ? -1 : 1
    const v = (caveSection(c, u).half - 0.43) * s
    spike(g, c, u, -11.54, v, 1.68, 3.94, s * 0.12, 0x586164, false, d)
    for (let j = 0; j < (d === 2 ? 8 : 4); j++) {
      const t = j * 2.4
      const col = mixColor(colour, j % 3 ? 0x48e5fb : 0xffd580, j % 4 === 0 ? 0.46 : 0.12)
      spike(g, c, u + 0.55 * Math.sin(t), -9.43 + 0.31 * Math.sin(i + j),
        v + s * 0.39 * Math.cos(t), j ? 0.14 + 0.16 * random() : 0.43,
        j ? 1.11 + 1.77 * random() : 3.15, -s * (0.4 + 0.89 * random()), col, true, d)
    }
  }
  return g
}

function creepers(c: Cave, d: Detail) {
  return local((f) => {
    for (let i = 0; i < c.width - 2; i += 3) {
      const u = 1 + i - c.width / 2, s = i % 2 ? -1 : 1
      const { crest, half } = caveSection(c, u)
      const y = crest * 0.8
      const p: XYZ = [u, y - 0.34, (half - 0.19) * s]
      fan(f, p, [3.41, 2.11, 3.31], i % 2 ? 0x658439 : 0x406f38, d, u)
      if (d && i % 4 === 0) vine(f, p, [u + 0.86, y - 7.69, s * 9.66], 0.74, 0x43652b, d)
    }
    const random = randomSequence(c.z)
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) {
      const u = s * c.width / 2, v = (j - 2) * 2.25 + 1.37 * (random() - 0.5)
      const y = caveSection(c, u).crest
      const root: XYZ = [u + s * 0.14, y * (0.81 - 0.018 * Math.abs(v)), v]
      const size = 0.58 + random() * 0.98
      fan(f, root, [size, size * 0.77, size], j % 2 ? 0x407837 : 0x7c983c, d, v)
      vine(f, root, [u + s * (1.3 + random() * 0.31), root[1] - y * (0.28 + random() * 0.63),
        v + random() * 1.45 - 0.71], 0.19 + 0.36 * random(), j % 2 ? 0x537735 : 0x345b2b, d)
    }
  })
}

export const caveSites: RegionalSite[] = geodes.flatMap((vein): RegionalSite[] => {
  const c = vein.cave
  const site = { x: c.x, y: 0, z: c.z, radius: c.width / 2 + 5 }
  return [
    { ...site, name: c.name + " • Arch", stone: true, model: (d) => vault(c, d) },
    { ...site, name: c.name + " • Crystals", stone: true, minDetail: 1, model: (d) => ornaments(vein, d) },
    { ...site, name: c.name + " • Trailing vines", minDetail: 1, angle: c.angle, model: (d) => creepers(c, d) },
  ]
})
