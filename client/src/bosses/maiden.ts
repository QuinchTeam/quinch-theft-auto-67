import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import { faceProfile } from "../characters/appearance/sculpt.js"
import { TAU, type XYZ } from "../rendering/geometry.js"
import { sides, timing, type Part, type Pose, type Sculpture } from "./art.js"

const skin = 0xc1e7ec,
  hair = 0x201c4b,
  violet = 0x573c7a
const lake = 0x187c98,
  silk = 0x4ac9ce,
  moon = 0x9dfffc,
  gold = 0xdfb877
const face = faceProfile(
  [
    [-0.501, 0, -0.04, 0.04],
    [-0.46, 0.136, 0.303, 0.135],
    [-0.34, 0.308, 0.425, 0.29],
    [-0.14, 0.403, 0.456, 0.412],
    [0.08, 0.434, 0.439, 0.439],
    [0.297, 0.416, 0.391, 0.42],
    [0.463, 0.35, 0.286, 0.36],
    [0.593, 0.211, 0.164, 0.218],
    [0.651, 0, 0, 0],
  ],
  skin,
  0x9ecad8,
  3.26,
)

function jewel(g: Sculpture, x: number, y: number, z: number, r: number) {
  g.plate(
    [
      [x, y + r],
      [x + r * 0.62, y],
      [x, y - r],
      [x - r * 0.62, y],
    ],
    z,
    r * 0.39,
    gold,
    violet,
  )
  g.plate(
    [
      [x, y + r * 0.78],
      [x + r * 0.44, y],
      [x, y - r * 0.78],
      [x - r * 0.44, y],
    ],
    z + 0.024,
    r * 0.16,
    moon,
    lake,
    1,
  )
}

function visage(g: Sculpture) {
  face.sculpt(g)
  g.oval([0, 0.122, -0.231], [0.53, 0.644, 0.513], hair, 20)
  g.oval([0, 0.598, -0.073], [0.44, 0.203, 0.35], hair, 16)
  for (const s of sides) {
    // Luminous irises, heavy kohl and a tear of lake water on either cheek.
    const line = (points: XYZ[], tint: number, depth = 0.012) =>
      face.stroke(
        g,
        points.map(([x, y, w]) => [x * s, y, w]),
        tint,
        depth,
      )
    line(
      [
        [0.053, -0.033, 0.003],
        [0.147, -0.009, 0.056],
        [0.24, 0.011, 0.069],
        [0.336, 0.043, 0.027],
        [0.39, 0.105, 0.001],
      ],
      hair,
    )
    line(
      [
        [0.078, -0.033, 0.001],
        [0.16, -0.018, 0.032],
        [0.236, -0.004, 0.04],
        [0.319, 0.027, 0.003],
      ],
      moon,
      0.023,
    )
    g.oval([s * 0.207, -0.012, 0.435], [0.041, 0.047, 0.019], 0x74ffff, 10, 1)
    line(
      [
        [0.055, 0.089, 0.002],
        [0.19, 0.126, 0.022],
        [0.271, 0.15, 0.015],
        [0.337, 0.137, 0.001],
      ],
      violet,
    )
    line(
      [
        [0.22, -0.05, 0.009],
        [0.226, -0.121, 0.023],
        [0.246, -0.244, 0.001],
      ],
      lake,
    )
    line(
      [
        [0, -0.306, 0.011],
        [0.047, -0.299, 0.022],
        [0.113, -0.294, 0.001],
      ],
      0x684576,
    )
    // Sweep the front locks away from the eyes to frame the earrings.
    for (let j = 0; j < 3; j++) {
      const x = j * 0.047
      g.curve(
        [
          [0, 0.56 + x, 0.237, 0.072],
          [s * 0.22, 0.49 + x, 0.334 - x, 0.136],
          [s * (0.395 + x), 0.26, 0.268 - x, 0.108],
          [s * (0.47 + x), -0.188, 0.241 - x, 0.076],
          [s * (0.399 + x), -0.71, 0.312 - x, 0.008],
        ],
        j === 2 ? violet : hair,
        9,
      )
    }
    g.curve(
      [
        [s * 0.46, 0.049, 0.05, 0.096],
        [s * 0.567, 0.163, -0.071, 0.061],
        [s * 0.697, 0.303, -0.228, 0.004],
      ],
      skin,
    )
    g.oval([s * 0.517, -0.075, 0.054], [0.069, 0.071, 0.067], gold, 8)
    jewel(g, s * 0.521, -0.314, 0.101, 0.193)
    for (let i = 0; i < 3; i++) {
      const x = 0.93 - i * 0.148
      g.curve(
        [
          [s * 0.391, 0.34, -0.101, 0.106],
          [s * (0.445 + x * 0.24), 0.406 + i * 0.109, -0.173, 0.084],
          [s * x, 0.575 + 0.172 * i, -0.24, 0.013],
        ],
        i === 1 ? moon : gold,
        6,
        0.46,
      )
    }
    g.curve(
      [
        [0, 0.237, 0.483, 0.032],
        [s * 0.276, 0.399, 0.402, 0.032],
        [s * 0.474, 0.485, 0.102, 0.054],
      ],
      gold,
      8,
    )
  }
  g.oval([0, -0.147, 0.445], [0.04, 0.077, 0.049], skin, 10)
  jewel(g, 0, 0.302, 0.51, 0.149)
}

function diadem(g: Sculpture) {
  // Two open rings leave a crescent gap above the parting.
  for (const s of sides) {
    for (let j = 0; j < 2; j++) {
      const r = 1.019 + j * 0.119
      const arc: [number, number, number, number][] = []
      for (let i = 0; i <= 22; i++) {
        const a = -0.51 + i * 0.081
        arc.push([s * r * Math.cos(a), 0.14 + r * Math.sin(a), 0, 0.026 + 0.012 * Math.sin(a * 2)])
      }
      g.curve(arc, j ? gold : moon, 6, 0.9)
    }
    for (let i = 0; i <= 6; i++) {
      const a = i * 0.212 - 0.15
      const r = i % 2 === 0 ? 1.36 : 1.217
      g.curve(
        [
          [s * 1.034 * Math.cos(a), 0.14 + 1.034 * Math.sin(a), 0, 0.047],
          [s * 1.16 * Math.cos(a), 0.14 + 1.16 * Math.sin(a), 0, 0.062],
          [s * r * Math.cos(a), 0.14 + r * Math.sin(a), 0, 0],
        ],
        i % 2 === 0 ? gold : moon,
        4,
        0.8,
      )
    }
  }
  jewel(g, 0, 1.239, 0.015, 0.233)
}

function robe(g: Sculpture) {
  g.loft(
    [
      [-0.62, 0.594, 0.369],
      [-0.29, 0.489, 0.324],
      [0.07, 0.359, 0.298],
      [0.507, 0.478, 0.35],
      [0.81, 0.576, 0.338],
      [1.001, 0.463, 0.28],
      [1.098, 0.218, 0.215],
    ],
    violet,
    18,
  )
  g.loft(
    [
      [0.82, 0.52, 0.317],
      [1.045, 0.413, 0.253],
      [1.147, 0.178, 0.172],
      [1.518, 0.2, 0.19],
    ],
    skin,
    16,
  )
  g.loft(
    [
      [0.991, 0.52, 0.337],
      [1.052, 0.409, 0.31],
      [1.139, 0.222, 0.211],
    ],
    gold,
    16,
  )
  for (const s of sides) {
    g.curve(
      [
        [0, 0.422, 0.39, 0.021],
        [s * 0.26, 0.737, 0.347, 0.108],
        [s * 0.565, 0.898, 0.132, 0.163],
        [s * 0.856, 1.193, -0.064, 0.003],
      ],
      silk,
      7,
    )
    g.curve(
      [
        [0, 0.377, 0.417, 0.031],
        [s * 0.266, 0.634, 0.389, 0.022],
        [s * 0.502, 0.775, 0.245, 0.023],
        [s * 0.872, 1.16, -0.069, 0.013],
      ],
      gold,
      6,
    )
  }
  jewel(g, 0, 0.718, 0.438, 0.22)
  g.loft(
    [
      [-0.17, 0.467, 0.384],
      [0.066, 0.406, 0.326],
      [0.163, 0.394, 0.334],
    ],
    lake,
    16,
  )
  for (const y of [-0.165, 0.104])
    g.loft(
      [
        [y, 0.473, 0.387],
        [y + 0.042, 0.457, 0.382],
      ],
      gold,
      16,
    )
}

function skirt(g: Sculpture) {
  // Alternating sections of the bell have a raised fold and a painted,
  // scalloped hem. The centre narrows into a spiralling column of water.
  g.loft(
    [
      [-2.938, 0.102, 0.097],
      [-2.304, 0.316, 0.357],
      [-1.819, 0.634, 0.52],
      [-0.28, 0.507, 0.34],
    ],
    lake,
    16,
    0.38,
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12,
      length = i % 2 ? 2.597 : 2.126
    const tint = i % 2 ? 0x325288 : lake
    for (const [k, [t, w, r, c]] of [
      [0, 0.29, 0.42, violet],
      [0.28, 0.292, 0.687, tint],
      [0.57, 0.312, 1.059, tint],
      [0.78, 0.26, 1.298, silk],
      [0.825, 0.225, 1.35, gold],
      [0.864, 0.174, 1.408, moon],
      [1, 0, 1.61, moon],
    ].entries()) {
      for (const j of [-1, 0, 1]) {
        const b = a + w * j + 0.283 * t,
          radius = r * (j === 0 ? 1.074 : 1)
        const p = g.point(
          Math.sin(b) * radius,
          -0.13 - t * length + (j === 0 ? 0 : 0.069 * t),
          Math.cos(b) * radius * 0.81,
          c,
          Math.sin(b + j * 0.48),
          0.44,
          Math.cos(b + j * 0.48),
          0.92 * Math.pow(t, 4),
        )
        if (k && j > -1) g.quad(p - 4, p - 3, p, p - 1)
      }
    }
  }
}

function sleeve(g: Sculpture) {
  g.loft(
    [
      [-1.04, 0.379, 0.377, 0, -0.21],
      [-0.924, 0.359, 0.35, 0, -0.181],
      [-0.52, 0.201, 0.208, 0, -0.073],
      [-0.24, 0.184, 0.176],
      [0.012, 0.181, 0.177],
    ],
    lake,
    12,
  )
  g.loft(
    [
      [-1.043, 0.388, 0.386, 0, -0.211],
      [-0.961, 0.371, 0.375, 0, -0.186],
    ],
    gold,
    12,
  )
  g.loft(
    [
      [-0.948, 0.368, 0.37, 0, -0.187],
      [-0.896, 0.358, 0.355, 0, -0.17],
    ],
    moon,
    12,
    0.8,
  )
  g.oval([0, -0.649, -0.067], [0.13, 0.44, 0.112], skin, 10)
  g.oval([0, -1.012, 0.018], [0.152, 0.203, 0.108], skin, 10)
  for (let j = -2; j <= 2; j++) {
    const x = 0.053 * j
    g.curve(
      [
        [x, -1.092, 0.085, 0.041],
        [x * 1.38, -1.199 + 0.024 * j * j, 0.129, 0.032],
        [x * 1.71, -1.328 + 0.031 * j * j, 0.216, 0.006],
      ],
      skin,
      5,
    )
  }
}

export function maiden(root: TransformNode, part: Part): Pose {
  const body = part(root, "lake silk", [0, 2.739, 0], robe)
  const train = part(body, "scalloped train", [0, 0, 0], skirt)
  const head = part(body, "maiden", [0, 1.595, 0.055], visage)
  const crown = part(body, "lunar diadem", [0, 1.487, -0.664], diadem)
  const limbs = sides.map((s) => {
    const locks = part(body, "flowing hair", [s * 0.248, 1.776, -0.312], (g) => {
      for (let i = 0; i < 6; i++) {
        const x = i * 0.095
        g.curve(
          [
            [s * (x - 0.27), 0.16, -0.077, 0.182],
            [s * (x - 0.222), -0.58, -0.194, 0.223],
            [s * (x * 1.62 - 0.11), -1.214, -0.452, 0.208],
            [s * (x * 1.62 + 0.405), -2.19 + 0.105 * i, -0.746, 0.159, violet],
            [s * (0.43 + 0.183 * i), -2.969 + 0.186 * i, -1.282, 0.139, lake],
            [s * (0.694 + 0.239 * i), -3.336 + 0.22 * i, -1.58, 0.093, lake],
            [s * (1.18 + 0.21 * i), -3.456 + 0.264 * i, -1.952, 0.004, moon],
          ],
          i % 2 ? 0x2f285d : hair,
          7,
        )
      }
    })
    const upper = part(body, "lily shoulder", [s * 0.542, 0.889, 0.017], (g) => {
      g.oval([0, -0.246, 0], [0.182, 0.504, 0.184], skin, 10)
      for (let i = 0; i < 7; i++) {
        const a = (i * TAU) / 7
        g.curve(
          [
            [0, -0.267, 0, 0.085],
            [0.187 * Math.sin(a), 0.016, 0.186 * Math.cos(a), 0.123],
            [0.414 * Math.sin(a), 0.264, 0.394 * Math.cos(a), 0],
          ],
          i % 2 ? silk : moon,
          6,
          0.38,
        )
      }
      g.loft(
        [
          [-0.523, 0.168, 0.169],
          [-0.439, 0.178, 0.178],
        ],
        gold,
        10,
      )
    })
    const lower = part(upper, "lily sleeve", [0, -0.657, 0], sleeve)
    return { s, locks, upper, lower }
  })
  return (boss, time, _dt, speed) => {
    const { load, fire, hold } = timing(boss)
    const cast = boss.move === "beam" || boss.move === "bolt" ? load * hold : 0
    const sweep = boss.move === "sweep" ? load : 0
    const rising = cast + sweep
    const flow = Math.sin(time * 2.426),
      dash = Math.min(1, speed / 12)
    body.position.y = 2.75 + 0.122 * flow + 0.16 * rising
    body.rotation.x = 0.074 + 0.278 * dash + 0.18 * cast * Math.sin(Math.PI * fire)
    head.rotation.set(
      0.146 - body.rotation.x * 0.55 - 0.153 * rising,
      0.115 * Math.sin(time * 1.38) * (1 - rising),
      -0.092 * flow,
    )
    train.rotation.set(
      0.089 + 0.25 * dash + 0.067 * flow,
      0.276 * Math.sin(time * 1.75) + sweep * fire * TAU,
      0.085 * Math.sin(time * 1.96),
    )
    crown.rotation.z = 0.127 * Math.sin(time * 1.27) + sweep * fire * TAU
    crown.scaling.setAll(1 + 0.085 * rising + (boss.immune ? 0.115 : 0))
    for (const { s, upper, lower, locks } of limbs) {
      const drift = Math.sin(time * 2.626 + s * 2.03)
      locks.rotation.set(
        0.12 + 0.336 * dash + 0.068 * drift,
        0.12 * s * flow,
        s * (0.137 + 0.096 * drift + 0.257 * rising),
      )
      upper.rotation.set(
        -0.262 - 1.103 * cast + 0.063 * flow,
        0.14 * s,
        s * (0.588 + 0.138 * drift + 0.984 * sweep - 0.348 * cast),
      )
      lower.rotation.set(
        -0.368 - 0.45 * cast - 0.361 * sweep,
        0.087 * s,
        -s * (0.22 + 0.266 * cast - 0.139 * sweep),
      )
    }
  }
}
