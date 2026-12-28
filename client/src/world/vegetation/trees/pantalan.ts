import { grove } from "../../../../../shared/passages.js"
import { baleteLimbs, rootRadii } from "../../../../../shared/balete.js"
import { Frame } from "../../../rendering/frame.js"
import { TreeGeometry, canopyLight, fixedBark, lamp, limb, offset, solid } from "./branches.js"
import type { TreeDetail } from "./detail.js"
import { spray } from "./sprays.js"
import { scarlet } from "../../palettes/pantalan.js"
import type { XYZ } from "../../../rendering/geometry.js"

export const leaf = 0x427348,
  fern = 0x73a344
const bark = 0x654435
const plazaColors = [0xd46339, 0xd7475d, 0xed9747, 0xbd4049, 0xd65059, 0xf4b746]

export const floweringTrees = {
  plaza: grove.plaza.map(([x, z, h], i) => ({ x, z, h, color: plazaColors[i] })),
  garden: grove.garden.map(([x, z, h]) => ({ x, z, h, color: x > 0 ? 0xff8a53 : 0xe4789a })),
  spring: grove.spring.map(([x, z, h]) => ({ x, z, h, color: 0x669b51 })),
}

type FloweringTree = (typeof floweringTrees)[keyof typeof floweringTrees][number]

export function floweringTree({ x, z, h, color }: FloweringTree, detail: TreeDetail) {
  const g = new TreeGeometry()
  const close = detail === "near" || detail === "light"
  const fork: XYZ = [-0.27, h * 0.56, 0.17]
  limb(g, [[0, -0.32, 0], [0, 0.51, 0], fork], [h * 0.068, h * 0.052, h * 0.033], bark, close ? 10 : 6)
  for (let j = 0; j < 6; j++) {
    const a = j * 2.4
    const tip: XYZ = [Math.sin(a) * h * 0.313, h * (0.64 + j * 0.058), Math.cos(a) * h * 0.313]
    const elbow: XYZ = [tip[0] * 0.54, tip[1] * 0.75, tip[2] * 0.66]
    limb(g, [fork, elbow, tip], [h * 0.038, h * 0.025, h * 0.012], bark, close ? 6 : 4)
    spray(
      g,
      tip,
      [0.325 * h, 0.209 * h, 0.336 * h],
      j % 2 ? leaf : fern,
      bark,
      907 + x * 113 + z * 317 + j * 229,
      detail,
      color,
    )
  }
  return canopyLight(g, h * 0.67, h * 1.19)
}

export function baleteTree(detail: TreeDetail) {
  const g = new TreeGeometry()
  const f = new Frame(g)
  const close = detail === "near" || detail === "light"
  const sides = close ? 10 : 6
  const knots: XYZ[] = []
  // Strangler roots leave a hollow at the waterline. The paths thread under
  // the hanging roots before the water and votive lamps come into view.
  for (const [i, { angle, base, knot, fork, tip, root, hanging }] of baleteLimbs.entries()) {
    knots.push(knot)
    const c = [0x594333, 0x70503d, 0x553e2e, 0x756048][i % 4]
    limb(g, [root, base, knot, fork], [...rootRadii, 0.82, 0.68], c, sides, fixedBark)
    limb(g, [fork, tip], [0.787, 0.324], c, sides)
    const seed = 2549 + i * 877
    spray(g, tip, [4.15, 3.27, 4.21], i % 2 ? 0x29593c : leaf, c, seed, detail)
    const high = offset(tip, angle + 1.6, 1.04, 2.1)
    limb(g, [tip, high], [0.25, 0.087], c, close ? 6 : 3)
    spray(g, high, [4.28, 2.84, 4.59], i % 3 ? 0x59873b : fern, c, seed + 79, detail)
    for (const [j, { start, bend, end }] of hanging.entries()) {
      limb(g, [start, bend, end], [0.114, 0.082, j ? 0.021 : 0.164], c, close ? 6 : 3, fixedBark)
      if (j === 2) {
        f.oval(end, [0.124, 0.203, 0.13], 0xffde7e, 7, lamp)
        f.box(end[0], end[1] + 0.159, end[2], 0.273, 0.066, 0.273, scarlet, solid)
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    const tip = offset([0, 16.7, 0], i * 2.4, i ? 3.81 : 0, i ? Math.sin(i * 1.9) : 1.43)
    limb(g, [knots[i], tip], [0.48, 0.1], bark, sides)
    spray(g, tip, [4.3, 3.12, 4.5], 0x447b39, bark, 1481 + 211 * i, detail)
  }
  return canopyLight(g, 14, 21)
}
