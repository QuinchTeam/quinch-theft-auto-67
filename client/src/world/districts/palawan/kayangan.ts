import { lookout, pass, passRun } from "../../../../../shared/palawan/kayangan.js"
import { masonry, planks } from "../../../rendering/frame.js"
import type { Detail } from "../../../rendering/lod.js"
import type { RegionalSite } from "../../sites.js"
import { fan } from "../../vegetation/foliage.js"
import { board, canopy, lantern, local, rattan, teak } from "./kit.js"

// Each side of the saddle has a staircase. A nipa roof shades the
// crossing while leaving the long view toward the water unobstructed.
function path(d: Detail) {
  return local((f) => {
    const { width, platform, depth, rise, count, base } = pass
    f.box(0, lookout - 0.44, 0, platform, 0.44, 9.11, 0xae8052, planks)
    canopy(f, 0, lookout + 3.29, 0, 9.44, 9.97, 2.58, 0xb19057, d)
    for (const s of [-1, 1]) {
      f.box(0, lookout + 0.93, s * 4.52, platform, 0.095, 0.12, teak)
      for (const v of [-1, 1]) {
        f.box(3.68 * s, lookout, v * 3.91, 0.22, 3.32, 0.22, teak)
        f.beam([s * width / 2, base + 1, v * depth / 2], [s * platform / 2, lookout + 1, v * depth / 2], 0.069, rattan)
        if (d) {
          lantern(f, s * 3.27, lookout + 3.3, v * 3.91, 0.66, 0.23, d)
          f.beam([s * 3.68, lookout + 2.22, v * 3.91], [s * 1.94, lookout + 3.31, v * 3.91], 0.09, rattan)
        }
      }
      if (!d) continue
      for (let i = 0; i < count; i++) {
        const u = s * (width / 2 - (i + 0.5) * passRun), y = base + (i + 1) * rise
        f.box(u, y - 0.44, 0, passRun, 0.44, depth, i % 2 ? 0xae9b7c : 0xc8b291, masonry)
        if (i % (d === 2 ? 3 : 6) === 0) for (const v of [-1, 1])
          f.box(u, y - 0.18, v * depth / 2, 0.15, 1.13, 0.15, teak)
        if (d === 2 && i % 7 === 3) {
          const side = i % 2 ? 1 : -1
          fan(f, [u, y - 0.32, side * 1.55], [1.09, 1.34, 1.07], 0x52963c, d, u)
        }
      }
      const x = s * (width / 2 - 1.1), h = base + 0.52
      f.box(x, h - 0.58, -1.45, 0.134, 2.48, 0.134, teak)
      const sign = local((face) => board(face, s < 0 ? "KAYANGAN" : "TWIN LAGOON", 0, 0, 0, 0.076, 1))
      f.g.append(sign, x, h + 1.46, -1.45, -s * Math.PI / 2)
      for (let i = -7; i <= 7; i++) f.box(i * 0.54, lookout, s * 4.52, 0.07, 0.94, 0.07, rattan)
    }
  })
}

export const kayanganSteps: RegionalSite = {
  ...pass, y: 0, radius: 39, model: path,
}
