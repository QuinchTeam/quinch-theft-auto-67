import { Geometry, type XYZ } from "../../rendering/geometry.js"
import { armLength, legLength } from "../rig.js"
import { seam } from "./embroidery.js"
import { quinchSkin } from "./quinch-face.js"

const cotton = 0x282832
const shade = 0x1b1b22
const piping = 0x393942
const black = 0x101218
const denim = 0x18191f

// Each panel wraps around the projecting belly. Keep the buttons, holes and
// folded placket on the same contour, including under the hem.
const shirt: [height: number, width: number, depth: number, x: number, forward: number][] = [
  [-0.426, 0.244, 0.21, 0, 0.035],
  [-0.405, 0.318, 0.274, 0, 0.058],
  [-0.364, 0.39, 0.339, 0, 0.069],
  [-0.303, 0.45, 0.391, 0, 0.081],
  [-0.216, 0.481, 0.42, 0, 0.089],
  [-0.118, 0.488, 0.431, 0, 0.093],
  [-0.002, 0.477, 0.42, 0, 0.085],
  [0.112, 0.457, 0.396, 0, 0.069],
  [0.222, 0.437, 0.349, 0, 0.052],
  [0.303, 0.426, 0.318, 0, 0.042],
  [0.352, 0.423, 0.307, 0, 0.037],
  [0.421, 0.417, 0.28, 0, 0.025],
  [0.49, 0.39, 0.246, 0, 0.013],
  [0.54, 0.337, 0.218, 0, 0.006],
  [0.578, 0.256, 0.194, 0, 0],
  [0.591, 0.185, 0.157, 0, 0],
]

function collar(g: Geometry, s: number) {
  // A little exposed throat inside the V, then a turned-over cotton flap.
  const edge: XYZ[] = [
    [0, 0.313, 0.366],
    [s * 0.068, 0.379, 0.341],
    [s * 0.119, 0.417, 0.302],
    [s * 0.136, 0.478, 0.249],
  ]
  for (const [i, [x, y, z]] of edge.entries()) {
    const k = g.point(x, y, z, quinchSkin, s * 0.25, 0.18, 1)
    g.point(0, y, z + Math.abs(x) * 0.18, y > 0.38 ? 0x9d543c : quinchSkin, 0, 0.12, 1)
    if (i) g.quad(k - 2, k - 1, k + 1, k)
  }
  const fold: XYZ[] = [
    [s * 0.15, 0.568, -0.178],
    [s * 0.27, 0.555, -0.039],
    [s * 0.294, 0.471, 0.184],
    [s * 0.181, 0.299, 0.35],
    [s * 0.068, 0.38, 0.35],
    [s * 0.168, 0.502, 0.232],
  ]
  const center = g.point(s * 0.196, 0.444, 0.292, piping, s * 0.37, 0.4, 1)
  for (const [i, [x, y, z]] of fold.entries()) {
    g.point(x, y, z, i === 3 ? shade : piping, x * 2, i < 2 ? 0.94 : 0.25, z * 3)
    g.indices.push(center, center + 1 + i, center + 1 + ((i + 1) % fold.length))
  }
  seam(g, fold.slice(0, 5), 0.01, shade)
  seam(
    g,
    fold.slice(2, 5).map(([x, y, z]) => [x, y + 0.006, z + 0.009]),
    0.003,
    0x48464d,
  )
  seam(g, edge, 0.008, shade)
}

export function workShirt() {
  const g = new Geometry()
  // The round seat fills the gap under the overhanging hem at full stride.
  g.loft(
    [
      [-0.519, 0, 0],
      [-0.503, 0.136, 0.12],
      [-0.465, 0.24, 0.18],
      [-0.41, 0.319, 0.224],
      [-0.327, 0.362, 0.246],
      [-0.182, 0.337, 0.223],
    ],
    denim,
    28,
  )
  g.loft(shirt, cotton, 40)
  g.loft([[-0.427, 0, 0], shirt[0], [-0.415, 0.289, 0.252, 0, 0.049]], shade, 40)
  g.loft(
    [
      [0.36, 0.176, 0.198, 0, 0.048],
      [0.473, 0.197, 0.214, 0, 0.04],
      [0.601, 0.2, 0.179],
      [0.657, 0.199, 0.155],
    ],
    quinchSkin,
    28,
  )
  g.loft(
    [
      [0.486, 0.305, 0.238, 0, -0.009],
      [0.556, 0.283, 0.222, 0, -0.01],
      [0.586, 0.239, 0.217, 0, -0.011],
      [0.586, 0.205, 0.182, 0, -0.01],
    ],
    shade,
    32,
  )
  for (const s of [-1, 1]) {
    const line: XYZ[] = []
    const yoke: XYZ[] = []
    for (const [i, [y, rx, rz, , z]] of shirt.entries()) {
      if (i <= 9) line.push([s * 0.022, y, z + rz + 0.003])
      if (i > 1 && i < 13) yoke.push([s * 0.78 * rx, y, z - 0.625 * rz])
    }
    seam(g, line, 0.003, s < 0 ? shade : piping)
    seam(g, yoke, 0.004, 0x22222c)
    seam(
      g,
      [
        [0, 0.411, -0.261],
        [s * 0.15, 0.419, -0.241],
        [s * 0.253, 0.43, -0.197],
        [s * 0.328, 0.447, -0.135],
      ],
      0.005,
      piping,
    )
    collar(g, s)
  }
  for (const i of [3, 4, 5, 6, 7, 8, 9]) {
    const [y, , rz, , z] = shirt[i]
    const front = z + rz
    g.oval([0, y, front + 0.004], [0.019, 0.019, 0.009], black, 12)
    g.oval([0, y, front + 0.01], [0.014, 0.014, 0.006], 0x444149, 10)
    for (const s of [-1, 1]) g.oval([s * 0.005, y, front + 0.016], [0.003, 0.003, 0.003], black, 6)
  }
  return g
}

export function workSleeve(s: number) {
  const sleeve = new Geometry()
  sleeve.loft(
    [
      [-armLength - 0.294, 0.091, 0.097],
      [-armLength - 0.248, 0.098, 0.105],
      [-armLength - 0.222, 0.105, 0.108],
      [-armLength - 0.211, 0.098, 0.103],
      [-armLength - 0.173, 0.107, 0.116],
      [-armLength - 0.104, 0.112, 0.12],
      [-armLength - 0.039, 0.108, 0.119],
      [-armLength, 0.113, 0.115],
      [-armLength + 0.043, 0.116, 0.121],
      [-0.208, 0.124, 0.143],
      [-0.098, 0.13, 0.148],
      [-0.032, 0.127, 0.145, -s * 0.014],
      [0.021, 0.116, 0.134, -s * 0.031],
      [0.074, 0.078, 0.092, -s * 0.069],
      [0.093, 0, 0, -s * 0.104],
    ],
    cotton,
    20,
  )
  const fore = new Geometry()
  fore.loft(
    [
      [-0.319, 0.079, 0.088],
      [-0.314, 0.098, 0.102],
      [-0.259, 0.101, 0.107],
      [-0.248, 0.095, 0.101],
    ],
    shade,
    18,
  )
  fore.loft(
    [
      [-0.315, 0.099, 0.103],
      [-0.307, 0.1, 0.105],
    ],
    piping,
    18,
  )
  fore.tube([0, -0.301, 0], [0, -armLength, 0], 0.076, 0.062, quinchSkin, 16)
  fore.oval([s * 0.099, -0.283, -0.024], [0.005, 0.013, 0.013], black, 8)
  return { sleeve, fore }
}

export function workHand(s: number) {
  const g = new Geometry()
  g.oval([0, -0.014, 0], [0.044, 0.056, 0.054], quinchSkin, 14)
  const thumb: XYZ = [-s * 0.052, -0.041, 0.058]
  g.tube([-s * 0.017, 0.012, 0.036], thumb, 0.027, 0.019, quinchSkin, 10)
  g.oval(thumb, [0.019, 0.019, 0.02], quinchSkin, 10)
  g.tube(thumb, [-s * 0.059, -0.065, 0.054], 0.02, 0.016, quinchSkin, 10)
  g.oval([-s * 0.059, -0.065, 0.054], [0.016, 0.014, 0.016], quinchSkin, 10)
  g.oval([-s * 0.056, -0.059, 0.069], [0.01, 0.011, 0.002], 0xd19174, 8)
  for (let i = 0; i < 4; i++) {
    const z = 0.039 - i * 0.026
    const y = -0.085 + 0.006 * Math.abs(i - 1)
    const knuckle: XYZ = [s * 0.013, -0.043, z]
    const hinge: XYZ = [s * 0.005, y, z]
    const tip: XYZ = [-s * 0.024, y - 0.016, z * 0.94]
    g.oval(knuckle, [0.024, 0.026, 0.017], quinchSkin, 9)
    g.tube(knuckle, hinge, 0.019, 0.016, quinchSkin, 9)
    g.oval(hinge, [0.016, 0.017, 0.016], quinchSkin, 8)
    g.tube(hinge, tip, 0.016, 0.014, quinchSkin, 8)
    g.oval(tip, [0.015, 0.013, 0.014], quinchSkin, 8)
  }
  return g
}

export function slacks(s: number) {
  const pants = new Geometry()
  pants.loft(
    [
      [-0.892, 0.128, 0.13],
      [-0.844, 0.133, 0.134],
      [-0.819, 0.121, 0.123],
      [-0.785, 0.123, 0.129],
      [-0.697, 0.143, 0.145],
      [-0.556, 0.141, 0.149],
      [-legLength, 0.149, 0.155],
      [-0.376, 0.155, 0.171],
      [-0.298, 0.162, 0.185],
      [-0.2, 0.171, 0.196],
      [-0.111, 0.178, 0.199, 0.03 * s],
      [-0.033, 0.18, 0.201, 0.04 * s],
    ],
    denim,
    20,
  )
  const shin = new Geometry()
  shin.loft(
    [
      [-0.475, 0.092, 0.099],
      [-0.442, 0.11, 0.118],
      [-0.434, 0.13, 0.133],
      [-0.416, 0.133, 0.136],
    ],
    black,
    20,
  )
  const shoe = new Geometry()
  shoe.loft(
    [
      [-0.105, 0, 0, 0, 0.065],
      [-0.105, 0.132, 0.216, 0, 0.068],
      [-0.086, 0.141, 0.222, 0, 0.068],
      [-0.062, 0.141, 0.219, 0, 0.068],
    ],
    0x0c0d11,
    24,
  )
  shoe.loft(
    [
      [-0.068, 0.142, 0.224, 0, 0.068],
      [-0.055, 0.141, 0.225, 0, 0.068],
    ],
    0x43434b,
    24,
  )
  shoe.loft(
    [
      [-0.061, 0.14, 0.224, 0, 0.068],
      [-0.012, 0.14, 0.219, 0, 0.068],
      [0.024, 0.132, 0.205, 0, 0.063],
      [0.048, 0.122, 0.178, 0, 0.054],
      [0.069, 0.115, 0.144, 0, 0.03],
      [0.09, 0.116, 0.12],
      [0.111, 0, 0],
    ],
    black,
    24,
  )
  for (let i = 0; i < 3; i++) {
    const y = 0.085 - 0.012 * i
    const z = 0.136 + 0.026 * i
    shoe.tube([-0.048, y, z], [0.048, y, z], 0.007, 0.007, 0x35363b, 6)
  }
  seam(
    shoe,
    [
      [-0.114, 0.007, 0.19],
      [-0.082, 0.041, 0.194],
      [0, 0.058, 0.205],
      [0.082, 0.041, 0.194],
      [0.114, 0.007, 0.19],
    ],
    0.004,
    0x454349,
  )
  return { pants, shin, shoe }
}
