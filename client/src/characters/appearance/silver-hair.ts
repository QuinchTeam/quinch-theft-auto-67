import { hairStrand, type Knot } from "./strand.js"
import type { TravelerRig } from "../rig.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { flower, seam } from "./embroidery.js"
import { Spring } from "../../animation/motion.js"

const silver = [0xddd8f2, 0xfff5e9, 0xb2aacd, 0xf7edf5, 0xd1c8e6]

function strand(g: Geometry, path: Knot[], angle: number, tint: number) {
  hairStrand(g, path, angle, tint, [0x584d79, 0x8c7fae, 0xfff9ef])
}

// Half-up waves gathered behind the head with an emerald bow.
function ribbon(g: Geometry, beach: boolean) {
  const jade = beach ? 0x11acb6 : 0x22845e,
    forest = beach ? 0x075973 : 0x073b37,
    edge = beach ? 0xfff4cf : 0xf3bd5e
  const center = beach ? 0 : -0.045
  const size = beach ? 0.62 : 1
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const lift = i * 0.012
      strand(
        g,
        [
          [s * 0.105, 0.078, 0.052, 0.009],
          [s * 0.125, 0.053 + lift * 0.3, -0.032, 0.016],
          [s * 0.109, -0.008 + lift, -0.117, 0.021],
          [s * 0.048, -0.04 + lift, -0.167, 0.022],
          [center, -0.043, -0.182, 0],
        ],
        s * 1.42,
        silver[i],
      )
    }
    const hem: XYZ[] = []
    for (let i = 0; i <= 14; i++) {
      const t = i / 14
      const width = size * (0.014 + 0.046 * Math.sin(t * 1.88) - 0.019 * t ** 9)
      const x = center + s * size * (0.01 + t * 0.157)
      const y = -0.048 + size * (0.056 * t - 0.021 * t ** 3)
      const z = -0.195 - 0.027 * Math.sin(2.7 * t) + (s < 0 ? 0.078 : 0.016) * t * t
      hem.push([x, y + width, z])
      const k = g.point(x, y + width, z, jade, 0, 0.85, -1)
      g.point(x, y + 0.004, z + 0.012, forest, 0, 0.1, -1)
      g.point(x, y - width, z, jade, 0, -0.28, -1)
      if (i) {
        g.quad(k - 3, k - 2, k + 1, k)
        g.quad(k - 2, k - 1, k + 2, k + 1)
      }
    }
    seam(g, hem, 0.003, edge)
    const tail: XYZ[] = []
    for (let i = 0; i <= 18; i++) {
      const t = i / 18
      const x = center + s * size * (0.026 + 0.087 * t + 0.017 * Math.sin(7 * t))
      const y = -0.059 - size * (s > 0 ? 0.245 : 0.202) * t
      const z = -0.209 - 0.025 * t - 0.013 * Math.sin(8 * t)
      const k = g.point(x - s * 0.02, y, z, forest, 0, -0.1, -1)
      g.point(x, y + 0.016 * t * t, z - 0.006, jade, 0, 0.16, -1)
      g.point(x + s * 0.02, y, z, jade, 0, 0.1, -1)
      if (i) {
        g.quad(k - 3, k - 2, k + 1, k)
        g.quad(k - 2, k - 1, k + 2, k + 1)
      }
      tail.push([x + s * 0.018, y, z - 0.001])
    }
    seam(g, tail, 0.002, edge)
  }
  g.oval([center, -0.044, -0.208], [0.027, 0.03, 0.016], forest, 12)
  flower(g, center, -0.044, -0.225, 0.024, beach ? 0xff5949 : 0xffdab7, Math.PI)
}

export function longHair(beach = false) {
  const g = new Geometry()
  for (let i = 0; i < 24; i++) {
    const a = 1.43 + ((TAU - 2.86) * i) / 23
    const x = Math.sin(a),
      z = Math.cos(a)
    const wave = 0.012 * Math.sin(i * 4.36)
    const depth = -0.119 + z * 0.064 + wave
    const length = 0.888 - 0.113 * x * x + 0.047 * Math.sin(2.3 * i) + 0.03 * Math.sin(i * 1.2)
    strand(
      g,
      [
        [0.008 + 0.011 * x, 0.175, -0.017 + 0.043 * z, 0.017],
        [0.093 * x, 0.14 + wave * 0.35, 0.096 * z - 0.028, 0.027],
        [0.128 * x, 0.062, 0.125 * z - 0.029, 0.029],
        [0.125 * x, -0.058, 0.135 * z - 0.035, 0.025],
        [0.095 * x + wave * 0.6, -0.191, depth + 0.014, 0.024],
        [0.173 * x + wave, -0.311, depth - 0.04, 0.039],
        [0.155 * x - wave, -length * 0.6, depth + wave - 0.069, 0.044],
        [0.211 * x - wave, -length * 0.81, depth - 0.088, 0.033],
        [0.163 * x + wave * 2.3, -length, depth - 0.125 + wave, 0],
      ],
      a,
      silver[i % 5],
    )
  }
  ribbon(g, beach)
  if (!beach) {
    flower(g, 0.124, 0.054, 0.089, 0.054, 0xfc5829, 0.48)
    flower(g, 0.128, 0.055, 0.096, 0.03, 0xff9631, 0.48)
    g.oval([0.132, 0.055, 0.104], [0.012, 0.012, 0.009], 0xffce46, 8)
  }
  // A curved fringe sweeps across the forehead, ending just above one eye.
  for (let i = 0; i < 5; i++) {
    const t = i / 4
    strand(
      g,
      [
        [-0.031, 0.166, 0.008 + 0.031 * t, 0.014],
        [-0.019 + 0.029 * t, 0.139, 0.096, 0.024 - 0.013 * t],
        [-0.004 + 0.046 * t, 0.092 + 0.017 * t, 0.127 - 0.011 * t, 0.02 - 0.008 * t],
        [0.009 + 0.062 * t, 0.047 + 0.025 * t, 0.127 - 0.019 * t, 0.012 - 0.006 * t],
        [-0.003 + 0.099 * t, 0.017 + 0.025 * t, 0.121 - 0.04 * t, 0],
      ],
      t * 0.39,
      silver[(i + 3) % 5],
    )
  }
  // Parted fringe and two longer face-framing pieces.
  for (const s of [-1, 1]) {
    // Let the outer waves clear the waist. Alternating the position of the
    // curl keeps the trailing ends distinct while the hair bone swings.
    for (let i = 0; i < 4; i++) {
      const d = i * 0.013
      const end = -0.95 + 0.049 * i + 0.022 * s
      strand(g, [
        [s * 0.09, 0.113, -0.048, 0.017],
        [s * (0.124 + d * 0.5), 0.022, -0.061 + d, 0.03],
        [s * (0.094 + d), -0.17, -0.13, 0.032],
        [s * (0.164 + d), -0.317, -0.159, 0.036],
        [s * (0.15 + d), -0.465, -0.185, 0.037],
        [s * (0.222 + d), -0.585 + d, -0.209 + d, 0.038],
        [s * (0.215 + d), end + 0.166, -0.251 + d, 0.036],
        [s * (0.237 + d), end + 0.086, -0.218, 0.023],
        [s * (0.244 + d), end + 0.024, -0.173, 0.014],
        [s * (0.223 + d), end + 0.039, -0.139, 0],
      ], s * 0.34, [0x8f80ae, 0xf4edff, 0xc1bcde, 0xe5dbfb][i])
    }
    // Stagger the short layers that curl away from the part above the brows.
    for (let i = 0; i < 3; i++) {
      const part = -0.027 + i * 0.004
      const sweep = s * (s > 0 ? 0.059 - 0.009 * i : 0.024 - 0.005 * i)
      strand(
        g,
        [
          [part, 0.167, 0.026, 0.009],
          [part + sweep * 0.36, 0.127, 0.094, 0.016 - i * 0.002],
          [part + sweep * 0.92, 0.084, 0.12 + 0.002 * i, 0.015 - i * 0.003],
          [s * 0.029 + sweep * 0.84, 0.048, 0.116, 0.009 - i * 0.003],
          [s * (0.092 - i * 0.013), 0.007 + i * 0.012, 0.092 + i * 0.01, 0],
        ],
        s * 0.25,
        silver[(i + (s > 0 ? 2 : 1)) % silver.length],
      )
    }
    for (let i = 0; i < 7; i++) {
      const t = i / 6
      const part = 0.006 - t * 0.03
      strand(
        g,
        [
          [part, 0.169 - t * 0.021, -0.021 + t * 0.075, 0.014],
          [part + s * (0.083 - 0.055 * t), 0.144 - 0.019 * t, 0.034 + t * 0.053, 0.024 - 0.01 * t],
          [s * (0.12 - t * 0.075), 0.079, 0.039 + 0.078 * t, 0.023 - 0.01 * t],
          [s * (0.129 - t * 0.059), 0.008 + 0.045 * t, 0.04 + 0.061 * t, 0.018 - 0.014 * t],
          [s * (0.118 - t * 0.039), -0.162 + 0.196 * t, 0.06 + 0.039 * t, 0],
        ],
        s * (1.23 - 0.88 * t),
        silver[(i + 2) % 5],
      )
    }
    for (let i = 0; i < 3; i++) {
      strand(
        g,
        [
          [0.101 * s, 0.097, 0.027, 0.016],
          [s * (0.13 - i * 0.004), 0.019, 0.043 + i * 0.014, 0.014],
          [s * (0.115 - i * 0.006), -0.072, 0.06 + i * 0.013, 0.016],
          [s * (0.095 - i * 0.005), -0.131, 0.071 + i * 0.014, 0.011],
          [s * (0.112 - i * 0.004), -0.218 + i * 0.019, 0.099, 0.008],
          [s * (0.077 - i * 0.006), -0.3 + i * 0.03, 0.143, 0],
        ],
        s * 0.86,
        silver[i + 1],
      )
    }
  }
  // A silver sweep in front of the left shoulder, clear of the pendant.
  for (let i = 0; i < 5; i++) {
    const d = i * 0.011
    strand(
      g,
      [
        [-0.106, 0.092, 0.013 + d, 0.011],
        [-0.129 - d * 0.24, -0.029, 0.022 + d, 0.018],
        [-0.105 - d * 0.8, -0.151, 0.077 + d, 0.019],
        [-0.084 - d, -0.254, 0.152 + d * 0.27, 0.019],
        [-0.124 - d, -0.383, 0.224 - d * 0.64, 0.026],
        [-0.12 - d, -0.479, 0.186 - d * 0.29, 0.024],
        [-0.087 - d, -0.567, 0.146 - d * 0.4, 0.02],
        [-0.119 - d, -0.651 + Math.sin(i * 1.8) * 0.034, 0.137, 0],
      ],
      -0.51,
      silver[(i + 3) % 5],
    )
  }
  return g
}

export function hairMotion(rig: TravelerRig) {
  const trail = new Spring(13, 0.57)
  const lift = new Spring(17, 0.61)
  function follow(
    time: number,
    dt: number,
    motion: number,
    pace: number,
    turn: number,
    sway: number,
    air: number,
    crawl: number,
    weapon: number,
  ) {
    const breeze = 0.024 * Math.sin(time * 2.05)
    // Sweep the long waves away from the quiver or hip scabbard.
    const part = weapon === 1 ? -0.24 : weapon === 2 ? 0.137 : 0
    const roll = trail.follow(breeze - 0.24 * turn + 0.1 * sway + part, dt)
    const pitch = lift.follow(
      0.012 + 0.062 * motion + 0.13 * pace + 0.12 * air - 0.18 * crawl + 0.036 * sway - breeze * 0.45,
      dt,
    )
    rig.hair.rotate(rig.chest, pitch, 0, roll)
  }
  return { mesh: null, follow }
}
