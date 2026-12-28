import { Frame } from "../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../rendering/geometry.js"

const gold = 0xf0ad4c,
  glint = 0xffdf8a,
  bronze = 0x95532d,
  dark = 0x202d3a,
  jade = 0x39efd0

export const claymoreTip = 1.83
export const secondGrip = 0.192

export function claymore() {
  const g = new Geometry()
  const f = new Frame(g)
  // A long oxblood grip with diagonal seams and a faceted counterweight.
  g.tube([0, -0.31, 0], [0, 0.16, 0], 0.039, 0.037, 0x552d2b, 8)
  for (let i = 0; i < 10; i++) {
    const y = -0.29 + i * 0.041
    for (const s of [-1, 1]) {
      g.tube([-0.036, y, 0], [0, y + 0.018, s * 0.038], 0.007, 0.007, 0xb4593d, 4)
      g.tube([0, y + 0.018, s * 0.038], [0.036, y + 0.037, 0], 0.007, 0.007, 0x8e4233, 4)
    }
  }
  g.loft(
    [
      [-0.408, 0, 0],
      [-0.35, 0.079, 0.061],
      [-0.285, 0.045, 0.042],
    ],
    bronze,
    6,
  )
  for (const y of [-0.36, -0.294, 0.096]) {
    const r = y < -0.3 ? 0.079 : 0.049
    g.tube([0, y, 0], [0, y + 0.022, 0], r, r, gold, 8)
  }
  // Two wide bevels around a dark, recessed fuller. Split the vertices at
  // each ridge so lighting can travel down one edge as the blade turns.
  const profile = [
    [0.151, 0.121, 0.046],
    [0.318, 0.158, 0.044],
    [0.408, 0.131, 0.039],
    [1.361, 0.121, 0.034],
    [1.559, 0.102, 0.029],
    [claymoreTip, 0, 0],
  ]
  for (const s of [-1, 1]) {
    for (const face of [-1, 1]) {
      for (const [a, b, d, e, tint] of [
        [0, 0.19, 0.68, 0.68, dark],
        [0.19, 0.28, 0.68, 1, 0x537188],
        [0.28, 0.73, 1, 0.82, s === face ? 0x9bc3d2 : 0x7293ad],
        [0.73, 1, 0.82, 0, s === face ? 0xfffbed : 0xd9f1ff],
      ]) {
        for (const [i, [y, r, depth]] of profile.entries()) {
          const nx = (s * (d - e) * 0.26) / (b - a)
          const k = g.point(s * a * r, y, face * depth * d, tint, nx, 0.04, face)
          g.point(s * b * r, y, face * depth * e, tint, nx, 0.04, face)
          if (i) g.quad(k - 2, k - 1, k + 1, k)
        }
      }
    }
    // Swept guard with hooked tips. Mirror the enamel on both faces.
    const wing: XYZ = [s * 0.274, 0.207, 0]
    g.tube([0, 0.143, 0], wing, 0.064, 0.035, bronze, 6)
    g.tube([0, 0.166, 0], [s * 0.279, 0.232, 0], 0.047, 0.023, gold, 6)
    g.tube(wing, [s * 0.333, 0.337, 0], 0.046, 0.009, glint, 5)
    g.oval(wing, [0.042, 0.042, 0.044], gold, 6)
    for (const [y, w, h, d, tint] of [
      [0.169, 0.09, 0.111, 0.068, glint],
      [0.169, 0.064, 0.077, 0.073, dark],
      [0.169, 0.043, 0.057, 0.078, jade],
      [0.345, 0.035, 0.065, 0.033, jade],
      [0.498, 0.022, 0.064, 0.028, jade],
      [0.632, 0.018, 0.034, 0.028, glint],
    ]) {
      const z = d * s
      f.face(
        [
          [0, y - h, z],
          [-w, y, z],
          [0, y + h, z],
          [w, y, z],
        ],
        [0, 0, s],
        tint,
      )
    }
  }
  return g
}

export function grenade() {
  const g = new Geometry()
  const f = new Frame(g)
  const iron = 0x273339
  g.oval([0, -0.01, 0], [0.115, 0.137, 0.115], iron, 10)
  // Raised cast panels, with the dark body visible in the grooves.
  const rings = [
    [-0.134, 0.066],
    [-0.088, 0.109],
    [-0.023, 0.133],
    [0.042, 0.127],
    [0.097, 0.084],
  ]
  for (let j = 1; j < rings.length; j++) {
    const [y0, r0] = rings[j - 1],
      [y1, r1] = rings[j]
    for (let i = 0; i < 10; i++) {
      const angle = (i * TAU) / 10
      const point = (s: number, y: number, r: number): XYZ => [
        r * Math.sin(angle + s * 0.271),
        y,
        r * Math.cos(angle + s * 0.271),
      ]
      const normal: XYZ = [Math.sin(angle), (r0 - r1) / (y1 - y0), Math.cos(angle)]
      const tile = (inset: number) => [
        point(-1, y0 + 0.005, r0 - inset),
        point(1, y0 + 0.005, r0 - inset),
        point(1, y1 - 0.005, r1 - inset),
        point(-1, y1 - 0.005, r1 - inset),
      ]
      const face = tile(0),
        base = tile(0.028)
      f.face(face, normal, [0, 0x49653e, 0x698146, 0x819e54, 0x98a74e][j])
      for (let k = 0; k < 4; k++) {
        const next = (k + 1) % 4
        f.face([face[k], face[next], base[next], base[k]], normal, k === 2 ? 0xbac877 : 0x374830)
      }
    }
  }
  g.tube([0, 0.051, 0], [0, 0.069, 0], 0.126, 0.113, 0xff982f, 10)
  g.tube([0, 0.086, 0], [0, 0.145, 0], 0.065, 0.054, iron, 8)
  f.box(0, 0.131, 0, 0.123, 0.032, 0.082, 0x8399a4, 0)
  f.box(0, 0.161, 0, 0.058, 0.014, 0.052, 0xff6f36, 0)
  g.tube([-0.041, 0.152, 0], [-0.14, 0.054, 0], 0.021, 0.019, 0xc0d3da, 5)
  g.tube([-0.14, 0.054, 0], [-0.145, -0.068, 0], 0.019, 0.016, 0x8aa1a5, 5)
  const pin = (i: number): XYZ => [
    0.093 + 0.044 * Math.cos((i * TAU) / 10),
    0.154 + 0.044 * Math.sin((i * TAU) / 10),
    0,
  ]
  for (let i = 0; i < 10; i++) g.tube(pin(i), pin(i + 1), 0.009, 0.009, glint, 5)
  return g
}
