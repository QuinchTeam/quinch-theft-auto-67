import { Frame, metal, plaster, wood } from "../../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"

// Local -Z is forward. A dropped neck, rather than a rotated torso,
// lets the muzzle touch the grass between the staggered front feet.
export function carabao(seed: number, detail: Detail) {
  const g = new Geometry(),
    f = new Frame(g)
  const n = detail === 2 ? 10 : detail ? 7 : 5
  const k = Math.abs(seed) % 4
  const skin = [0x514a43, 0x564e46, 0x585551, 0x544d49][k]
  const wet = [0x3c3833, 0x403831, 0x454442, 0x403c39][k]
  const horn = 0x938979,
    dark = 0x292727
  const graze = (seed % 2 ? 0.83 : -0.83) * 0.111
  if (!detail) {
    g.loft(
      [
        [0.49, 0.183, 0.657, 0, 0.077],
        [0.909, 0.531, 1.08, 0, 0.07],
        [1.29, 0.462, 1.045, 0, 0.042],
        [1.48, 0.065, 0.602, 0, 0.04],
      ],
      skin,
      7,
    )
    g.tube([0, 1.09, -0.667], [graze, 0.205, -1.631], 0.496, 0.176, wet, 6)
    for (const a of [-1, 1]) {
      for (const b of [-1, 1])
        g.tube([a * 0.35, 1.094, b * 0.66], [a * 0.37, 0, b * 0.672], 0.205, 0.067, wet, 5)
      g.tube([graze, 0.713, -1.26], [a * 0.69, 0.947, -1.015], 0.139, 0.081, horn, 4)
      g.tube([a * 0.69, 0.947, -1.015], [a * 0.81, 1.26, -0.747], 0.082, 0.004, dark, 4)
    }
    return g
  }
  function bone(a: XYZ, b: XYZ, r: number, t: number, shade: number, sides = n) {
    g.tube(a, b, r, t, shade, sides, plaster, plaster)
  }
  // The rib cage is deepest just behind the shoulder, with the lighter
  // spine breaking into the two projecting plates of the pelvis.
  g.loft(
    [
      [0.54, 0.25, 0.77, 0, 0.093],
      [0.64, 0.412, 0.874, 0, 0.102],
      [0.865, 0.517, 1.01, 0, 0.08],
      [1.14, 0.487, 1.012, 0, 0.06],
      [1.33, 0.37, 0.962, 0, 0.075],
      [1.46, 0.15, 0.794, 0, 0.058],
      [1.47, 0, 0, 0, 0.046],
    ],
    skin,
    n + 3,
  )
  f.oval([0, 1.284, -0.533], [0.402, 0.28, 0.442], skin, n)
  bone([0, 1.13, -0.661], [graze, 0.621, -1.255], 0.391, 0.224, wet)
  bone([0, 0.84, -0.68], [graze, 0.518, -1.23], 0.23, 0.17, skin)
  f.oval([graze, 0.52, -1.355], [0.267, 0.317, 0.32], wet, n)
  bone([graze, 0.475, -1.372], [graze, 0.178, -1.644], 0.239, 0.159, skin)
  f.oval([graze, 0.146, -1.655], [0.224, 0.121, 0.144], dark, n)
  const stride = seed % 3 === 2 ? 0.073 : 0.116
  for (const side of [-1, 1]) {
    for (const front of [false, true]) {
      const z = front ? -0.588 : 0.708
      const offset = side * (front ? stride : -stride)
      const hip: XYZ = [0.32 * side, 1.108, z]
      const knee: XYZ = [0.338 * side, 0.684, z + (front ? 0.025 : -0.169) + offset * 0.32]
      const hock: XYZ = [0.338 * side, 0.406, z + (front ? -0.062 : 0.116) + offset * 0.78]
      const pastern: XYZ = [0.336 * side, 0.151, z + offset - 0.04]
      f.oval(hip, [front ? 0.184 : 0.21, 0.382, front ? 0.267 : 0.302], skin, n)
      bone(hip, knee, front ? 0.198 : 0.231, 0.137, skin)
      bone(knee, hock, 0.14, 0.102, wet)
      bone(hock, pastern, 0.105, 0.072, wet)
      f.oval(knee, [0.142, 0.143, 0.147], skin, n - 2)
      f.oval(hock, [0.107, 0.106, 0.126], wet, n - 2)
      for (const j of [-1, 1]) {
        const u = pastern[0] + j * 0.045,
          z = pastern[2] - 0.031
        g.loft(
          [
            [0, 0.048, 0.116, u, z - 0.026],
            [0.056, 0.052, 0.119, u, z - 0.023],
            [0.138, 0.041, 0.079, u, z + 0.011],
            [0.16, 0.018, 0.027, u, z + 0.02],
          ],
          dark,
          6,
        )
      }
    }
    const x = graze + side * 0.153
    const start: XYZ = [x, 0.726, -1.238]
    const ear: XYZ = [graze + side * 0.419, 0.66, -1.227]
    bone([x, 0.68, -1.31], ear, 0.088, 0.046, skin)
    f.oval(ear, [0.119, 0.07, 0.085], skin, n)
    // Continuous horn rings curl outward, then up over the shoulder.
    const tip = (t: number): XYZ => [
      start[0] + side * 0.65 * Math.sin(1.67 * t),
      0.726 + t * (0.118 + 0.438 * t),
      -1.238 + t * (0.096 + 0.416 * t),
    ]
    const steps = detail === 2 ? 10 : 5
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      const [u, y, v] = tip(t),
        r = 0.125 * (1 - t) + 0.004
      const before = tip(t - 0.02),
        after = tip(t + 0.02)
      const angle = Math.atan2(after[2] - before[2], after[0] - before[0])
      const sweep = Math.atan2(after[1] - before[1], Math.hypot(after[2] - before[2], after[0] - before[0]))
      const s = Math.sin(angle),
        c = Math.cos(angle),
        sn = Math.sin(sweep),
        cs = Math.cos(sweep)
      const row = g.positions.length / 3
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n,
          q = Math.cos(a),
          p = Math.sin(a)
        const nx = s * q + c * sn * p,
          ny = -cs * p,
          nz = -c * q + s * sn * p
        g.point(
          u + r * nx,
          y + r * ny,
          v + r * nz,
          j >= steps - 1 ? dark : j < 2 ? 0x706455 : horn,
          nx,
          ny,
          nz,
        )
      }
      if (j)
        for (let i = 0; i < n; i++) {
          const b = (i + 1) % n
          g.quad(row + i - n, row + b - n, row + b, row + i)
        }
    }
    f.oval([graze + side * 0.226, 0.554, -1.516], [0.055, 0.049, 0.044], dark, n - 1)
    f.oval([graze + side * 0.099, 0.184, -1.764], [0.043, 0.024, 0.021], 0x161b1c, 5)
    if (detail === 2) {
      f.oval([graze + side * 0.254, 0.569, -1.548], [0.014, 0.014, 0.012], 0xb8aa8e, 4)
      const rope = seed % 2 ? 0x97422a : 0xb99651
      bone([graze + side * 0.17, 0.232, -1.697], [graze + side * 0.279, 0.633, -1.27], 0.014, 0.015, rope, 5)
      bone([graze + side * 0.166, 0.237, -1.702], [graze, 0.301, -1.74], 0.014, 0.014, rope, 5)
      bone([side * 0.19, 1.44, -0.375], [side * 0.272, 1.382, -0.112], 0.021, 0.014, 0x645f55, 5)
    }
  }
  const tip: XYZ = [0.25 * Math.sin(seed * 2.71), 0.506, 1.213]
  bone([0, 1.313, 0.88], [0.03, 0.974, 1.16], 0.067, 0.037, wet)
  bone([0.03, 0.974, 1.16], tip, 0.038, 0.021, wet)
  g.loft(
    [
      [0.273, 0.009, 0.014, tip[0] * 1.43, 1.172],
      [0.379, 0.054, 0.046, tip[0] * 1.17, 1.207],
      [0.47, 0.044, 0.038, tip[0], 1.216],
      [0.534, 0.017, 0.019, tip[0], 1.207],
    ],
    dark,
    6,
  )
  if (detail === 2) {
    for (let i = 0; i < 16; i++) {
      const p = (j: number): XYZ => [
        graze * 0.5 + 0.359 * Math.cos((TAU * j) / 16),
        0.843 + 0.34 * Math.sin((TAU * j) / 16),
        -1.006 + 0.118 * Math.sin((TAU * j) / 16),
      ]
      g.tube(p(i), p(i + 1), 0.024, 0.024, 0x693d25, 4, wood, wood)
    }
    g.loft(
      [
        [0.372, 0.067, 0.063, graze * 0.5, -1.011],
        [0.483, 0.034, 0.033, graze * 0.5, -1.011],
        [0.521, 0.01, 0.01, graze * 0.5, -1.011],
      ],
      0xc59851,
      8,
      metal,
    )
  }
  return g
}
