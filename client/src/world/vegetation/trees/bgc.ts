import type { Fixture } from "../../../../../shared/bgc/streetscape.js"
import type { XYZ } from "../../../rendering/geometry.js"
import { TreeGeometry, between, canopyLight, limb, offset, palmBark, roots } from "./branches.js"
import { palmFronds } from "./foliage.js"
import type { TreeDetail } from "./detail.js"
import { spray } from "./sprays.js"

const wood = 0x76604c
// The live mesh, camera cutaway, shadow and skyline share these dimensions.
export const streetCrowns = {
  palm: { trunk: 11.4, radius: 5.9, height: 13.6 },
  rain: { trunk: 7.35, radius: 7.6, height: 11.25 },
  grove: { trunk: 10.5, radius: 9.5, height: 14.65 },
}

function palm(detail: TreeDetail, key: number) {
  const g = new TreeGeometry()
  const { trunk: h, radius, height } = streetCrowns.palm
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
  palmFronds(g, crown, 5.23, detail, 8397 + key * 173)
  return canopyLight(g, radius, height)
}

function rainTree(detail: TreeDetail, key: number) {
  const g = new TreeGeometry()
  const { trunk: h, radius, height } = streetCrowns.rain
  const close = detail === "near" || detail === "light"
  const fork: XYZ = [0, 2.24, 0]
  limb(g, [[0, -0.21, 0], [0, 0.39, 0], fork, [0, h, 0]], [0.54, 0.4, 0.32, 0.16], wood, close ? 11 : 6)
  if (close) roots(g, wood, key, 0.45)
  for (let i = 0; i < 8; i++) {
    const a = (i + key) * 2.4
    const tip = offset([0, h, 0], a, i === 0 ? 0 : 3.52, 1.18 * Math.cos(i * 4.5))
    const elbow = offset(between(fork, tip, 0.59), a + 0.52, 0.43, -0.17)
    const tint = [0x639841, 0x2b6847, 0x4d8442, 0x386834, 0x558e39][i % 5]
    limb(g, [fork, elbow, tip], [0.18, 0.125, 0.045], wood, close ? 7 : 4)
    spray(g, tip, [3.84, 2.84, 3.57], tint, wood, key * 3571 + i * 661, detail)
  }
  return canopyLight(g, radius, height)
}

function pocketGardenTree(detail: TreeDetail, key: number) {
  const g = new TreeGeometry()
  const { trunk: h, radius, height } = streetCrowns.grove
  const hue = key % 5 === 1
  const close = detail === "near" || detail === "light"
  const fork: XYZ = [0.21, 3.4, 0]
  limb(g, [[0, 0.65, 0], fork, [0.32, h * 0.63, 0.14]], [0.51, 0.39, 0.29], wood, close ? 10 : 6)
  for (let i = 0; i < 9; i++) {
    const a = 2.39996 * i + key
    const tip = offset([0, h, 0], a, i ? 4.45 : 0, Math.cos(i * 3.61))
    const elbow: XYZ = [tip[0] * 0.61, tip[1] - 1.72, tip[2] * 0.61]
    const tint = (hue ? [0x9c982e, 0x6f8b2b, 0x629631] : [0x2a7544, 0x2c6340, 0x53892e])[i % 3]
    limb(g, [fork, elbow, tip], [0.23, 0.17, 0.075], wood, close ? 7 : 4)
    spray(g, tip, [4.68, 3.24, 4.34], tint, wood, key * 4139 + i * 773, detail)
  }
  return canopyLight(g, radius, height)
}

export const streetTrees = { palm, rain: rainTree, grove: pocketGardenTree }

export function isStreetTree(kind: Fixture): kind is keyof typeof streetTrees {
  return Object.hasOwn(streetTrees, kind)
}
