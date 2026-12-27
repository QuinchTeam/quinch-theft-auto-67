import type { Fixture } from "../../../../../shared/bgc/streetscape.js"
import type { XYZ } from "../../../rendering/geometry.js"
import { TreeGeometry, between, limb, offset, palmBark, roots } from "./branches.js"
import { palmFronds } from "./foliage.js"
import type { TreeDetail } from "./detail.js"
import { spray } from "./sprays.js"

const wood = 0x76604c

function palm(detail: TreeDetail, key: number) {
  const g = new TreeGeometry()
  const h = 9.7
  const crown: XYZ = [0, h, 0]
  // Street palms grow upright inside small pavement openings.
  limb(
    g,
    [[0, -0.12, 0], [0, 0.64, 0], [0.12, h * 0.56, 0.11], [0, h - 0.67, 0], crown],
    [0.49, 0.35, 0.25, 0.26, 0.41],
    0x83684c,
    detail === "near" ? 11 : 6,
    palmBark,
  )
  palmFronds(g, crown, 4.26, detail, 8397 + key * 173)
  return g
}

function rainTree(detail: TreeDetail, key: number) {
  const g = new TreeGeometry()
  const h = 5.7
  const close = detail === "near" || detail === "light"
  const fork: XYZ = [0, 2.24, 0]
  limb(g, [[0, -0.21, 0], [0, 0.39, 0], fork, [0, h, 0]], [0.54, 0.4, 0.32, 0.16], wood, close ? 11 : 6)
  if (close) roots(g, wood, key, 0.45)
  for (let i = 0; i < 8; i++) {
    const a = (i + key) * 2.4
    const tip = offset([0, h, 0], a, i === 0 ? 0 : 2.28, 1.1 * Math.cos(i * 4.5))
    const elbow = offset(between(fork, tip, 0.59), a + 0.52, 0.43, -0.17)
    const tint = [0x639841, 0x2b6847, 0x4d8442, 0x386834, 0x558e39][i % 5]
    limb(g, [fork, elbow, tip], [0.18, 0.125, 0.045], wood, close ? 7 : 4)
    spray(g, tip, [2.54, 2.51, 2.48], tint, wood, key * 3571 + i * 661, detail)
  }
  return g
}

function pocketGardenTree(detail: TreeDetail, key: number) {
  const g = new TreeGeometry()
  const h = 8.85
  const hue = key % 5 === 1
  const close = detail === "near" || detail === "light"
  const fork: XYZ = [0.21, 3.4, 0]
  limb(g, [[0, 0.65, 0], fork, [0.32, h * 0.63, 0.14]], [0.51, 0.39, 0.29], wood, close ? 10 : 6)
  for (let i = 0; i < 9; i++) {
    const a = 2.39996 * i + key
    const tip = offset([0, h, 0], a, i ? 3.55 : 0, Math.cos(i * 3.61))
    const elbow: XYZ = [tip[0] * 0.61, tip[1] - 1.72, tip[2] * 0.61]
    const tint = (hue ? [0x9c982e, 0x6f8b2b, 0x629631] : [0x2a7544, 0x2c6340, 0x53892e])[i % 3]
    limb(g, [fork, elbow, tip], [0.23, 0.17, 0.075], wood, close ? 7 : 4)
    spray(g, tip, [3.55, 2.63, 3.38], tint, wood, key * 4139 + i * 773, detail)
  }
  return g
}

export const streetTrees = { palm, rain: rainTree, grove: pocketGardenTree }

export function isStreetTree(kind: Fixture): kind is keyof typeof streetTrees {
  return Object.hasOwn(streetTrees, kind)
}
