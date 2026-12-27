import type { Property } from "../../../../../shared/baguio/city.js"
import { furnished } from "../../../../../shared/baguio/shops.js"
import { Frame, glass, light, masonry, metal, planks, woven } from "../../../rendering/frame.js"
import { at, beam, bouquet, brass, cream, iron, multiPane, signboard } from "../../props/fixtures.js"
import { mug, painting, pottery, stock } from "../../props/merchandise.js"
import { exhibit } from "./exhibits.js"

function dining(f: Frame, x: number, z: number, c: number) {
  f.box(x, 0.95, z, 2.47, 0.12, 1.45, c, planks)
  for (const side of [-1, 1])
    for (const k of [-1, 1]) {
      const u = x + side * 0.91
      f.box(u, 0.02, z + 0.56 * k, 0.09, 0.93, 0.09, beam)
      f.box(u, 0.03, z + 1.2 * k, 0.6, 0.48, 0.61, beam)
      f.box(u, 0.5, z + 1.2 * k, 0.76, 0.15, 0.69, 0xa84138)
      f.box(u, 0.62, z + 1.53 * k, 0.7, 0.65, 0.09, beam)
      mug(f, u, 1.07, z + 0.38 * k, k > 0 ? cream : 0x478882)
    }
  pottery(f, x, 1.07, z, 0.25, 0x24706d)
}

const menus: Record<string, string> = {
  Alpenglow: "Barako",
  "Ube House": "Pan de ube",
  "Calle de Té": "Tisanes",
  "Grandstand Grill": "Inihaw",
  "Café Rizal": "Almusal",
  "First Light": "All day",
  "Lime Tree": "Iced tea",
  Kahel: "Pan de sal",
  "Harvest Moon": "Kakanin",
}

export function interior(f: Frame, b: Property) {
  const w = b.width,
    d = b.depth
  const fittings = furnished(b)
  const floor =
    b.trade === "diner" ? 0xc7b998 : b.trade === "gallery" || b.trade === "library" ? 0x90593d : 0xb9875e
  f.box(0, -0.045, 0, w, 0.09, d, floor, planks)
  f.box(0, 0.048, -0.07 * d, 4.29, 0.022, 0.67 * d, b.trim, woven)
  for (const side of [-1, 1]) f.box(2.04 * side, 0.072, -0.07 * d, 0.08, 0.01, 0.66 * d, brass)
  f.box(0, 0.049, d / 2 - 0.28, w, 4.72, 0.51, 0xd7c7a7, masonry)
  for (const side of [-1, 1]) {
    f.box(side * (w / 2 - 0.26), 0, 0, 0.52, 4.75, d, b.paint)
    f.box(side * w * 0.29, 4.5, 0, 0.38, 0.31, d, beam)
    const wall = new Frame(f.g, side, -w / 2 + 0.54)
    const n = Math.max(3, Math.floor(d / 5))
    const shelf = fittings.some((o) => o.type === "shelf" && Math.sign(o.x) === -side)
    wall.box(0, 3.71, -0.08, d - 0.85, 0.17, 0.19, b.trim)
    if (!shelf)
      for (let i = 0; i < n; i++) {
        const x = ((i - (n - 1) * 0.5) * (d - 2)) / n
        if (i % 2 === 0) multiPane(wall, x, 1, -0.06, (d / n) * 0.63, 2.52, b.trim, true)
        else painting(wall, x, 1.32, -0.038, 2.8, 1.84, i + side)
      }
    wall.box(0, 0.094, -0.08, d - 0.86, 0.84, 0.17, b.trim, planks)
  }
  for (const o of fittings) {
    const { x, z, w: width, d: depth, h } = o
    if (o.type === "table") {
      dining(f, x, z, beam)
      continue
    }
    if (exhibit(f, b, o)) continue
    if (o.type === "shelf") {
      const side = x > 0 ? -1 : 1
      at(f.g, x, 0, z, (side * Math.PI) / 2, (s) => {
        s.box(0, 0, 0.76, depth, h, 0.16, 0x56382a)
        for (let j = 0; j < 4; j++) s.box(0, 0.2 + j, 0, depth, 0.105, 1.7, 0x8a5337)
        const n = Math.floor(depth / 2.24)
        for (let k = 0; k < n; k++) {
          const u = ((k + 0.5 - n / 2) * depth) / n
          s.box(u - depth / n / 2, 0.1, 0, 0.12, 3.25, 1.62, beam)
          for (let row = 0; row < 3; row++) {
            if (["music", "photo", "artist", "gallery", "studio", "flower"].includes(b.trade)) {
              if (!row) painting(s, u, 0.3, -0.77, depth / n - 0.16, 2.55, k)
            } else if (b.trade === "produce" || b.trade === "grocery") {
              const color = pigment(k + row)
              s.box(u, 0.31 + row, 0, 1.91, 0.32, 1.13, 0xad7344, planks)
              for (const i of [-1, 0, 1])
                s.oval([u + i * 0.56, 0.69 + row, -0.19], [0.31, 0.235, 0.5], color, 5)
            } else stock(s, b, u, row + 0.32, -0.27, k + row)
          }
        }
      })
      continue
    }
    f.box(x, 0.015, z, width, h - 0.09, depth, o.type === "display" ? cream : b.trim, planks)
    f.box(x, h - 0.1, z, width + 0.09, 0.14, depth + 0.13, 0xc99666)
    if (o.type === "counter") {
      f.box(x + width * 0.28, h, z, 0.84, 0.65, 0.74, slateBox, metal)
      f.panel(x + width * 0.28, h + 0.21, z - 0.38, 0.62, 0.38, 0x86c2b4, glass)
      signboard(f, b.name, 0, 2.16, d / 2 - 0.65, Math.min(9, w * 0.4), 2, b.trim)
      const menu = menus[b.name]
      if (menu)
        signboard(
          f,
          menu,
          x > 0 ? w * 0.34 : -w * 0.34,
          1.97,
          d / 2 - 0.66,
          Math.min(w * 0.23, 6),
          1.73,
          beam,
        )
    }
    const n = Math.max(1, Math.floor(width / 2.18))
    for (let j = 0; j < n; j++) {
      const u = ((j - (n - 1) / 2) * width) / n
      if (o.type === "counter" && Math.abs(u - width * 0.28) < 1.4) continue
      stock(f, b, x + u, h + 0.045, z, j + (x > 0 ? 3 : 1))
    }
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const x = side * w * 0.168,
        z = d * (i - 1) * 0.31
      f.beam([x, 3.82, z], [x, 4.75, z], 0.037, iron)
      f.g.tube([x, 3.48, z], [x, 3.88, z], 0.56, 0.15, brass, 10)
      f.oval([x, 3.48, z], [0.32, 0.23, 0.32], 0xffdf94, 7, light)
    }
  for (const side of [-1, 1]) {
    bouquet(f, side * 4, 0.05, -d / 2 + 1.48, 0xe77a6f)
    if (b.trade === "gallery" || b.trade === "artist" || b.trade === "photo")
      painting(f, side * w * 0.34, 1.1, d / 2 - 0.64, Math.min(w * 0.2, 5), 2.96, side + 2)
  }
}
const slateBox = 0x36343c
const pigment = (i: number) => [0x79a140, 0xe68732, 0xc63a41, 0xe9c538][i % 4]
