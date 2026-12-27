import { randomSequence } from "../../../../../shared/random.js"
import type { treesOnTip } from "../../../../../shared/smokey/sites.js"
import { elevation } from "../../../../../shared/terrain.js"
import { TreeGeometry, fixedBark, limb, solid } from "./branches.js"
import type { TreeDetail } from "./detail.js"
import { spray } from "./sprays.js"
import type { XYZ } from "../../../rendering/geometry.js"
import { birch, frost, iron, ore, snow, soot } from "../../palettes/smokey-mountain.js"

type Tree = (typeof treesOnTip)[number]
const bark = [0x433934, 0x4d4039, 0x373332, 0x614637, 0x49413e, 0x3e352f]
const leaves = [0x5a6641, 0x8d834b, 0x735a35, 0x68784a, 0x5d6f4b, 0x8e6a33]
function fall(g: TreeGeometry, t: Tree, detail: TreeDetail) {
  const random = randomSequence(t.seed),
    tint = bark[t.seed % bark.length]
  const c = Math.cos(t.angle),
    s = Math.sin(t.angle),
    cold = t.y > 208
  // Sample the same seven supports as the collision hull. A single rigid log
  // would bridge the deeply eroded gullies or disappear through the slope.
  const knots: XYZ[] = []
  for (let i = -3; i <= 3; i++) {
    const x = (i * t.h) / 7,
      z = Math.sin(i) * 0.11
    const y = elevation(t.x + x * c, t.z + x * s) - t.y + 0.31
    knots.push([x, y, z])
  }
  limb(
    g,
    knots,
    knots.map((_, i) => 0.39 - i * 0.021),
    tint,
    detail === "near" ? 9 : 6,
    fixedBark,
  )
  for (let i = 0; i < 6; i++) {
    const a = knots[i],
      b = knots[i + 1]
    if (cold)
      g.tube(
        [a[0], a[1] + 0.29 - i * 0.014, a[2]],
        [b[0], b[1] + 0.28 - i * 0.014, b[2]],
        0.25,
        0.22,
        snow,
        5,
        solid,
        solid,
      )
    if (detail === "far") continue
    const r = 0.41 + random(),
      k = i % 2 === 0 ? 1 : -1
    limb(g, [a, [a[0] + 0.71, a[1] + r, a[2] + k * r]], [0.12, 0.044], tint, 5, fixedBark)
  }
  if (detail !== "far") {
    const a = knots[0],
      b = knots[6]
    g.tube(a, [a[0] - 0.021, a[1], a[2]], 0.39, 0, birch, 7, solid, solid)
    g.tube(b, [b[0] + 0.021, b[1], b[2]], 0.24, 0, birch, 7, solid, solid)
    for (let i = 0; i < 5; i++)
      g.tube(
        [a[0] + 0.077, a[1] + 0.27 * Math.cos(i), a[2] + 0.27 * Math.sin(i)],
        [a[0] - random() * 0.41, a[1] + 0.32 * Math.cos(i), a[2] + 0.32 * Math.sin(i)],
        0.112,
        0.007,
        ore,
        4,
        solid,
        solid,
      )
  }
  return g
}

export function snag(t: Tree, detail: TreeDetail) {
  const g = new TreeGeometry()
  if (t.fallen) return fall(g, t, detail)
  const random = randomSequence(t.seed),
    tint = bark[t.seed % bark.length],
    cold = t.y > 208
  const h = t.h,
    n = detail === "near" ? 9 : detail === "far" ? 4 : 6
  const twist = random() - 0.5,
    lean = (random() - 0.5) * 2.7,
    root = 0.35 + 0.045 * h
  const trunk: XYZ[] = [
    [0, -6, 0],
    [0, 0.12, 0],
    [0.17, h * 0.19, 0.12],
    [twist, 0.37 * h, 0.31],
    [twist * 2.65, 0.56 * h, lean * 0.57],
    [twist * 2, 0.78 * h, lean],
    [twist * 2.33 + 0.55, 0.96 * h, lean + 0.26],
  ]
  const diam = [root, root, 0.36, 0.32, 0.23, 0.13, 0.055]
  limb(g, trunk, diam, tint, n, fixedBark)
  for (let i = 0; i < 6; i++) {
    const a = i * 2.42 + twist,
      h0 = 2 + (i % 4)
    const base = trunk[h0]
    const reach = (0.12 + random() * 0.143) * h
    const bend: XYZ = [
      base[0] + 0.53 * reach * Math.cos(a),
      base[1] + 0.39 * reach,
      base[2] + 0.53 * reach * Math.sin(a),
    ]
    const end: XYZ = [
      base[0] + reach * Math.cos(a + 0.21),
      base[1] + reach * (0.51 + random() * 0.49),
      base[2] + reach * Math.sin(a + 0.21),
    ]
    const fern = t.leaf && (i + t.seed) % 3 !== 1
    limb(g, [base, bend, end], [0.179, 0.11, 0.046], tint, n, fixedBark)
    if (fern) {
      spray(g, end, [1.42, 0.91, 1.38], leaves[(t.seed + i) % leaves.length], tint, t.seed + i * 43, detail)
    }
    if (detail === "far") continue
    if (cold && i % 3 === 1)
      g.tube(
        [base[0], base[1] + 0.16, base[2]],
        [bend[0], bend[1] + 0.1, bend[2]],
        0.108,
        0.087,
        frost,
        4,
        solid,
        solid,
      )
    const fork: XYZ = [
      bend[0] + Math.cos(a - 0.68) * 0.64 * reach,
      bend[1] + 1.7,
      bend[2] + Math.sin(a - 0.68) * 0.64 * reach,
    ]
    limb(g, [bend, fork], [0.081, 0.021], tint, 4, fixedBark)
    if (detail === "near" || detail === "light") {
      limb(g, [end, [end[0] - 0.48, end[1] + 0.47, end[2] + 0.16]], [0.053, 0.014], soot, 4, fixedBark)
      limb(g, [end, [end[0] + 0.39, end[1] + 0.92, end[2] - 0.57]], [0.049, 0.012], tint, 4, fixedBark)
      limb(
        g,
        [
          [0, 0.92, 0],
          [Math.cos(a) * 1.65, -0.48, Math.sin(a) * 1.65],
        ],
        [0.19, 0.053],
        tint,
        5,
        fixedBark,
      )
    }
  }
  if (detail === "near" || detail === "light") {
    for (let j = 0; j < 4; j++) {
      const x = 0.32 * Math.cos(j * 1.45),
        z = 0.32 * Math.sin(j * 1.45)
      g.tube([x, 1.37, z], [x * 0.91, 2.76, z * 0.86], 0.048, 0.01, j % 2 ? iron : ore, 4, solid, solid)
    }
  }
  return g
}
