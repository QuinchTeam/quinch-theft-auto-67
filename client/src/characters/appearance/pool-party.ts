import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { mix } from "../../animation/motion.js"
import { bareArm, bodice, camieLeg, camieTorso, trim } from "./camie.js"
import { porcelain } from "./camie-face.js"
import { flower, seam } from "./embroidery.js"
import { longHair } from "./silver-hair.js"

const lagoon = 0x0099a9,
  reef = 0x075973,
  deep = 0x0c344b,
  coral = 0xfc443b,
  shell = 0xfff6d8,
  mango = 0xffb536

// The clip rides on the same crown joint as the fringe. Curve the petals
// up at the tips so the flower also has a silhouette in profile.
function hair() {
  const g = longHair(true)
  const clip = new Geometry()
  for (const [x, y] of [
    [0.043, 0.047],
    [0.062, 0.014],
    [-0.002, 0.056],
  ]) {
    clip.tube([0, 0, 0], [x * 0.56, y * 0.56, -0.006], 0.005, 0.013, 0x21865f)
    clip.tube([x * 0.56, y * 0.56, -0.006], [x, y, -0.012], 0.013, 0.0005, 0x51b874)
  }
  for (let p = 0; p < 5; p++) {
    const angle = (p * TAU) / 5 + 0.23
    const x = Math.sin(angle),
      y = Math.cos(angle)
    const center = clip.point(0, 0, 0.006, mango, 0, 0, 1)
    for (let i = 0; i <= 10; i++) {
      const a = (i * TAU) / 10
      const u = 0.028 - 0.025 * Math.cos(a),
        v = 0.018 * Math.sin(a) + u * 0.17
      const edge = clip.point(
        u * x + v * y,
        u * y - v * x,
        0.007 + u * 0.22 + v * 0.24,
        i >= 3 && i <= 7 ? 0xff8f8f : coral,
        x * 0.4,
        y * 0.4,
        1,
      )
      if (i) clip.indices.push(center, edge - 1, edge)
    }
  }
  clip.oval([0, 0, 0.013], [0.012, 0.012, 0.008], mango)
  clip.oval([0, 0, 0.019], [0.006, 0.006, 0.004], shell)
  g.append(clip, 0.123, 0.072, 0.087, -0.52)
  return g
}

// Follow the rounded fabric instead of placing a flat decal above the suit.
function print(g: Geometry, row: number, angle: number, radius: number, tint: number) {
  const blossom = new Geometry()
  flower(blossom, 0, 0, 0, radius, tint)
  const { positions, normals } = blossom
  for (let i = 0; i < positions.length; i += 3) {
    const a = angle + positions[i] / 0.2
    const y = positions[i + 1]
    const depth = 0.0036 + positions[i + 2] * 0.4
    const from = bodice(row, a, depth)
    const to = bodice(row + Math.sign(y), a, depth)
    for (let k = 0; k < 3; k++) positions[i + k] = mix(from[k], to[k], Math.abs(y) / 0.034)
    normals[i] = Math.sin(a)
    normals[i + 2] = Math.cos(a)
  }
  g.append(blossom, 0, 0, 0)
}

function top() {
  const g = camieTorso((row, dx) => {
    if (row < 5 || row > 10) return porcelain
    if (row === 5) return reef
    return Math.abs(dx) > 0.86 ? reef : lagoon
  })
  trim(g, 4, 0.009, deep, 0.002)
  trim(g, 5, 0.006, shell, 0.003)
  trim(g, 10, 0.007, shell, 0.002)
  for (const s of [-1, 1]) {
    const strap: XYZ[] = [
      bodice(10, s * 0.69, 0.008),
      bodice(11, s * 0.61, 0.01),
      bodice(12, s * 0.49, 0.01),
      bodice(13, s * 0.46, 0.01),
      [s * 0.066, 0.557, 0.055],
      [s * 0.061, 0.57, 0.016],
      [s * 0.061, 0.569, -0.026],
      [s * 0.039, 0.57, -0.054],
      [0, 0.57, -0.061],
    ]
    seam(g, strap, 0.0125, coral)
    for (const point of strap.slice(1, -1)) g.oval(point, [0.0123, 0.0123, 0.0123], coral, 7)
    g.oval(strap[0], [0.016, 0.016, 0.013], mango, 10)
    g.oval(bodice(10, s * 0.69, 0.018), [0.009, 0.01, 0.007], shell, 8)
  }
  for (const [row, a, radius, tint] of [
    [8, 0.38, 0.039, shell],
    [9, 0.57, 0.023, mango],
    [7, 0.58, 0.026, mango],
    [7, -0.15, 0.028, shell],
    [8, -0.39, 0.039, coral],
  ])
    print(g, row, a, radius, tint)
  // Leave enough overlap beneath the waistband when the spine twists.
  g.loft(
    [
      [0.025, 0.137, 0.097],
      [0.08, 0.156, 0.109],
    ],
    porcelain,
    32,
  )
  return g
}

function drawstring(g: Geometry) {
  for (const s of [-1, 1]) {
    seam(
      g,
      [
        [0, 0.06, 0.142],
        [s * 0.031, 0.078, 0.132],
        [s * 0.04, 0.059, 0.134],
        [0, 0.06, 0.142],
        [s * 0.022, 0.021, 0.151],
        [s * 0.018, s * 0.009 - 0.008, 0.156],
      ],
      0.007,
      shell,
    )
    g.oval([s * 0.018, s * 0.009 - 0.008, 0.156], [0.006, 0.01, 0.006], mango, 8)
  }
  g.oval([0, 0.06, 0.145], [0.01, 0.011, 0.008], shell)
}

function sleeve(s: number) {
  const arm = bareArm(s)
  if (s < 0) {
    for (let i = 0; i < 14; i++) {
      const a = (i * TAU) / 14
      arm.fore.oval(
        [0.031 * Math.sin(a), -0.311, 0.031 * Math.cos(a)],
        [0.008, 0.008, 0.008],
        [coral, shell, lagoon, shell, mango, shell, lagoon][i % 7],
        6,
      )
    }
    arm.fore.tube([0, -0.295, 0], [0, -0.284, 0], 0.033, 0.033, reef, 16)
  }
  return arm
}

// Each half of the swimsuit starts as a closed thigh ring and fans out
// into half the waistband. The two centre edges meet at the hip joint.
function swimBottom(s: number) {
  const pants = camieLeg(s, porcelain, 32)
  const hip = 0.106
  // Height, side rise, outer edge, front and back depths, hip blend, colour,
  // and the inner edge where the rings meet the top of each leg.
  const bands = [
    [-0.204, 0, 0.217, 0.105, 0.107, 0, porcelain, 0.013],
    [-0.169, 0.012, 0.229, 0.111, 0.122, 0, porcelain, 0.006],
    [-0.153, 0.032, 0.237, 0.118, 0.136, 0, porcelain],
    [-0.14, 0.034, 0.24, 0.13, 0.153, 0.13, coral],
    [-0.122, 0.036, 0.242, 0.144, 0.178, 0.28, shell],
    [-0.086, 0.035, 0.242, 0.15, 0.203, 0.54, lagoon],
    [-0.056, 0.03, 0.237, 0.152, 0.21, 0.76, lagoon],
    [-0.01, 0.023, 0.222, 0.15, 0.196, 1, lagoon],
    [0.025, 0.005, 0.203, 0.143, 0.17, 1, lagoon],
    [0.038, 0.002, 0.196, 0.14, 0.159, 1, shell],
    [0.052, 0.002, 0.187, 0.136, 0.15, 1, deep],
    [0.08, 0.002, 0.168, 0.128, 0.134, 1, coral],
    [0.1, 0, 0.155, 0.119, 0.12, 1, reef],
    [0.101, 0, 0.139, 0.098, 0.098, 1, reef],
  ]
  for (const face of [-1, 1]) {
    for (let row = 1; row < bands.length; row++) {
      for (let i = 0; i <= 16; i++) {
        const a = (i * Math.PI) / 16
        const dx = -Math.cos(a),
          dz = Math.sin(a)
        const hx = Math.sin(a * 0.5),
          hz = Math.cos(a * 0.5)
        const fabric = bands[row][6]
        const color = fabric !== lagoon ? fabric : i >= 13 ? reef : i === 12 ? coral : i === 11 ? shell : lagoon
        for (const j of [row - 1, row]) {
          const [y, rise, width, front, back, blend, , inner = 0] = bands[j]
          const x = mix(mix(inner, width, (dx + 1) / 2), width * hx, blend)
          const z = mix(dz, hz, blend)
          const before = bands[Math.max(0, j - 1)]
          const after = bands[Math.min(bands.length - 1, j + 1)]
          const slope = (before[4] - after[4]) / Math.max(0.01, after[0] - before[0])
          const tilt = blend * 0.32 - (1 - blend) * 0.09
          const k = pants.point(
            s * (x - hip),
            y + rise * hx ** 3,
            face * z * (face < 0 ? back : front),
            color,
            s * mix(dx, hx, blend),
            face < 0 ? mix(tilt, slope, z * z) : tilt,
            face * z,
          )
          if (i && j === row) {
            if (face === s) pants.quad(k - 3, k - 2, k, k - 1)
            else pants.quad(k - 1, k, k - 2, k - 3)
          }
        }
      }
    }
  }
  if (s > 0) {
    const knot = new Geometry()
    drawstring(knot)
    pants.append(knot, -hip, 0, 0)
  }
  return pants
}

function leg(s: number) {
  const shin = new Geometry()
  if (s > 0) {
    shin.tube([0, -0.406, 0], [0, -0.4, 0], 0.047, 0.047, mango, 18)
    shin.oval([0.045, -0.407, 0], [0.006, 0.01, 0.008], shell, 8)
  }
  const shoe = new Geometry()
  shoe.loft(
    [
      [-0.105, 0, 0, 0, 0.059],
      [-0.105, 0.061, 0.136, 0, 0.059],
      [-0.097, 0.068, 0.142, 0, 0.059],
      [-0.081, 0.068, 0.142, 0, 0.059],
    ],
    deep,
    24,
  )
  shoe.loft(
    [
      [-0.081, 0.068, 0.142, 0, 0.059],
      [-0.071, 0.066, 0.14, 0, 0.059],
      [-0.071, 0, 0, 0, 0.059],
    ],
    shell,
    24,
  )
  shoe.loft(
    [
      [-0.073, 0.055, 0.115, 0, 0.044],
      [-0.058, 0.059, 0.116, 0, 0.045],
      [-0.041, 0.056, 0.108, 0, 0.041],
      [-0.023, 0.051, 0.075, 0, 0.014],
      [0.004, 0.044, 0.055],
      [0.026, 0.036, 0.041],
      [0.051, 0.016, 0.017],
      [0.056, 0, 0],
    ],
    porcelain,
    22,
  )
  for (let i = 0; i < 5; i++) {
    const radius = 0.013 - 0.0012 * i
    shoe.oval(
      [s * (0.021 * i - 0.038), -0.059, 0.155 - 0.003 * (i - 1) ** 2],
      [radius, radius, 0.026 - 0.002 * i],
      porcelain,
      8,
    )
  }
  // The ankle strap turns with the sole. The separate anklet follows the shin.
  shoe.loft(
    [
      [-0.002, 0.05, 0.059],
      [0.015, 0.05, 0.058],
      [0.02, 0.042, 0.046],
    ],
    reef,
    22,
  )
  shoe.loft(
    [
      [0.008, 0.051, 0.06],
      [0.015, 0.051, 0.059],
    ],
    coral,
    22,
  )
  for (const side of [-1, 1]) {
    const strap: XYZ[] = [
      [side * 0.052, -0.074, 0.11],
      [side * 0.042, -0.038, 0.123],
      [0, -0.028, 0.118],
      [-side * 0.043, 0.002, 0.025],
      [-side * 0.044, 0.006, -0.01],
    ]
    seam(shoe, strap, 0.012, lagoon)
    for (const point of [strap[1], strap[3]]) shoe.oval(point, [0.012, 0.012, 0.012], lagoon, 7)
    shoe.tube([side * 0.045, -0.074, -0.026], [side * 0.044, 0.006, -0.01], 0.011, 0.011, reef)
    shoe.oval([side * 0.051, 0.005, -0.01], [0.005, 0.008, 0.008], mango, 8)
  }
  flower(shoe, 0, -0.026, 0.13, 0.022, coral)
  return { pants: swimBottom(s), shin, shoe }
}

export const poolParty = { top, hair, sleeve, leg }
