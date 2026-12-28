import type { Shop, Trade } from "../../../../shared/moa/retail.js"
import { dining, shopCeiling, shops } from "../../../../shared/moa/retail.js"
import { ends } from "../../../../shared/moa/galleries.js"
import { levelY } from "../../../../shared/moa/site.js"
import { Frame, light, metal, plaster, wood, planks } from "../../rendering/frame.js"
import { Geometry } from "../../rendering/geometry.js"
import {
  bright,
  gold,
  ink,
  porcelain,
  terrazzo,
  planter,
  rod,
  sign,
  type Detail,
  type Exhibit,
  type PlateStyle,
} from "./kit.js"
import { flat } from "./boulevard.js"
import { stock } from "./merchandise.js"
import { promenadeArt } from "./murals.js"

type Palette = [sign: number, letters: number, accent: number, style: PlateStyle]
const styles: Record<Trade, Palette> = {
  dining: [0x512c26, 0xffedc2, 0xc57843, "serif"],
  kitchen: [0xaa2422, 0xfffaea, 0xf89c28, "sans"],
  tea: [0x0a493c, 0xffedbd, 0xca945f, "serif"],
  books: [0xb82826, bright, 0xb77e47, "sans"],
  style: [0x191b25, bright, 0xdcc8af, "serif"],
  jewel: [0x333d54, 0xffedb4, 0xd1af68, "serif"],
  sports: [0x12151b, 0xfbfdeb, 0x465171, "sport"],
  design: [0xf5efdf, 0x533332, 0xbc8557, "sans"],
  games: [0x251557, 0x4cf1f0, 0xf63785, "arcade"],
  toy: [0x1679b3, 0xffed32, 0x3fbfd0, "sport"],
  tech: [0x174798, bright, 0xa7dff0, "sans"],
}
const brand: Record<string, Palette> = {
  "H&M": [bright, 0xd83537, 0xe6d3c8, "sans"],
  UNIQLO: [0xd72428, bright, 0xf9f3ec, "sans"],
  "BENCH/": [0xe23130, bright, 0x637173, "sans"],
  Jollibee: [0xd52823, bright, 0xfdbb26, "sans"],
  "Toy Kingdom": [0x233b9e, 0xffea2d, 0xd64473, "sport"],
  adidas: [0x262e37, bright, 0x3656c4, "sans"],
  MUJI: [0x72252e, 0xffefe3, 0xdbb48a, "sans"],
  ZARA: [bright, 0x22232c, 0x9c8371, "serif"],
  "Fully Booked": [0x241f1a, 0xffcb58, 0x8d5d3f, "sans"],
  "The Travel Club": [0x153855, bright, 0x859ea1, "sans"],
  TIMEZONE: [0xec3130, 0xffea44, 0x064698, "arcade"],
  Starbucks: [0x083929, bright, 0xaa784b, "serif"],
  "Dunkin’": [bright, 0xdf4a62, 0xf07a14, "sans"],
  "Mang Inasal": [0x12813a, 0xffdc32, 0xe58238, "sans"],
  BreadTalk: [0x32271d, 0xfb9440, 0xf9bc67, "sans"],
}

function display(part: Geometry, k: Shop, detail: Detail) {
  const { w, d, name, floor, id, trade, door } = k
  const [tone, color, accent, style] = brand[name] ?? styles[trade]
  const front = -d / 2
  const f = new Frame(part)
  const b = floor === 0 ? 5.9 : 7.54,
    h = floor === 0 ? 1.26 : 2.37
  const cafe = dining(trade)
  const formal = style === "serif",
    warm = cafe || trade === "books" || trade === "design"
  const tileColor = warm ? 0xc49164 : [0xe6dad3, 0x78878a, 0xdfd7c9, 0xd4bfb5][id % 4]
  flat(
    f,
    0,
    0.023,
    0,
    w - 0.12,
    d - 0.12,
    tileColor,
    warm ? planks : trade === "sports" ? terrazzo : porcelain,
  )
  const bg = techTint(trade, tone, accent)
  // Vary the return, fascia and transom on each tenancy. The glazing is a
  // separate pass so racks behind the window are visible from the mall.
  f.box(0, 4.49, front - 0.12, w, 0.19 + h, 0.67, tone, warm ? wood : plaster)
  sign(part, name, 0, 4.65, front - 0.505, Math.min(w - 0.6, 13.95), h - 0.11, 0, tone, color, style)
  f.box(0, 4.41, front - 0.14, w, 0.116, 0.82, accent, metal)
  f.box(0, 4.364, front - 0.318, w, 0.057, 0.12, warm ? 0xffdb94 : bright, light)
  f.box(0, b - 0.29, front - 0.32, w, 0.25, 0.23, formal ? 0xd3bc8b : accent, metal)
  if (b > 6.8) f.box(0, 7.08, front - 0.271, w, 0.34, 0.35, bg, plaster)
  for (const s of ends) {
    const x = s * (w + door) * 0.25
    const edge = (w - door) * 0.5
    f.box(x, 0.04, front - 0.035, edge, 0.26, 0.25, bg, plaster)
    f.box(s * (w * 0.5 - 0.17), 0.03, front, 0.4, b, 0.72, bg, warm ? wood : metal)
    f.box(s * door * 0.5, 0.03, front, 0.18, 4.46, 0.54, formal ? gold : ink, metal)
    if (detail === 2) {
      f.box(s * door * 0.5, 1.05, front - 0.41, 0.095, 0.82, 0.12, bright, metal)
      f.box(s * (w * 0.5 - 0.21), 0.33, front - 0.394, 0.05, b - 0.83, 0.05, 0xffdf99, light)
      if (k.id % 3 === 0) planter(part, s * (door * 0.5 + 0.94), 0, front - 0.84, 0.48, detail)
    }
    if (warm && k.id % 2 === 1) {
      for (let j = 0; j < 4; j++) {
        f.box(s * (w / 2 - 0.4 - 0.175 * j), 0.3, front - 0.19, 0.08, 4.08, 0.23, accent, wood)
      }
    }
  }
  if (id % 3 === 0 || cafe) {
    f.box(0, 4.2, front - 0.67, w - 0.29, 0.19, 1.56, warm ? accent : bg, warm ? wood : metal)
    f.box(0, 4.16, front - 1.4, w - 0.37, 0.085, 0.09, bright, light)
  }
  const ceiling = shopCeiling(floor)
  f.box(0, ceiling, 0, w - 0.24, 0.18, d - 0.2, warm ? 0x553b30 : formal ? 0xcec6b6 : 0x313442, plaster)
  f.box(0, 0.039, d * 0.5 - 0.175, w - 0.28, ceiling, 0.14, bg, trade === "design" ? wood : plaster)
  for (const s of ends) {
    f.box(s * w * 0.29, ceiling - 0.095, 0, 0.16, 0.1, d - 0.79, warm ? 0xffd98c : 0xe9fbff, light)
    f.box(
      s * (w / 2 - 0.22),
      ceiling - 0.55,
      0,
      0.38,
      0.54,
      d - 0.26,
      warm ? accent : ink,
      warm ? wood : metal,
    )
    f.box(s * (w / 2 - 0.33), ceiling - 0.56, 0, 0.17, 0.06, d - 0.35, 0xffe5bb, light)
    if (detail === 2) {
      f.box(
        s * (w / 2 - 0.155),
        0.13,
        0,
        0.16,
        ceiling - 0.2,
        d - 0.19,
        formal ? 0x8b7663 : bg,
        warm ? wood : plaster,
      )
      for (let i = -2; i <= 2; i++) {
        const z = d * i * 0.154
        rod(part, [s * w * 0.24, ceiling, z], [s * w * 0.24, ceiling - 0.42, z], 0.086, ink)
        f.box(s * w * 0.24, ceiling - 0.53, z, 0.32, 0.13, 0.32, 0xffebc3, light)
      }
    }
  }
  stock(part, k, detail, accent)
  promenadeArt(part, k, detail)
}
function techTint(t: Trade, tone: number, accent: number) {
  return t === "style" || t === "dining" || t === "tech" || t === "jewel" ? tone : accent
}

export const storeExhibits: Exhibit[] = shops.map((k) => ({
  name: k.name,
  u: k.u,
  v: k.v,
  y: levelY(k.floor) + 2.7,
  radius: Math.hypot(k.w, k.d + 3) / 2,
  zone: "inside",
  draw(g, detail) {
    const local = new Geometry()
    display(local, k, detail)
    g.append(local, k.u, levelY(k.floor), k.v, k.angle)
  },
}))
