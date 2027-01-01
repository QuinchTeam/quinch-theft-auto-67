import { armLength, legLength } from "../rig.js"
import { porcelain } from "./camie-face.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { seam, flower } from "./embroidery.js"

const ivory = 0xfff1d5,
  lace = 0xcb8e50,
  gold = 0xf5ad38
const pine = 0x10563c,
  moss = 0x28845c,
  shadow = 0x092d2c
const ribbon = 0x7d442e,
  leather = 0x613625,
  sole = 0x251c23

function sprig(g: Geometry, x: number, y: number, z: number, yaw: number, size: number, pink: boolean) {
  const bloom = new Geometry()
  const s = pink ? 1 : -1
  bloom.tube([0, -size * 1.9, 0], [s * size * 0.34, 0, 0], 0.0016, 0.0011, 0x617451, 5)
  bloom.tube([0, -size * 1.4, 0], [-s * size, -size * 0.72, 0], 0.0037, 0.0003, 0x7a8c5e, 5)
  bloom.tube([0, -size * 1.72, 0], [s * size, -size * 1.15, 0], 0.0033, 0.0003, 0x5e8068, 5)
  flower(bloom, s * size * 0.28, 0, 0, size, pink ? 0xe48e86 : 0xe9b16c)
  g.append(bloom, x, y, z, -yaw)
}

// The cloth passes continuously over the bust, narrowing into the waistband.
// Each row gives the height, width, back depth and extra fabric at the front.
const rows = [
  [0.076, 0.157, 0.109, 0.009],
  [0.12, 0.139, 0.103, 0.003],
  [0.16, 0.132, 0.098, 0.004],
  [0.202, 0.139, 0.105, 0.009],
  [0.249, 0.149, 0.111, 0.012],
  [0.282, 0.158, 0.114, 0.022],
  [0.311, 0.169, 0.116, 0.061],
  [0.349, 0.182, 0.119, 0.108],
  [0.386, 0.186, 0.119, 0.121],
  [0.418, 0.182, 0.115, 0.119],
  [0.449, 0.175, 0.111, 0.09],
  [0.476, 0.175, 0.104, 0.05],
  [0.499, 0.181, 0.097, 0.021],
  [0.519, 0.161, 0.083, 0.008],
  [0.54, 0.119, 0.071, 0.004],
  [0.558, 0.083, 0.058, 0.001],
  [0.583, 0.052, 0.051, 0],
  [0.645, 0.046, 0.047, 0],
  [0.707, 0.055, 0.054, 0],
]
const neckline = 10,
  sash = 5,
  segments = 80

export function bodice(row: number, angle: number, offset = 0): XYZ {
  const [y, rx, rz, extra] = rows[row]
  const dx = Math.sin(angle),
    dz = Math.cos(angle)
  const front = Math.max(0, dz)
  const dip = Math.max(0, 1 - Math.abs(row - neckline) / 2.3)
  const scallop = 0.015 - 0.065 * front ** 26 - 0.05 * dx ** 4
  // Ease the fabric over two rounded panels. Let them meet in a shallow
  // central fold that deepens at the V and vanishes above the neckline.
  const gather = Math.max(0, 1 - Math.abs(row - neckline) / 3.5)
  const curve = 1.24 - front ** 19 * (0.21 + 0.25 * gather)
  const rise = row < 7 ? Math.max(0, 1 - Math.abs(row - sash) / 2.5) : 0
  return [
    dx * (rx + offset),
    y + dip * scallop + rise * (0.016 * front ** 14 - 0.012 * front ** 2),
    dz * (rz + offset) + extra * front ** 1.82 * curve,
  ]
}

export function trim(g: Geometry, row: number, radius: number, tint: number, offset: number) {
  const border: XYZ[] = []
  for (let i = 0; i <= segments; i++) border.push(bodice(row, (i * TAU) / segments, offset))
  seam(g, border, radius, tint)
}

export function camieTorso(color: (row: number, dx: number) => number) {
  const g = new Geometry()
  const rings = rows.map((_, row) => Array.from({ length: segments }, (_, i) => bodice(row, (i * TAU) / segments)))
  for (let j = 1; j < rows.length; j++) {
    for (let i = 0; i <= segments; i++) {
      const a = (i * TAU) / segments
      const col = i % segments
      for (const v of [j - 1, j]) {
        // Both tangents matter where the neckline curves down and inward.
        const prev = rings[Math.max(0, v - 1)][col]
        const next = rings[Math.min(rows.length - 1, v + 1)][col]
        const edge = rings[v][(i + 1) % segments]
        const other = rings[v][(i - 1 + segments) % segments]
        const ux = edge[0] - other[0],
          uy = edge[1] - other[1],
          uz = edge[2] - other[2]
        const vx = next[0] - prev[0],
          vy = next[1] - prev[1],
          vz = next[2] - prev[2]
        const nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx
        const length = Math.max(0.000001, Math.hypot(nx, ny, nz))
        const k = g.point(
          ...rings[v][col],
          color(j, Math.sin(a)),
          (0.82 * nx) / length + 0.18 * Math.sin(a),
          ny / length,
          (0.82 * nz) / length + 0.18 * Math.cos(a),
        )
        if (i && v === j) g.quad(k - 3, k - 2, k, k - 1)
      }
    }
  }
  // A tapered shadow follows the centre of the sweetheart neckline on
  // both outfits. Each end meets the skin, including when seen in profile.
  for (const [row, width] of [[neckline, 0.006], [neckline + 1, 0.0005]]) {
    const [, y, z] = bodice(row, 0, 0.002)
    const k = g.point(-width, y, z, 0xd78271, 0, 0.4, 1)
    g.point(width, y, z, 0xed9f87, 0, 0.4, 1)
    if (row > neckline) g.quad(k - 2, k - 1, k + 1, k)
  }
  return g
}

export function bodiceTop() {
  const g = camieTorso((row, dx) =>
    row <= sash ? (Math.abs(dx) < 0.69 ? pine : shadow) : row <= neckline ? ivory : porcelain,
  )
  trim(g, neckline, 0.009, lace, 0.003)
  trim(g, neckline, 0.003, 0xfff8e3, 0.01)
  trim(g, sash, 0.008, shadow, 0.002)
  trim(g, sash, 0.004, gold, 0.007)
  for (const s of [-1, 1]) {
    // The straps follow the curve of the shoulder onto the upper back.
    const strap: XYZ[] = [
      bodice(10, s * 0.72, 0.008),
      bodice(11, s * 0.74, 0.008),
      bodice(12, s * 0.77, 0.008),
      bodice(13, s * 0.89, 0.008),
      [s * 0.135, 0.531, 0.03],
      [s * 0.136, 0.535, -0.006],
      [s * 0.135, 0.53, -0.043],
      bodice(12, s * 2.41, 0.008),
      bodice(10, s * 2.59, 0.006),
    ]
    seam(g, strap, 0.0125, ivory)
    seam(
      g,
      strap.map(([x, y, z]) => [x + s * 0.009, y + 0.006, z + 0.005]),
      0.0028,
      gold,
    )
    // Curved piping and flowers retain the embroidery from her blouse.
    for (const a of [0.695, 2.43]) {
      const piping: XYZ[] = []
      for (let row = 0; row <= sash; row++) piping.push(bodice(row, s * a, 0.004))
      seam(g, piping, 0.0046, 0xf0af4c)
    }
    for (const a of [0.23, 0.45, 0.66]) {
      const angle = s * a
      const [x, y, z] = bodice(neckline, angle, 0.011)
      const [, below, depth] = bodice(neckline - 1, angle, 0.013)
      flower(g, x, y * 0.52 + below * 0.48, z * 0.52 + depth * 0.48, 0.013, gold, angle)
    }
    sprig(g, ...bodice(8, s * 0.72, 0.008), s * 0.72, 0.017, true)
    sprig(g, ...bodice(7, s * 0.92, 0.008), s * 0.92, 0.011, false)
    sprig(g, ...bodice(9, s * 0.92, 0.008), s * 0.92, 0.009, false)
    seam(
      g,
      [
        [0, 0.495, 0.136],
        [s * 0.036, 0.511, 0.116],
        [s * 0.062, 0.537, 0.083],
        [s * 0.057, 0.565, 0.05],
        [s * 0.056, 0.584, 0.017],
        [s * 0.052, 0.585, -0.015],
        [s * 0.04, 0.587, -0.043],
        [0, 0.584, -0.054],
      ],
      0.0037,
      gold,
    )
  }
  g.oval([0, 0.49, 0.143], [0.016, 0.022, 0.006], gold, 12)
  g.oval([0, 0.489, 0.149], [0.011, 0.016, 0.005], pine, 10)
  g.oval([0.003, 0.494, 0.154], [0.003, 0.004, 0.002], 0x74ffd4, 6)
  for (const j of [2, 3, 4]) g.oval(bodice(j, 0, 0.006), [0.009, 0.009, 0.005], gold, 8)
  flower(g, ...bodice(neckline, 0, 0.013), 0.019, 0xffb8a7)
  return g
}

export function bareArm(s: number) {
  const sleeve = new Geometry()
  sleeve.loft(
    [
      [-armLength - 0.299, 0.027, 0.029],
      [-armLength - 0.225, 0.034, 0.037],
      [-armLength - 0.124, 0.042, 0.044],
      [-armLength - 0.067, 0.046, 0.046],
      [-armLength - 0.031, 0.041, 0.043],
      [-armLength, 0.043, 0.044],
      [-armLength + 0.029, 0.042, 0.044],
      [-0.303, 0.043, 0.046],
      [-0.24, 0.047, 0.049],
      [-0.177, 0.048, 0.051, -s * 0.009],
      [-0.11, 0.048, 0.053, -s * 0.02],
      [-0.055, 0.053, 0.058, -s * 0.029],
      [-0.009, 0.057, 0.061, -s * 0.036],
      [0.019, 0.053, 0.058, -s * 0.041],
      [0.04, 0.045, 0.05, -s * 0.052],
      [0.054, 0.032, 0.034, -s * 0.066],
      [0.061, 0, 0, -s * 0.079],
    ],
    porcelain,
    22,
  )
  const fore = new Geometry()
  fore.tube([0, -0.28, 0], [0, -armLength, 0], 0.028, 0.026, porcelain, 14)
  if (s > 0) {
    for (const y of [-0.32, -0.303]) fore.tube([0, y, 0], [0, y + 0.01, 0], 0.034, 0.034, gold, 16)
    fore.oval([0.03, -0.31, 0], [0.005, 0.009, 0.009], 0xffedbd, 7)
  }
  return { sleeve, fore }
}

export function skirt() {
  const g = new Geometry()
  // Box pleats open from the waistband. The two fine stripes are part of
  // the same surface so their edges follow every fold as the legs separate.
  const pleats = 18
  const profile = [
    [-0.297, 0.294, 0.216, shadow],
    [-0.288, 0.292, 0.215, 0xffc353],
    [-0.278, 0.291, 0.214, pine],
    [-0.265, 0.288, 0.212, 0xe69832],
    [-0.257, 0.286, 0.208, pine],
    [-0.184, 0.268, 0.193, pine],
    [-0.108, 0.256, 0.18, pine],
    [-0.048, 0.251, 0.169, pine],
    [0.006, 0.232, 0.153, pine],
    [0.056, 0.188, 0.133, pine],
    [0.094, 0.156, 0.117, pine],
    [0.117, 0.143, 0.107, pine],
  ]
  for (let row = 1; row < profile.length; row++) {
    for (let j = 0; j <= pleats * 5; j++) {
      const fold = j % 5
      for (const side of [0, 1]) {
        const [y, width, depth] = profile[row - 1 + side]
        const a = ((j - fold + [0, 0.52, 1.13, 1.37, 4.33][fold]) * TAU) / (pleats * 5)
        const open = (0.14 - y) / 0.437
        const seat = Math.max(0, -Math.cos(a)) ** 2 * Math.exp(-((y + 0.075) ** 2) / 0.012)
        const pleat = (0.009 + 0.013 * open) * [0.13, -0.63, -0.51, 0.17, 0.13][fold]
        const normal = a + [0.48, 0.45, -0.58, -0.37, 0.05][fold]
        const base = profile[row - 1][3]
        const tint = base !== pine ? base : [pine, shadow, shadow, moss, pine][fold]
        const k = g.point(
          (width + pleat) * Math.sin(a),
          y + 0.006 * open * Math.cos(a * 3),
          (depth + pleat) * Math.cos(a) - 0.079 * seat,
          tint,
          Math.sin(normal),
          0.28 + 0.88 * seat * Math.sin((y + 0.075) * 15),
          Math.cos(normal),
        )
        if (j && side) g.quad(k - 3, k - 2, k, k - 1)
      }
    }
  }
  g.loft(
    [
      [0.08, 0.168, 0.128],
      [0.127, 0.145, 0.111],
      [0.132, 0.135, 0.101],
    ],
    shadow,
    32,
  )
  g.loft(
    [
      [0.089, 0.165, 0.127],
      [0.119, 0.152, 0.117],
    ],
    moss,
    32,
  )
  for (const s of [-1, 1]) {
    g.oval([s * 0.073, 0.104, 0.111], [0.008, 0.008, 0.006], gold, 9)
    seam(
      g,
      [
        [s * 0.018, 0.11, -0.132],
        [s * 0.066, 0.146, -0.129],
        [s * 0.084, 0.112, -0.133],
        [s * 0.067, 0.084, -0.144],
        [s * 0.016, 0.11, -0.132],
      ],
      0.016,
      moss,
    )
  }
  flower(g, 0, 0.109, -0.163, 0.031, 0xffe5b1, Math.PI)
  return g
}

export function camieLeg(s: number, color: number, sides = 18) {
  const pants = new Geometry()
  pants.loft(
    [
      [-legLength * 2, 0.041, 0.049],
      [-0.821, 0.04, 0.044],
      [-0.75, 0.045, 0.052, 0, -0.003],
      [-0.634, 0.066, 0.072, 0, -0.011],
      [-0.59, 0.067, 0.074, 0, -0.009],
      [-0.522, 0.057, 0.064],
      [-legLength, 0.057, 0.065],
      [-0.403, 0.065, 0.072],
      [-0.335, 0.074, 0.088],
      [-0.284, 0.084, 0.096, s * 0.002],
      [-0.204, 0.102, 0.106, s * 0.009, -0.001],
    ],
    color,
    sides,
  )
  return pants
}

export function stockings(s: number) {
  const pants = camieLeg(s, 0x39273d)
  // Fitted shorts underneath the pleated shell cover the full climbing stride.
  pants.loft(
    [
      [-0.27, 0.093, 0.105, s * 0.004],
      [-0.18, 0.114, 0.126, s * 0.009, -0.007],
      [-0.06, 0.11, 0.14, -s * 0.002, -0.027],
      [0.03, 0.092, 0.115, -s * 0.022, -0.013],
      [0.099, 0.077, 0.088, -s * 0.033],
    ],
    0x102c2a,
    18,
  )
  const shin = new Geometry()
  shin.loft(
    [
      [-0.469, 0.048, 0.052],
      [-0.386, 0.049, 0.054],
      [-0.353, 0.056, 0.058],
      [-0.341, 0.049, 0.054],
      [-0.327, 0.06, 0.064],
      [-0.305, 0.057, 0.064],
      [-0.295, 0.061, 0.065],
      [-0.293, 0.049, 0.053],
    ],
    ivory,
    18,
  )
  shin.loft(
    [
      [-0.311, 0.058, 0.065],
      [-0.303, 0.061, 0.066],
    ],
    lace,
    18,
  )
  const shoe = new Geometry()
  shoe.loft(
    [
      [-0.105, 0, 0, 0, 0.058],
      [-0.105, 0.057, 0.125, 0, 0.058],
      [-0.1, 0.067, 0.145, 0, 0.06],
      [-0.078, 0.07, 0.147, 0, 0.06],
      [-0.069, 0.066, 0.144, 0, 0.06],
    ],
    sole,
    18,
  )
  shoe.loft(
    [
      [-0.077, 0.067, 0.144, 0, 0.06],
      [-0.047, 0.067, 0.144, 0, 0.06],
      [-0.025, 0.065, 0.135, 0, 0.054],
      [0.014, 0.061, 0.091, 0, 0.011],
      [0.045, 0.058, 0.068],
      [0.094, 0.059, 0.064],
      [0.098, 0.043, 0.049],
    ],
    leather,
    18,
  )
  shoe.loft(
    [
      [-0.077, 0.07, 0.147, 0, 0.06],
      [-0.069, 0.069, 0.146, 0, 0.06],
    ],
    0x9b6548,
    18,
  )
  shoe.loft(
    [
      [0.036, 0.061, 0.072],
      [0.07, 0.062, 0.07],
    ],
    ribbon,
    18,
  )
  seam(
    shoe,
    [
      [s * 0.057, 0.041, 0.002],
      [s * 0.057, 0.041, 0.035],
      [s * 0.057, 0.071, 0.035],
      [s * 0.057, 0.071, 0.002],
      [s * 0.057, 0.041, 0.002],
    ],
    0.0045,
    gold,
  )
  for (const j of [-1, 1])
    seam(
      shoe,
      [
        [j * 0.064, -0.065, 0.099],
        [j * 0.051, -0.031, 0.124],
        [0, -0.009, 0.137],
      ],
      0.0038,
      0x92583c,
    )
  // Two curved straps over the instep, with the brass clasps on the outside.
  for (const [y, z] of [[0.048, 0.071], [0.012, 0.096]]) {
    const strap: XYZ[] = []
    for (let i = -6; i <= 6; i++) {
      const a = i * 0.19
      strap.push([0.067 * Math.sin(a), y + 0.006 * Math.sin(a), z * Math.cos(a)])
    }
    seam(shoe, strap, 0.009, ribbon)
    shoe.oval([s * 0.038, y + s * 0.003, z * 0.86], [0.012, 0.011, 0.009], gold, 8)
  }
  return { pants, shin, shoe }
}
