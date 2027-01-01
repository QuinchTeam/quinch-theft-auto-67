import type { Material } from "@babylonjs/core/Materials/material.js"
import { armLength, legLength, type TravelerRig } from "../rig.js"
import { skin } from "./face.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { creaseFold, seam } from "./embroidery.js"
import { Spring } from "../../animation/motion.js"

const shell = 0x6086cb,
  shoulder = 0x5478ba,
  piping = 0x97b8f5
const rib = 0x12131b,
  shirt = 0x17171d,
  zipper = 0xeff0fc,
  rubber = 0x15161a
const canvas = 0x282838,
  pocket = 0x39384a,
  crease = 0x121322
const leather = 0x17181f,
  polish = 0x383940

// Tailor the jacket around the T-shirt, leaving the front panels open.
// Rows are height, width, depth and the opening angle from the centre.
const panels = [
  [0.021, 0.242, 0.169, 0.405],
  [0.079, 0.228, 0.16, 0.34],
  [0.097, 0.232, 0.158, 0.36],
  [0.14, 0.223, 0.154, 0.39],
  [0.235, 0.223, 0.151, 0.46],
  [0.361, 0.242, 0.158, 0.46],
  [0.439, 0.255, 0.153, 0.412],
  [0.487, 0.259, 0.146, 0.37],
  [0.534, 0.238, 0.127, 0.343],
  [0.561, 0.17, 0.112, 0.49],
  [0.568, 0.094, 0.096, 1.04],
]

function jacket(g: Geometry, detailed: boolean) {
  for (const s of [-1, 1]) {
    const teeth: XYZ[] = []
    for (const [y, rx, rz, open] of panels) {
      const x = s * rx * Math.sin(open),
        z = rz * Math.cos(open)
      teeth.push([x, y, z])
    }
    for (let row = 1; row < panels.length; row++) {
      const tone = row === 1 ? rib : row > 7 ? shoulder : shell
      for (let j = 0; j <= 14; j++) {
        for (let v = 0; v < 2; v++) {
          const [y, rx, rz, open] = panels[row - 1 + v]
          const angle = s * (open + ((Math.PI - open) * j) / 14)
          const x = Math.sin(angle),
            z = Math.cos(angle)
          const k = g.point(x * rx, y, z * rz, tone, x, row >= 9 ? 0.91 : row === 2 ? -0.49 : 0, z)
          if (j && v) g.quad(k - 3, k - 2, k, k - 1)
        }
      }
    }
    seam(g, teeth, 0.008, 0x101427)
    seam(
      g,
      teeth.map(([x, y, z]) => [x - 0.004 * s, y, z + 0.003]),
      detailed ? 0.0035 : 0.0045,
      detailed ? 0xa2adc6 : 0xd5d9e2,
    )
    if (detailed) {
      for (let j = 1; j < teeth.length; j++) {
        const [x0, y0, z0] = teeth[j - 1],
          [x1, y1, z1] = teeth[j]
        const count = Math.round((y1 - y0) / 0.014)
        for (let k = 0; k < count; k++) {
          const t = (k + 0.5) / count
          const x = x0 + (x1 - x0) * t,
            y = y0 + (y1 - y0) * t,
            z = z0 + (z1 - z0) * t + 0.005
          g.tube([x, y, z], [x - 0.009 * s, y, z], 0.0032, 0.0027, zipper, 4)
        }
      }
    }
    // Slanted welt pockets and sleeve gussets.
    seam(
      g,
      [
        [s * 0.107, 0.112, 0.131],
        [s * 0.144, 0.181, 0.114],
        [s * 0.173, 0.232, 0.091],
      ],
      0.011,
      rib,
    )
    seam(
      g,
      [
        [s * 0.107, 0.116, 0.139],
        [s * 0.145, 0.187, 0.119],
        [s * 0.175, 0.234, 0.094],
      ],
      0.003,
      piping,
    )
    seam(
      g,
      [
        [s * 0.18, 0.48, 0.105],
        [s * 0.21, 0.445, 0.092],
        [s * 0.205, 0.36, 0.084],
        [s * 0.192, 0.31, 0.088],
      ],
      0.004,
      shoulder,
    )
    seam(
      g,
      [
        [s * 0.08, 0.559, 0.096],
        [s * 0.116, 0.594, 0.032],
        [s * 0.097, 0.595, -0.064],
        [0, 0.598, -0.098],
      ],
      0.024,
      rib,
    )
    seam(
      g,
      [
        [s * 0.083, 0.573, 0.096],
        [s * 0.115, 0.609, 0.031],
        [s * 0.098, 0.609, -0.063],
        [0, 0.614, -0.099],
      ],
      0.005,
      piping,
    )
  }
  g.tube([0.076, 0.081, 0.151], [0.088, 0.047, 0.157], 0.009, 0.008, zipper, 6)
  g.tube([0.085, 0.06, 0.166], [0.092, 0.028, 0.165], 0.006, 0.007, 0x434651, 5)
  // Small woven chest tab.
  const patch = new Geometry()
  for (const [y, rx, ry, color, z] of [
    [0.036, 0.036, 0.036, 0xeee5d4, 0],
    [0.036, 0.031, 0.031, 0x273745, 0.003],
    [-0.025, 0.046, 0.016, 0xe6dec9, 0],
    [-0.025, 0.042, 0.012, 0x293242, 0.003],
  ]) {
    if (y > 0) patch.oval([0, y, z], [rx, ry, 0.005], color, 18)
    else
      patch.loft(
        [
          [y - ry, rx, 0.006, 0, z],
          [y + ry, rx, 0.006, 0, z],
        ],
        color,
        16,
      )
  }
  for (let i = -2; i <= 2; i++)
    patch.tube(
      [0.014 * i - 0.003, -0.032, 0.01],
      [0.014 * i + 0.002, -0.018, 0.01],
      0.003,
      0.003,
      0xf4dfad,
      5,
    )
  seam(
    patch,
    [
      [-0.022, 0.03, 0.009],
      [-0.005, 0.05, 0.009],
      [0.006, 0.035, 0.009],
      [0.013, 0.042, 0.009],
      [0.022, 0.03, 0.009],
    ],
    0.003,
    0xffedc9,
  )
  patch.tube([-0.015, 0.022, 0.009], [0.016, 0.022, 0.009], 0.0025, 0.0025, 0xe9e7da, 5)
  g.append(patch, -0.15, 0.387, 0.129, 0.45)
}

function yoke(g: Geometry) {
  // Small embroidered sunset and surf on the back panel.
  // Keep the motif tonal, just below the double-stitched yoke.
  for (const s of [-1, 1]) {
    for (const dy of [0, 0.009]) {
      seam(
        g,
        [
          [0, 0.468 + dy, -0.154],
          [0.096 * s, 0.463 + dy, -0.142],
          [0.174 * s, 0.445 + dy, -0.114],
          [0.224 * s, 0.43 + dy, -0.079],
        ],
        0.0025,
        dy ? piping : 0x4c6992,
      )
    }
    seam(
      g,
      [
        [0.166 * s, 0.449, -0.119],
        [0.157 * s, 0.36, -0.124],
        [0.129 * s, 0.204, -0.123],
        [0.13 * s, 0.076, -0.129],
      ],
      0.004,
      0x59789e,
    )
    seam(
      g,
      [
        [0.134 * s, 0.445, -0.131],
        [0.118 * s, 0.37, -0.14],
        [0.095 * s, 0.2, -0.135],
      ],
      0.003,
      0x7896c1,
    )
  }
  g.oval([0, 0.408, -0.157], [0.018, 0.018, 0.003], 0x89a5ca, 12)
  for (let i = 0; i < 2; i++) {
    const wave: XYZ[] = []
    for (let j = -5; j <= 5; j++) wave.push([0.006 * j, 0.397 - i * 0.008 + 0.003 * Math.sin(1.2 * j), -0.16])
    seam(g, wave, 0.003, 0x435e80)
  }
}

export function bomber(detailed: boolean) {
  const g = new Geometry()
  // Turn the hem back toward the waistband. This closes the underside
  // when the cloth rides up over a high knee.
  g.loft(
    [
      [-0.012, 0.242, 0.169],
      [0.004, 0.194, 0.118],
    ],
    crease,
    22,
  )
  g.loft(
    [
      [-0.012, 0.242, 0.169],
      [0.011, 0.236, 0.163],
      [0.064, 0.194, 0.132],
      [0.14, 0.195, 0.136],
      [0.248, 0.202, 0.131],
      [0.376, 0.22, 0.143],
      [0.463, 0.219, 0.14],
      [0.521, 0.186, 0.124],
      [0.563, 0.096, 0.094],
      [0.581, 0.075, 0.074],
    ],
    shirt,
    22,
  )
  g.loft(
    [
      [-0.006, 0.243, 0.17],
      [-0.002, 0.242, 0.169],
    ],
    0x15151e,
    22,
  )
  g.loft(
    [
      [0.542, 0.077, 0.072],
      [0.63, 0.06, 0.064],
      [0.719, 0.068, 0.065],
    ],
    skin,
    14,
  )
  g.loft(
    [
      [0.563, 0.097, 0.097],
      [0.579, 0.083, 0.082],
      [0.58, 0.068, 0.07],
    ],
    0x22232d,
    20,
  )
  for (const s of [-1, 1]) {
    seam(
      g,
      [
        [0, 0.355, 0.155],
        [s * 0.032, 0.44, 0.149],
        [s * 0.058, 0.526, 0.122],
        [s * 0.063, 0.569, 0.08],
        [s * 0.068, 0.586, 0.049],
        [s * 0.072, 0.589, -0.008],
        [s * 0.051, 0.587, -0.056],
        [0, 0.585, -0.076],
      ],
      0.004,
      zipper,
    )
  }
  g.tube([0, 0.37, 0.158], [0, 0.292, 0.16], 0.006, 0.006, 0xf8f1e6, 8)
  g.tube([-0.024, 0.344, 0.16], [0.024, 0.344, 0.16], 0.0055, 0.0055, 0xffffff, 8)
  g.loft(
    [
      [0.016, 0.22, 0.16],
      [0.066, 0.207, 0.148],
    ],
    leather,
    24,
  )
  const buckle: XYZ[] = []
  for (let i = 0; i <= 18; i++)
    buckle.push([0.052 * Math.sin((TAU * i) / 18), 0.041 + 0.021 * Math.cos((TAU * i) / 18), 0.163])
  seam(g, buckle, 0.007, zipper)
  g.tube([-0.039, 0.044, 0.163], [0.038, 0.044, 0.163], 0.003, 0.004, zipper)
  jacket(g, detailed)
  yoke(g)
  return g
}

export function denimSleeve(s: number) {
  const sleeve = new Geometry()
  sleeve.loft(
    [
      [-armLength - 0.25, 0.059, 0.058],
      [-armLength - 0.22, 0.068, 0.065],
      [-armLength - 0.201, 0.062, 0.061],
      [-armLength - 0.177, 0.073, 0.071],
      [-armLength - 0.145, 0.069, 0.069],
      [-armLength - 0.096, 0.08, 0.078],
      [-armLength - 0.068, 0.074, 0.074],
      [-armLength - 0.033, 0.077, 0.078],
      [-armLength, 0.075, 0.078],
      [-armLength + 0.033, 0.076, 0.078],
      [-0.289, 0.081, 0.084],
      [-0.27, 0.077, 0.081],
      [-0.192, 0.086, 0.09],
      [-0.151, 0.092, 0.096],
    ],
    shell,
    16,
  )
  // The yoke wraps over each shoulder. The inside of the seam follows
  // the chest as the outside of the sleeve rolls with the arm.
  sleeve.loft(
    [
      [-0.151, 0.092, 0.096],
      [-0.143, 0.093, 0.097],
    ],
    piping,
    16,
  )
  sleeve.loft(
    [
      [-0.143, 0.093, 0.097],
      [-0.125, 0.095, 0.099],
    ],
    shell,
    16,
  )
  sleeve.loft(
    [
      [-0.125, 0.095, 0.099],
      [-0.083, 0.099, 0.104],
    ],
    shell,
    16,
  )
  sleeve.loft(
    [
      [-0.083, 0.099, 0.104],
      [-0.055, 0.102, 0.11],
      [-0.006, 0.104, 0.114, -s * 0.006],
      [0.039, 0.092, 0.102, -s * 0.014],
      [0.067, 0.073, 0.08, -s * 0.023],
      [0.086, 0.045, 0.05, -s * 0.032],
      [0.092, 0, 0, -s * 0.042],
    ],
    shoulder,
    16,
  )
  creaseFold(sleeve, s, [-0.27, 0.081, 0.084], -0.1, 1.8, 0.05, 0x658acb, 0x354881)
  creaseFold(sleeve, s, [-0.405, 0.077, 0.077], -0.8, 1.32, -0.053, 0x7f9ddd, 0x304279)
  creaseFold(sleeve, s, [-0.523, 0.072, 0.072], 0.1, 2.3, 0.032, 0x7599d5, 0x394e89)
  creaseFold(sleeve, s, [-0.558, 0.068, 0.069], -1.1, 0.74, -0.027, 0x7093cd, 0x334379)
  const fore = new Geometry()
  fore.loft(
    [
      [-0.28, 0.052, 0.052],
      [-0.23, 0.068, 0.066],
      [-0.22, 0.072, 0.068],
    ],
    rib,
    12,
  )
  fore.loft(
    [
      [-0.259, 0.061, 0.061],
      [-0.249, 0.065, 0.065],
    ],
    0x31333b,
    12,
  )
  fore.tube([0, -0.235, 0], [0, -armLength, 0], 0.047, 0.038, skin, 12)
  if (s < 0) {
    fore.loft(
      [
        [-0.316, 0.046, 0.047],
        [-0.283, 0.049, 0.049],
      ],
      rubber,
      12,
    )
    fore.oval([-0.044, -0.299, 0], [0.014, 0.029, 0.026], zipper, 10)
    fore.oval([-0.052, -0.299, 0], [0.01, 0.023, 0.021], 0x132330, 10)
    fore.tube([-0.063, -0.309, 0.006], [-0.063, -0.294, -0.006], 0.002, 0.002, piping, 5)
  }
  return { sleeve, fore }
}

export function cargos(s: number) {
  const leg = new Geometry()
  const n = 16
  leg.loft(
    [
      [-2 * legLength - 0.016, 0.096, 0.107, 0, 0.015],
      [-legLength - 0.402, 0.107, 0.111],
      [-legLength - 0.359, 0.105, 0.103],
      [-legLength - 0.336, 0.1, 0.112],
      [-legLength - 0.309, 0.102, 0.104],
      [-legLength - 0.275, 0.1, 0.11],
      [-legLength - 0.176, 0.102, 0.115],
      [-legLength - 0.138, 0.105, 0.113],
      [-legLength - 0.084, 0.1, 0.105],
      [-legLength - 0.043, 0.095, 0.102],
      [-legLength, 0.088, 0.089],
      [-legLength + 0.045, 0.097, 0.101],
      [-0.378, 0.101, 0.108],
      [-0.268, 0.104, 0.114],
      [-0.175, 0.108, 0.118],
      [-0.127, 0.106, 0.118],
    ],
    canvas,
    n,
  )
  // Both trouser legs meet along a shared crotch curve. The centre seam
  // stays on the pelvis when the thighs move in opposite directions.
  const half = n / 2
  const base = leg.positions.length / 3 - n
  for (let j = 0; j < n; j++) {
    const a = (j * Math.PI) / half
    const dx = Math.sin(a),
      dz = Math.cos(a)
    const outer = Math.max(0, s * dx)
    leg.point(
      s * (0.213 * outer - 0.106),
      -0.016 + 0.097 * Math.min(0, s * dx),
      dz * 0.134,
      canvas,
      s * outer,
      Math.min(0, s * dx),
      dz,
    )
    const k = (j + 1) % n
    leg.quad(base + j, base + k, base + k + n, base + j + n)
  }
  for (let j = 0; j <= half; j++) {
    const a = (j * Math.PI) / half
    const dx = s * Math.sin(a),
      dz = Math.cos(a)
    const k = leg.point(0.199 * dx - s * 0.106, 0.103, 0.125 * dz, canvas, dx, 0, dz)
    if (j) leg.quad(base + n + ((n + s * (j - 1)) % n), base + n + ((n + s * j) % n), k, k - 1)
  }
  leg.tube([s * 0.093, -0.106, 0.01], [s * 0.082, -0.401, 0.01], 0.006, 0.005, crease)
  for (const [y, rx, rz, start, end, slope] of [
    [-0.368, 0.104, 0.111, -1.1, 0.78, 0.052],
    [-0.523, 0.101, 0.109, -0.48, 1.5, -0.049],
    [-0.765, 0.105, 0.111, 0.12, 2.4, 0.066],
    [-0.812, 0.107, 0.111, -0.92, 0.84, -0.048],
    [-0.851, 0.108, 0.111, -0.43, 1.51, 0.046],
  ]) creaseFold(leg, s, [y, rx, rz], start, end, slope, 0x444152, crease)
  // Stitched patch pockets across the seat, above the side cargo flaps.
  const welt: XYZ[] = [
    [-s * 0.061, -0.043, -0.134],
    [0, -0.047, -0.132],
    [s * 0.061, -0.037, -0.109],
  ]
  seam(leg, welt, 0.006, crease)
  seam(
    leg,
    [welt[0], [-s * 0.054, -0.137, -0.106], [0, -0.153, -0.121], [s * 0.055, -0.132, -0.105], welt[2]],
    0.0028,
    0x3a3b42,
  )
  leg.tube([-s * 0.028, -0.068, -0.132], [s * 0.016, -0.064, -0.13], 0.003, 0.003, pocket, 6)
  leg.loft(
    [
      [-0.311, 0.011, 0.063, s * 0.091, 0.012],
      [-0.29, 0.023, 0.078, s * 0.094, 0.012],
      [-0.161, 0.021, 0.082, s * 0.102, 0.012],
    ],
    pocket,
    8,
  )
  leg.loft(
    [
      [-0.21, 0.024, 0.084, s * 0.105, 0.012],
      [-0.162, 0.024, 0.081, s * 0.105, 0.012],
      [-0.153, 0, 0, s * 0.105, 0.012],
    ],
    crease,
    10,
  )
  for (const j of [-1, 1]) leg.oval([s * 0.128, -0.188, j * 0.042], [0.003, 0.005, 0.005], zipper, 6)

  seam(
    leg,
    [
      [s * 0.082, -0.118, 0.087],
      [s * 0.025, -0.144, 0.117],
      [-s * 0.024, -0.148, 0.118],
    ],
    0.005,
    crease,
  )
  if (s < 0) {
    seam(
      leg,
      [
        [s * 0.081, -0.116, 0.088],
        [s * 0.024, -0.142, 0.121],
        [-s * 0.024, -0.146, 0.121],
      ],
      0.0025,
      zipper,
    )
    leg.tube([0.024, -0.146, 0.122], [0.021, -0.175, 0.123], 0.004, 0.005, zipper, 5)
  } else {
    for (const drop of [0.104, 0.15]) {
      let last: XYZ | undefined
      for (let k = 0; k <= 30; k++) {
        const t = k / 30
        const a = 0.05 + 1.94 * t
        const point: XYZ = [0.146 * Math.sin(a), 0.026 - drop * Math.sin(Math.PI * t), 0.154 * Math.cos(a)]
        if (last) leg.tube(last, point, 0.0062, 0.0053, k % 2 ? zipper : 0x999fb3, 6)
        last = point
      }
    }
  }
  const shin = new Geometry()
  shin.loft(
    [
      [-0.475, 0.098, 0.11, 0, 0.016],
      [-0.462, 0.103, 0.11, 0, 0.013],
    ],
    crease,
    16,
  )
  shin.loft(
    [
      [-0.346, 0.103, 0.109],
      [-0.339, 0.104, 0.108],
    ],
    pocket,
    16,
  )

  const shoe = new Geometry()
  shoe.loft(
    [
      [-0.105, 0, 0, 0, 0.068],
      [-0.105, 0.053, 0.127, 0, 0.068],
      [-0.097, 0.076, 0.156, 0, 0.069],
      [-0.085, 0.078, 0.157, 0, 0.069],
      [-0.073, 0.076, 0.154, 0, 0.069],
    ],
    0x0f1016,
    14,
  )
  shoe.loft(
    [
      [-0.088, 0.079, 0.157, 0, 0.069],
      [-0.058, 0.079, 0.158, 0, 0.069],
      [-0.028, 0.074, 0.142, 0, 0.063],
      [0.002, 0.068, 0.101, 0, 0.026],
      [0.04, 0.063, 0.072, 0, -0.004],
      [0.048, 0, 0, 0, -0.01],
    ],
    leather,
    16,
  )
  shoe.loft(
    [
      [-0.063, 0.081, 0.159, 0, 0.069],
      [-0.052, 0.08, 0.16, 0, 0.069],
    ],
    polish,
    16,
  )
  shoe.oval([0, -0.013, -0.063], [0.061, 0.043, 0.028], leather, 12)
  shoe.oval([0, 0.011, -0.076], [0.039, 0.025, 0.015], polish, 9)
  for (const j of [-1, 1]) {
    seam(
      shoe,
      [
        [j * 0.062, -0.036, -0.024],
        [j * 0.071, -0.028, 0.057],
        [j * 0.069, -0.045, 0.12],
      ],
      0.013,
      leather,
    )
    seam(
      shoe,
      [
        [j * 0.054, -0.031, 0.165],
        [j * 0.04, 0.017, 0.065],
      ],
      0.008,
      polish,
    )
  }
  for (let j = 0; j < 4; j++)
    shoe.tube(
      [-0.038, 0.029 - j * 0.012, 0.076 + j * 0.022],
      [0.038, 0.029 - j * 0.012, 0.076 + j * 0.022],
      0.006,
      0.006,
      0x35373c,
      6,
    )

  return { pants: leg, shin, shoe }
}

// A folded square tied to the right belt loop. Place the print directly
// on the pleated surface, so its border and diamonds move with the fabric.
export function bandana(material: Material, rig: TravelerRig, local: boolean) {
  const g = new Geometry()
  const ink = 0x171823,
    pearl = 0xd5d5d9
  function fold(u: number, v: number, lift = 0): XYZ {
    const half = 0.019 + 0.05 * Math.min(1, v * 4, (1 - v) * 3.9)
    const ridge = 0.011 * Math.cos(4.5 * u + v * 3.6) + lift
    return [
      0.033 * Math.sin(Math.PI * v) + u * half * 0.63 + ridge * 0.8,
      -0.43 * v + 0.022 * Math.abs(u) * v,
      -0.108 * Math.sin(v * 1.9) + u * half * 0.78 - ridge * 0.63,
    ]
  }
  for (let row = 0; row <= 22; row++) {
    for (let j = 0; j <= 12; j++) {
      const u = j / 6 - 1,
        v = row / 22
      const k = g.point(
        ...fold(u, v),
        j % 4 ? ink : 0x2e2e37,
        0.75,
        0.1 * u,
        -0.61 + 0.42 * Math.sin(4.5 * u + v * 3.6),
      )
      if (row && j) g.quad(k - 14, k - 13, k, k - 1)
    }
  }
  for (const s of [-1, 1]) {
    const hem: XYZ[] = []
    for (let j = 0; j <= 20; j++) {
      const v = 0.05 + 0.045 * j
      hem.push(fold(0.87 * s, v, 0.003))
      if (local && j % 2) g.oval(fold(0.7 * s, v, 0.003), [0.003, 0.004, 0.003], pearl, 5)
    }
    seam(g, hem, 0.0025, pearl)
  }
  for (const v of [0.23, 0.5, 0.77]) {
    const line: XYZ[] = []
    for (let j = 0; j <= 16; j++) {
      const a = (TAU * j) / 16
      line.push(fold(0.49 * Math.cos(a) ** 3, v + 0.099 * Math.sin(a) ** 3, 0.0035))
    }
    seam(g, line, 0.0031, pearl)
    g.oval(fold(0, v, 0.005), [0.007, 0.009, 0.006], pearl, 6)
  }
  g.oval([0, 0, 0], [0.029, 0.028, 0.025], ink)
  const mesh = g.mesh("paisley bandana", material, rig.sides[1].leg.upper.node)
  mesh.position.set(0.107, 0.002, -0.053)
  const flutter = new Spring(14, 0.61)
  function follow(
    time: number,
    dt: number,
    motion: number,
    pace: number,
    turn: number,
    sway: number,
    air: number,
  ) {
    mesh.rotation.x = flutter.follow(
      0.04 + 0.02 * Math.sin(time * 3) + 0.12 * motion + 0.18 * pace + 0.13 * sway + 0.2 * air,
      dt,
    )
    mesh.rotation.z = 0.047 + 0.09 * Math.abs(turn) + 0.057 * motion
  }
  return { mesh, follow }
}
