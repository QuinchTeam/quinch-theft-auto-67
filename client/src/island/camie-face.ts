import { Geometry, TAU, type XYZ } from "./geometry.js"
import { flower } from "./embroidery.js"
import { mix } from "./motion.js"

export const porcelain = 0xffdaca
const lash = 0x271926
const pupil = 0x291320
const rose = 0xc7616c

// A short chin, a tapered jaw and a nearly flat plane under the eyes.
// Each ring gives height, half width, front depth and back depth.
const profile = [
  [-0.132, 0, 0.08, -0.08],
  [-0.128, 0.013, 0.087, -0.065],
  [-0.119, 0.029, 0.092, -0.034],
  [-0.103, 0.049, 0.097, 0.008],
  [-0.083, 0.07, 0.101, 0.054],
  [-0.063, 0.086, 0.104, 0.087],
  [-0.04, 0.096, 0.108, 0.104],
  [-0.018, 0.099, 0.108, 0.116],
  [0.01, 0.1, 0.107, 0.12],
  [0.043, 0.103, 0.11, 0.12],
  [0.075, 0.1, 0.102, 0.106],
  [0.11, 0.078, 0.077, 0.087],
  [0.145, 0.046, 0.03, 0.058],
  [0.156, 0, -0.014, 0.014],
]

function surface(x: number, y: number) {
  const hi = profile.findIndex((row) => row[0] >= y)
  const [loY, loW, loF, loB] = profile[hi - 1]
  const [hiY, hiW, hiF, hiB] = profile[hi]
  const t = (y - loY) / (hiY - loY)
  const f = mix(loF, hiF, t)
  const b = mix(loB, hiB, t)
  const w = mix(loW, hiW, t)
  return (f - b + (f + b) * Math.max(0, 1 - (x / w) ** 2) ** 0.34) * 0.5
}

function sculpt(g: Geometry) {
  const steps = 48
  for (const [row, [y, w, f, b]] of profile.entries()) {
    for (let j = 0; j <= steps; j++) {
      const angle = (TAU * j) / steps
      const dx = Math.sin(angle),
        dz = Math.cos(angle)
      const z = (f - b + (f + b) * Math.sign(dz) * Math.abs(dz) ** 0.68) * 0.5
      // Keep the painted cheeks and eyes in a single cel-shaded light band.
      const forward = Math.max(0, dz)
      const chin = Math.max(0, -y - 0.08) * 9
      const k = g.point(
        w * dx,
        y,
        z,
        y < -0.11 ? 0xffc7b7 : porcelain,
        dx * (1 - forward * 0.65),
        forward * 0.51 - chin + y * 0.98,
        dz,
      )
      if (j && row) g.quad(k - steps - 2, k - steps - 1, k, k - 1)
    }
  }
}

function stroke(g: Geometry, points: XYZ[], color: number, depth: number) {
  for (const [i, [x, y, r]] of points.entries()) {
    const k = g.point(x, y - r, surface(x, y - r) + depth, color, x * 3, 0.36, 1)
    g.point(x, y + r, surface(x, y + r) + depth, color, x * 3, 0.4, 1)
    if (i) g.quad(k - 2, k - 1, k + 1, k)
  }
}

function eyes(g: Geometry, s: number) {
  const inner = 0.013,
    span = 0.067
  const edge = (t: number) => {
    const arc = Math.sin(t * Math.PI)
    const tilt = 0.006 * t - 0.004
    return [tilt - 0.02 * arc ** 0.76, tilt + 0.021 * arc ** 0.49]
  }
  for (let i = 0; i <= 22; i++) {
    const t = i / 22
    const x = s * (inner + t * span)
    const [bottom, top] = edge(t)
    const k = g.point(x, bottom, surface(x, bottom) + 0.002, 0xfff7ec, 0, 0.4, 1)
    const crease = mix(bottom, top, 0.76)
    g.point(x, crease, surface(x, crease) + 0.002, 0xfff5f4, 0, 0.4, 1)
    g.point(x, top, surface(x, top) + 0.002, 0xbe92a3, 0, 0.4, 1)
    if (i) {
      g.quad(k - 3, k - 2, k + 1, k)
      g.quad(k - 2, k - 1, k + 2, k + 1)
    }
  }
  // Clip the iris to the lids, with a warm reflected crescent below the pupil.
  for (const [rx, ry, cy, bottom, top, depth] of [
    [0.0208, 0.025, 0.002, 0x4e2035, 0x2c1729, 0.003],
    [0.0183, 0.0225, 0.0015, 0xe48583, 0x53293e, 0.004],
    [0.0158, 0.008, -0.011, 0xffc28e, 0xbf5272, 0.005],
    [0.0098, 0.015, 0.004, pupil, pupil, 0.0062],
  ]) {
    for (let i = 0; i <= 22; i++) {
      const t = i / 11 - 1
      const u = 0.044 + t * rx
      const x = s * u
      const [lower, upper] = edge((u - inner) / span)
      const r = ry * Math.sqrt(Math.max(0, 1 - t * t))
      const a = Math.max(lower, cy - r),
        b = Math.min(upper, cy + r)
      const k = g.point(x, a, surface(x, a) + depth, bottom, 0, 0.33, 1)
      g.point(x, b, surface(x, b) + depth, top, 0, 0.36, 1)
      if (i) g.quad(k - 2, k - 1, k + 1, k)
    }
  }
  // Broaden the outer lash so it survives the pixel grid at gameplay zoom.
  stroke(
    g,
    [
      [s * 0.011, -0.004, 0.0007],
      [s * 0.02, 0.009, 0.002],
      [s * 0.032, 0.017, 0.0035],
      [s * 0.05, 0.02, 0.0047],
      [s * 0.066, 0.019, 0.0055],
      [s * 0.078, 0.012, 0.005],
      [s * 0.088, 0.017, 0.0003],
    ],
    lash,
    0.0078,
  )
  stroke(
    g,
    [
      [s * 0.068, 0.015, 0.003],
      [s * 0.078, 0.02, 0.003],
      [s * 0.085, 0.028, 0.0001],
    ],
    lash,
    0.0077,
  )
  stroke(
    g,
    [
      [s * 0.059, 0.02, 0.002],
      [s * 0.069, 0.03, 0.0002],
    ],
    lash,
    0.0077,
  )
  stroke(
    g,
    [
      [s * 0.08, 0.012, 0.002],
      [s * 0.077, -0.002, 0.0024],
      [s * 0.068, -0.013, 0.0008],
    ],
    lash,
    0.0075,
  )
  stroke(
    g,
    [
      [s * 0.02, -0.014, 0.0002],
      [s * 0.035, -0.021, 0.0008],
      [s * 0.05, -0.021, 0.0012],
      [s * 0.068, -0.013, 0.0015],
      [s * 0.077, -0.003, 0.002],
    ],
    0x844359,
    0.0042,
  )
  for (const [dx, y, r, color] of [
    [-0.007, 0.008, 0.0056, 0xfffef8],
    [0.008, -0.011, 0.0028, 0xfff6cd],
    [-0.012, 0.0003, 0.0018, 0xffe0d1],
  ]) {
    const x = s * 0.044 + dx
    g.oval([x, y, surface(x, y) + 0.0085], [r, r, 0.0012], color, 9)
  }
}

function blush(g: Geometry, s: number) {
  // Feather blush into the cheek without casting a hard shadow at the edge.
  for (let j = 0; j <= 20; j++) {
    const a = (TAU * j) / 20
    for (let i = 0; i < 4; i++) {
      const x = s * (0.056 + ((0.031 * i) / 3) * Math.sin(a)),
        y = -0.043 + ((0.014 * i) / 3) * Math.cos(a)
      const k = g.point(
        x,
        y,
        surface(x, y) + 0.0012,
        [0xf49191, 0xffada2, 0xffc4b3, porcelain][i],
        x * 3,
        0.42,
        1,
      )
      if (i && j) g.quad(k - 5, k - 4, k, k - 1)
    }
  }
  for (const u of [0.046, 0.055, 0.064])
    stroke(
      g,
      [
        [s * (u - 0.003), -0.046, 0.0007],
        [s * (u + 0.003), -0.039, 0.0008],
      ],
      0xe58782,
      0.0025,
    )
}

export function camieFace(g: Geometry, lids: Geometry) {
  sculpt(g)
  for (const s of [-1, 1]) {
    g.oval([s * 0.097, -0.036, -0.01], [0.015, 0.029, 0.017], porcelain, 10)
    g.oval([s * 0.108, -0.038, -0.006], [0.007, 0.017, 0.009], 0xe89785, 8)
    g.tube([s * 0.105, -0.057, -0.004], [s * 0.107, -0.083, 0], 0.0019, 0.0015, 0xdfaa63, 6)
    g.oval([s * 0.107, -0.085, 0], [0.005, 0.01, 0.006], 0xffedcd, 8)
    eyes(lids, s)
    blush(g, s)
    stroke(
      g,
      [
        [s * 0.014, 0.047, 0.001],
        [s * 0.033, 0.049, 0.0027],
        [s * 0.054, 0.046, 0.0022],
        [s * 0.075, 0.036, 0.0002],
      ],
      0x855764,
      0.003,
    )
    stroke(
      g,
      [
        [s * 0.024, 0.026, 0.0002],
        [s * 0.052, 0.031, 0.0013],
        [s * 0.072, 0.027, 0.0004],
      ],
      0xce827c,
      0.003,
    )
    const n = g.point(0, -0.04, 0.118, 0xffdac3, 0, 0.5, 1)
    g.point(0, -0.01, 0.109, porcelain, 0, 0.4, 1)
    g.point(s * 0.007, -0.044, 0.108, porcelain, s * 0.3, 0.3, 1)
    g.point(0, -0.05, 0.108, 0xee9d8e, 0, -0.48, 1)
    g.quad(n, n + 1, n + 2, n + 3)
  }
  stroke(
    g,
    [
      [-0.0045, -0.047, 0.0003],
      [0.001, -0.049, 0.001],
      [0.004, -0.048, 0.0002],
    ],
    0xca7368,
    0.005,
  )
  stroke(
    g,
    [
      [-0.022, -0.074, 0.0004],
      [-0.01, -0.077, 0.0019],
      [0, -0.078, 0.0022],
      [0.012, -0.077, 0.0017],
      [0.023, -0.073, 0.0004],
    ],
    0x8c384e,
    0.0035,
  )
  stroke(
    g,
    [
      [-0.019, -0.076, 0.0003],
      [-0.009, -0.08, 0.0017],
      [0.001, -0.081, 0.003],
      [0.012, -0.079, 0.001],
      [0.021, -0.075, 0.0002],
    ],
    rose,
    0.003,
  )
  stroke(
    g,
    [
      [-0.008, -0.082, 0.0002],
      [0.002, -0.082, 0.0011],
      [0.008, -0.081, 0.0002],
    ],
    0xffc8b1,
    0.004,
  )
  // The longer layers are skinned to the head, shoulders and back in the outfit.
  g.oval([0, 0.039, -0.026], [0.114, 0.124, 0.123], 0xa29eb4, 32)
  g.oval([0, 0.148, -0.019], [0.065, 0.029, 0.069], 0xd7d4e8, 20)
  flower(g, 0.119, 0.048, 0.076, 0.026, 0xffd5b5, 1.05)
  flower(g, 0.112, 0.074, 0.079, 0.014, 0xfff0cd, 0.79)
}
