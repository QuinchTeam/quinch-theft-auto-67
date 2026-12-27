import { door, furnish, lobby, wall, type Item } from "../../../../../shared/metro/interiors.js"
import type { Lot } from "../../../../../shared/metro/blocks.js"
import { branchAt } from "../../../../../shared/metro/chains.js"
import { wallColour } from "./cladding.js"
import { Frame, concrete, glass, light, metal, plaster, wood } from "../../../rendering/frame.js"
import type { Geometry } from "../../../rendering/geometry.js"
import { finish } from "./material.js"
import { label, lights, posters } from "./signs.js"

const gunmetal = 0x333544,
  ivory = 0xe4dbbc,
  steel = 0x656375,
  walnut = 0x844c32
function item(g: Geometry, b: Lot, o: Item) {
  const f = new Frame(g)
  const { x, z, width: w, depth: d, height: h } = o
  const lamp = lights[b.paint],
    left = x < 0
  switch (o.type) {
    case "table":
      f.box(x, 0, z, 0.19, h, 0.2, steel, metal)
      f.box(x, h - 0.12, z, w, 0.12, d, walnut, wood)
      for (let i = 0; i < 3; i++)
        f.oval([x + (i - 1) * 0.23, h + 0.08, z], [0.135, 0.08, 0.135], i ? ivory : lamp, 6, plaster)
      break
    case "shelf": {
      const a = o.x === 0 ? 0 : left ? 1 : 3
      const s = new Frame(g, a)
      const u = a === 0 ? 0 : a === 1 ? z : -z,
        v = a === 0 ? z : Math.abs(x)
      const length = a === 0 ? w : d,
        depth = a === 0 ? d : w
      s.box(u, 0, v + depth * 0.44, length, h, 0.08, gunmetal, metal)
      for (const j of [-1, 1]) s.box(u + j * (length - 0.09) * 0.5, 0, v, 0.09, h, depth, steel, metal)
      for (let i = 0; i < 4; i++) {
        const y = (i * h) / 4 + 0.09
        s.box(u, y, v, length, 0.08, depth, steel, metal)
        s.panel(u, y, v - depth / 2 - 0.01, length, 0.045, lamp, light)
        const count = Math.min(10, Math.floor(length / 0.42))
        for (let j = 0; j < count; j++)
          s.box(
            u + ((j + 0.5) / count - 0.5) * length,
            y + 0.08,
            v - 0.06,
            (length * 0.71) / count,
            0.23 + ((i + j) % 3) * 0.057,
            0.31,
            [0xe2445f, 0xeab054, 0x6ac4bf, 0x8b7eb3, 0x85b35c][(i * 3 + j + b.paint) % 5],
            plaster,
          )
      }
      break
    }
    case "counter":
    case "bench":
      f.box(x, 0, z, w, h - 0.1, d, gunmetal, concrete)
      f.box(x, h - 0.13, z, w + 0.06, 0.13, d + 0.03, o.type === "bench" ? steel : walnut, wood)
      f.box(x, h - 0.25, z, w + 0.015, 0.065, d + 0.013, lamp, finish.neon)
      if (b.shop === "eatery") {
        for (let i = 0; i < 4; i++) {
          const u = x + (i % 2 ? 0.19 : -0.19),
            v = z + (0.5 - i / 3) * d * 0.73
          f.oval([u, h + 0.15, v], [0.24, 0.16, 0.24], ivory, 7)
          f.oval([u, h + 0.24, v], [0.21, 0.084, 0.21], i % 2 ? 0xd98c42 : 0x7ba346, 6)
        }
      } else {
        f.box(x, h, z, 0.52, 0.28, 0.36, steel, metal)
        f.panel(x, h + 0.07, z - 0.19, 0.43, 0.17, lamp, finish.screen)
      }
      break
    case "sofa":
      f.box(x, 0, z, w, 0.49, d, 0x573c55, concrete)
      f.box(x + (left ? -1 : 1) * w * 0.38, 0.39, z, w * 0.24, h - 0.39, d, 0x764967, plaster)
      for (const side of [-1, 1])
        f.box(x, 0.35, z + side * (d * 0.5 - 0.09), w, 0.34, 0.18, 0x924c5a, plaster)
      break
    case "bed":
      f.box(x, 0, z, w, h * 0.53, d, walnut, wood)
      f.box(x, h * 0.5, z, w, h * 0.5, d, ivory, plaster)
      f.box(x, h - 0.03, z - 0.36, w + 0.013, 0.086, d * 0.64, 0x317278, plaster)
      f.box(x, h, z + d * 0.34, w * 0.72, 0.14, 0.47, ivory, plaster)
      break
    case "cabinet": {
      const s = new Frame(g, left ? 1 : 3)
      const u = left ? z : -z,
        v = Math.abs(x)
      s.box(u, 0, v, d, h, w, 0x35244d, metal)
      s.panel(u, 1.03, v - w / 2 - 0.02, d - 0.17, 0.83, lamp, finish.screen)
      s.box(u, 0.87, v - w / 2 - 0.1, d, 0.11, 0.37, gunmetal, metal)
      for (let i = 0; i < 4; i++)
        s.oval(
          [u + (i - 1.5) * 0.18, 1, v - w / 2 - 0.19],
          [0.065, 0.043, 0.065],
          lights[(b.paint + i) % 10],
          5,
          light,
        )
      break
    }
    case "crate":
      f.box(x, 0, z, w, h, d, 0x9e623c, wood)
      for (const side of [-1, 1]) f.box(x + side * w * 0.31, 0, z, 0.15, h + 0.03, d + 0.06, steel, metal)
      break
    case "lift":
      f.box(x, 0, z, w, h, d, steel, finish.panel)
      for (const side of [-1, 1])
        f.panel(x + side * w * 0.22, 0.03, z - d / 2 - 0.014, w * 0.425, h - 0.39, 0x4e6572, glass)
      f.panel(x, h - 0.25, z - d / 2 - 0.015, w * 0.5, 0.11, lamp, light)
      break
    case "lathe":
      f.box(x, 0, z, w, h * 0.72, d, 0x375861, metal)
      f.g.tube(
        [x, h - 0.22, z - d * 0.3],
        [x, h - 0.22, z + d * 0.33],
        0.2,
        0.2,
        steel,
        9,
        finish.pipe,
        finish.pipe,
      )
      for (const side of [-1, 1]) f.box(x, 0.73, z + side * d * 0.36, w, h - 0.73, 0.32, 0xa4682d, metal)
      break
    case "server":
      f.box(x, 0, z, w, h, d, 0x1a2434, finish.vent)
      for (const side of [-1, 1])
        for (let j = 0; j < 5; j++)
          f.box(
            x + side * w * 0.5,
            0.42 + j * 0.56,
            z,
            0.04,
            0.079,
            d * 0.71,
            j % 2 ? lamp : 0x9fffb7,
            finish.neon,
          )
  }
}

export function lobbyGeometry(g: Geometry, b: Lot, close: boolean) {
  const branded = branchAt(b)
  const f = new Frame(g),
    w = b.width,
    d = b.depth
  for (const side of [-1, 1]) {
    f.box(side * (w - wall) * 0.5, 0, 0, wall, lobby, d, 0x74717b, finish.plaster)
    for (const face of [-1, 1]) {
      if (face === -1 && branded) continue
      if (face === 1 && !b.through) continue
      if (face === -1 && b.use !== "condo") {
        const fw = new Frame(g, 0, d / 2)
        const span = (w - door(b)) * 0.5
        const u = side * (w + door(b)) * 0.25
        const paint = wallColour(b)
        const kind = b.use === "office" || b.use === "tower" ? finish.stone : finish.stucco
        fw.box(u, 0, wall * 0.5, span, 0.711, wall, paint, kind)
        fw.box(u, 3.021, wall * 0.5, span, lobby - 3.021, wall, paint, kind)
        for (const s of [-1, 1])
          fw.box(u + s * (span - 0.315) * 0.5, 0.711, wall * 0.5, 0.315, 2.31, wall, paint, kind)
        fw.panel(u, 0.71, 0.14, span - 0.625, 2.318, 0x7393a0, finish.display)
        continue
      }
      f.box(
        side * (w + door(b)) * 0.25,
        0,
        face * (d - wall) * 0.5,
        (w - door(b)) * 0.5,
        lobby,
        wall,
        0x35384a,
        finish.panel,
      )
      f.box(
        side * (door(b) + 0.12) * 0.5,
        0,
        face * d * 0.5,
        0.13,
        lobby,
        0.144,
        lights[b.paint],
        finish.neon,
      )
    }
  }
  if (!b.through) f.box(0, 0, (d - wall) * 0.5, w, lobby, wall, 0x554956, finish.tiles)
  f.box(0, 0.018, 0, w - 0.34, 0.021, d - 0.24, 0x5e5666, finish.tiles)
  f.box(0, lobby - 0.18, 0, w - 0.2, 0.18, d - 0.31, 0x342f3c, concrete)
  f.box(0, lobby - 0.26, 0, w * 0.77, 0.085, 0.33, 0xffecbd, light)
  if (!close) return
  for (const side of [-1, 1]) {
    f.box(side * (w * 0.5 - 0.34), 0, 0, 0.11, 0.21, d - 0.59, gunmetal, metal)
    f.box(side * w * 0.32, lobby - 0.25, 0, 0.14, 0.063, d * 0.76, lights[(b.paint + 1) % 10], light)
    if (branded) continue
    const a = new Frame(g, side > 0 ? 3 : 1)
    const h = Math.min(1.9, d * 0.14)
    label(
      a,
      posters[(b.id + (side < 0 ? 0 : 2)) % posters.length][0],
      0,
      2.48,
      w * 0.5 - wall - 0.02,
      h * 2.16,
      h * 0.85,
    )
  }
  if (!branded) for (const o of furnish(b)) item(g, b, o)
}
