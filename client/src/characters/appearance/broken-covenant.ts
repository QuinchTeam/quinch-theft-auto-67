import { mix } from "../../animation/motion.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { armLength, legLength } from "../rig.js"
import { creaseFold, seam } from "./embroidery.js"
import { skin } from "./face.js"

const wool = 0x242138
const damask = 0x6b6078
const shadow = 0x0d0b18
const satin = 0x403953
const gold = 0xffb83f
const braid = 0xffdb81
const bronze = 0x885426
const silver = 0xdddce2

// Height and elliptical radii. The embroidery and sash follow the same
// surface as the tunic, including the flare over the hips.
const tunic: XYZ[] = [
  [-0.058, 0.228, 0.16],
  [-0.045, 0.23, 0.161],
  [0.026, 0.22, 0.153],
  [0.061, 0.208, 0.149],
  [0.106, 0.198, 0.137],
  [0.153, 0.195, 0.135],
  [0.205, 0.201, 0.144],
  [0.233, 0.205, 0.142],
  [0.31, 0.217, 0.147],
  [0.399, 0.236, 0.153],
  [0.466, 0.24, 0.143],
  [0.514, 0.218, 0.129],
  [0.546, 0.173, 0.107],
  [0.568, 0.096, 0.094],
]

function surface(y: number, a: number, lift = 0): XYZ {
  const row = Math.max(1, tunic.findIndex(([h]) => h >= y))
  const [bottom, width, depth] = tunic[row - 1]
  const [top, w, d] = tunic[row]
  const t = (y - bottom) / (top - bottom)
  return [(mix(width, w, t) + lift) * Math.sin(a), y, (mix(depth, d, t) + lift) * Math.cos(a)]
}

// A raised fold catches the light along the vein of each stitched leaf.
function leaf(g: Geometry, [x, y, z]: XYZ, tip: XYZ, width: number, color: number) {
  const dx = tip[0] - x
  const dy = tip[1] - y
  const scale = width / Math.hypot(dx, dy)
  const k = g.point(x, y, z, color, 0, -0.2, 1)
  for (const s of [-1, 0, 1]) {
    g.point(
      x + dx * 0.55 + s * scale * dy,
      y + dy * 0.55 - s * scale * dx,
      mix(z, tip[2], 0.55) + (s ? 0 : width * 0.55),
      color,
      s * 0.56,
      0.2,
      1,
    )
  }
  g.point(...tip, color, 0, 0.25, 1)
  g.quad(k, k + 1, k + 4, k + 2)
  g.quad(k, k + 2, k + 4, k + 3)
}

function collar(g: Geometry) {
  g.loft(
    [
      [0.557, 0.078, 0.073],
      [0.63, 0.06, 0.064],
      [0.719, 0.068, 0.065],
    ],
    skin,
    16,
  )
  g.loft(
    [
      [0.562, 0.105, 0.1],
      [0.571, 0.102, 0.098],
      [0.614, 0.09, 0.088],
      [0.618, 0.073, 0.072],
    ],
    shadow,
    24,
  )
  for (const s of [-1, 1]) {
    const laurel = (t: number, h = 0): XYZ => {
      const a = 0.083 + t * 0.96
      const y = 0.582 + 0.017 * t + h
      const radius = 0.101 - (y - 0.571) * 0.23
      return [s * (radius + 0.004) * Math.sin(a), y, radius * Math.cos(a)]
    }
    const vine: XYZ[] = []
    for (let i = 0; i < 5; i++) {
      const t = i / 5
      vine.push(laurel(t))
      for (const dir of [-1, 1]) leaf(g, laurel(t), laurel(t + 0.19, dir * 0.011), 0.0048, dir > 0 ? braid : gold)
    }
    seam(g, vine, 0.0018, gold)
  }
}

function star(g: Geometry, [x, y, z]: XYZ, radius: number, rays: number) {
  const center = g.point(x, y, z + 0.005, 0xfff4cd, 0, 0.4, 1)
  for (let i = 0; i <= rays * 2; i++) {
    const angle = (i * Math.PI) / rays
    const r = radius * (i % 2 ? 0.42 : 1)
    const k = g.point(x + Math.sin(angle) * r, y + Math.cos(angle) * r, z, i % 2 ? bronze : gold, 0, 0, 1)
    if (i) g.indices.push(center, k - 1, k)
  }
}

function sash(g: Geometry) {
  // The band dips to a small gathering on the left. Alternating ridges
  // across its width give the black satin a different finish from the wool.
  const shades = [shadow, 0x48405a, satin, 0x1e192f, 0x746182, shadow]
  for (let i = 0; i <= 40; i++) {
    const a = (TAU * i) / 40
    const pinch = Math.max(0, Math.cos(a + 0.48)) ** 10
    const center = 0.142 + 0.027 * Math.sin(a) - 0.052 * pinch
    for (let j = 0; j < shades.length; j++) {
      const t = j / (shades.length - 1)
      const y = center + (t - 0.5) * (0.085 - 0.053 * pinch)
      const ridge = 0.009 + Math.sin(t * Math.PI) * 0.008 + 0.003 * Math.sin(3 * t * Math.PI)
      const k = g.point(...surface(y, a, ridge), shades[j], Math.sin(a), t - 0.5, Math.cos(a))
      if (i && j) g.quad(k - shades.length - 1, k - shades.length, k, k - 1)
    }
  }
  const knot = surface(0.078, -0.48, 0.024)
  const [x, y, z] = knot
  for (const [h, angle] of [[0.101, -0.18], [0.09, -0.77]])
    star(g, surface(h, angle, 0.022), 0.012, 5)
  g.oval(knot, [0.029, 0.023, 0.015], shadow, 10)
  star(g, [x, y, z + 0.02], 0.042, 5)
  g.oval([x, y, z + 0.026], [0.009, 0.009, 0.005], 0xffec9b, 8)
}

function jacket() {
  const g = new Geometry()
  g.loft(tunic, wool, 32)
  g.loft([tunic[0], [-0.052, 0.199, 0.118]], shadow, 32)
  collar(g)
  for (const s of [-1, 1]) {
    const front: XYZ[] = []
    const dart: XYZ[] = []
    const back: XYZ[] = []
    for (const [y] of tunic) {
      front.push(surface(y, s * 0.093, 0.003))
      dart.push(surface(y, s * (0.67 + y * 0.5), 0.001))
      back.push(surface(y, s * (2.5 - y * 0.57), 0.001))
    }
    seam(g, front, 0.0034, s > 0 ? shadow : damask)
    seam(g, dart, 0.0028, shadow)
    seam(g, back, 0.003, damask)
    // Space the leaf pairs far enough apart to read on another player's coat.
    const vine: XYZ[] = []
    for (let j = 0; j < 7; j++) {
      const y = 0.201 + j * 0.05
      const a = s * (0.291 + 0.012 * Math.sin(j * 1.9))
      const base = surface(y, a, 0.006)
      vine.push(base, surface(y + 0.024, a, 0.006))
      leaf(g, base, surface(y + 0.036, a + s * 0.103, 0.006), 0.01, 0x83738d)
      leaf(g, base, surface(y + 0.028, a - s * 0.087, 0.006), 0.008, damask)
    }
    seam(g, vine, 0.0035, damask)
  }
  for (const y of [0.004, 0.212, 0.295, 0.378, 0.461, 0.544]) {
    const [, , z] = surface(y, 0, 0.004)
    g.oval([0, y, z], [0.015, 0.015, 0.006], shadow, 8)
    g.oval([0, y, z + 0.004], [0.011, 0.011, 0.005], 0xbfb5c0, 8)
    g.tube([-0.004, y + 0.004, z + 0.008], [0.001, y + 0.005, z + 0.008], 0.002, 0.0013, silver, 4)
  }
  sash(g)
  return g
}

// The gold-edged strap bends over the shoulder and turns forward so its
// fluted silver rosette remains visible from the front and the side.
function epaulette(g: Geometry, s: number) {
  function badge(t: number, across: number, lift = 0): XYZ {
    const reach = Math.sin(t) * (0.122 + lift)
    return [
      s * (-0.013 + reach * 0.83 - across * 0.56),
      (0.101 + lift) * Math.cos(t) - 3 * across ** 2,
      0.022 + reach * 0.56 + across * 0.83,
    ]
  }
  const trim: XYZ[] = []
  for (const dir of [-1, 1]) {
    const edge: XYZ[] = []
    for (let i = 0; i <= 16; i++) {
      const t = -0.66 + i * 0.134
      const width = 0.026 + 0.022 * Math.max(0, Math.sin(3.2 * (t - 0.55)))
      const at = badge(t, width * dir)
      const k = g.point(...at, bronze, s * Math.sin(t), Math.cos(t), 0.4)
      g.point(...badge(t, 0), 0x352835, s * Math.sin(t), Math.cos(t), 0.4)
      const [x, y, z] = badge(t, width * dir, -0.032)
      g.point(x, y - 0.012, z, shadow, s * 0.5, -0.4, dir)
      if (i) {
        g.quad(k - 3, k - 2, k + 1, k)
        g.quad(k - 3, k, k + 2, k - 1)
      }
      edge.push(at)
    }
    trim.push(...(dir < 0 ? edge : edge.reverse()))
  }
  seam(g, trim, 0.0056, gold)
  for (let j = 0; j < 3; j++) {
    const t = -0.24 + 0.28 * j
    for (const dir of [-1, 1]) {
      const k = g.point(...badge(t, dir * 0.018, 0.005), silver, s * 0.4, 1, 0.4)
      g.point(...badge(t + 0.15, dir * 0.018, 0.005), 0xb2a99f, s * 0.8, 1, 0.4)
      g.point(...badge(t + 0.245, 0, 0.005), silver, s * 0.4, 1, 0.4)
      g.point(...badge(t + 0.09, 0, 0.005), 0xfff9ee, s * 0.4, 1, 0.4)
      g.quad(k, k + 1, k + 2, k + 3)
    }
  }
  const metal = [0x65534d, silver, 0xa0a1b0, 0x504853, 0xfff6e9]
  for (let i = 0; i <= 24; i++) {
    const a = (i * TAU) / 24
    for (const [j, radius] of [0.041, 0.036, 0.025, 0.019, 0].entries()) {
      const r = i % 2 && j === 1 ? radius * 0.8 : radius
      const point = badge(1.016 + Math.cos(a) * r / 0.108, Math.sin(a) * r, 0.005 + j * 0.002)
      const k = g.point(...point, metal[j], s * 0.74, i % 2 ? 0.24 : 0.82, 0.67)
      if (i && j) g.quad(k - 6, k - 5, k, k - 1)
    }
  }
  // Slightly uneven bunches hang clear of the sleeve. Joint weights match
  // the cloth beneath them as the arm lifts to adjust the glasses.
  const cord: XYZ[] = []
  const threads = [0xffd888, 0xcd8e42, 0xe3ac63, 0xad7136, 0xeeb76a]
  for (let j = 0; j <= 16; j++) {
    const a = -0.76 + 2.24 * (j / 16)
    const dx = s * Math.cos(a)
    const dz = Math.sin(a)
    const y = 0.028 - 0.018 * Math.cos(2.2 * (a - 0.51))
    const end = -0.136 + 0.009 * Math.sin(j * 0.88) + 0.023 * Math.abs(a - 0.3)
    const start: XYZ = [dx * 0.099 - s * 0.009, y, dz * 0.107]
    const mid: XYZ = [dx * 0.105, -0.024 + 0.01 * Math.sin(j * 1.17), dz * 0.114]
    const tip: XYZ = [dx * 0.104, end, dz * 0.112 - 0.006]
    cord.push(start)
    g.tube(start, mid, 0.0066, 0.006, threads[j % 5], 5)
    g.tube(mid, tip, 0.006, 0.0058, threads[j % 5], 5)
  }
  seam(g, cord, 0.006, braid)
}

function sleeve(s: number) {
  const sleeve = new Geometry()
  sleeve.loft(
    [
      [-armLength - 0.278, 0.052, 0.054],
      [-armLength - 0.247, 0.066, 0.063],
      [-armLength - 0.223, 0.065, 0.069],
      [-armLength - 0.193, 0.073, 0.071],
      [-armLength - 0.136, 0.071, 0.073],
      [-armLength - 0.088, 0.08, 0.079],
      [-armLength - 0.066, 0.074, 0.071],
      [-armLength - 0.029, 0.079, 0.076],
      [-armLength, 0.072, 0.073],
      [-armLength + 0.033, 0.075, 0.077],
      [-0.291, 0.082, 0.081],
      [-0.257, 0.078, 0.078],
      [-0.184, 0.089, 0.091],
      [-0.127, 0.09, 0.098],
      [-0.078, 0.096, 0.103],
      [-0.016, 0.104, 0.109, -s * 0.006],
      [0.032, 0.095, 0.102, -s * 0.014],
      [0.067, 0.072, 0.075, -s * 0.024],
      [0.088, 0.043, 0.05, -s * 0.031],
      [0.092, 0, 0, -s * 0.041],
    ],
    wool,
    16,
  )
  epaulette(sleeve, s)
  creaseFold(sleeve, s, [-0.261, 0.084, 0.083], -0.43, 1.94, 0.055, satin, shadow)
  creaseFold(sleeve, s, [-0.413, 0.078, 0.079], -0.6, 1.54, -0.052, satin, shadow)
  creaseFold(sleeve, s, [-0.574, 0.069, 0.072], -0.62, 1.8, 0.046, satin, shadow)
  const fore = new Geometry()
  fore.loft(
    [
      [-0.337, 0.043, 0.044],
      [-0.333, 0.052, 0.053],
      [-0.275, 0.06, 0.059],
      [-0.263, 0.063, 0.063],
    ],
    shadow,
    16,
  )
  fore.tube([0, -0.311, 0], [0, -armLength, 0], 0.045, 0.038, skin, 12)
  for (let j = 0; j < 2; j++)
    fore.oval([s * (0.054 + j * 0.003), -0.316 + j * 0.024, 0], [0.004, 0.007, 0.007], damask, 6)
  return { sleeve, fore }
}

// Each half starts under the jacket, opens over the trousers and overlaps
// the other at the back. Rows at the knee follow the same bend as the leg.
function coatTail(g: Geometry, s: number) {
  const rows = [0.006, -0.049, -0.116, -0.204, -0.32, -0.394, -legLength, -0.536, -0.672, -0.81, -0.891, -0.9]
  const panels = 24
  for (const [i, y] of rows.entries()) {
    const drop = Math.max(0, -y) / 0.9
    const free = Math.min(1, Math.max(0, (-y - 0.042) / 0.072))
    for (let j = 0; j <= panels; j++) {
      const t = j / panels
      const top = mix(0.46, Math.PI, t)
      const a = mix(0.16 + 0.62 * drop, 4.09, t)
      const fold = Math.sin(8 * Math.PI * t + 0.9 * drop)
      const pleat = (0.005 + drop * 0.012) * fold
      const width = (0.12 + 0.081 * drop ** 2 + pleat * (0.5 + 0.5 * drop)) * Math.sin(a)
      const depth = (0.157 + 0.052 * drop + pleat) * Math.cos(a) - 0.048 * drop * t
      const x = mix(0.217 * Math.sin(top) - 0.106, width, free)
      const z = mix(0.147 * Math.cos(top), depth, free)
      const turn = a - 0.37 * Math.cos(8 * Math.PI * t + 0.9 * drop)
      const hem = i === rows.length - 1 || !j
      const k = g.point(
        s * x,
        y + drop * drop * (fold * 0.009 - t * 0.032),
        z,
        hem ? satin : fold < -0.56 ? 0x0b0b15 : fold > 0.61 ? 0x443854 : 0x211d32,
        s * Math.sin(turn),
        0.07,
        Math.cos(turn),
        drop ** 3 * 0.15,
      )
      if (i && j) g.quad(k - panels - 2, k - panels - 1, k, k - 1)
    }
  }
}

function sashEnds(g: Geometry) {
  for (const dir of [-1, 1]) {
    const colors = [shadow, satin, 0x3a3841, wool, shadow]
    for (let i = 0; i <= 10; i++) {
      const t = i / 10
      for (let j = 0; j < colors.length; j++) {
        const across = (j - 2) * (0.009 + 0.006 * Math.sin(Math.PI * t))
        const k = g.point(
          0.004 + across + dir * 0.061 * t - 0.019 * Math.sin(t * 5),
          0.078 - t * (dir > 0 ? 0.395 : 0.486) + t * across * 0.7,
          0.155 + 0.021 * Math.sin(t * 3.2) + 0.008 * Math.sin(j * 1.61) + dir * 0.006,
          colors[j],
          (j - 2) * 0.3,
          0.04,
          1,
          t * t * 0.09,
        )
        if (i && j) g.quad(k - 6, k - 5, k, k - 1)
      }
    }
  }
  star(g, [-0.005, 0.038, 0.177], 0.012, 5)
  // Black feather trim trails from the knot behind the left hip.
  for (let i = 0; i <= 18; i++) {
    const t = i / 18
    const x = -0.089 - 0.03 * Math.sin(t * Math.PI) - 0.008 * t
    const y = -0.018 - t * 0.439
    const z = -0.063 - t * 0.133
    const spread = Math.sin(t * Math.PI)
    const r = (i % 2 ? 0.051 : 0.022) * spread
    const k = g.point(x - r, y - 2 * r, z + r, shadow, -1, 0.3, -0.2)
    g.point(x - 0.025 * spread, y, z - 0.02 * spread, i % 2 ? satin : wool, -0.95, 0.1, -0.7)
    g.point(x + r, y - 1.7 * r, z - 1.5 * r, shadow, -0.55, 0.1, -1)
    if (i) {
      g.quad(k - 3, k - 2, k + 1, k)
      g.quad(k - 2, k - 1, k + 2, k + 1)
    }
  }
}

function dressShoe() {
  const shoe = new Geometry()
  shoe.loft(
    [
      [-0.105, 0, 0, 0, 0.066],
      [-0.105, 0.061, 0.147, 0, 0.069],
      [-0.097, 0.074, 0.159, 0, 0.073],
      [-0.077, 0.074, 0.163, 0, 0.074],
    ],
    0x08090d,
    16,
  )
  const sides = 16
  const toe = shoe.positions.length / 3 + 2 * sides
  shoe.loft(
    [
      [-0.078, 0.074, 0.163, 0, 0.074],
      [-0.065, 0.074, 0.163, 0, 0.074],
      [-0.052, 0.073, 0.155, 0, 0.072],
      [-0.042, 0.073, 0.145, 0, 0.069],
      [-0.029, 0.068, 0.13, 0, 0.056],
      [0.012, 0.064, 0.082, 0, 0.009],
      [0.086, 0.06, 0.059],
      [0.087, 0, 0],
    ],
    0x14151c,
    sides,
  )
  // Reflected light on the polished toe, following its curved vamp.
  for (let i = -3; i <= 3; i++) {
    const at = 4 * (toe + ((i + sides) % sides))
    const light = 0.21 * Math.cos((i * Math.PI) / 8) ** 2
    for (let c = 0; c < 3; c++) shoe.colors[at + c] += light
  }
  return shoe
}

function trousers(s: number) {
  const pants = new Geometry()
  const cloth = 0x29253c
  const n = 20
  pants.loft(
    [
      [-2 * legLength - 0.031, 0.12, 0.128, 0, 0.02],
      [-0.916, 0.117, 0.134, 0, 0.009],
      [-0.881, 0.121, 0.127],
      [-0.846, 0.114, 0.119],
      [-0.791, 0.117, 0.122],
      [-0.662, 0.108, 0.12],
      [-0.527, 0.104, 0.113],
      [-legLength, 0.098, 0.103],
      [-0.406, 0.103, 0.113],
      [-0.351, 0.105, 0.117],
      [-0.257, 0.109, 0.123],
      [-0.167, 0.112, 0.127],
      [-0.124, 0.109, 0.126],
    ],
    cloth,
    n,
  )
  // Close both halves at the pelvis instead of capping each thigh.
  const base = pants.positions.length / 3
  for (let j = 0; j < n; j++) {
    const a = (j * TAU) / n
    const outer = Math.max(0, s * Math.sin(a))
    const inside = Math.min(0, s * Math.sin(a))
    const z = Math.cos(a)
    pants.point(s * (0.214 * outer - 0.106), 0.015 + 0.124 * inside, z * 0.138, cloth, s * outer, inside, z)
    const next = (j + 1) % n
    pants.quad(base - n + j, base - n + next, base + next, base + j)
  }
  coatTail(pants, s)
  creaseFold(pants, s, [-0.767, 0.119, 0.125], -0.95, 0.8, -0.089, satin, shadow)
  creaseFold(pants, s, [-0.85, 0.12, 0.13], -0.86, 0.86, 0.047, satin, shadow)
  if (s < 0) sashEnds(pants)
  pants.oval([s * 0.032, -0.086, 0.152], [0.009, 0.009, 0.005], silver, 7)
  const shin = new Geometry()
  shin.loft(
    [
      [-legLength - 0.034, 0.12, 0.129, 0, 0.02],
      [-legLength - 0.026, 0.121, 0.131, 0, 0.02],
    ],
    shadow,
    n,
  )
  return { pants, shin, shoe: dressShoe() }
}

export function covenantJewelry() {
  const g = new Geometry()
  // Silver spines hug the left helix. The other ear has a pair of black drops.
  const cuff: XYZ[] = []
  for (let i = 0; i <= 12; i++) {
    const a = -0.48 + i * 0.32
    const y = 0.035 * Math.cos(a)
    const z = -0.026 * Math.sin(a)
    const at: XYZ = [-0.126, -0.034 + y, -0.008 + z]
    cuff.push(at)
    if (i < 12)
      g.tube(at, [-0.137, -0.029 + y * 1.26, -0.012 + z * 1.38], 0.0055, 0.0006, silver, 5)
  }
  seam(g, cuff, 0.0038, 0xfdf4e7)
  g.oval([0.118, -0.059, 0.002], [0.009, 0.009, 0.009], shadow, 8)
  for (const dir of [-1, 1]) {
    const z = -0.005 + dir * 0.008
    g.oval([0.121, -0.057, z], [0.006, 0.006, 0.006], shadow, 6)
    g.tube([0.121, -0.057, z], [0.119, -0.083, z], 0.0025, 0.003, shadow, 5)
    g.tube([0.119, -0.083, z], [0.115, -0.117 - dir * 0.01, z + 0.002], 0.004, 0.0007, shadow, 6)
  }
  return g
}

// Leave room for the wide coat panels under the relaxed hand.
export const brokenCovenant = { top: jacket, sleeve, leg: trousers, clearance: 0.035 }
