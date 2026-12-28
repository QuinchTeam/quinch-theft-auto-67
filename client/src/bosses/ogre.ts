import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import { smooth } from "../../../shared/geography.js"
import { stepCycle } from "../animation/motion.js"
import { TAU } from "../rendering/geometry.js"
import { plant, sides, timing, type Part, type Pose, type Sculpture } from "./art.js"

const skin = 0x6f9465,
  cheek = 0x99ad69,
  dark = 0x375347,
  hair = 0x282a29
const leather = 0x653934,
  brass = 0xd59942,
  bone = 0xf8de96,
  iron = 0x374250
const wrap = 0x9f3130,
  amber = 0xff9c29

function skull(g: Sculpture) {
  g.oval([0, 0.04, -0.14], [1.12, 1.22, 1.06], skin, 20)
  g.oval([0, 0.38, -0.42], [1.17, 1.14, 1.04], hair, 16)
  g.oval([0, -0.42, 0.51], [0.93, 0.66, 0.68], cheek, 16)
  g.oval([0, -0.65, 0.9], [0.82, 0.31, 0.38], 0x271b24, 16)
  g.oval([0, -0.86, 0.77], [0.95, 0.49, 0.51], skin, 16)
  g.oval([0, -0.73, 0.98], [0.79, 0.16, 0.35], 0x87955a, 16)
  g.oval([0, -0.18, 1.02], [0.51, 0.33, 0.32], 0xb7ad68, 14)
  for (const s of sides) {
    // Broken tusks rise from the jaw and sweep back across the cheeks.
    g.curve(
      [
        [s * 0.56, -0.91, 1.03, 0.2, 0xa77949],
        [s * 0.69, -0.65, 1.29, 0.19],
        [s * 0.78, -0.34, 1.37, 0.12],
        [s * 0.79, s > 0 ? -0.12 : 0.04, 1.29, s > 0 ? 0.043 : 0],
      ],
      bone,
      10,
    )
    g.oval([s * 0.26, -0.23, 1.26], [0.13, 0.09, 0.071], dark, 8)
    g.oval([s * 0.49, 0.15, 0.78], [0.41, 0.229, 0.218], dark, 14)
    g.oval([s * 0.48, 0.137, 0.94], [0.242, 0.126, 0.09], amber, 12, 0.9)
    g.oval([s * 0.46, 0.14, 1.025], [0.046, 0.089, 0.023], 0x421b20, 8)
    g.curve(
      [
        [0, 0.28, 0.93, 0.13],
        [s * 0.33, 0.31, 0.98, 0.169],
        [s * 0.68, 0.47, 0.84, 0.208],
        [s * 0.99, 0.55, 0.56, 0.02],
      ],
      skin,
      9,
    )
    g.curve(
      [
        [s * 0.7, 0.01, 0.78, 0.06],
        [s * 0.94, 0.03, 0.49, 0.16],
        [s * 1.06, -0.12, 0.18, 0.08],
      ],
      cheek,
    )
    g.curve(
      [
        [s * 0.88, 0.02, -0.08, 0.31],
        [s * 1.41, 0.06, -0.35, 0.26],
        [s * 1.87, 0.32, -0.62, 0],
      ],
      skin,
      8,
    )
    // Swept buffalo horns. One of the two gilded ferrules is missing.
    g.curve(
      [
        [s * 0.79, 0.74, -0.23, 0.44],
        [s * 1.3, 0.78, -0.12, 0.405],
        [s * 1.78, 0.88, 0.14, 0.306, 0x524442],
        [s * 2.16, 1.24, 0.52, 0.177, 0x997861],
        [s * 2.24, 1.71, 0.96, 0, bone],
      ],
      hair,
      12,
    )
    g.tube([s * 1.08, 0.76, -0.18], [s * 1.28, 0.78, -0.106], 0.444, 0.435, brass, 12)
    if (s < 0) g.tube([s * 1.38, 0.8, -0.08], [s * 1.51, 0.824, -0.013], 0.4, 0.378, brass, 12)
    for (let j = 0; j < 5; j++) {
      const u = j * 0.29
      g.curve(
        [
          [s * 0.8, 0.52, 0.55 - u, 0.26],
          [s * 1.01, -0.11, 0.48 - u, 0.235],
          [s * (0.91 + u * 0.27), -0.91 - u * 0.64, 0.51 - u, 0.024],
        ],
        j % 2 ? hair : 0x393436,
      )
    }
    for (let j = 0; j < 2; j++) {
      const x = s * (0.17 + j * 0.23)
      g.curve(
        [
          [x, -0.51, 1.16, 0.087],
          [x, -0.65, 1.256, 0.012],
        ],
        bone,
      )
    }
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.226
    g.curve(
      [
        [x, 0.88, 0.4, 0.24],
        [x * 1.23, 1.37, 0.24, 0.193],
        [x * 1.6, 1.72 - 0.12 * Math.abs(i), -0.55, 0.004],
      ],
      hair,
    )
    g.curve(
      [
        [x, -1.07, 1.01, 0.215],
        [x * 0.87, -1.35, 0.98, 0.18],
        [x * 0.7, -1.94 + 0.21 * Math.abs(i), 0.76, 0],
      ],
      hair,
    )
  }
  // The ring hangs clear of the upper lip.
  for (let i = 0; i < 14; i++) {
    const point = (a: number): [number, number, number] => [
      0.208 * Math.sin(a),
      -0.434 + 0.212 * Math.cos(a),
      1.387,
    ]
    g.tube(point((i * TAU) / 14), point(((i + 1) * TAU) / 14), 0.05, 0.05, brass, 6)
  }
}

function trunk(g: Sculpture) {
  g.loft(
    [
      [-0.25, 1.22, 0.95],
      [0.28, 1.55, 1.18],
      [1.15, 1.76, 1.37, 0, -0.03],
      [2.29, 2.22, 1.29, 0, -0.14],
      [2.82, 2.27, 1.24, 0, -0.25],
      [3.28, 1.49, 1.09, 0, -0.26],
      [3.79, 0.78, 0.84],
    ],
    skin,
    22,
  )
  g.oval([0, 1.02, 0.55], [1.42, 1.29, 0.968], 0x8b9f63, 16)
  for (const s of sides) {
    g.oval([s * 0.91, 2.27, 0.54], [1.055, 0.78, 0.78], skin, 16)
    g.oval([s * 0.72, 2.74, -0.61], [1.36, 0.99, 1.02], 0x628050, 14)
  }
  // A single wide shoulder strap runs from his back to the brass buckle.
  const path = [
    [0.94, 0.35, -1.25],
    [0.32, 0.96, -1.43],
    [-0.35, 1.58, -1.51],
    [-0.91, 2.21, -1.64],
    [-1.43, 2.84, -1.62],
    [-1.58, 3.48, -0.93],
    [-1.6, 3.57, -0.44],
    [-1.63, 3.4, 0.43],
    [-1.42, 2.82, 1.21],
    [-0.91, 2.21, 1.43],
    [-0.35, 1.58, 1.59],
    [0.32, 0.96, 1.59],
    [0.94, 0.35, 1.42],
  ]
  for (const [i, [x, y, z]] of path.entries()) {
    const k = g.point(x - 0.225, y - 0.145, z, leather, -0.18, 0.25, z)
    g.point(x + 0.225, y + 0.145, z, 0x90553c, -0.18, 0.25, z)
    if (i) g.quad(k - 2, k - 1, k + 1, k)
    if (Math.abs(z) > 1) g.oval([x, y, z + Math.sign(z) * 0.02], [0.077, 0.077, 0.058], brass, 7)
  }
  g.loft(
    [
      [-0.16, 1.67, 1.42],
      [0.33, 1.69, 1.54],
      [0.44, 1.56, 1.46],
    ],
    leather,
    20,
  )
  for (const y of [-0.105, 0.32])
    g.loft(
      [
        [y, 1.7, 1.55],
        [y + 0.06, 1.7, 1.55],
      ],
      brass,
      20,
    )
  g.disc(0, 0.12, 1.56, 0.477, brass)
  g.disc(0, 0.12, 1.59, 0.393, iron)
  // Salvaged millwheel buckle.
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + 0.33
    g.curve(
      [
        [0, 0.12, 1.64, 0.046],
        [Math.sin(a) * 0.34, 0.12 + Math.cos(a) * 0.34, 1.64, 0.103],
      ],
      brass,
      4,
    )
  }
  g.disc(0, 0.12, 1.747, 0.1, amber, 0.87)
  // Large, jagged ritual scars across the unarmored side.
  for (let i = 0; i < 3; i++) {
    const x = i * 0.21
    g.curve(
      [
        [0.46 + x, 1.96, 1.25, 0.018],
        [0.81 + x, 2.42, 1.319, 0.066],
        [0.93 + x, 2.44, 1.305, 0.073],
        [1.26 + x, 2.77, 1.08, 0.004],
      ],
      0xc0cb8a,
      5,
    )
  }
}

function arm(g: Sculpture, s: number) {
  g.oval([0, -0.71, 0], [0.81, 1.43, 0.91], skin, 14)
  g.oval([0, -0.06, -0.08], [1, 1.04, 1.08], skin, 14)
  g.loft(
    [
      [-1.76, 0.66, 0.69],
      [-1.495, 0.745, 0.78],
    ],
    leather,
    12,
  )
  if (s > 0) {
    g.loft(
      [
        [-0.43, 1.12, 1.16],
        [0.27, 1.23, 1.25],
        [0.74, 0.976, 1.01],
        [1.13, 0.31, 0.36],
        [1.14, 0, 0],
      ],
      iron,
      12,
    )
    g.loft(
      [
        [-0.46, 1.131, 1.18],
        [-0.27, 1.19, 1.21],
      ],
      brass,
      12,
    )
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6
      g.curve(
        [
          [0.67 * Math.sin(a), 0.56, 0.67 * Math.cos(a), 0.27],
          [1.22 * Math.sin(a), 1.49 - 0.27 * Math.cos(a), 1.22 * Math.cos(a), 0],
        ],
        bone,
      )
    }
  } else {
    for (let i = 0; i < 3; i++)
      g.loft(
        [
          [-0.42 - i * 0.224, 1.01, 0.987],
          [-0.28 - i * 0.224, 1.04, 1.036],
        ],
        i === 1 ? wrap : leather,
        16,
      )
  }
}

function fist(g: Sculpture) {
  g.oval([0, -0.72, 0], [0.79, 1.25, 0.81], skin, 14)
  g.oval([0, -1.85, 0.09], [0.91, 0.86, 0.929], cheek, 14)
  for (let i = -1.5; i <= 1.5; i++) {
    const x = i * 0.391
    g.oval([x, -2.1, 0.646 - 0.109 * x * x], [0.282, 0.532, 0.408], skin, 10)
    g.oval([x, -2.33, 0.934 - 0.114 * x * x], [0.16, 0.184, 0.053], bone, 8)
  }
  for (const y of [-0.37, -1.23]) {
    g.loft(
      [
        [y - 0.142, 0.926, 0.926],
        [y + 0.14, 0.926, 0.926],
      ],
      iron,
      12,
    )
    g.loft(
      [
        [y + 0.09, 0.94, 0.94],
        [y + 0.16, 0.94, 0.94],
      ],
      brass,
      12,
    )
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    const x = 0.713 * Math.sin(a),
      z = 0.713 * Math.cos(a)
    g.tube([x, -1.15, z], [x, -0.42, z], 0.206, 0.206, i % 2 ? 0x995a36 : 0x714130, 5)
    g.oval([x * 1.295, -0.345, z * 1.295], [0.096, 0.096, 0.096], brass, 6)
  }
}

export function ogre(root: TransformNode, part: Part): Pose {
  const hips = part(root, "mill sash", [0, 3.34, 0], (g) => {
    g.oval([0, -0.27, 0], [1.61, 0.77, 1.23], leather, 16)
    g.loft(
      [
        [-0.67, 1.83, 1.38],
        [-0.16, 1.64, 1.34],
        [0.13, 1.5, 1.19],
      ],
      wrap,
      16,
    )
    g.plate(
      [
        [-0.83, -0.16],
        [0.83, -0.16],
        [0.64, -1.24],
        [0.11, -1.91],
        [-0.52, -1.67],
      ],
      1.47,
      0.15,
      wrap,
      leather,
    )
    for (const s of sides)
      g.curve(
        [
          [0, -1.52, 1.505, 0.05],
          [s * 0.52, -1.015, 1.505, 0.077],
          [s * 0.692, -0.29, 1.505, 0.03],
        ],
        brass,
        4,
      )
  })
  const chest = part(hips, "ogre chest", [0, 0, 0], trunk)
  const head = part(chest, "buffalo horns", [0, 3.74, 0.79], skull)
  const limbs = sides.map((s) => {
    const upper = part(chest, "ogre shoulder", [s * 2.116, 2.61, -0.11], (g) => arm(g, s))
    const lower = part(upper, "millstone fist", [0, -1.993, 0], fist)
    const thigh = part(hips, "ogre haunch", [s * 1.057, 0, 0], (g) => {
      g.oval([0, -0.812, 0], [0.866, 1.255, 0.904], 0x483437, 12)
      g.loft(
        [
          [-1.534, 0.782, 0.799],
          [-1.242, 0.845, 0.88],
        ],
        wrap,
        12,
      )
    })
    const calf = part(thigh, "ogre calf", [0, -1.51, 0], (g) => {
      g.oval([0, -0.616, 0], [0.617, 1.076, 0.608], skin, 12)
      g.loft(
        [
          [-1.29, 0.651, 0.65],
          [-0.95, 0.69, 0.69],
        ],
        iron,
        12,
      )
      g.loft(
        [
          [-1.12, 0.697, 0.692],
          [-1.024, 0.697, 0.692],
        ],
        brass,
        12,
      )
    })
    const foot = part(calf, "ogre foot", [0, -1.51, 0], (g) => {
      g.oval([0, -0.083, 0.267], [0.799, 0.488, 0.995], skin, 12)
      for (let i = -1; i <= 1; i++) {
        g.oval([i * 0.493, -0.265, 1.029], [0.308, 0.307, 0.458], cheek, 8)
        g.oval([i * 0.493, -0.249, 1.379], [0.186, 0.192, 0.169], bone, 7)
      }
    })
    return { s, upper, lower, thigh, calf, foot }
  })
  let phase = 0
  return (boss, time, dt, speed) => {
    const { load, fire, hold } = timing(boss)
    const leap = boss.move === "leap",
      smash = boss.move === "smash"
    const lunge = boss.move === "charge" ? load * hold : 0
    const tuck = leap ? Math.sin(Math.PI * fire) : 0
    const brace = leap ? load * (1 - smooth(0, 0.25, fire)) : 0
    const raise = leap
      ? smooth(0.01, 0.34, fire) * (1 - smooth(0.66, 0.985, fire))
      : smash
        ? load * (1 - smooth(0.71, 1, boss.progress / Math.max(boss.windup, 0.001)))
        : 0
    const crush = smash
      ? smooth(0.69, 1, boss.progress / Math.max(0.001, boss.windup)) * hold
      : leap
        ? smooth(0.77, 1, fire)
        : 0
    const moving = smooth(0.1, 1.7, speed) * (1 - Math.min(1, crush + brace + tuck))
    phase = (phase + dt * Math.min(2.17, speed / 5.84)) % 1
    const breath = Math.sin(time * (boss.enraged ? 4.7 : 2.6))
    const step = Math.sin(phase * TAU) * moving
    hips.position.y = 3.34 - 0.112 * step * step - 0.75 * brace - 0.84 * crush - 0.25 * lunge + 0.048 * breath
    chest.rotation.set(
      0.061 + 0.71 * crush + 0.51 * lunge - 0.33 * raise + 0.26 * brace + 0.016 * breath,
      0.186 * step,
      -0.061 * step,
    )
    head.rotation.set(0.168 - 0.62 * chest.rotation.x + 0.04 * breath, -0.126 * step, 0.05 * step)
    for (const { s, upper, lower, thigh, calf, foot } of limbs) {
      const stride = stepCycle(phase + (s > 0 ? 0.5 : 0), 1, 0.59, 0.53)
      plant(
        thigh,
        calf,
        foot,
        hips.position.y - 0.55 - 0.58 * stride.lift * moving - 0.76 * tuck,
        1.72 * stride.travel * moving + 0.69 * s * tuck,
      )
      upper.rotation.set(
        0.16 + s * step * 0.56 - 2.65 * raise - 1.19 * crush + 0.32 * lunge,
        0.11 * s * lunge,
        s * (0.262 + 0.18 * raise + 0.062 * breath),
      )
      lower.rotation.x = -0.47 - 0.25 * raise - 0.29 * lunge + 0.26 * crush
    }
  }
}
