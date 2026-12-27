import { Frame } from "../../../rendering/frame.js"
import { brass, ink, marble, oak, walnut, zinc } from "../../palettes/bgc.js"
import { TAU, type XYZ } from "../../../rendering/geometry.js"
import { TreeGeometry, limb, solid } from "./branches.js"
import type { TreeDetail } from "./detail.js"
import { spray } from "./sprays.js"

// Sheltered foliage moves less than an outdoor crown. The pot and stand
// have no flex at all, even when a tree is placed on a raised floor.
function indoor(g: TreeGeometry) {
  for (let i = 3; i < g.colors.length; i += 4) {
    if (g.colors[i] > 0 && g.colors[i] <= 1) g.colors[i] *= 0.12
  }
  return g
}

function potted(detail: TreeDetail) {
  const g = new TreeGeometry()
  const h = 1.06,
    r = 1.16
  g.tube([0, 0, 0], [0, h, 0], 0.76 * r, r, marble, 9, solid, solid)
  g.tube([0, h - 0.13, 0], [0, h - 0.02, 0], r + 0.024, r + 0.024, brass, 10, solid, solid)
  g.tube([0, h, 0], [0, h + 0.05, 0], 0.9 * r, 0, walnut, 10, solid, solid)
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 7,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r
    const tip: XYZ = [x, h + 2.91 - (i % 3) * r * 0.51, z]
    limb(g, [[0, h, 0], [x * 0.43, 2.3, z * 0.43], tip], [0.088, 0.058, 0.019], 0x615339, 5)
    spray(g, tip, [0.68, 0.98, 0.68], [0x407343, 0x648d3a, 0x2a6142][i % 3], 0x486237, 5617 + 137 * i, detail)
  }
  return indoor(g)
}

function bonsai(detail: TreeDetail) {
  const g = new TreeGeometry()
  const f = new Frame(g)
  f.box(0, 0.05, 0, 5.98, 0.48, 4.88, ink, solid)
  f.box(0, 0.53, 0, 5.98, 0.58, 4.88, oak, solid)
  f.oval([0, 1.18, 0], [1.71, 0.32, 1.31], zinc, 9, solid)
  const elbow: XYZ = [-0.56, 2.12, 0]
  limb(g, [[0.21, 1.28, 0], elbow, [0, 3.07, 0]], [0.31, 0.22, 0.072], walnut, 8)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.55) * 0.86,
      y = 2.52 + (j % 3) * 0.56
    const tip: XYZ = [x, y, 0.21]
    limb(g, [elbow, [x * 0.78, y - 0.18, 0.16], tip], [0.143, 0.081, 0.031], walnut, 6)
    spray(g, tip, [1.07, 0.39, 0.78], j % 2 ? 0x548447 : 0x285b43, walnut, 651 + j * 71, detail)
  }
  return indoor(g)
}

export const indoorTrees = { tree: potted, bonsai }
