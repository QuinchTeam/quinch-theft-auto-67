import { blossom, foliage, type Frame } from "../../../rendering/frame.js"
import { TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { fan, leaf } from "../../vegetation/foliage.js"
import { mixColor, offset } from "../../vegetation/trees/branches.js"

// Each side of the folded blade stops and restarts independently at tears.
// The root remains fixed in wind, while the exposed tips bend like tree leaves.
function frond(f: Frame, root: XYZ, angle: number, length: number, lift: number, tint: number, d: Detail) {
  if (!d) {
    leaf(f, root, angle, length, length * 0.26, lift, tint, 0)
    return
  }
  const sections = d === 2 ? 8 : 4
  const wave = Math.sin(1.73 * angle)
  const spine = (t: number) => offset(root, angle, t * length, lift * t + length * t * (1 - t) * 1.072)
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  function vertex([x, y, z]: XYZ, t: number, side: number, color: number) {
    return f.point(
      x,
      y,
      z,
      color,
      cos * (t - 0.19) - sin * side * 0.32,
      1,
      sin * (t - 0.19) + cos * side * 0.32,
      foliage + 0.125 * side + 0.03125 * t,
    )
  }
  const nodes: number[] = []
  const width = length * (0.194 + wave * 0.029)
  for (let i = 0; i <= sections; i++) {
    const t = i / sections
    nodes.push(vertex(spine(t), t, 0, mixColor(tint, 0xdef071, 0.23)))
  }
  for (const side of [-1, 1]) {
    function margin(t: number) {
      const span = width * Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.574)
      const edge = offset(spine(t), angle + (side * Math.PI) / 2, span, -span * (0.426 + 0.23 * side * wave))
      return vertex(edge, t, side, mixColor(tint, side === 1 ? 0x769338 : 0x164532, 0.27))
    }
    let before = nodes[0]
    for (let j = 1; j <= sections; j++) {
      const t = j / sections
      const torn = d === 2 && j > 2 && j < sections && Math.cos(j * 2.241 + side * angle) > 0.31
      const after = j === sections ? nodes[j] : margin(t - (torn ? 0.028 : 0))
      if (j === 1) f.g.indices.push(nodes[0], after, nodes[1])
      else if (j === sections) f.g.indices.push(nodes[j - 1], before, nodes[j])
      else f.g.quad(nodes[j - 1], before, after, nodes[j])
      before = torn ? margin(t + 0.013) : after
    }
  }
}

function bananas(f: Frame, crown: XYZ, angle: number, d: Detail) {
  const g = f.g
  const end = offset(crown, angle, 0.811, -0.358)
  const stem = offset(end, angle, 0.124, -1.25)
  g.tube(crown, end, 0.084, 0.063, 0x80883a, 5, foliage, foliage)
  g.tube(end, stem, 0.073, 0.031, 0x8a8335, 5, foliage, foliage)
  const [x, y, z] = stem
  // The youngest hand is still green, with a red-purple flower below it.
  for (let i = 0; i < (d === 2 ? 4 : 3); i++) {
    const center: XYZ = [x - 0.083 * Math.cos(angle), y + 0.86 - 0.162 * i, z - 0.083 * Math.sin(angle)]
    const tint = [0xe5c447, 0xe3d14d, 0xadbe39, 0x719341][i]
    if (d < 2) {
      f.oval(center, [0.243, 0.125, 0.243], tint, 5, blossom)
      continue
    }
    const n = 7 - (i % 2)
    for (let k = 0; k < n; k++) {
      const a = (TAU * k) / n + i * 0.84
      const bend = offset(center, a, 0.207 - i * 0.012, -0.03)
      const tip = offset(bend, a, 0.047, 0.123)
      g.tube(center, bend, 0.045, 0.071, tint, 4, blossom, blossom)
      g.tube(bend, tip, 0.071, 0.024, tint, 4, blossom, blossom)
    }
  }
  g.loft(
    [
      [y - 0.278, 0.018, 0.018, x, z],
      [y - 0.11, 0.129, 0.129, x, z],
      [y + 0.035, 0.104, 0.104, x, z],
      [y + 0.091, 0.026, 0.026, x, z],
    ],
    0x9a2848,
    7,
    blossom,
  )
  if (d === 2)
    for (let j = 0; j < 5; j++) {
      const a = (j * TAU) / 5
      f.face(
        [offset(stem, a, 0.09, 0.038), offset(stem, a - 0.46, 0.114, -0.083), offset(stem, a, 0.24, -0.121)],
        [Math.cos(a), 0.23, Math.sin(a)],
        0xbc4357,
        blossom,
      )
    }
}

export function banana(f: Frame, base: XYZ, seed: number, d: Detail) {
  const turn = (seed % 83) * 0.391
  const height = 3.38 + (seed % 73) * 0.018
  for (let j = 0; j < (d ? 2 : 1); j++) {
    const root = offset(base, turn + 1.4, 0.51 * j, -0.53)
    const top = offset(root, turn + 2.14 * j, j ? 0.64 : 0.19, (j ? 0.64 : 1) * height + 0.53)
    const mid = offset(root, turn + 2.14 * j, j ? 0.229 : 0.062, (top[1] - root[1]) * 0.47)
    const scale = j ? 0.69 : 1
    f.g.tube(root, mid, 0.162 * scale, 0.139 * scale, 0x747936, d ? 6 : 4, foliage, foliage)
    f.g.tube(mid, top, 0.141 * scale, 0.101 * scale, 0x91a73e, d ? 6 : 4, foliage, foliage)
    const n = d === 2 ? 10 : d === 1 ? 7 : 5
    for (let k = 0; k < n; k++) {
      const a = turn + k * 2.399 + j
      const length = scale * (2.31 + 0.45 * Math.cos(a * 1.82))
      const lift = scale * (k % 3 === 0 ? -1.47 : k % 3 === 1 ? 0.631 : -0.59)
      const tint = k % 3 === 0 ? 0x28612d : k % 3 === 1 ? 0x72a53a : 0x458237
      frond(f, top, a, length, lift, tint, d)
    }
    if (d) frond(f, top, turn - 0.58, 0.65 * scale, 1.73 * scale, 0x9fbe45, d)
    if (j === 0 && d) bananas(f, top, turn - 0.91, d)
  }
  if (d) {
    fan(f, base, [1.11, 0.78, 1.03], 0x5b8d30, d === 2 ? 1 : 0, turn)
    if (d === 2) {
      const [x, y, z] = base
      fan(f, [x + 0.67, y - 0.098, z + 0.37], [0.76, 0.89, 0.655], 0x487429, 1, turn + 1)
    }
  }
}
