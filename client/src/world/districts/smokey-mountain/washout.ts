import { riverX, riverHalfWidth } from "../../../../../shared/geography.js"
import { randomSequence } from "../../../../../shared/random.js"
import { glass, metal, planks } from "../../../rendering/frame.js"
import type { XYZ } from "../../../rendering/geometry.js"
import { Kit, type Patch } from "../../props/smokey-mountain/kit.js"
import { iron, rust, tin } from "../../palettes/smokey-mountain.js"

const lids = [0x2a8a9d, 0xba4937, 0xffcb66, 0xe6e4d5, 0x1c554c]
const refuse = [0x323638, 0x465358, 0xd7cba1, 0xf8ebdc, 0x7eb9aa, 0x6d8173, 0x57635b]
const bank = (z: number) => riverX(z) + riverHalfWidth(z)

// The booms bow out into the current. Each spans only a few metres of
// shallows. Reeds and water continue uninterrupted down the main channel.
export function driftLines(): Patch[] {
  return [389, 472, 508, 579, 660, 689, 758].map((z, i) => {
    const x = bank(z)
    const length = 15 + (i % 3) * 3
    const boom = (t: number) => 0.86 - (3.6 + (i % 3)) * Math.sin(t * Math.PI)
    return {
      name: "Trash boom",
      x,
      y: 0,
      z,
      radius: 28,
      model(detail) {
        const g = new Kit(detail)
        const random = randomSequence(9024 + i)
        const along = (t: number, u = 0) => {
          const v = (t - 0.5) * length
          return [bank(z + v) - x + boom(t) + u, v]
        }
        for (const t of [0, 1]) {
          const [u, v] = along(t)
          g.box(u, -1.1, v, 0.21, 2.32, 0.21, iron, metal)
          g.box(u, 0.94, v, 0.23, 0.19, 0.23, tin, metal)
          g.box(u, 1.16, v, 0.26, 0.1, 0.26, rust, metal)
        }
        const spans = 14
        for (let j = 1; j <= spans; j++) {
          const [a, b] = along((j - 1) / spans)
          const [c, d] = along(j / spans)
          const low: XYZ = [a, 0.038, b],
            high: XYZ = [c, 0.038, d]
          g.g.tube(low, high, 0.136, 0.136, j % 4 === 0 ? 0xf5e6b6 : 0xc95624, detail ? 8 : 4, metal)
          if (detail)
            g.g.tube(low, [a + (c - a) * 0.09, 0.038, b + (d - b) * 0.09], 0.16, 0.16, iron, 6, metal)
        }
        for (let j = 0; j < 24 * (detail + 1); j++) {
          const [u, v] = along(0.16 + random() * 0.68, 0.17 + random() ** 2 * 2.24)
          const r = 0.086 + 0.24 * random()
          const c = refuse[Math.floor(random() * refuse.length)]
          if (j % 7 === 0) {
            g.box(u, -0.04, v, 0.65, 0.14, 0.43, c, planks)
            if (detail) {
              g.box(u, 0.08, v - 0.17, 0.65, 0.09, 0.055, 0x865139, planks)
              g.box(u, 0.08, v + 0.17, 0.65, 0.09, 0.055, 0x865139, planks)
            }
          } else if (detail && j % 3 === 0) {
            const a = random() * Math.PI * 2
            const end: XYZ = [u + 0.31 * Math.cos(a), 0.05, v + 0.31 * Math.sin(a)]
            g.g.tube([u, -0.02, v], end, 0.089, 0.078, 0xa4cbd1, 6, glass)
            g.g.tube(
              end,
              [end[0] + 0.07 * Math.cos(a), 0.08, end[2] + 0.07 * Math.sin(a)],
              0.046,
              0.031,
              lids[j % lids.length],
              6,
              metal,
            )
          } else {
            g.oval([u, 0.004, v], [r * 1.25, r * 0.66, r * 0.91], c, detail === 2 ? 6 : 4)
            if (detail === 2) g.oval([u, 0.64 * r, v], [r * 0.35, r * 0.16, r * 0.36], c, 4)
          }
        }
        return g
      },
    }
  })
}
