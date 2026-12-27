import { Frame, concrete, glass, light, metal, plaster } from "../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { charcoal, ivory, paint, pick, timber, type Random } from "./household.js"
import { sign } from "./signs/panel.js"

const packaging = [0xc69759, 0xd4cfac, 0xa25136, 0xc5dacf, 0x4b6f7c, 0xce3d32, 0x69847f, 0xcfa843]
export function litter(
  g: Geometry,
  x: number,
  y: number,
  z: number,
  rnd: Random,
  count: number,
  bag = false,
) {
  const f = new Frame(g)
  if (bag) {
    const dark = rnd() < 0.7 ? 0x333539 : 0x636252
    f.oval([x, y + 0.19, z], [0.33, 0.319, 0.34], dark, 6)
    f.oval([x + 0.12, y + 0.49, z], [0.137, 0.133, 0.092], dark, 5)
    f.oval([x + 0.395, y + 0.11, z + 0.165], [0.239, 0.222, 0.242], 0x494c4b, 5)
  }
  for (let i = 0; i < count; i++) {
    const a = rnd() * TAU,
      dx = Math.cos(a),
      dz = Math.sin(a),
      d = rnd() * 0.82
    const u = x + dx * d,
      v = z + dz * d,
      c = pick(packaging, rnd)
    const h = y + 0.017 + rnd() * 0.031
    if (i % 3 === 0) {
      g.tube([u, h + 0.046, v], [u + 0.223 * dx, h + 0.053, v + 0.223 * dz], 0.051, 0.058, c, 6)
      g.tube(
        [u + 0.223 * dx, h + 0.053, v + 0.223 * dz],
        [u + 0.278 * dx, h + 0.053, v + 0.278 * dz],
        0.053,
        0.022,
        0xb6ccc4,
        6,
      )
      g.tube(
        [u + 0.097 * dx, h + 0.046, v + 0.097 * dz],
        [u + 0.176 * dx, h + 0.046, v + 0.176 * dz],
        0.06,
        0.06,
        ivory,
        6,
      )
    } else {
      const w = rnd() * 0.119 + 0.033,
        len = 0.1 + rnd() * 0.17
      f.face(
        [
          [u, h, v],
          [u + dx * len, h, v + dz * len],
          [u + dx * len - dz * w, h + 0.045, v + dz * len + dx * w],
          [u - dz * w, h + 0.02, v + dx * w],
        ],
        [0, 1, 0],
        c,
      )
    }
  }
}

function tire(f: Frame, x: number, z: number, r: number) {
  const ring = (i: number, rad: number): XYZ => [
    x + Math.cos((i * TAU) / 12) * rad,
    r + Math.sin((i * TAU) / 12) * rad,
    z,
  ]
  for (let i = 0; i < 12; i++) {
    f.g.tube(ring(i, r - 0.058), ring(i + 1, r - 0.058), 0.066, 0.066, 0x222832, 5)
    if (i % 2 === 0) f.beam([x, r, z], ring(i, r - 0.059), 0.014, 0x9eaaaa)
  }
  f.oval([x, r, z], [0.086, 0.087, 0.091], 0xb2b6ae, 6)
}

// The passenger cabin sits beside the motorbike under a single sunshade.
export function tricycle(color: number, sidecar: boolean) {
  const g = new Geometry(),
    f = new Frame(g)
  const z = sidecar ? 0.45 : 0
  tire(f, -0.68, z, 0.335)
  tire(f, 0.73, z, 0.335)
  for (const s of [-1, 1]) {
    f.beam([-0.68, 0.34, z + s * 0.082], [-0.48, 0.99, z + s * 0.08], 0.037, 0xc8c3aa)
    f.beam([0.74, 0.36, z + s * 0.065], [0.14, 0.49, z + s * 0.08], 0.042, charcoal)
  }
  f.box(0.15, 0.375, z, 0.75, 0.358, 0.343, charcoal, metal)
  f.box(0.28, 0.826, z, 0.898, 0.151, 0.413, 0x292838)
  f.oval([-0.27, 0.76, z], [0.306, 0.174, 0.209], color, 8)
  f.box(0.684, 0.654, z, 0.297, 0.157, 0.357, color, metal)
  f.box(0.826, 0.682, z, 0.071, 0.119, 0.238, 0xd63d32, light)
  f.beam([-0.413, 0.988, z], [-0.329, 1.213, z], 0.036, charcoal)
  f.beam([-0.329, 1.213, z - 0.368], [-0.329, 1.213, z + 0.368], 0.032, charcoal)
  f.oval([-0.614, 1.032, z], [0.127, 0.137, 0.171], ivory, 8, light)
  for (const s of [-1, 1]) {
    f.beam([-0.32, 1.216, z + s * 0.29], [-0.38, 1.42, z + s * 0.376], 0.017, charcoal)
    f.oval([-0.38, 1.428, z + s * 0.388], [0.043, 0.074, 0.096], 0x7e9294, 6, glass)
  }
  if (sidecar) {
    tire(f, 0.33, -0.896, 0.324)
    f.box(0.09, 0.343, -0.403, 1.48, 0.184, 0.858, color, metal)
    f.box(0.471, 0.53, -0.403, 0.492, 0.187, 0.766, 0x49332d)
    f.box(0.76, 0.51, -0.395, 0.139, 0.743, 0.828, color, metal)
    f.box(-0.595, 0.524, -0.399, 0.2, 0.515, 0.846, color, metal)
    f.box(-0.595, 0.933, -0.405, 0.246, 0.123, 0.919, ivory)
    f.box(-0.59, 1.076, -0.4, 0.043, 0.541, 0.736, 0x528090, glass)
    for (const v of [-0.811, 0.023, 0.739])
      for (const x of [-0.613, 0.712]) f.box(x, 0.483, v, 0.052, 1.288, 0.052, 0x39414b, plaster)
    f.box(0.061, 1.736, -0.054, 1.789, 0.125, 1.829, charcoal)
    f.box(0.061, 1.843, -0.054, 1.739, 0.088, 1.796, color, metal)
    f.box(0.21, 0.486, -0.83, 1.151, 0.093, 0.077, 0xe6d7ae)
    f.box(0.54, 0.69, -0.831, 0.492, 0.359, 0.052, color, metal)
    for (let i = 0; i < 3; i++) f.panel(0.415 + i * 0.115, 0.764, -0.862, 0.059, 0.188, ivory)
  }
  return g
}

export function vendor(r: Random) {
  const g = new Geometry(),
    f = new Frame(g)
  for (const s of [-1, 1]) tire(f, 0.324, s * 0.379, 0.263)
  const color = pick([0x288b8a, 0xac3730, 0xc89036, 0x276f95], r)
  f.box(-0.514, 0, 0, 0.112, 0.69, 0.126, charcoal)
  f.box(0, 0.419, 0, 1.39, 0.611, 0.696, color, metal)
  f.box(0, 1.021, 0, 1.5, 0.085, 0.79, ivory)
  f.box(0, 0.551, -0.354, 1.253, 0.319, 0.017, ivory, plaster)
  sign(f, r() < 0.6 ? 11 : 27, 0, 0.567, -0.373, 1.194, 0.29)
  for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) * 0.195
    f.oval([u, 1.178, -0.099], [0.087, 0.108, 0.132], i % 2 ? 0xdf8c35 : 0xdab355, 6)
  }
  f.beam([0, 1.036, 0.15], [0, 2.73, 0.15], 0.037, timber)
  const at = (i: number): XYZ => [
    Math.cos((i * TAU) / 12) * 1.241,
    2.23,
    0.15 + Math.sin((i * TAU) / 12) * 1.241,
  ]
  for (let i = 0; i < 12; i++) {
    const a = at(i),
      b = at(i + 1)
    f.face([[0, 2.681, 0.15], a, b], [a[0] * 0.28, 1, a[2] * 0.28], i % 2 ? color : 0xffd575)
    f.face([a, b, [b[0], 2.081, b[2]], [a[0], 2.081, a[2]]], [a[0], 0, a[2] - 0.15], i % 2 ? color : 0xffd575)
  }
  return g
}

export function utilityPole(height: number, arm: number, style: number, r: Random, board?: number) {
  const g = new Geometry(),
    f = new Frame(g)
  const c = style === 0 ? 0x6c5845 : 0x929893
  g.tube([0, -0.53, 0], [0.069, height, 0], 0.155, 0.096, c, 8, concrete)
  f.box(0, height - 0.4, 0, 1.89, 0.112, 0.133, 0x444947)
  for (const x of [-0.73, 0, 0.73]) {
    f.box(x, height - 0.32, 0, 0.076, 0.174, 0.084, charcoal)
    f.box(x, height - 0.19, 0, 0.144, 0.084, 0.147, 0x497d82)
  }
  for (let j = 0; j < 4; j++)
    f.box(0, 0.14 + j * 0.29, 0, 0.305, 0.143, 0.311, j % 2 ? 0x262c35 : 0xe1ab39, plaster)
  if (style === 2) {
    f.box(0, height - 1.83, -0.371, 0.668, 1.08, 0.671, 0x7b8c94, metal)
    f.box(0, height - 0.773, -0.364, 0.711, 0.106, 0.735, charcoal)
    for (const s of [-1, 1])
      f.beam([s * 0.18, height - 0.7, -0.38], [s * 0.71, height - 0.103, 0], 0.026, charcoal)
  }
  if (arm > 0) {
    f.beam([0, height - 2.13, 0], [0, height - 1.38, -arm], 0.067, 0x566569)
    f.beam([0, height - 2.68, 0], [0, height - 1.682, -arm * 0.619], 0.046, 0x566569)
    f.box(0, height - 1.464, -arm, 0.363, 0.147, 0.825, charcoal)
    f.box(0, height - 1.55, -arm, 0.309, 0.093, 0.69, 0xffe596, light)
  }
  if (board !== undefined && r() < 0.47) {
    f.box(0, 2.47, -0.183, 1.5, 0.654, 0.064, charcoal)
    sign(f, r() < 0.25 ? (r() < 0.53 ? 18 : 17) : board, 0, 2.491, -0.227, 1.442, 0.613)
  }
  if (r() < 0.41) {
    f.box(0, 1.456, -0.158, 0.439, 0.578, 0.036, ivory, plaster)
    f.panel(0, 1.892, -0.19, 0.392, 0.104, pick(paint, r))
    for (let i = 0; i < 3; i++) f.panel(0, 1.551 + i * 0.093, -0.19, 0.308, 0.037, charcoal)
  }
  return g
}
