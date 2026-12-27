import { Geometry, type XYZ } from "../../rendering/geometry.js"
import { faceProfile, sternEye } from "./sculpt.js"
import { seam } from "./embroidery.js"

export const quinchSkin = 0xc67e5b
const flush = 0xb9694d
const crease = 0x884637
const iron = 0x25384a
const steel = 0x8faab5

// One continuous, earless skull flares from the brow into the throat.
const face = faceProfile(
  [
    [-0.389, 0, 0.145, -0.145],
    [-0.365, 0.118, 0.231, 0.069],
    [-0.335, 0.175, 0.272, 0.136],
    [-0.304, 0.205, 0.278, 0.173],
    [-0.271, 0.23, 0.257, 0.201],
    [-0.244, 0.241, 0.265, 0.214],
    [-0.214, 0.246, 0.261, 0.215],
    [-0.15, 0.235, 0.254, 0.205],
    [-0.1, 0.218, 0.236, 0.193],
    [-0.052, 0.201, 0.211, 0.18],
    [-0.019, 0.197, 0.192, 0.172],
    [0.012, 0.196, 0.188, 0.166],
    [0.045, 0.191, 0.185, 0.159],
    [0.088, 0.177, 0.156, 0.14],
    [0.118, 0.14, 0.122, 0.102],
    [0.137, 0.079, 0.069, 0.05],
    [0.144, 0, 0.012, -0.012],
  ],
  quinchSkin,
  0xac6147,
  2.1,
)

// Flat sides and a round nose on the guide bar. The chain continues
// around the tip, with cutters set alternately to the left and right.
function chainsaw(g: Geometry) {
  const hub = 0.347
  const height = (z: number) => 0.064 + (z - 0.16) * 0.16
  for (const [radius, half, tint] of [
    [0.043, 0.011, 0x1a2631],
    [0.035, 0.012, steel],
    [0.028, 0.013, 0xc7d6d9],
  ]) {
    const contour = [[0.136, -radius]]
    for (let i = 0; i <= 12; i++) {
      const angle = (i * Math.PI) / 12
      contour.push([hub + radius * Math.sin(angle), -radius * Math.cos(angle)])
    }
    contour.push([0.136, radius])
    for (const s of [-1, 1]) {
      const center = g.point(s * half, height(0.25), 0.25, tint, s, 0.26, 0)
      for (const [i, [z, y]] of contour.entries()) {
        const k = g.point(s * half, height(z) + y, z, tint, s, 0.24, 0)
        if (i) g.indices.push(center, k - 1, k)
      }
    }
    for (const [i, [z, y]] of contour.entries()) {
      const nz = Math.max(0, (z - hub) / radius)
      const k = g.point(-half, height(z) + y, z, tint, 0, y / radius, nz)
      g.point(half, height(z) + y, z, tint, 0, y / radius, nz)
      if (i) g.quad(k - 2, k - 1, k + 1, k)
    }
  }
  for (const s of [-1, 1]) {
    g.oval([s * 0.013, height(hub), hub], [0.002, 0.014, 0.014], iron, 12)
    g.oval([s * 0.015, height(hub), hub], [0.002, 0.006, 0.006], 0xd8f0ee, 8)
    for (const z of [0.199, 0.235]) {
      g.oval([0.014 * s, height(z), z], [0.003, 0.007, 0.007], iron, 8)
    }
    seam(
      g,
      [
        [s * 0.014, height(0.258), 0.258],
        [s * 0.014, height(0.318), 0.318],
      ],
      0.003,
      steel,
    )
  }
  function cutter(i: number, z: number, angle: number) {
    const ny = Math.sin(angle)
    const nz = Math.cos(angle)
    const side = i % 2 ? -1 : 1
    const p = (x: number, r: number, t: number): XYZ => {
      const d = z + nz * r - ny * t
      return [x * side, height(d) + ny * r + nz * t, d]
    }
    const k = g.point(...p(-0.009, 0.041, -0.008), iron, side, ny, nz)
    g.point(...p(0.016, 0.041, -0.008), iron, side, ny, nz)
    g.point(...p(0.016, 0.054, 0.009), 0xecf5f1, side, ny, nz)
    g.point(...p(-0.009, 0.05, 0.006), steel, side, ny, nz)
    g.quad(k, k + 1, k + 2, k + 3)
    g.point(...p(0.016, 0.04, 0.009), 0x4d656e, side, 0, 0)
    g.indices.push(k + 1, k + 2, k + 4)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) cutter(i, 0.186 + 0.021 * i, (side * Math.PI) / 2)
  }
  for (let i = 0; i < 6; i++) cutter(i, hub, Math.PI * (i / 5 - 0.5))
}

function handle(g: Geometry) {
  for (const s of [-1, 1]) {
    const path: XYZ[] = [
      [0, 0.167, 0.052],
      [s * 0.105, 0.16, 0.054],
      [s * 0.171, 0.144, 0.054],
      [s * 0.201, 0.122, 0.055],
      [s * 0.214, 0.086, 0.058],
      [s * 0.22, -0.025, 0.063],
    ]
    for (const [i, point] of path.entries()) {
      if (i) g.tube(path[i - 1], point, 0.029, 0.029, iron, 12)
      if (i && i < path.length - 1) g.oval(point, [0.029, 0.029, 0.029], iron, 10)
    }
    seam(
      g,
      path.map(([x, y, z]) => [x, y + 0.01, z + 0.026]),
      0.0035,
      0x5e8590,
    )
    g.tube([s * 0.165, -0.023, 0.063], [s * 0.218, -0.023, 0.063], 0.036, 0.034, 0x192533, 12)
    g.oval([s * 0.218, -0.023, 0.063], [0.03, 0.033, 0.033], iron, 12)
    g.oval([s * 0.245, -0.023, 0.063], [0.006, 0.018, 0.018], 0xbf7039, 10)
    g.oval([s * 0.251, -0.023, 0.063], [0.003, 0.009, 0.009], steel, 6)
    for (let i = 1; i < 6; i++) {
      const x = s * i * 0.018
      g.tube(
        [x, 0.167 - i * 0.0012, 0.052],
        [x + s * 0.004, 0.167 - i * 0.0012, 0.052],
        0.03,
        0.03,
        0x172c38,
        12,
      )
    }
  }
  chainsaw(g)
}

export function quinchFace(g: Geometry, lids: Geometry) {
  face.sculpt(g)
  for (const s of [-1, 1]) {
    // The folds start above the eyes and run all the way down the jowls.
    const line = (path: XYZ[], tint = crease, depth = 0.003) =>
      face.stroke(
        g,
        path.map(([x, y, r]) => [s * x, y, r]),
        tint,
        depth,
      )
    sternEye(lids, face, s, 0.096, 0.075, 0.01, 0x8f6734)
    line(
      [
        [0.027, 0.006, 0.002],
        [0.059, 0.015, 0.013],
        [0.103, 0.027, 0.015],
        [0.14, 0.026, 0.01],
        [0.165, 0.021, 0.001],
      ],
      0x995138,
    )
    line(
      [
        [0.028, 0.021, 0.001],
        [0.066, 0.031, 0.013],
        [0.102, 0.043, 0.012],
        [0.143, 0.039, 0.009],
        [0.172, 0.026, 0.001],
      ],
      0xd48a61,
      0.007,
    )
    line([
      [0.046, -0.016, 0.0005],
      [0.092, -0.023, 0.003],
      [0.121, -0.016, 0.0025],
      [0.157, -0.007, 0.0002],
    ])
    line(
      [
        [0.074, -0.033, 0.001],
        [0.104, -0.037, 0.004],
        [0.145, -0.023, 0.0003],
      ],
      0xb46245,
    )
    line(
      [
        [0.125, -0.047, 0.0002],
        [0.147, -0.042, 0.002],
        [0.168, -0.044, 0.0005],
      ],
      0xb56d4c,
    )
    line(
      [
        [0.081, -0.184, 0.0004],
        [0.1, -0.215, 0.002],
        [0.146, -0.236, 0.003],
        [0.194, -0.239, 0.001],
      ],
      0x9d543e,
    )
    line(
      [
        [0.03, -0.273, 0.0001],
        [0.073, -0.276, 0.002],
        [0.126, -0.27, 0.002],
        [0.184, -0.25, 0.0005],
      ],
      0x884633,
    )
  }
  // Overhanging, blunt snout with a narrow cleft and a deep lower lip.
  g.loft(
    [
      [-0.18, 0.019, 0.014, 0, 0.258],
      [-0.166, 0.058, 0.047, 0, 0.258],
      [-0.137, 0.081, 0.067, 0, 0.254],
      [-0.105, 0.088, 0.08, 0, 0.251],
      [-0.079, 0.087, 0.083, 0, 0.246],
      [-0.052, 0.082, 0.074, 0, 0.231],
      [-0.028, 0.072, 0.064, 0, 0.213],
      [-0.005, 0.051, 0.046, 0, 0.193],
      [0.019, 0.037, 0.026, 0, 0.176],
      [0.038, 0.024, 0.018, 0, 0.164],
    ],
    0xc27553,
    28,
  )
  for (const s of [-1, 1]) {
    g.oval([s * 0.046, -0.15, 0.297], [0.013, 0.007, 0.006], 0x7c3c2c, 10)
    seam(
      g,
      [
        [s * 0.075, -0.06, 0.239],
        [s * 0.092, -0.106, 0.226],
        [s * 0.1, -0.15, 0.237],
        [s * 0.093, -0.186, 0.238],
      ],
      0.004,
      0x9f513a,
    )
    seam(
      g,
      [
        [0, -0.184, 0.271],
        [s * 0.033, -0.182, 0.268],
        [s * 0.056, -0.191, 0.253],
      ],
      0.006,
      0x56272a,
    )
  }
  g.oval([0, -0.197, 0.259], [0.043, 0.012, 0.018], flush, 18)
  handle(g)
}
