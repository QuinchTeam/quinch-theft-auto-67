import type { Property } from "../../../../../shared/baguio/city.js"
import { Frame, light, planks, wood, woven } from "../../../rendering/frame.js"
import type { Detail } from "../../../rendering/lod.js"
import { displayGlass, glazingCoordinates, patterns } from "../../../rendering/materials/fenestration.js"
import { beam, brass, cream, iron } from "../../props/fixtures.js"
import { mug, painting, stock } from "../../props/merchandise.js"

type Opening = { l: number; r: number; low: number; high: number }
type View = "home" | "shop" | "open" | "upper"

// Crop one of the Manila room projections to its glass. Window dimensions
// and sash locations stay fixed as the furnished near model comes into view.
export function roomPane(
  f: Frame,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  seed: number,
  tint: number,
  home = true,
) {
  const skin = home ? patterns.home : patterns.crystal
  const first = f.g.colors.length
  f.panel(x, y, z, w, h, tint, skin.kind)
  glazingCoordinates(
    f,
    first,
    tint,
    (seed % 29) + (1 - skin.width) / 2,
    Math.floor(y / 3) + skin.centre - skin.height / 2,
    skin.width,
    skin.height,
  )
}

function livingRoom(f: Frame, x: number, y: number, w: number, h: number, seed: number) {
  const tint = [0x886046, 0x42605e, 0x805446, 0x526170][seed % 4]
  const left = seed % 2 ? 1 : -1
  const back = 1.09
  f.panel(x, y, back, w, h, tint, woven)
  f.panel(x, y + h * 0.87, back - 0.015, w, 0.055, 0xf7bc71, light)
  f.box(x - left * w * 0.16, y + 0.12, 0.69, w * 0.53, h * 0.21, 0.49, 0x955340, planks)
  if (seed % 3) {
    const colors = [0x98b8a1, 0xd09a4c, 0x76434d, 0xd8bd92]
    f.box(x - left * w * 0.16, y + h * 0.21, 0.87, w * 0.53, h * 0.24, 0.17, colors[seed % 4])
    f.box(x - left * w * 0.29, y + h * 0.21, 0.69, w * 0.13, h * 0.19, 0.18, cream, woven)
    painting(f, x - left * w * 0.13, y + h * 0.52, 1.02, w * 0.36, h * 0.27, seed % 5)
  } else {
    for (let k = 0; k < 5; k++) {
      const u = x - left * w * (0.32 - k * 0.065)
      f.box(
        u,
        y + h * 0.21 + 0.12,
        0.67,
        w * 0.052,
        h * (0.15 + 0.035 * (k % 3)),
        0.22,
        [0x9b3835, 0x367782, 0xc08d41][k % 3],
      )
    }
  }
  const lamp = x + left * w * 0.28
  f.box(lamp, y, 0.62, 0.052, h * 0.6, 0.052, brass)
  f.box(lamp, y + h * 0.48, 0.62, Math.min(0.42, w * 0.2), h * 0.18, 0.32, 0xffce82, light)
  for (const s of [-1, 1])
    f.box(x + s * w * 0.437, y + 0.02, 0.28, w * 0.126, h - 0.04, 0.083, s === left ? cream : 0xce9b68, woven)
}

function shop(f: Frame, b: Property, x: number, y: number, w: number, h: number, seed: number) {
  const n = Math.max(1, Math.min(6, Math.floor(w / 2.48)))
  const dining = ["coffee", "diner", "bakery", "noodles", "tea"].includes(b.trade)
  f.panel(x, y, 2.47, w, h, dining ? 0x80482e : 0x435058, planks)
  f.panel(x, y + h - 0.49, 2.45, w, 0.081, 0xf4b861, light)
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * w
    const span = w / n
    f.box(u, y + h - 0.62, 1.23, 0.036, 0.62, 0.036, iron)
    f.box(u, y + h - 0.73, 1.23, 0.44, 0.18, 0.44, 0xffd390, light)
    if (dining) {
      f.box(u, y + 0.53, 1.08, span * 0.51, 0.084, 0.91, 0xe2ae72, planks)
      f.box(u, y, 1.08, 0.13, 0.53, 0.13, beam)
      for (const s of [-1, 1]) {
        const v = u + s * span * 0.31
        f.box(v, y, 1.25, 0.42, 0.26, 0.49, b.trim)
        f.box(v, y + 0.26, 1.49, 0.42, 0.55, 0.067, 0xaf5935)
        mug(f, u + s * 0.34, y + 0.62, 0.88, s < 0 ? cream : b.paint)
      }
      painting(f, u, y + 1.06, 2.36, span * 0.68, 0.88, i + 1)
    } else if (["hotel", "inn", "cinema", "gallery", "artist", "photo"].includes(b.trade)) {
      painting(f, u, y + 0.31, 1.91, Math.min(2.34, span * 0.8), 1.86, (i + seed) % 5)
      f.box(u, y, 1.32, span * 0.65, 0.24, 0.54, b.trim)
    } else {
      f.box(u, y, 1.48, span - 0.17, 0.46, 1.38, beam, wood)
      f.box(u, y + 0.46, 1.48, span - 0.08, 0.09, 1.43, 0xd5a36d)
      stock(f, b, u, y + 0.55, 1.14, i + (seed % 4))
    }
  }
}

// A wall is assembled around its actual openings. No backing box can cover
// the display, or the view from a cafe through its front and side windows.
export class WindowWall {
  private holes: Opening[] = []
  constructor(
    readonly f: Frame,
    readonly detail: Detail,
    private readonly seed: number,
    private readonly property?: Property,
  ) {}

  opening(x: number, y: number, w: number, h: number) {
    this.holes.push({ l: x - w / 2, r: x + w / 2, low: y, high: y + h })
  }

  pane(x: number, y: number, w: number, h: number, trim: number, view: View, front = -0.055) {
    const { f, detail, property: b } = this
    const seed = this.seed + this.holes.length * 7
    const real = detail === 2 && view !== "upper"
    this.opening(x, y, w, h)
    const depth = !real ? front + 0.28 : view === "open" ? 0.52 : view === "home" ? 1.09 : 2.47
    const l = x - w / 2,
      r = x + w / 2
    for (const s of [-1, 1]) {
      const u = s > 0 ? r : l,
        v = y + (s > 0 ? h : 0)
      f.face(
        [
          [u, y, front],
          [u, y, depth],
          [u, y + h, depth],
          [u, y + h, front],
        ],
        [-s, 0, 0],
        trim,
        wood,
      )
      f.face(
        [
          [l, v, front],
          [r, v, front],
          [r, v, depth],
          [l, v, depth],
        ],
        [0, -s, 0],
        s > 0 ? 0x715040 : 0xba9568,
        planks,
      )
      f.panel(u, y, front - 0.012, 0.093, h, trim)
    }
    if (real) {
      if (view === "home") livingRoom(f, x, y, w, h, seed)
      if (view === "shop" && b) shop(f, b, x, y, w, h, seed)
      f.panel(x, y, front + 0.116, w, h, 0x90c1c7, displayGlass)
    } else roomPane(f, x, y, depth, w, h, seed, trim, !b || b.trade === "home" || view === "home")
    const mullions = Math.max(2, Math.round(w / (view === "shop" ? 2.17 : 1.58)))
    for (let j = 1; j < mullions; j++) f.panel(l + (j * w) / mullions, y, front - 0.02, 0.056, h, trim)
    f.panel(x, y + h * 0.74, front - 0.02, w, 0.054, trim)
    if (detail === 2) {
      f.box(x, y - 0.089, front - 0.027, w + 0.21, 0.11, 0.25, trim)
      f.box(x, y + h - 0.02, front, w + 0.16, 0.094, 0.17, trim)
    }
  }

  finish(width: number, low: number, high: number, paint: number, finish: number) {
    const levels = [...new Set([low, high, ...this.holes.flatMap((h) => [h.low, h.high])])].sort(
      (a, b) => a - b,
    )
    this.holes.sort((a, b) => a.l - b.l)
    for (let i = 1; i < levels.length; i++) {
      const y = levels[i - 1],
        top = levels[i]
      if (y < low || top > high || top - y < 0.001) continue
      let x = -width / 2
      const fill = (end: number) => {
        if (x >= end) return
        this.f.panel((x + end) / 2, y, 0, end - x, top - y, paint, finish)
      }
      for (const hole of this.holes) {
        if (hole.high <= y || hole.low >= top) continue
        fill(hole.l)
        x = Math.max(x, hole.r)
      }
      fill(width / 2)
    }
  }
}
