import type { Lot } from "../../../../../shared/metro/blocks.js"
import { Frame, light } from "../../../rendering/frame.js"
import type { Geometry, XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { dark, alloy } from "./cladding.js"
import { finish } from "./material.js"
import { label, lights, posters } from "./signs.js"

const grey = 0x5b6971
function bar(f: Frame, a: XYZ, b: XYZ, r: number) {
  f.g.tube(f.at(...a), f.at(...b), r, r, grey, 4, finish.frame, finish.frame)
}

// Galvanised outriggers carry the display weight into the wall. Model the
// maintenance ledge and diagonal struts where they silhouette against sky.
export function billboard(
  f: Frame,
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  d: Detail,
  vertical = false,
) {
  const girder = Math.min(0.246, 0.095 + width * 0.004)
  const stand = Math.min(1.38, 0.49 + width * 0.043)
  const rise = Math.min(1.8, height * 0.426)
  const half = width * 0.5
  f.box(x, y - 0.127, -stand, width + 0.304, height + 0.27, 0.278, dark, finish.panel)
  label(f, title, x, y, -stand - 0.151, width, height, vertical)
  const posts = d === 2 ? Math.min(5, Math.max(2, Math.ceil(width / 5))) : 2
  for (let i = 0; i < posts; i++) {
    const u = x + (i / (posts - 1) - 0.5) * width * 0.817
    f.box(u, y - 0.167, -0.108, girder * 1.38, height + 0.395, 0.227, grey, finish.frame)
    for (const v of [y + 0.16, y + height - 0.27])
      f.box(u, v, -stand / 2, girder, girder, stand, grey, finish.frame)
    if (d === 2) {
      bar(f, [u, y - 0.15, 0], [u, y + rise, -stand + 0.099], girder * 0.51)
      bar(f, [u, y + height, 0], [u, y + height - rise, -stand + 0.099], girder * 0.51)
      if (height > 6) {
        for (let s = 3; s < height - 1; s += 3.3)
          f.box(u, y + s, -stand / 2, girder, girder, stand, grey, finish.frame)
      }
    }
  }
  if (d !== 2) return
  // Twin lip, raised maintenance grating and miniature gooseneck lamps.
  for (const v of [y - 0.162, y + height + 0.114])
    f.box(x, v, -stand - 0.044, width + 0.38, 0.069, 0.238, alloy, finish.frame)
  if (width > 5.5) {
    f.box(x, y - 0.222, -stand - 0.039, width + 0.5, 0.1, 0.74, grey, finish.vent)
    for (const sign of [-1, 1]) {
      const u = x + sign * half * 0.73
      f.box(u, y + height + 0.24, -stand - 0.27, 0.074, 0.061, 0.8, grey, finish.frame)
      f.box(u, y + height + 0.18, -stand - 0.61, 0.84, 0.136, 0.21, dark, finish.frame)
      f.box(u, y + height + 0.136, -stand - 0.61, 0.71, 0.044, 0.172, 0xffdfa3, light)
    }
  }
}

// Thin signs project sideways above pedestrians, bolted high and low to
// the edge pilaster. Both display faces share one atlas rectangle.
export function blade(g: Geometry, b: Lot, d: Detail) {
  const facade = new Frame(g, 0, b.depth * 0.5)
  const height = Math.min(11.83, b.podium - 6.88)
  if (height < 3.72) return
  const x = b.width * 0.5 - 0.546
  const lead = 5.47
  const title = posters[(b.seed + 5) % posters.length][0]
  const width = Math.min(2.4, height * 0.342)
  const projection = width * 0.5 + 0.85
  facade.box(x, lead, -projection, 0.484, height, width, dark, finish.frame)
  for (const y of [lead + 0.31, lead + height - 0.53]) {
    facade.box(x, y - 0.19, -0.111, 0.421, 0.62, 0.242, grey, finish.frame)
    facade.box(x, y, -0.471, 0.177, 0.183, 0.99, alloy, finish.frame)
    if (d === 2) bar(facade, [x, y + 0.683, 0], [x, y + 0.08, -0.87], 0.052)
  }
  facade.box(x, lead, -width - 0.861, 0.49, height, 0.088, lights[b.paint], finish.neon)
  for (const s of [-1, 1]) {
    const sign = new Frame(g, s)
    label(
      sign,
      title,
      -s * (b.depth / 2 + projection),
      lead + 0.105,
      -s * x - 0.255,
      width - 0.146,
      height - 0.21,
      true,
    )
  }
}
