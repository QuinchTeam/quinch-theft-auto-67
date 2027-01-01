import { avenues, groves } from "../../../../shared/moa/boulevard.js"
import { imaxDome } from "../../../../shared/moa/cinema.js"
import { ends, links, southWalk } from "../../../../shared/moa/galleries.js"
import { baseAt, estateEdge, levelY, plaza, topAt, wallAt } from "../../../../shared/moa/site.js"
import { lightTowers } from "../../../../shared/moa/sky.js"
import { roofY, shelter, terminalCenters, terminalU } from "../../../../shared/moa/terminal.js"
import { Frame, light, plaster } from "../../rendering/frame.js"
import { Geometry, type XYZ } from "../../rendering/geometry.js"
import { flat } from "./boulevard.js"
import { skylineTitle } from "./frontage.js"
import { skylineGlobe } from "./globe.js"
import { aqua, bright, ink, mirror, pearl, skylineRecess, skylineShell } from "./kit.js"

// Measure from the estate, including the waterfront and the approaches at
// both ends. Crossing a corner must not unload part of the opposite wing.
export function mallInRange(x: number, z: number, software: boolean, active: boolean) {
  return estateEdge(x, z) < (software ? 310 : 445) + (active ? 60 : 0)
}

// The ground and roofs hide every underside at this distance.
class SkylineFrame extends Frame {
  override face(points: XYZ[], normal: XYZ, tint: number, finish = plaster) {
    if (normal[1] >= 0) super.face(points, normal, tint, finish === plaster ? skylineShell : finish)
  }
}

// One opaque batch, including the familiar white ribbons, car park slots,
// stadium, cinema dome and globe. No lettering atlas or interior glass.
export function mallSkyline() {
  const g = new Geometry()
  const f = new SkylineFrame(g)
  const roof = levelY(4),
    deck = levelY(7)
  const floor = plaza - 3
  // The near plaza is a set of individual pavement slabs. Lift the far
  // bands slightly so their depth still resolves a kilometre down the bay.
  flat(f, -3.5, plaza + 0.55, 0, 647, 696, 0xd4c9aa)
  flat(f, 360, plaza + 0.55, 0, 80, 496, 0xe3ca92)
  for (const { u, v, w, d } of avenues) flat(f, u, plaza + 1.3, v, w, d, 0x505768)
  for (const { u, v, w, d } of groves) flat(f, u, plaza + 1.3, v, w, d, 0x82a252)
  for (const v of terminalCenters)
    for (const s of ends)
      flat(
        f,
        terminalU + (s * (shelter.inner + shelter.outer)) / 2,
        roofY,
        v,
        shelter.outer - shelter.inner,
        shelter.half * 2,
        0x6588a8,
      )
  f.box(0, floor, 0, 264, roof - floor, 308, 0x59849c, plaster)
  f.box(0, roof - 1.7, 0, 265, 1.8, 309, 0xe5d9b8, plaster)
  f.box(0, roof + 0.1, 0, 78, 0.6, 129, 0x69a266, plaster)
  f.box(-144, plaza, 0, 25, roof + 2.6 - plaza, 32, 0x4288aa, mirror)
  f.box(-159, 14, 0, 32, 1.7, 54, pearl, plaster)
  f.box(southWalk.u, 15, southWalk.v, southWalk.w, 5, southWalk.d, 0x83afc7, plaster)
  for (const s of ends) {
    for (let i = 0; i < 8; i++) {
      const v = s * (13 + (109 * i) / 8),
        z = s * (13 + (109 * (i + 1)) / 8)
      const u = wallAt(v),
        x = wallAt(z)
      const a = baseAt(v),
        b = baseAt(z),
        h = topAt(v),
        k = topAt(z)
      f.face(
        [
          [u, a, v],
          [x, b, z],
          [x, k, z],
          [u, h, v],
        ],
        [-1, 0, (u - x) / (v - z)],
        bright,
      )
      f.face(
        [
          [u, h, v],
          [x, k, z],
          [-132, roof, z],
          [-132, roof, v],
        ],
        [0, 1, 0],
        0xb1bfcc,
      )
      f.face(
        [
          [u, a, v],
          [x, b, z],
          [x, b - 1, z],
          [u, a - 1, v],
        ],
        [-1, 0, 0],
        s === 1 ? 0xf879c5 : aqua,
        light,
      )
    }
    const v = s * 212
    f.box(0, floor, v, 264, deck + 1.6 - floor, 116, 0xd9d9ce, plaster)
    flat(f, 0, deck + 2, v, 255, 108, 0x929497)
    for (const x of [-91, -30, 30, 91]) flat(f, x, deck + 4.5, 188 * s, 56, 60, 0x506b88)
    for (let i = 1; i < 7; i++) {
      const y = levelY(i) + 1.6
      // Each stripe spans an open level. Recesses need no hidden backs.
      f.face(
        [
          [-132, y, s * 271],
          [132, y, s * 271],
          [132, y + 3.8, s * 271],
          [-132, y + 3.8, s * 271],
        ],
        [0, 0, s],
        0x81909c,
        skylineRecess,
      )
      if (i >= 4)
        f.face(
          [
            [-132, y, s * 153],
            [132, y, s * 153],
            [132, y + 3.8, s * 153],
            [-132, y + 3.8, s * 153],
          ],
          [0, 0, -s],
          0x718899,
          skylineRecess,
        )
      for (const q of ends) {
        const x = q * 133
        f.face(
          [
            [x, y, v - 56],
            [x, y, v + 56],
            [x, y + 3.8, v + 56],
            [x, y + 3.8, v - 56],
          ],
          [q, 0, 0],
          0x74889a,
          skylineRecess,
        )
      }
    }
    for (const x of [-92, -58, -35, -12, 12, 35, 58, 92]) {
      const z = s * 272
      f.face(
        [
          [x - 1, plaza, z],
          [x + 1, plaza, z],
          [x + 1, deck, z],
          [x - 1, deck, z],
        ],
        [0, 0, s],
        0xb3bfc8,
      )
    }
    for (const q of ends) {
      f.box(124 * q, plaza, s * 263, 19, deck + 3 - plaza, 19, 0x307996, plaster)
      f.box(124 * q, roof, s * 162, 19, deck + 3 - roof, 19, 0x61a2ac, plaster)
    }
  }
  for (const { u, v } of lightTowers) {
    f.box(u, roof, v, 1.6, 18, 1.6, ink, plaster)
    f.box(u, roof + 17, v, 6, 3, 3, bright, light)
  }
  // The north and south cinema wings stand apart across the open bay walk.
  for (const s of ends) {
    f.box(216, floor, 130 * s, 120, roof - floor, 236, 0x7793ac, plaster)
    for (let i = 2; i <= 4; i++) f.box(216, levelY(i) - 1.6, 130 * s, 122, 1.9, 238, pearl, plaster)
  }
  for (const z of links) f.box(144, 15, z, 26, 10, 12, 0x80abc5, plaster)
  const { u, v, radius: r, base, height: h } = imaxDome
  g.loft(
    [
      [base, r, r, u, v],
      [base + 6, r, r, u, v],
      [base + h * 0.74, r * 0.75, r * 0.75, u, v],
      [base + h * 0.94, r * 0.38, r * 0.38, u, v],
      [base + h, 0, 0, u, v],
    ],
    0x98b0cf,
    14,
    skylineShell,
  )
  skylineTitle(f)
  skylineGlobe(g)
  return g
}
