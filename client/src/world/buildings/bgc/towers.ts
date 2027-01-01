import { Frame, light, plaster, roofDeck, wood } from "../../../rendering/frame.js"
import { Geometry } from "../../../rendering/geometry.js"
import { stacks, type Tier } from "../../../../../shared/bgc/city.js"
import { catHouse, lightHouse, meridian, type BuildingBGC } from "../../../../../shared/bgc/blocks.js"
import { doorWidth, lobbyHeight } from "../../../../../shared/bgc/interiors.js"
import { condominium } from "../../../../../shared/bgc/condo.js"
import { grandPodium } from "./condo.js"
import { glazedShell, perimeter } from "./glazing.js"
import { displayRooms } from "./retail.js"
import { board, mural } from "../../props/signs/bgc.js"
import { fan, leaf, vine } from "../../vegetation/foliage.js"
import type { Detail } from "../../../rendering/lod.js"
import { displayGlass } from "../../../rendering/materials/fenestration.js"
import { ink, brass, marble, zinc, shopGlass, led, video } from "../../palettes/bgc.js"

const skins = [
  // Vision glass, spandrel, metal trim, rainscreen.
  [0x397198, 0x1d4560, 0xa1ced8, 0xe7e9e4],
  [0x327671, 0x275b5b, 0xb7c394, 0xe0e7ce],
  [0x6d6963, 0x443b38, 0xcd9958, 0xe5d4b8],
  [0x416178, 0x263449, 0xd3b98b, 0xdad5c9],
  [0x527d7f, 0x31565e, 0xa17349, 0xe7dfc8],
  [0x254772, 0x132842, 0x8aafce, 0xc3cdd6],
  [0x7390a5, 0x566370, 0xc4b19d, 0xf4eee7],
]

function tier(g: Geometry, b: BuildingBGC, t: Tier, detail: Detail, index: number) {
  const { w, d, start: y, end } = t,
    h = end - y
  const [glass, spandrel, trim, stone] = skins[b.paint]
  const f = new Frame(g)
  if (b === meridian && index === 1) {
    f.box(0, y, 0, w, h, d, marble, plaster)
    return
  }
  glazedShell(g, b, detail, w, d, y, h, glass, trim)
  f.box(0, end - 0.62, 0, w + 0.72, 0.65, d + 0.72, trim, plaster)
  if (h < 2) return
  if (b.form === "grove" || b.form === "steps" || b.form === "band" || b.form === "terrace") {
    const count = Math.floor(h / (b.form === "grove" ? 4.1 : 7.9))
    for (let i = 1; i <= count; i++) {
      const v = y + (i * h) / count
      f.box(0, v - 0.77, 0, w + 1.96, 0.77, d + 1.96, stone, plaster)
      if (detail) f.box(0, v - 0.87, 0, w + 2, 0.12, d + 2, spandrel, plaster)
      if (b.form === "grove" && i % 2 === 1 && detail)
        for (const side of [-1, 1]) {
          const z = side * (d / 2 + 0.55)
          const tufts = Math.ceil(w / (detail === 2 ? 2.55 : 4.8))
          for (let j = 0; j < tufts; j++) {
            const x = w * 0.95 * ((j + 0.5) / tufts - 0.5)
            const tint = (i + j) % 3 ? 0x519553 : 0x346443
            if (detail === 1) {
              // At skyline distance one long blade stands in for each spray.
              leaf(f, [x - 2.38, v, z], 0, 4.96, 0.51, 0.27, tint, 0)
            } else {
              fan(f, [x, v, z], [2.14, 0.94, 0.76], tint, v < 22 ? 1 : 0, 2.49 * j + i)
              if (v < 29 && j % 4 === 1)
                vine(f, [x, v, z + side * 0.4], [x + 0.37, v - 1.6, z + side * 0.64], 0.46, tint, 1)
            }
          }
        }
    }
  }
  const cascade = b.form === "sail"
  if (cascade) {
    for (const s of [-1, 1]) f.box(w * 0.43, y, d * 0.45 * s, 1.2, h + 1.2, 1.1, stone, plaster)
  }
  perimeter(g, w, d, (face, span, side) => {
    const sideGlass = b.form === "crown" || b.form === "prism"
    const fins = b.form === "loom" || b.form === "tower" || b.form === "grid" || b.form === "frame"
    // A coloured stroke replaces the four returns and back of each narrow
    // extrusion when the building is in the skyline. Keep the exact front
    // plane and never flatten the full-width setbacks or the roof profile.
    function trimBand(x: number, y: number, z: number, w: number, h: number, depth: number, tint: number) {
      if (detail) face.box(x, y, z, w, h, depth, tint, plaster)
      else face.panel(x, y, z - depth / 2, w, h, tint)
    }
    for (const s of [-1, 1]) {
      const u = s * (span / 2 - 0.58)
      trimBand(u, y, -0.14, 1.34, h, 0.75, sideGlass ? spandrel : trim)
      if (b.form === "frame" || b.form === "tower") {
        trimBand(u - s * span * 0.12, y, -0.48, 2.37, h, 1.3, b.form === "tower" ? brass : stone)
        if (detail) face.box(u - s * span * 0.12, y, -1.23, 0.61, h, 0.19, spandrel, plaster)
      }
    }
    if (b.form === "frame") {
      for (let k = 0; k < 4; k++) trimBand(0, y + ((h - 3) * k) / 3, -0.56, span, 2.8, 1.35, stone)
    } else if (b.form === "tower") {
      for (let k = 1; k < 5; k++) {
        const v = y + (h * k) / 5
        trimBand(0, v, -0.31, span, 0.98, 0.86, ink)
        face.box(0, v + 0.76, -0.84, span, 0.24, 0.23, 0xfaca87, light)
      }
      if (side !== 0) board(face, "Meridian One", 0, end - 18, -1.42, 25, 8)
    } else if (b.form === "spire" || b.form === "crown") {
      face.box(0, end - 4, -0.59, span + 1.34, 4.8, 1.4, spandrel, plaster)
      face.box(0, end - 3, -1.33, span + 1.5, 0.42, 0.2, 0xffcf7e, light)
    } else if (cascade && side % 2 === 0) {
      face.box(-span / 2 + 3, y, -0.2, 4.4, h, 0.7, stone)
    }
    if (detail > 0 && (sideGlass || fins || b.form === "sail")) {
      const count = Math.max(2, Math.floor(span / (b.form === "loom" ? 3.4 : b === meridian ? 4.7 : 7.4)))
      for (let i = 1; i < count; i++) {
        const u = span * (i / count - 0.5)
        if (b === meridian && side === 0 && Math.abs(u - 17) < 4.6) continue
        const panel = (i + side) % 3 === 0
        face.box(u, y, -0.21, b.form === "loom" ? 0.69 : 0.32, h, 0.58, panel ? trim : spandrel, plaster)
      }
      if (b.form === "grid")
        for (let s = 1; s < h / 12; s++) face.box(0, y + s * 12, -0.31, span, 1, 0.6, stone, plaster)
    }
  })
}

function roof(g: Geometry, b: BuildingBGC, detail: Detail) {
  if (b === meridian) return
  const f = new Frame(g),
    [glass, dark, trim, stone] = skins[b.paint]
  const top = stacks.get(b)!.at(-1)
  const x = top?.x ?? 0,
    z = top?.z ?? 0,
    w = top?.w ?? b.width,
    d = top?.d ?? b.depth,
    y = b.height
  f.box(x, y, z, w, 0.16, d, dark, roofDeck)
  if (b.form === "spire" || b.form === "crown") {
    const crown = new Geometry()
    glazedShell(crown, b, detail, w * 0.62, d * 0.6, y, 7.8, glass, trim)
    g.append(crown, x, 0, z)
    f.box(x, y + 7.8, z, w * 0.67, 0.8, d * 0.63, trim, plaster)
    for (const s of [-1, 1]) {
      f.box(x + s * w * 0.27, y, z, 1.15, 17, d * 0.42, stone)
      g.tube([x + s * w * 0.27, y + 17, z], [x + s * w * 0.27, y + 28, z], 0.33, 0.13, ink)
      f.oval([x + s * w * 0.27, y + 28, z], [0.38, 0.52, 0.38], 0xff7256, 6, light)
    }
  } else {
    f.box(x, y, z, w * 0.43, 3.4, d * 0.46, stone, roofDeck)
    // Distant roofs keep the three zinc vents as painted tops. Their
    // housings appear at street detail without changing the roof pattern.
    for (let i = -1; i <= 1; i++) {
      const u = x + i * w * 0.122, a = w * 0.051, b = d * 0.155
      if (detail) f.box(u, y + 3.4, z, a * 2, 1.1, b * 2, zinc, roofDeck)
      else {
        const h = y + 3.75
        f.face(
          [[u - a, h, z - b], [u + a, h, z - b], [u + a, h, z + b], [u - a, h, z + b]],
          [0, 1, 0], zinc, roofDeck,
        )
      }
    }
  }
}

function screen(f: Frame, x: number, span: number, cat: boolean) {
  const chrome = cat ? 0xd4acc1 : 0x9fa7f1
  const l = x - span / 2,
    r = x + span / 2
  f.box(x, 9, -1.16, span + 0.8, 16.7, 2.35, ink, plaster)
  f.panel(x, 9.45, -2.36, span, 15.7, cat ? 0x6b374b : 0x3d2f7d, cat ? led : video)
  for (const u of [l, r]) f.box(u, 9, -2.5, 0.42, 16.5, 0.45, chrome, plaster)
  for (const h of [9, 25.13]) {
    f.box(x, h, -2.63, span + 0.53, 0.52, 0.68, chrome, plaster)
    f.box(x, h + 0.17, -3.05, span + 0.5, 0.135, 0.22, 0xffebe1, light)
  }
  if (cat) {
    for (let k = 0; k < 3; k++) {
      const inset = (k + 1) * 0.52
      f.panel(
        x,
        10.2 + inset,
        -2.39 - 0.02 * k,
        span - inset * 2,
        14.1 - 2 * inset,
        [0x8d576a, 0xa96360, 0x834354][k],
        led,
      )
    }
  } else {
    f.box(x, 13.6, -2.52, 13.5, 4.45, 0.4, ink, plaster)
    board(f, "BGC", x, 13.7, -2.75, 13.3, 4.28)
  }
}

function storefront(g: Geometry, b: BuildingBGC, detail: Detail) {
  const [glass, dark, trim, stone] = skins[b.paint]
  const w = b.width,
    d = b.depth,
    h = b.podium
  const inHall = !!b.open
  const bottom = inHall ? lobbyHeight : 6.68
  const main = new Frame(g)
  if (b === condominium) {
    grandPodium(g, detail)
  } else if (!detail || (!inHall && detail === 1)) {
    glazedShell(g, b, detail, w, d, -0.27, h + 0.27, glass, trim, true)
  } else {
    // Open storefront bays doubled as windows to the showroom, with solid
    // knee walls and a transom. The shared wall plan leaves one wide entrance.
    if (b === meridian) {
      // Cut a 7.8 m slot through the front of the podium for the elevator.
      for (const [x, z, width, depth] of [[0, 4, w, d - 8], [-12.5, -27, 51, 8], [29.5, -27, 17, 8]]) {
        const wing = new Geometry()
        glazedShell(wing, b, detail, width, depth, bottom, h - bottom, glass, trim, true)
        g.append(wing, x, 0, z)
      }
    } else glazedShell(g, b, detail, w, d, bottom, h - bottom, glass, trim, true)
    main.box(0, -0.36, 0, w, 0.4, d, b.open === "garden" ? 0xb9b79a : 0xd7cbb5, plaster)
    main.box(0, bottom - 0.12, 0, w, 0.12, d, 0xeee5d7)
  }
  perimeter(g, w, d, (f, span, side) => {
    const front = side === 0,
      access = (inHall || b === condominium) && front
    const cat = b === catHouse,
      lightMall = b === lightHouse
    const ledSide = (cat && side === 1) || (lightMall && side === 3)
    const bigScreen = (cat || lightMall) && (front || ledSide)
    const fascia = side === 0 || side === 2
    if (detail) {
      if (!inHall && detail === 2) displayRooms(f, b, span, side)
      if (inHall) {
        if (front) {
          for (const s of [-1, 1]) {
            const u = (s * (span + doorWidth)) / 4
            f.box(u, -0.1, 0, (span - doorWidth) / 2, 0.86, 0.6, dark, plaster)
            f.box(u, 6.2, 0, (span - doorWidth) / 2, 1.72, 0.6, trim, plaster)
            f.panel(u, 0.76, -0.06, (span - doorWidth) / 2, 5.44, glass, displayGlass)
          }
        } else {
          f.box(0, 6.2, 0, span, lobbyHeight - 6.2, 0.48, dark, plaster)
          f.panel(0, 0.61, -0.06, span, 5.59, glass, displayGlass)
        }
      }
      const count = Math.round(span / 4.5)
      for (let i = 0; i <= count; i++) {
        const u = span * (i / count - 0.5)
        if (access && Math.abs(u) < doorWidth / 2) continue
        f.box(
          u,
          0,
          -0.28,
          i % 3 === 0 ? 0.57 : 0.2,
          7.8,
          i % 3 === 0 ? 0.72 : 0.31,
          i % 3 === 0 ? stone : ink,
          plaster,
        )
      }
      if (!access) f.box(0, 0.03, -0.2, span, inHall ? 0.61 : 0.19, 0.41, dark, plaster)
      f.box(0, 5.6, -0.37, span, 0.21, 0.48, ink, plaster)
      f.box(0, 6.74, -1.5, span + 0.65, 0.26, 3.41, dark, plaster)
      f.box(0, 6.59, -3.17, span + 0.65, 0.17, 0.17, 0xffdda0, light)
      f.box(0, 6.98, -0.46, span + 0.2, 1.07, 1, stone, plaster)
      for (const sideSign of [-1, 1]) {
        const u = sideSign * (span / 2 - 9.5)
        if (detail === 2 && side === 0) {
          f.box(u, 0.02, -1.74, 6, 0.58, 1.25, dark, plaster)
          for (let j = -2; j <= 2; j++)
            fan(f, [u + j * 1.05, 0.59, -1.75], [0.89, 0.79, 0.71], j % 2 ? 0x568557 : 0x426c42, 2, j)
        }
      }
    }
    if (bigScreen) {
      const right = cat ? 1 : -1
      const sw = front ? span * 0.69 : span * 0.7
      screen(f, (span - sw) * 0.5 * right * (front ? 1 : -1), sw, cat)
      if (ledSide && detail) mural(f, 0, 0.65, -0.71, span - 1.4, 5.88)
      f.box(0, h - 2, -0.18, span, 2, 0.5, stone, plaster)
    } else {
      const amount = Math.max(2, Math.floor(span / 9))
      if (detail)
        for (let i = 0; i <= amount; i++) {
          const u = span * (i / amount - 0.5)
          f.box(u, lobbyHeight, -0.65, 0.78, h - lobbyHeight, 1.4, stone, plaster)
        }
      if (inHall && h > 13) {
        f.box(0, 8, -0.34, span, 0.85, 1.12, stone, plaster)
        f.box(0, h - 1.55, -0.72, span + 1.35, 1.5, 1.7, stone, plaster)
      }
    }
    if (fascia && (detail || b.open)) {
      const titleWidth = inHall ? Math.min(span * 0.42, 22) : Math.min(span * 0.45, 18)
      f.box(0, 4.56, -1.16, titleWidth + 0.32, 3.29, 0.46, dark, plaster)
      board(f, b.name, 0, 4.68, -1.415, titleWidth, 3)
      if (access && detail) {
        for (const s of [-1, 1]) {
          f.box(s * 5.15, 0, -0.3, 0.43, 6.52, 0.75, brass, plaster)
          f.box(s * 5.5, 0, -1.63, 1.53, 1.95, 0.4, ink)
          board(f, "Open", s * 5.5, 0.74, -1.86, 1.54, 1)
        }
        f.box(0, 4.3, -0.8, 10.5, 0.22, 2, trim)
      }
    }
    if (!b.open && detail && !access) {
      f.box(0, 0.05, -0.27, 4.48, 4.43, 0.59, ink, plaster)
      for (const s of [-1, 1]) {
        f.panel(s * 1.05, 0.1, -0.6, 1.94, 4.05, 0x294350, shopGlass)
        f.box(s * 0.24, 1.3, -0.65, 0.1, 1.4, 0.18, trim, wood)
      }
    }
    f.box(0, h - 0.53, -0.36, span + 0.8, 0.62, 0.82, stone, plaster)
  })
}
export function towerGeometry(g: Geometry, b: BuildingBGC, detail: Detail) {
  const tiers = stacks.get(b)!
  storefront(g, b, detail)
  for (const [i, t] of tiers.entries()) {
    const shell = new Geometry()
    tier(shell, b, t, detail, i)
    g.append(shell, t.x, 0, t.z)
  }
  if (b === meridian) {
    const f = new Frame(g)
    for (const s of [-1, 1]) {
      f.box(17 + s * 3.92, 0, -26.5, 0.39, b.height + 5.4, 6.6, ink, plaster)
      f.box(17 + s * 3.77, 0, -29.87, 0.24, b.height + 5.4, 0.36, 0xffcd83, light)
      f.box(17 + s * 3.24, 0, -29.89, 0.12, b.height + 5.4, 0.22, 0xb5e6f6, light)
    }
    f.box(17, lobbyHeight, -23.58, 7.8, b.height - lobbyHeight, 0.33, ink, plaster)
    f.box(17, b.height + 4.7, -26.5, 8.22, 0.63, 6.65, marble, plaster)
    // Graded ribbons make the moving glass cabin visible from across the district.
    for (let i = 2; i < 80; i += 2) f.box(17, i * 3.9, -29.79, 7.84, 0.125, 0.18, zinc)
  } else roof(g, b, detail)
}
