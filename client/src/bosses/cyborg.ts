import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import { smooth } from "../../../shared/geography.js"
import { stepCycle } from "../animation/motion.js"
import { Frame } from "../rendering/frame.js"
import { TAU } from "../rendering/geometry.js"
import { plant, sides, timing, type Part, type Pose, type Sculpture } from "./art.js"
import { spinAngle } from "./telegraphs.js"

const black = 0x142135,
  seam = 0x26344b,
  steel = 0x657990,
  shell = 0xb3c8cb,
  edge = 0xe1eeee
const amber = 0xff9e28,
  cyan = 0x44efff,
  laser = 0xff3528,
  skin = 0xb27960

function head(g: Sculpture) {
  g.oval([0, 0.04, -0.09], [0.487, 0.595, 0.487], seam, 14)
  // One surviving temple, a cropped shock of grey hair and a scarred brow.
  g.oval([0.157, 0.116, 0.126], [0.301, 0.438, 0.359], skin, 16)
  for (let i = 0; i < 6; i++) {
    const x = 0.077 * i
    g.curve(
      [
        [x, 0.342, 0.212, 0.127],
        [x, 0.571 - 0.59 * x * x, 0.154, 0.136],
        [x, 0.656 - 0.754 * x * x, -0.122, 0.098],
        [x, 0.61 - x * x, -0.458, 0.009],
      ],
      i % 2 ? 0x909599 : shell,
      6,
    )
  }
  g.curve(
    [
      [0.07, 0.084, 0.473, 0.012],
      [0.172, 0.107, 0.487, 0.046],
      [0.307, 0.139, 0.432, 0.005],
    ],
    0x261c27,
  )
  g.curve(
    [
      [0.086, 0.147, 0.491, 0.02],
      [0.235, 0.216, 0.48, 0.06],
      [0.37, 0.216, 0.393, 0.008],
    ],
    0x41373b,
  )
  g.curve(
    [
      [0.199, 0.335, 0.426, 0.014],
      [0.235, 0.194, 0.497, 0.022],
      [0.224, 0.034, 0.482, 0.011],
    ],
    0x883d40,
    5,
  )
  g.oval([0.167, 0.11, 0.515], [0.025, 0.028, 0.016], edge, 7, 0.5)
  // The other eye is a mechanically focused rangefinder.
  g.plate(
    [
      [-0.48, 0.364],
      [-0.278, 0.621],
      [0.044, 0.535],
      [0.081, 0.165],
      [-0.054, -0.116],
      [-0.46, -0.161],
    ],
    0.429,
    0.694,
    steel,
    seam,
  )
  for (const [z, r, tint, light] of [
    [0.441, 0.238, black, 0],
    [0.472, 0.18, shell, 0],
    [0.49, 0.157, seam, 0],
    [0.507, 0.126, laser, 0.88],
    [0.531, 0.064, 0xffdbad, 1],
  ]) {
    g.disc(-0.207, 0.115, z, r, tint, light)
  }
  g.plate(
    [
      [-0.473, -0.067],
      [-0.092, 0.03],
      [0.037, 0.07],
      [0.39, -0.063],
      [0.31, -0.396],
      [0.147, -0.527],
      [-0.228, -0.496],
      [-0.408, -0.319],
    ],
    0.576,
    0.681,
    black,
    steel,
  )
  for (let i = 0; i < 4; i++) {
    const y = -0.108 - i * 0.082
    const w = 0.246 - i * 0.032
    g.plate(
      [
        [-w, y],
        [w, y],
        [w - 0.02, y - 0.036],
        [-w + 0.02, y - 0.036],
      ],
      0.596,
      0.024,
      i === 1 ? amber : steel,
      black,
    )
  }
  for (const s of sides) {
    g.oval([s * 0.446, -0.024, -0.062], [0.16, 0.293, 0.276], black, 10)
    g.oval([s * 0.531, -0.024, -0.062], [0.104, 0.224, 0.215], amber, 10)
    g.curve(
      [
        [s * 0.257, -0.359, 0.503, 0.043],
        [s * 0.463, -0.32, 0.301, 0.046],
        [s * 0.491, -0.175, -0.057, 0.071],
      ],
      steel,
    )
  }
  g.curve(
    [
      [-0.526, 0.096, -0.123, 0.047],
      [-0.599, 0.627, -0.205, 0.026],
      [-0.647, 0.977, -0.27, 0.014],
    ],
    black,
    6,
  )
  g.oval([-0.647, 0.977, -0.27], [0.047, 0.067, 0.047], laser, 6, 1)
}

function chest(g: Sculpture) {
  const frame = new Frame(g)
  g.loft(
    [
      [-0.176, 0.682, 0.416],
      [0.569, 0.692, 0.433],
      [1.197, 1.056, 0.59],
      [1.678, 0.992, 0.572],
      [1.928, 0.534, 0.402],
      [2.284, 0.369, 0.305],
    ],
    black,
    12,
  )
  frame.box(0, 0.589, -0.505, 1.775, 1.191, 0.715, seam, 0)
  for (let i = 0; i < 4; i++) {
    const y = i * 0.214
    g.plate(
      [
        [-0.55, y + 0.194],
        [0.55, y + 0.194],
        [0.442, y],
        [-0.442, y],
      ],
      0.521,
      0.159,
      i % 2 ? steel : seam,
      black,
    )
    frame.box(0, 0.823 + y, -0.88, 0.96, 0.126, 0.14, steel, 0)
    frame.box(0, 0.866 + y, -0.957, 0.83, 0.036, 0.024, cyan, 1)
  }
  for (const s of sides) {
    g.plate(
      [
        [s * 0.071, 1.629],
        [s * 0.661, 1.916],
        [s * 1.07, 1.605],
        [s * 1.048, 1.105],
        [s * 0.472, 0.803],
        [s * 0.207, 0.853],
      ],
      0.634,
      0.715,
      shell,
      steel,
    )
    g.plate(
      [
        [s * 0.4, 1.411],
        [s * 0.991, 1.589],
        [s * 0.94, 1.437],
        [s * 0.43, 1.251],
      ],
      0.65,
      0.079,
      black,
      seam,
    )
    g.plate(
      [
        [s * 0.487, 1.376],
        [s * 0.883, 1.505],
        [s * 0.831, 1.44],
        [s * 0.49, 1.318],
      ],
      0.667,
      0.027,
      cyan,
      steel,
      1,
    )
    for (let i = 0; i < 3; i++) {
      g.curve(
        [
          [s * 0.39, 0.086, 0.249, 0.096],
          [s * (0.56 + i * 0.12), 0.53, 0.31, 0.079],
          [s * (0.631 + i * 0.151), 1.186, 0.164, 0.098],
        ],
        i === 1 ? amber : steel,
        7,
      )
    }
    // Twin shoulder-mounted vertical packs, each with four independent tubes.
    const x = s * 0.965
    frame.box(x, 1.235, -0.726, 0.742, 1.164, 0.786, steel, 0)
    frame.box(x, 1.976, -0.718, 0.843, 0.838, 0.906, black, 0)
    frame.box(x, 2.711, -0.721, 0.886, 0.113, 0.913, amber, 0)
    for (const a of sides)
      for (const b of sides) {
        const u = x + a * 0.191,
          v = 2.36 + b * 0.168
        g.disc(u, v, -0.24, 0.144, steel)
        g.disc(u, v, -0.217, 0.107, black)
        g.disc(u, v, -0.198, 0.049, laser, 0.75)
      }
  }
  for (const [z, r, c, l] of [
    [0.657, 0.43, black, 0],
    [0.686, 0.337, amber, 0],
    [0.711, 0.294, seam, 0],
    [0.731, 0.21, cyan, 1],
    [0.747, 0.12, edge, 1],
  ])
    g.disc(0, 1.193, z, r, c, l, 10)
}

function upperArm(g: Sculpture) {
  g.oval([0, -0.176, 0], [0.527, 0.547, 0.577], seam, 12)
  g.loft(
    [
      [-1.043, 0.235, 0.24],
      [-0.886, 0.338, 0.333],
      [-0.288, 0.358, 0.388],
    ],
    steel,
    10,
  )
  g.plate(
    [
      [-0.612, 0.247],
      [-0.351, 0.582],
      [0.323, 0.582],
      [0.603, 0.28],
      [0.592, -0.29],
      [0, -0.532],
      [-0.612, -0.278],
    ],
    0.53,
    1.053,
    shell,
    steel,
  )
  g.plate(
    [
      [-0.497, 0.079],
      [0.52, 0.079],
      [0.506, -0.161],
      [0, -0.37],
      [-0.486, -0.171],
    ],
    0.567,
    0.152,
    amber,
    black,
  )
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.272
    g.plate(
      [
        [x - 0.039, 0.083],
        [x + 0.096, 0.083],
        [x - 0.014, -0.133],
        [x - 0.163, -0.133],
      ],
      0.586,
      0.036,
      seam,
      seam,
    )
  }
  g.oval([0, -1.041, 0], [0.357, 0.395, 0.376], black, 10)
}

function cannon(g: Sculpture) {
  g.tube([0, 0, 0.39], [0, 0, 0.79], 0.409, 0.447, steel, 12)
  for (let i = 0; i < 6; i++) {
    const x = 0.278 * Math.sin((i * TAU) / 6),
      y = 0.278 * Math.cos((i * TAU) / 6)
    g.tube([x, y, 0.699], [x, y, 1.978], 0.117, 0.117, i % 2 ? steel : seam, 8)
    g.tube([x, y, 1.884], [x, y, 2.03], 0.132, 0.131, shell, 8)
    g.disc(x, y, 2.036, 0.101, black, 0, 8)
    g.disc(x, y, 2.047, 0.046, amber, 0.9, 8)
  }
  for (const z of [0.81, 1.55]) {
    g.tube([0, 0, z], [0, 0, z + 0.208], 0.441, 0.437, black, 12)
    g.tube([0, 0, z + 0.124], [0, 0, z + 0.195], 0.447, 0.447, amber, 12)
  }
  g.disc(0, 0, 1.808, 0.135, steel)
}

function blade(g: Sculpture) {
  // The long, faceted weapon folds flush into the rotary gun housing.
  for (const s of sides) {
    for (const [i, [z, width, thick]] of [
      [0.661, 0.213, 0.176],
      [1.132, 0.316, 0.154],
      [3.491, 0.255, 0.107],
      [4.577, 0, 0],
    ].entries()) {
      const k = g.point(0, width, z, edge, 0, 1, 0, 0.61)
      g.point(s * thick, 0, z, steel, s, 0.12, 0)
      g.point(s * 0.023, -width * 0.74, z, cyan, s, -0.42, 0, 1)
      g.point(0, -width, z, edge, 0, -1, 0, 0.95)
      for (let j = 0; i && j < 3; j++) g.quad(k + j - 4, k + j - 3, k + j + 1, k + j)
    }
  }
}

export function cyborg(root: TransformNode, part: Part): Pose {
  const hips = part(root, "servo belt", [0, 2.716, 0], (g) => {
    g.oval([0, 0.035, 0], [0.968, 0.518, 0.588], seam, 10)
    g.plate(
      [
        [-0.857, 0.158],
        [0.857, 0.158],
        [0.576, -0.198],
        [0, -0.398],
        [-0.576, -0.198],
      ],
      0.611,
      0.616,
      steel,
      black,
    )
    g.disc(0, -0.035, 0.641, 0.174, amber)
  })
  const body = part(hips, "reactor core", [0, 0, 0], chest)
  const skull = part(body, "veteran", [0, 2.378, 0.117], head)
  const limbs = sides.map((s) => {
    const thigh = part(hips, "actuator", [s * 0.621, 0, 0], (g) => {
      g.loft(
        [
          [-1.24, 0.29, 0.27],
          [-0.035, 0.425, 0.413],
        ],
        black,
        10,
      )
      g.plate(
        [
          [-0.42, -0.078],
          [0.406, -0.078],
          [0.367, -0.809],
          [0.096, -1.102],
          [-0.292, -0.912],
        ],
        0.421,
        0.779,
        steel,
        seam,
      )
      g.curve(
        [
          [s * 0.378, -0.128, 0.056, 0.102],
          [s * 0.388, -0.748, 0.094, 0.102],
          [s * 0.224, -1.17, 0.102, 0.079],
        ],
        amber,
        8,
      )
    })
    const calf = part(thigh, "greave", [0, -1.242, 0], (g) => {
      g.oval([0, 0, 0], [0.397, 0.451, 0.448], seam, 10)
      g.loft(
        [
          [-1.211, 0.312, 0.318],
          [-0.435, 0.459, 0.45],
          [-0.08, 0.338, 0.364],
        ],
        steel,
        10,
      )
      g.plate(
        [
          [-0.436, -0.207],
          [0, 0.115],
          [0.436, -0.207],
          [0.291, -0.946],
          [0, -1.181],
          [-0.284, -0.946],
        ],
        0.47,
        0.73,
        shell,
        steel,
      )
      g.plate(
        [
          [-0.344, -0.19],
          [0, 0.227],
          [0.344, -0.19],
          [0, -0.461],
        ],
        0.521,
        0.278,
        black,
        amber,
      )
      g.disc(0, -0.143, 0.549, 0.128, cyan, 0.86)
    })
    const foot = part(calf, "tread", [0, -1.242, 0], (g) => {
      const frame = new Frame(g)
      frame.box(0, -0.372, 0.187, 0.924, 0.229, 1.263, black, 0)
      g.plate(
        [
          [-0.46, -0.193],
          [-0.348, 0.084],
          [0.319, 0.084],
          [0.46, -0.193],
        ],
        0.846,
        1.197,
        steel,
        seam,
      )
      frame.box(0, -0.142, 0.87, 0.589, 0.082, 0.047, amber, 0)
      g.oval([0, 0.094, 0.024], [0.361, 0.303, 0.38], black, 8)
    })
    const upper = part(body, "pauldron", [s * 1.346, 1.586, -0.011], upperArm)
    const lower = part(upper, "weapon mount", [0, -1.019, 0], (g) => {
      g.tube([0, 0, -0.01], [0, 0, 0.74], 0.365, 0.518, steel, 10)
      g.tube([0, 0, 0.666], [0, 0, 0.899], 0.522, 0.517, seam, 10)
      g.disc(0, 0, 0.91, 0.516, black, 0, 10)
      g.disc(0, 0, 0.927, 0.379, cyan, 1, 10)
    })
    const barrel = part(lower, "rotary cannon", [0, 0, 0], cannon)
    const sword = part(lower, "plasma blade", [0, 0, 0.218], blade)
    const muzzle = part(barrel, "barrel flash", [0, 0, 2.053], (g) => {
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6
        g.tube([0, 0, 0], [0.58 * Math.cos(a), 0.58 * Math.sin(a), 0.494], 0.108, 0, amber, 4, 1, 1)
      }
      g.tube([0, 0, 0], [0, 0, 1.13], 0.284, 0, 0xffebad, 7, 1, 1)
    })
    return { s, thigh, calf, foot, upper, lower, barrel, sword, muzzle }
  })
  let phase = 0
  return (boss, time, dt, speed) => {
    const { load, fire, hold } = timing(boss)
    const spin = boss.move === "spin" ? load * hold : 0
    const pierce = boss.move === "pierce" ? load * hold : 0
    const melee = spin + pierce
    const pulse = boss.move === "pulse" ? load * hold : 0
    const dodge = boss.move === "dodge" ? Math.sin(Math.PI * boss.progress) : 0
    const shoot = boss.move === "barrage" ? load * hold : 0
    const moving = smooth(0.15, 2.63, speed) * (1 - Math.max(dodge, melee))
    phase = (phase + dt * Math.min(2.68, speed / 4.16)) % 1
    const stride = Math.sin(phase * TAU) * moving
    const twist = boss.move === "spin" ? spinAngle(fire) : 0
    hips.position.y = 2.716 - 0.086 * stride * stride - 0.432 * melee - 0.61 * dodge - 0.24 * pulse
    body.rotation.set(
      0.051 + 0.095 * moving + 0.6 * pierce + 0.47 * dodge + 0.031 * Math.sin(time * 3),
      stride * 0.151 + twist - 0.34 * spin,
      -0.057 * stride + 0.426 * dodge,
    )
    skull.rotation.set(0.154 - body.rotation.x * 0.79, -stride * 0.096, 0.081 * dodge)
    const aim = Math.atan2(
      boss.y + 3.57 - boss.ty,
      Math.max(2, Math.hypot(boss.tx - boss.x, boss.tz - boss.z)),
    )
    for (const { s, thigh, calf, foot, upper, lower, barrel, sword, muzzle } of limbs) {
      const step = stepCycle(phase + (s > 0 ? 0.5 : 0), 1, 0.71, 0.56)
      plant(
        thigh,
        calf,
        foot,
        hips.position.y - 0.36 - 0.459 * step.lift * moving,
        step.travel * moving * 1.449 + s * (0.266 + 0.53 * melee + 0.46 * dodge),
      )
      // The first round exits the left hand. Alternate with the nine
      // replicated shots even when overdrive doubles the firing cadence.
      const round = Math.floor(fire * 9)
      const firing = boss.move === "barrage" && boss.progress >= boss.windup && round % 2 === (s > 0 ? 1 : 0)
      const kick = firing ? 1 - smooth(0, 0.88, fire * 9 - round) : 0
      muzzle.isVisible = kick > 0.1
      muzzle.scaling.setAll(Math.max(0.01, kick))
      upper.rotation.set(
        -0.071 + 0.473 * s * stride - 0.53 * shoot + 0.157 * kick - 0.337 * pierce,
        0.024 * s,
        s * (0.178 + 0.863 * spin + 0.597 * pulse),
      )
      // Counter the raised shoulder as the blade swings out, keeping the
      // cutting edge level through both turns of the spin.
      lower.rotation.set(
        1.056 * (1 - shoot - melee) +
          aim * shoot -
          0.122 * kick +
          1.03 * spin -
          upper.rotation.x -
          body.rotation.x,
        s * (spin * 1.61 - 0.141 * pierce - 0.04 * shoot),
        s * 0.23,
      )
      barrel.rotation.z = time * (shoot ? 27 : 1.663) * s
      barrel.isVisible = melee < 0.46
      sword.isVisible = melee > 0.3
      sword.scaling.z = Math.max(0.01, melee)
    }
  }
}
