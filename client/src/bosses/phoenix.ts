import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import { smooth } from "../../../shared/geography.js"
import { TAU, type XYZ } from "../rendering/geometry.js"
import { sides, timing, type Part, type Pose, type Sculpture } from "./art.js"

const wine = 0x742043,
  ruby = 0xb72727,
  red = 0xeb3c1c,
  orange = 0xff7620,
  gold = 0xffbb2c,
  sun = 0xfff290,
  ink = 0x31172b

// Four planes meet along the quill and the sharp edges of each flight
// feather. Both sides have a vein, a dark root and a luminous tip.
function feather(g: Sculpture, from: XYZ, to: XYZ, across: XYZ, bow: number, base: number, tip: number) {
  for (const [i, [t, w, c, light]] of [
    [0, 0.15, base, 0],
    [0.27, 0.92, base, 0.08],
    [0.58, 1, base, 0.15],
    [0.78, 0.69, tip, 0.46],
    [0.93, 0.32, tip, 0.7],
    [1, 0, sun, 1],
  ].entries()) {
    const x = from[0] + (to[0] - from[0]) * t
    const y = from[1] + (to[1] - from[1]) * t + bow * Math.sin(t * Math.PI)
    const z = from[2] + (to[2] - from[2]) * t
    const flat = Math.abs(across[2]) > 0.18
    for (let j = 0; j <= 4; j++) {
      const side = Math.cos((j * TAU) / 4),
        rib = Math.sin((j * TAU) / 4)
      const k = g.point(
        x + side * w * across[0],
        y + w * (side * across[1] + rib * (flat ? 0.117 : 0.064)),
        z + w * (side * across[2] + rib * (flat ? 0.044 : 0.131)),
        j % 2 || i >= 4 ? c : base,
        side * across[0],
        flat ? rib : rib * 0.62 + side * across[1],
        flat ? side * 0.6 : rib,
        light,
      )
      if (i && j) g.quad(k - 6, k - 5, k, k - 1)
    }
  }
}

function torso(g: Sculpture) {
  g.loft(
    [
      [-1.657, 0, 0, 0, -0.797],
      [-1.396, 0.754, 0.936, 0, -0.62],
      [-0.762, 1.302, 1.563, 0, -0.496],
      [0.164, 1.403, 1.818, 0, -0.007],
      [0.88, 1.189, 1.477, 0, 0.389],
      [1.47, 0.76, 1.202, 0, 0.764],
      [1.965, 0.548, 0.666, 0, 1.362],
      [2.271, 0.385, 0.448, 0, 1.75],
    ],
    ruby,
    18,
  )
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      feather(
        g,
        [s * (0.14 + i * 0.145), 1.34, 0.999],
        [s * (0.146 + i * 0.219), -1.395 + 0.222 * i, 0.264 + 0.124 * i],
        [0.327, 0.004, 0.159],
        0.038,
        ruby,
        i % 2 ? orange : red,
      )
    }
    g.oval([s * 0.801, -0.717, -0.194], [0.649, 0.898, 0.883], red, 10)
  }
  // The golden throat opens into a mantle of flame around the shoulders.
  for (let j = 0; j < 3; j++) {
    const n = 12 - j * 2
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) * TAU) / n
      const x = Math.sin(a),
        z = Math.cos(a)
      const reach = 1.52 - j * 0.235
      feather(
        g,
        [x * 0.46, 1.614 + j * 0.274, 1.116 + z * 0.375],
        [x * reach, j * 0.282 - 0.372 + 0.312 * Math.abs(x), 0.49 + z * reach],
        [0.504 * z, 0.074, -0.504 * x],
        0.079,
        j === 2 ? sun : j === 1 ? gold : orange,
        j === 2 ? gold : j === 1 ? orange : ruby,
      )
    }
  }
  g.oval([0, 0.359, 1.865], [0.291, 0.576, 0.178], gold, 8, 0.5)
  g.oval([0, 0.359, 1.965], [0.196, 0.44, 0.108], sun, 8, 1)
}

function head(g: Sculpture) {
  g.oval([0, 0.013, -0.026], [0.803, 0.814, 0.831], orange, 18, 0.2)
  for (const s of sides) {
    g.curve(
      [
        [s * 0.174, 0.068, 0.668, 0.085],
        [s * 0.396, 0.084, 0.62, 0.205],
        [s * 0.628, 0.204, 0.379, 0.168],
        [s * 0.867, 0.294, -0.283, 0.009],
      ],
      ink,
      8,
    )
    g.oval([s * 0.418, 0.093, 0.746], [0.174, 0.129, 0.098], sun, 10, 1)
    g.oval([s * 0.403, 0.109, 0.831], [0.043, 0.093, 0.032], ink, 8)
    g.curve(
      [
        [0, 0.209, 0.709, 0.084],
        [s * 0.408, 0.337, 0.643, 0.141],
        [s * 0.676, 0.473, 0.287, 0.149],
        [s * 1.033, 0.714, -0.409, 0.006],
      ],
      ruby,
      8,
    )
    for (let i = 0; i < 3; i++) {
      feather(
        g,
        [s * 0.462, 0.184, 0.274],
        [s * (1.057 + 0.087 * i), 0.02 - 0.237 * i, -1.357 + 0.136 * i],
        [0.083, 0.244, -0.074],
        0.15,
        i === 1 ? gold : orange,
        ruby,
      )
    }
  }
  for (let i = -2; i <= 2; i++) {
    const j = Math.abs(i)
    g.curve(
      [
        [i * 0.148, 0.463, 0.308, 0.162],
        [i * 0.239, 0.815, -0.023, 0.19, red],
        [i * 0.349, 1.212 - 0.141 * j, -0.587, 0.135, orange],
        [i * 0.483, 1.372 - 0.089 * j, -1.047, 0.094, gold],
        [i * 0.471, 1.874 - 0.26 * j, -1.426, 0.002, sun],
      ],
      ruby,
      8,
      0.5,
    )
  }
  // A dark hooked bill with a contrasting lower mandible.
  g.oval([0, -0.26, 0.631], [0.38, 0.34, 0.379], ink, 10)
  g.curve(
    [
      [0, -0.396, 0.788, 0.204],
      [0, -0.454, 1.209, 0.057],
    ],
    0xb5521b,
    8,
  )
  g.curve(
    [
      [0, -0.083, 0.62, 0.335],
      [0, -0.169, 0.996, 0.308],
      [0, -0.307, 1.258, 0.172],
      [0, -0.589, 1.246, 0, ink],
    ],
    gold,
    10,
    0.17,
  )
}

function wing(g: Sculpture, s: number) {
  g.curve(
    [
      [0, 0, 0, 0.568],
      [s * 1.318, 0.476, 0.39, 0.583],
      [s * 2.48, 0.766, 0.481, 0.391],
      [s * 3.247, 0.703, 0.288, 0.266],
    ],
    ruby,
    9,
  )
  for (let i = 0; i < 8; i++) {
    const t = i / 7,
      x = 3.094 * t
    feather(
      g,
      [s * x, 0.52 * t, 0.172],
      [s * (1.16 + x * 1.03), -0.99 + 0.53 * t, -3.91 + 0.65 * t],
      [s * 0.425, 0.165, 0.083],
      0.266,
      i % 2 ? ruby : wine,
      orange,
    )
    feather(
      g,
      [s * x, 0.754 * t, 0.346],
      [s * (0.519 + x * 1.13), -0.57 + 0.64 * t, -2.599 + 0.312 * t],
      [s * 0.407, 0.186, 0.073],
      0.271,
      i % 2 ? red : orange,
      gold,
    )
    feather(
      g,
      [s * x, 0.864 * t, 0.391],
      [s * (0.657 + x * 1.1), 0.142 + 0.58 * t, -1.511],
      [s * 0.463, 0.149, 0.07],
      0.18,
      orange,
      sun,
    )
  }
}

function fan(g: Sculpture, s: number) {
  // Stagger the fan root so the leading feather clears the wrist and the
  // long primaries separate on the upstroke.
  for (let i = 0; i < 10; i++) {
    const a = i * 0.158
    const dx = Math.cos(a),
      dz = Math.sin(a)
    const r = 5.886 - i * 0.116
    const x = s * (0.818 + 0.8 * dx)
    feather(
      g,
      [s * 0.177, 0.049, 0.064],
      [s * (0.311 + r * dx), 2.219 - 3.427 * dz, -r * dz - 0.285],
      [s * 0.626 * dz, 0.337, 0.61 * dx],
      0.479,
      i % 2 ? ruby : wine,
      i % 3 ? red : orange,
    )
    feather(
      g,
      [0, 0.108, 0.184],
      [x * 2.755, 0.159 + 1.52 * dx - dz * 1.37, -3.72 * dz],
      [s * 0.522 * dz, 0.276, 0.542 * dx],
      0.118,
      i % 2 ? red : orange,
      gold,
    )
    feather(
      g,
      [0, 0.197, 0.237],
      [s * (0.596 + 2.463 * dx), 0.571 + 0.926 * dx - dz * 1.053, -2.841 * dz],
      [s * 0.462 * dz, 0.234, 0.435 * dx],
      0.14,
      orange,
      sun,
    )
  }
  g.curve(
    [
      [-s * 0.297, -0.114, 0.13, 0.358],
      [s * 1.163, 0.426, 0.131, 0.372],
      [s * 2.388, 0.506, 0.138, 0.214],
      [s * 3.264, 0.983, 0.015, 0.002],
    ],
    gold,
    8,
    0.38,
  )
}

function tail(g: Sculpture, side: number) {
  const j = Math.abs(side),
    sideX = side * 0.701
  for (const i of [-1, 0, 1]) {
    const x = sideX + i * 0.337
    const c = i === 0 ? orange : j === 1 ? red : ruby
    g.curve(
      [
        [0, 0, 0, 0.27],
        [x, -0.616, -1.673, 0.391],
        [x * 1.671, -1.548, -3.431, 0.256, c],
        [x * 2.38, -2.006, -5.694 + 0.386 * j, 0.195, orange],
        [x * 2.697, -1.96 + 0.469 * j, -6.329 + 0.22 * j, 0.325, gold],
        [x * 2.758, -1.484 + 0.513 * j, -7.678 + 0.613 * j, 0.007, sun],
      ],
      ruby,
      7,
      0.57,
    )
  }
}

function talons(g: Sculpture) {
  g.curve(
    [
      [0, 0, 0, 0.26],
      [0, -0.372, -0.394, 0.184],
      [0, -1.155, 0.127, 0.162],
    ],
    gold,
    8,
  )
  for (let i = -1; i <= 1; i++) {
    g.curve(
      [
        [0, -1.138, 0.132, 0.123],
        [i * 0.224, -1.172, 0.479, 0.1],
        [i * 0.289, -1.356, 0.691, 0.064, ink],
        [i * 0.287, -1.586, 0.627, 0.005, ink],
      ],
      gold,
      6,
    )
  }
  g.curve(
    [
      [0, -1.114, 0.205, 0.094],
      [0, -1.281, -0.256, 0.093, ink],
      [0, -1.572, -0.171, 0.006, ink],
    ],
    gold,
  )
}

export function phoenix(root: TransformNode, part: Part): Pose {
  const body = part(root, "solar mantle", [0, 2.661, 0], torso)
  const skull = part(body, "phoenix crown", [0, 1.908, 1.733], head)
  const wings = sides.map((s) => {
    const inner = part(body, "wing shoulder", [s * 1.075, 0.72, -0.096], (g) => wing(g, s))
    const outer = part(inner, "primary fan", [s * 3.113, 0.696, 0.229], (g) => fan(g, s))
    const foot = part(body, "talons", [s * 0.809, -0.98, -0.035], talons)
    return { s, inner, outer, foot }
  })
  const plumes = [-2, -1, 0, 1, 2].map((s) =>
    part(body, "solar streamer", [s * 0.228, -0.229, -1.076], (g) => tail(g, s)),
  )
  let beat = 0
  return (boss, time, dt, speed) => {
    const { load, fire, hold } = timing(boss)
    const rise = boss.move === "revive" ? 1 - smooth(0.37, 1, boss.progress) : 0
    const spread = boss.move === "heatwave" || boss.move === "summon" ? load * hold : 0
    const aim = boss.move === "flame" ? load * hold : 0
    const dive = smooth(2, 15, speed)
    beat = (beat + dt * (boss.revived ? 5.92 : 4.39)) % TAU
    const lift = Math.cos(beat),
      arch = Math.sin(beat)
    body.position.y = 2.716 - 0.244 * lift - 0.803 * rise
    body.rotation.x = 0.067 + 0.081 * arch + 0.294 * dive - 0.29 * spread + 0.25 * aim
    body.scaling.setAll(1 - 0.741 * rise)
    skull.rotation.set(
      0.359 - 0.077 * arch - 0.187 * spread + 0.416 * aim + 0.123 * Math.sin(fire * Math.PI),
      0.107 * Math.sin(1.37 * time) * (1 - aim),
      0,
    )
    for (const { s, inner, outer, foot } of wings) {
      inner.rotation.set(
        -0.11 + arch * 0.142,
        s * (0.129 * dive + 0.93 * rise),
        s * (0.132 + lift * 0.459 + 0.481 * spread - 0.381 * rise),
      )
      outer.rotation.set(
        0.104 * lift,
        s * (0.117 + 0.109 * arch + 0.327 * rise),
        s * (-0.19 + 0.293 * arch - 0.343 * spread),
      )
      foot.rotation.x = 0.26 + 0.437 * dive + 0.108 * s * arch - 0.544 * spread
    }
    for (let i = 0; i < plumes.length; i++) {
      plumes[i].rotation.set(
        0.16 + 0.13 * Math.sin(beat - 0.43 * i) + 0.07 * spread,
        0.126 * Math.sin(time * 1.711 + i * 0.43),
        (i - 2) * 0.062,
      )
    }
  }
}

// A smaller silhouette keeps the sparks, crest, claws and independent
// wingbeat without building a full-sized rig for every summoned bird.
export function fledgling(root: TransformNode, part: Part) {
  const body = part(root, "sunbird", [0, 0.731, 0], (g) => {
    g.oval([0, 0, 0], [0.392, 0.42, 0.632], red, 9, 0.35)
    g.oval([0, 0.351, 0.331], [0.279, 0.296, 0.275], gold, 9, 0.63)
    g.curve(
      [
        [0, 0.374, 0.518, 0.124],
        [0, 0.236, 0.804, 0.009],
      ],
      ink,
    )
    for (const s of sides) {
      g.oval([s * 0.144, 0.41, 0.547], [0.048, 0.036, 0.041], ink, 6)
      g.curve(
        [
          [s * 0.121, 0.549, 0.282, 0.099],
          [s * 0.216, 0.737, 0.095, 0.052],
          [s * 0.265, 0.875, -0.17, 0],
        ],
        orange,
        5,
        0.7,
      )
      g.curve(
        [
          [s * 0.13, -0.145, 0.051, 0.061],
          [s * 0.182, -0.461, 0.176, 0.063],
          [s * 0.179, -0.468, 0.34, 0.004],
        ],
        gold,
        5,
        0.72,
      )
      g.curve(
        [
          [0, 0, -0.307, 0.158],
          [s * 0.204, -0.097, -0.886, 0.099, orange],
          [s * 0.32, 0.086, -1.348, 0, sun],
        ],
        ruby,
        5,
        0.82,
      )
    }
  })
  const wings = sides.map((s) =>
    part(body, "sunbird wing", [s * 0.271, 0.109, -0.014], (g) => {
      for (let i = 0; i < 6; i++)
        g.curve(
          [
            [0, 0, 0, 0.09],
            [s * 0.597, 0.08 - 0.053 * i, -i * 0.071, 0.148, red],
            [s * (1.198 - 0.122 * i), 0.458 - 0.136 * i, -i * 0.245, 0, sun],
          ],
          orange,
          5,
          0.72,
        )
    }),
  )
  return (time: number) => {
    body.position.y = 0.759 + 0.076 * Math.sin(11 * time)
    for (const [i, wing] of wings.entries()) wing.rotation.z = sides[i] * 0.554 * Math.cos(11 * time)
  }
}
