import { Frame } from "../../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import { finish } from "../metro/material.js"
import type { Studio } from "./estate-style.js"

const coats = [0xce312a, 0xf6eee5, 0x164535, 0x3b6298, 0x8b2541, 0xe19c2e, 0x242931, 0x96abb8]
const carbon = 0x191e25,
  nickel = 0xe8ddc5

function wheel(f: Frame, x: number, z: number, r: number, near: boolean) {
  const s = Math.sign(x)
  const n = near ? 16 : 8
  f.g.tube([x - 0.22 * s, r, z], [x, r, z], r, r, 0x181a1c, n, finish.panel, finish.panel)
  function disk(depth: number, radius: number, color: number) {
    const u = x + s * depth
    const point = (a: number): XYZ => [u, r + radius * Math.sin(a), z + radius * Math.cos(a)]
    for (let i = 0; i < n; i++)
      f.face([[u, r, z], point((TAU * i) / n), point((TAU * (i + 1)) / n)], [s, 0, 0], color, finish.frame)
  }
  disk(0.001, r, 0x151920)
  disk(0.008, r * 0.69, 0x656e77)
  if (!near) return
  disk(0.012, r * 0.55, 0x282a2c)
  disk(0.022, r * 0.18, nickel)
  f.box(x + 0.016 * s, r, z - 0.13, 0.018, 0.18, 0.062, 0xd74323, finish.lacquer)
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 7
    f.g.tube(
      [x + 0.025 * s, r, z],
      [x + 0.025 * s, r + 0.63 * r * Math.sin(a), z + 0.63 * r * Math.cos(a)],
      0.011,
      0.024,
      nickel,
      4,
      finish.frame,
      finish.frame,
    )
  }
}

type Section = [z: number, halfWidth: number, shoulder: number, top: number, roofWidth: number]

// A long-nose fastback or a taller glass-roofed touring car. The windscreen,
// A-pillars, rocker panels and wheel arches are built from the same stations.
export function motorCourt(s: Studio) {
  const { car, p } = s.b
  const paint = coats[(p.seed >> 3) % coats.length]
  const suv = car.h > 1.5
  const rim = suv ? 0.405 : 0.356
  const g = new Geometry(),
    f = new Frame(g)
  const nose = suv ? 0.879 : 0.578
  const belt = suv ? 1.09 : 0.789
  const roof = car.h
  const sections: Section[] = [
    [-2.34, 0.852, nose - 0.106, nose - 0.052, 0.66],
    [-2.09, 1, nose, nose + 0.038, 0.84],
    [-1.51, 1.022, belt - 0.049, belt + 0.017, 0.77],
    [-0.98, 0.97, belt - 0.014, belt + 0.076, 0.833],
    [-0.18, 0.949, belt, roof - 0.025, 0.691],
    [0.86, 0.935, belt + 0.019, roof, 0.67],
    [1.77, 1.022, belt + 0.049, suv ? roof - 0.034 : belt + 0.144, suv ? 0.71 : 0.835],
    [2.25, 0.961, belt + 0.01, belt + 0.106, 0.824],
    [2.34, 0.886, belt - 0.076, belt, 0.71],
  ]
  for (let i = 1; i < sections.length; i++) {
    const [a, l, h, k, u] = sections[i - 1],
      [z, r, j, t, v] = sections[i]
    const length = z - a
    const roofGlass = i === 4 || i === 5 || i === (suv ? 7 : 6)
    f.face(
      [
        [-u, k, a],
        [u, k, a],
        [v, t, z],
        [-v, t, z],
      ],
      [0, 1, (k - t) / length],
      roofGlass ? 0x283944 : paint,
      roofGlass ? finish.windshield : finish.lacquer,
    )
    for (const sign of [-1, 1]) {
      f.face(
        [
          [sign * l, 0.19, a],
          [sign * r, 0.19, z],
          [sign * r, j, z],
          [sign * l, h, a],
        ],
        [sign, -0.132, (l - r) / length],
        paint,
        finish.lacquer,
      )
      const glass = i >= 4 && i <= (suv ? 7 : 6)
      f.face(
        [
          [sign * l, h, a],
          [sign * r, j, z],
          [sign * v, t, z],
          [sign * u, k, a],
        ],
        [sign, 0.57, (l - r) / length],
        glass ? 0x253e4b : paint,
        glass ? finish.windshield : finish.lacquer,
      )
      if (s.d === 2 && glass) {
        g.tube([sign * u, k, a], [sign * v, t, z], 0.047, 0.047, paint, 6, finish.lacquer, finish.lacquer)
        if (i !== 5)
          g.tube([sign * u, k, a], [sign * l, h, a], 0.036, 0.041, carbon, 5, finish.frame, finish.frame)
      }
    }
  }
  for (const sign of [-1, 1]) {
    const cap = new Frame(g, sign > 0 ? 2 : 0, 2.34)
    const y = sign > 0 ? belt : nose
    cap.panel(0, 0.183, 0, 1.713, y - 0.218, paint, finish.lacquer)
    cap.box(0, 0.167, -0.012, 1.83, 0.082, 0.092, carbon, finish.panel)
    cap.box(0, 0.242, -0.021, 0.91, y - 0.31, 0.041, carbon, finish.vent)
    for (const end of [-1, 1]) {
      cap.box(0.671 * end, y - 0.185, -0.024, 0.37, 0.109, 0.066, carbon, finish.panel)
      cap.box(
        0.672 * end,
        y - 0.143,
        -0.054,
        0.329,
        0.055,
        0.014,
        sign > 0 ? 0xf13827 : 0xfaedd3,
        finish.neon,
      )
      wheel(f, 1.046 * sign, 1.47 * end, rim, s.d === 2)
    }
    if (s.d < 2) continue
    cap.box(0, 0.288, -0.056, 0.442, 0.121, 0.024, nickel, finish.frame)
    cap.panel(0, 0.336, -0.071, 0.332, 0.033, carbon, finish.frame)
    f.box(0.961 * sign, 0.208, 0, 0.143, 0.109, 2.28, carbon, finish.panel)
    f.box(0.967 * sign, belt - 0.092, 0.44, 0.053, 0.038, 0.248, nickel, finish.frame)
    f.box(1.014 * sign, belt + 0.125, -0.57, 0.231, 0.117, 0.182, paint, finish.lacquer)
    f.box(1.044 * sign, belt + 0.146, -0.477, 0.152, 0.074, 0.019, carbon, finish.windshield)
    if (suv)
      g.tube(
        [0.545 * sign, roof, -0.021],
        [0.545 * sign, roof, 1.68],
        0.044,
        0.044,
        carbon,
        6,
        finish.frame,
        finish.frame,
      )
  }
  if (!suv && s.d === 2) {
    f.box(0, 0.973, 2.12, 1.93, 0.052, 0.193, carbon, finish.panel)
    for (const side of [-1, 1]) f.box(0.641 * side, 0.856, 2.113, 0.064, 0.123, 0.126, paint, finish.lacquer)
  }
  s.g.append(g, car.x, car.y, car.z)
}
