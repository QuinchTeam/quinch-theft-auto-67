import {
  departments,
  seats,
  type Department,
  type Display,
  type Hall,
} from "../../../../shared/moa/anchors.js"
import { levelY } from "../../../../shared/moa/site.js"
import { Frame, fabric, glass, light, metal, planks, plaster, wood } from "../../rendering/frame.js"
import { Geometry, type XYZ } from "../../rendering/geometry.js"
import {
  aqua,
  bright,
  gold,
  glowStrip,
  ink,
  mirror,
  navy,
  pearl,
  planter,
  porcelain,
  rod,
  screen,
  sign,
  terrazzo,
  type Detail,
  type Exhibit,
  type PlateStyle,
} from "./kit.js"

const charcoal = 0x202839,
  oak = 0xbc8357,
  brass = 0xc79959,
  cream = 0xffe8c1,
  plum = 0x6b2d47
const bolts = [0xef8267, 0x266376, 0x563455, 0xe9c297, 0xf2ebe0, 0x244b94, 0x91bba8, 0xc34657, 0x24304a]
const packaging = [0xf9b825, 0xbc443e, 0x3d8ba3, 0x9bbe48, 0xfbebe2, 0xbd2754, 0x386e9c, 0xf88a4e]
const monitor = [0x12b8fe, 0xb455f1, 0x42dfbe, 0xff5482]
const purple = 0x261744

type Identity = {
  brand: string
  style: PlateStyle
  base: number
  trim: number
  lamp: number
  sections: string[]
  outlets?: string[]
}

const store = { brand: "THE SM STORE", style: "serif", base: 0x151e31, trim: brass, lamp: 0xffedc9 } as const
const identity: Record<Hall, Identity> = {
  market: {
    brand: "SM HYPERMARKET",
    style: "sans",
    base: navy,
    trim: gold,
    lamp: 0xfffbdc,
    sections: ["BAKERY", "FRESH PRODUCE", "CHILLED & FROZEN", "PANTRY"],
  },
  cyber: {
    brand: "CYBERZONE",
    style: "neon",
    base: purple,
    trim: 0x59e8f7,
    lamp: 0x94efff,
    sections: ["SOUND LAB", "MOBILE", "COMPUTERS", "GAMING"],
    outlets: [
      "FRAME STUDIO",
      "LOUD HOUSE",
      "HI FI",
      "POCKET LAB",
      "FONE SHOP",
      "BYTE",
      "LAPTOP BAR",
      "OVERDRIVE",
    ],
  },
  commons: {
    brand: "NORTH COMMONS",
    style: "earth",
    base: 0x225849,
    trim: 0xe99754,
    lamp: 0xffe8b2,
    sections: ["COFFEE BAR", "READING ROOM", "CO-WORKING", "SERVICES"],
    outlets: [
      "LITTLE PRESS",
      "BAY BREW",
      "PAPER & PEN",
      "THE BOOK NOOK",
      "MAKE LAB",
      "WORK TABLE",
      "STATIONERY",
      "HELP DESK",
    ],
  },
  accessories: { ...store, sections: ["HANDBAGS", "FRAGRANCE", "SHOE SALON", "BEAUTY"] },
  apparel: { ...store, sections: ["ACTIVE", "MEN", "KIDS", "WOMEN"] },
  home: { ...store, sections: ["KITCHEN", "DINING", "LIVING", "BED & BATH"] },
}

function mat(f: Frame, x: number, y: number, z: number, w: number, d: number, tint: number, finish = fabric) {
  const l = x - w / 2,
    r = x + w / 2,
    a = z - d / 2,
    b = z + d / 2
  f.face(
    [
      [l, y, a],
      [r, y, a],
      [r, y, b],
      [l, y, b],
    ],
    [0, 1, 0],
    tint,
    finish,
  )
}

// The cases are built in their own coordinate system. A quarter-turn puts a
// merchandise gondola across a bay, or presents a window to the promenade.
class Case extends Frame {
  readonly w: number
  readonly d: number
  readonly h: number
  readonly palette: Identity
  constructor(
    g: Geometry,
    readonly item: Display,
    readonly bay: Department,
    readonly seed: number,
    readonly close: boolean,
  ) {
    super(g, item.turn)
    this.w = item.width
    this.d = item.depth
    this.h = item.height
    this.palette = identity[bay.hall]
  }
  override at(x: number, y: number, z: number): XYZ {
    const p = super.at(x, y, z)
    return [p[0] + this.item.u, p[1], p[2] + this.item.v]
  }
  color(i: number, colors = bolts) {
    return colors[(this.seed + i) % colors.length]
  }
  // Horizontal front and back strips use two faces instead of solid boxes.
  band(x: number, y: number, z: number, w: number, h: number, tint: number, finish = plaster) {
    this.panel(x, y, -z, w, h, tint, finish)
    const a = x - w / 2,
      b = x + w / 2
    this.face(
      [
        [a, y, z],
        [b, y, z],
        [b, y + h, z],
        [a, y + h, z],
      ],
      [0, 0, 1],
      tint,
      finish,
    )
  }
  base(height: number, tint: number, top: number, finish = planks) {
    this.box(0, 0, 0, this.w - 0.1, height - 0.09, this.d - 0.1, tint, finish)
    this.box(0, height - 0.09, 0, this.w, 0.09, this.d, top, porcelain)
    if (this.close) this.band(0, 0.04, this.d / 2 - 0.048, this.w - 0.11, 0.07, charcoal)
  }
}

function hanging(
  f: Frame,
  name: string,
  x: number,
  z: number,
  y: number,
  w: number,
  h: number,
  palette: Identity,
) {
  const { base, style, trim } = palette
  f.box(x, y - 0.1, z, w + 0.34, h + 0.2, 0.31, base, metal)
  f.box(x, y - 0.12, z, w + 0.36, 0.059, 0.39, trim, light)
  for (const s of [-1, 1]) {
    sign(f.g, name, x, y, z + s * 0.161, w, h, s < 0 ? 0 : Math.PI, base, bright, style)
    f.box(x + s * w * 0.38, y + h, z, 0.05, 7.61 - y - h, 0.05, charcoal, metal)
  }
}

function aisle(f: Frame, b: Department, close: boolean) {
  const { u, hall, index, shop, span } = b
  const palette = identity[hall]
  const cyber = hall === "cyber",
    outer = Math.abs(u) > 45
  const color = cyber ? monitor[index] : palette.trim
  const x = Math.sign(u) * (outer ? 116 : 31)
  const front = Math.sign(u) * (outer ? 111 : 53)
  // Inlaid lines lead from the five doors to the common east-west walk.
  for (const side of [-1, 1]) {
    mat(f, u, 0.014, 176 + side * 4.94, 66, 0.25, color, porcelain)
    mat(f, front + side * 4.46, 0.015, 162.56, 0.21, 16.88, color, porcelain)
    if (close) mat(f, u, 0.014, 176 + side * 4.5, 66, 0.079, palette.base)
  }
  if (cyber) mat(f, u, 0.01, 176, 66, 9.84, 0x302d4c, terrazzo)
  for (const v of [159, 167, 185, 208, 217]) {
    f.box(u, 7.38, v, 65.96, 0.2, 1.37, cyber ? purple : 0xe1d6c6, metal)
    for (let i = -2; i <= 2; i++) f.box(u + 13 * i, 7.32, v, 10.1, 0.064, 0.74, palette.lamp, light)
  }
  for (const side of [-1, 1]) {
    if (cyber) {
      // Curve both ribbons outwards over the oval central concourse.
      const point = (x: number): XYZ => [
        Math.max(-131.58, Math.min(131.58, x)),
        7.13,
        176 + side * (2 + 4.9 * (1 - (x / 132) ** 2)),
      ]
      for (let i = 0; i < 6; i++) {
        const a = u - 33 + i * 11
        glowStrip(f.g, point(a), point(a + 11), 0.27, side > 0 ? aqua : 0xf653cc)
      }
    } else {
      f.box(u, 7.08, 176 + side * 4.67, 66, 0.25, 0.82, palette.base, metal)
      f.box(u, 7.04, 176 + side * 4.67, 66, 0.05, 0.41, palette.lamp, light)
    }
  }
  if (outer || index === 1) hanging(f, palette.brand, outer ? front : 0, 160, 4.58, 16.2, 2.08, palette)
  hanging(f, palette.sections[index], x, 182.54, 4.28, 12.6, 1.84, palette)
  if (palette.outlets) {
    f.box(shop, 4.58, 169.1, span, 1.75, 0.56, palette.base, metal)
    f.box(shop, 4.54, 169.1, span, 0.06, 0.64, color, light)
    f.box(shop, 6.23, 162.66, span + 0.12, 0.17, 13.93, palette.base, metal)
    for (const i of [0, 1]) {
      const x = shop + (Math.sign(shop) * (i * 2 - 1) * span) / 4
      sign(
        f.g,
        palette.outlets[index * 2 + i],
        x,
        4.7,
        169.39,
        span / 2 - 1,
        1.52,
        Math.PI,
        palette.base,
        bright,
        palette.style,
      )
      mat(f, x, 0.019, 162.53, span / 2 - 0.38, 13.41, cyber ? charcoal : 0xd9b988, cyber ? terrazzo : planks)
      for (const s of [-1, 1]) f.box(x + s * 3.28, 6.14, 162.75, 0.4, 0.09, 10.9, palette.lamp, light)
    }
  } else {
    mat(f, shop, 0.014, 162.71, span, 14.47, hall === "market" ? 0xdfecf8 : 0xd3b092, terrazzo)
  }
  if (!close) return
  for (const z of [176, 205.58]) {
    for (const offset of [-24, -12, 0, 12, 24]) {
      const y = z > 200 ? 7.24 : 6.9
      f.box(u + offset, y, z, 1.66, 7.6 - y, 1.66, cyber ? purple : pearl, metal)
      f.box(u + offset, y - 0.036, z, 1.35, 0.043, 1.35, palette.lamp, light)
    }
  }
}

const builders: Record<Display["stock"], (f: Case) => void> = {
  till: tills,
  grocery: shelves,
  cooler: coldCase,
  freezer: coldCase,
  bread: harvest,
  produce: harvest,
  phones: devices,
  laptops: devices,
  photo: devices,
  sound: devices,
  gaming: devices,
  video: displayWall,
  bags: accessories,
  shoes: accessories,
  perfume: cosmetics,
  folded: cosmetics,
  clothes,
  mannequin: mannequins,
  desk: table,
  dining: table,
  bed: suite,
  sofa: suite,
  kitchen,
  books: shelves,
  coffee: service,
  reception: service,
  back: glassBay,
  divider: glassBay,
  plant: (f) => planter(f.g, f.item.u, 0, f.item.v, f.w / 2, f.close ? 2 : 1),
}

function exhibit(b: Department): Exhibit {
  const y = levelY(b.floor)
  return {
    name: identity[b.hall].brand + " · " + identity[b.hall].sections[b.index],
    u: b.u * b.side,
    v: b.side * 188,
    // The centre brand sign hangs halfway across the next department.
    radius: b.index === 1 ? 50.1 : b.index === 2 ? 44.5 : 47.2,
    y,
    zone: "inside",
    draw(g: Geometry, detail: Detail) {
      if (!detail) return
      const first = g.positions.length
      aisle(new Frame(g), b, detail === 2)
      b.displays.forEach((item, i) => {
        const f = new Case(g, item, b, b.index * 6 + i, detail === 2)
        builders[item.stock](f)
      })
      for (let i = first; i < g.positions.length; i += 3) {
        g.positions[i] *= b.side
        g.positions[i + 1] += y
        g.positions[i + 2] *= b.side
        g.normals[i] *= b.side
        g.normals[i + 2] *= b.side
      }
    },
  }
}

export const anchorsExhibits: Exhibit[] = departments.map(exhibit)

function suite(f: Case) {
  const { w, d } = f
  const sleep = f.item.stock === "bed"
  const n = Math.max(1, Math.round(w / 3.52))
  const width = w / n
  f.box(0, 0, 0, w, 0.27, d, 0x674735, planks)
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n / 2) * width
    const tint = f.color(i)
    const edge = width / 2 - 0.27
    f.box(x, 0.27, d / 2 - 0.19, width - 0.04, f.h - 0.27, 0.38, sleep ? oak : tint, sleep ? wood : fabric)
    f.box(x, 0.27, -0.16, width - 0.24, 0.27, d - 0.44, sleep ? pearl : tint, fabric)
    if (sleep) {
      f.box(x, 0.54, -d * 0.17, width - 0.12, 0.123, d * 0.62, tint, fabric)
      if (!f.close) continue
      f.box(x, 0.66, -d * 0.35, width - 0.109, 0.041, d * 0.16, 0xe4b795, fabric)
    }
    for (const s of [-1, 1]) {
      if (!sleep) f.box(x + s * edge, 0.52, -0.05, 0.39, 0.24, d - 0.36, tint, fabric)
      if (!f.close) continue
      f.box(x + s * width * 0.201, 0.54, d * 0.26, width * 0.335, sleep ? 0.154 : 0.33, 0.39, cream, fabric)
      if (sleep) {
        const u = x + s * (width / 2 - 0.178)
        f.box(u, 0.62, d * 0.31, 0.042, 0.53, 0.042, brass, metal)
        f.box(u, 0.94, d * 0.31, 0.29, 0.25, 0.26, 0xffcf8f, light)
      } else {
        f.box(x + s * width * 0.21, 0.55, d * 0.11, 0.39, 0.36, 0.21, f.color(i + 3), fabric)
      }
    }
  }
}

function table(f: Case) {
  const { w, d, close } = f
  const study = f.item.stock === "desk"
  const chairs = seats(w, d)
  f.box(0, 0, 0, w - 0.42, 0.7, d * 0.36, 0x79503e, planks)
  f.box(0, 0.7, 0, w, 0.081, d * 0.52, study ? cream : oak, planks)
  for (const s of [-1, 1]) {
    for (const [i, seat] of chairs.entries()) {
      const x = seat.x,
        z = s * seat.z
      const color = f.color(i % 2)
      f.box(x, 0, z, 0.53, 0.47, 0.48, color, fabric)
      f.box(x, 0.47, z + s * 0.21, 0.53, 0.59, 0.1, color, fabric)
      if (!close) continue
      if (study) {
        mat(f, x, 0.79, s * 0.32, 0.56, 0.32, pearl, plaster)
        mat(f, x, 0.792, s * 0.32, 0.025, 0.32, charcoal)
        if (s === 1) {
          f.box(x - 0.4, 0.78, 0, 0.034, 0.48, 0.034, charcoal)
          f.box(x - 0.36, 1.25, 0, 0.33, 0.06, 0.19, 0xffd995, light)
        }
      } else {
        mat(f, x, 0.789, s * 0.328, 0.78, 0.39, f.color(5))
        f.g.tube(
          f.at(x, 0.79, s * 0.328),
          f.at(x, 0.82, s * 0.328),
          0.185,
          0.01,
          bright,
          8,
          porcelain,
          porcelain,
        )
        f.box(x - 0.27, 0.79, s * 0.328, 0.027, 0.022, 0.29, brass, metal)
      }
    }
  }
}

function kitchen(f: Case) {
  const { w, d } = f
  const z = -d / 2 - 0.008
  f.base(0.94, oak, cream)
  f.box(0, 0.94, d / 2 - 0.08, w, 1.08, 0.16, 0x82a8a1, porcelain)
  f.box(0, 1.53, d / 2 - 0.26, w - 0.18, 0.47, 0.52, cream)
  const n = Math.ceil(w / 1.08)
  const pitch = w / n
  f.box(w / 2 - pitch / 2, 0, 0, pitch, 2, d, 0x93a6b8, metal)
  f.panel(w / 2 - pitch / 2, 1.38, z, pitch, 0.04, ink)
  if (!f.close) return
  f.box(0, 1.48, d / 2 - 0.48, w - 0.29, 0.05, 0.09, cream, light)
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + pitch * (i + 0.5)
    if (i === n - 1) {
      f.box(x - pitch * 0.34, 0.63, z, 0.052, 1.11, 0.07, ink, metal)
    } else {
      f.panel(x, 0.139, z + 0.026, pitch - 0.05, 0.66, i % 2 ? 0x825438 : 0x77523d, planks)
      f.panel(x, 0.64, z + 0.021, pitch * 0.43, 0.043, brass, metal)
    }
  }
  mat(f, -w * 0.27, 0.942, 0, 0.87, 0.65, ink, mirror)
  f.box(-w * 0.27, 0.93, 0.39, 0.066, 0.34, 0.062, brass, metal)
  f.box(-w * 0.27, 1.24, 0.24, 0.067, 0.064, 0.35, brass, metal)
  mat(f, 0.36, 0.947, 0, 0.91, 0.61, charcoal, metal)
  for (const s of [-1, 1])
    f.g.tube(
      f.at(0.36 + s * 0.23, 0.95, 0),
      f.at(0.36 + s * 0.23, 0.96, 0),
      0.17,
      0.12,
      0xe56a35,
      8,
      light,
      light,
    )
}

function service(f: Case) {
  const { w, d, palette, close } = f
  const cafe = f.item.stock === "coffee"
  f.base(0.93, cafe ? oak : palette.base, pearl)
  f.band(0, 0.71, d / 2 - 0.047, w - 0.17, 0.051, palette.trim, light)
  if (cafe) {
    const x = w * 0.21
    f.box(x, 0.93, 0.13, 1.11, 0.41, 0.69, charcoal, metal)
    f.box(x, 1.24, -0.26, 1.09, 0.064, 0.26, brass, metal)
    if (!close) return
    for (let i = 0; i < 6; i++) {
      const u = -w * 0.4 + i * 0.268
      f.g.tube(f.at(u, 0.93, -0.21), f.at(u, 1.15, -0.21), 0.073, 0.12, cream, 8, porcelain, porcelain)
      f.g.tube(f.at(u, 1.15, -0.21), f.at(u, 1.152, -0.21), 0.114, 0.01, 0x63382c, 8, plaster)
    }
    for (const s of [-1, 1]) {
      f.box(x + s * 0.22, 1.07, -0.317, 0.053, 0.17, 0.057, bright, metal)
      f.oval([x + s * 0.32, 1.13, -0.22], [0.064, 0.067, 0.046], gold, 5, light)
    }
  } else {
    for (const s of [-1, 1]) {
      const x = s * w * 0.22
      f.box(x, 0.93, 0, 0.071, 0.25, 0.068, charcoal)
      f.box(x, 1.051, 0, 0.67, 0.33, 0.102, charcoal, metal)
      if (!close) continue
      f.panel(x, 1.07, -0.054, 0.61, 0.287, 0x5398cf, screen)
      f.panel(x, 1.12, -0.058, 0.39, 0.06, aqua, light)
      mat(f, x, 0.94, 0.23, 0.53, 0.21, charcoal)
    }
  }
}

function tills(f: Case) {
  const { w, d, seed } = f
  f.base(0.91, navy, bright, metal)
  mat(f, -0.62, 0.919, 0, w - 1.48, d - 0.2, charcoal)
  f.box(1.77, 0.9, -0.22, 0.57, 0.35, 0.54, ink, metal)
  f.box(2.54, 0.9, 0.58, 0.065, 1.89, 0.065, charcoal, metal)
  f.box(2.54, 2.78, 0.58, 0.14, 0.88, 0.88, gold)
  // Each checkout bank has six numbered tills facing the entrance.
  const [x, y, z] = f.at(2.54 - 0.08 * f.item.turn, 2.84, 0.58)
  sign(f.g, String((seed % 6) + 1), x, y, z, 0.75, 0.76, 0, gold, ink, "sans")
  if (!f.close) return
  f.panel(1.77, 0.96, -0.499, 0.46, 0.25, aqua, screen)
  for (const s of [-1, 1]) f.box(-0.5, 0.91, s * (d / 2 - 0.09), 4.78, 0.061, 0.094, 0xadb6b5, metal)
  for (let i = 0; i < 5; i++) {
    const x = -2.19 + 0.43 * i,
      z = i % 2 ? 0.22 : -0.07
    f.box(x, 0.922, z, 0.31, 0.26 + (i % 3) * 0.1, 0.27, f.color(i, packaging))
    f.box(x, 1.02, z, 0.32, 0.077, 0.28, pearl)
  }
}

// Thin shelf-front strips read from both aisles. At close range, cases of
// drinks and individual book spines break up the rows of full-depth stock.
function shelves(f: Case) {
  const { w, d, h, close } = f
  const library = f.item.stock === "books"
  const rows = library ? 5 : 4
  const pitch = (h - 0.2) / rows
  const trim = library ? oak : 0xddd9cf
  const colors = library ? bolts : packaging
  f.box(0, 0, 0, w, 0.2, d, library ? 0x714433 : charcoal)
  for (let j = 0; j < rows; j++) {
    const y = 0.2 + j * pitch
    f.box(0, y + pitch - 0.063, 0, w, 0.063, d, trim, library ? wood : metal)
    if (!close) {
      f.box(0, y, 0, w - 0.13, pitch - 0.065, d - 0.18, f.color(j, colors))
      continue
    }
    const n = Math.ceil(w / 2.28)
    for (let i = 0; i < n; i++) {
      const x = w * ((i + 0.5) / n - 0.5),
        cell = w / n
      const top = pitch - 0.076 - ((j + i) % 3) * 0.027
      f.box(x, y, 0, cell - 0.028, top, d - 0.2, f.color(i * 3 + j, colors))
      const z = d / 2 - 0.096
      if (library) {
        for (let k = 1; k < 9; k++)
          f.band(x + cell * (k / 9 - 0.5), y, z, cell * 0.077, top, f.color(i * 2 + k + j))
      } else {
        f.band(x, y + 0.09, z, cell - 0.04, 0.108, pearl)
        for (const k of [-1, 0, 1]) f.band(x + (k * cell) / 4, y, z + 0.003, 0.046, top, ink)
        f.band(x, y + pitch - 0.096, d / 2 + 0.011, 0.42, 0.091, gold)
      }
    }
  }
  for (const s of [-1, 1]) f.box(s * (w / 2 - 0.042), 0, 0, 0.084, h, d, trim)
}

function harvest(f: Case) {
  const { w, d, h } = f
  const bread = f.item.stock === "bread"
  const colors = bread
    ? [0xcc8037, 0xe7b25d, 0xa6572d, 0xedc485]
    : [0xeb6025, 0xc53536, 0x8bb040, 0xf9ba32, 0x45854b]
  f.base(h - 0.35, bread ? oak : 0x376b54, 0x764a29)
  const n = Math.ceil(w / 2.02)
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5),
      t = w / n
    const tint = f.color(i, colors)
    f.box(x, h - 0.36, 0, t - 0.13, 0.22, d - 0.25, tint)
    if (!f.close) continue
    f.box(x + t / 2 - 0.045, h - 0.36, 0, 0.09, 0.28, d, oak, planks)
    for (const k of [-1, 0, 1]) {
      const a = x + k * t * 0.29
      const z = (k + i) % 2 ? 0.16 : -0.21
      f.oval([a, h - 0.13, z], [t * 0.162, 0.183, d * (bread ? 0.31 : 0.236)], tint, 5)
      if (bread) f.box(a, h + 0.035, z, 0.23, 0.031, 0.084, cream)
      else f.box(a, h + 0.021, z, 0.092, 0.092, 0.085, 0x32764b)
    }
    f.band(x, h - 0.56, d / 2 + 0.006, 0.53, 0.19, gold)
  }
  f.band(0, h - 0.36, d / 2, w, 0.17, 0xe2b987)
}

function coldCase(f: Case) {
  const { w, d, h, close } = f
  const freezer = f.item.stock === "freezer"
  if (freezer) {
    f.base(0.83, 0xdbeff4, navy, metal)
    for (let i = 0; i < 5; i++) {
      const x = ((i - 2) * w) / 5
      f.box(x, 0.83, 0, w / 5 - 0.08, 0.19, d - 0.18, close ? f.color(i, packaging) : 0x96bccc)
      if (close) {
        mat(f, x, 1.08, 0, w / 5, d, 0xa3d1eb, glass)
        f.box(x - w / 10 + 0.03, 0.83, 0, 0.07, 0.29, d, bright, metal)
        f.box(x, 1.091, -0.41, 0.57, 0.05, 0.077, charcoal, metal)
      }
    }
    return
  }
  f.box(0, 0, 0.14, w, h, d - 0.28, charcoal, metal)
  f.panel(0, 0.19, 0.268 - d / 2, w - 0.16, h - 0.52, 0x95c1d1, mirror)
  if (!close) return
  const n = Math.ceil(w / 1.6)
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5)
    for (let k = 0; k < 4; k++) {
      const y = 0.23 + 0.55 * k
      f.box(x, y, 0.18 - d / 2, w / n - 0.069, 0.45, 0.16, f.color(i + k, packaging))
      f.panel(x, y + 0.09, 0.083 - d / 2, w / n - 0.075, 0.14, cream)
    }
    f.panel(x, 0.24, 0.039 - d / 2, w / n, 2.22, 0x98e7f4, glass)
    f.box(x - w / (2 * n) + 0.043, 0.2, 0.02 - d / 2, 0.09, 2.3, 0.12, 0xd8edee, metal)
  }
  f.box(0, h - 0.32, 0.1 - d / 2, w, 0.17, 0.18, 0xd5f6ff, light)
}

function glassBay(f: Case) {
  const { w, d, h, palette } = f
  if (f.item.stock === "back") {
    f.box(0, 0, 0, w, h, d, palette.base, planks)
    if (f.close)
      for (const i of [-1, 1])
        f.panel((i * w) / 4, h - 1.94, -d / 2 - 0.01, w * 0.39, 0.086, palette.trim, light)
    return
  }
  f.box(0, 0, 0, w, 0.84, d, palette.base, metal)
  f.box(0, 4.57, 0, w, h - 4.57, d, palette.base, metal)
  f.box(0, 0.84, 0, w, 3.73, 0.11, 0xc7ecef, glass)
  for (let i = 0; i <= 4; i++) f.box(w * (i / 4 - 0.5), 0.77, 0, 0.12, 3.85, d, palette.trim, metal)
  if (f.close) f.band(0, 1.61, 0.058, w, 0.085, bright)
}

// A looping pixel motif on the device wall: sunset over the breakwater.
function displayWall(f: Case) {
  const { w, d, h } = f
  const z = -d / 2 - 0.007
  const tone = f.color(0, monitor)
  f.box(0, 0, 0, w, h, d, charcoal, metal)
  f.panel(0, 0.36, z, w - 0.37, h - 0.55, tone, screen)
  if (!f.close) return
  f.panel(0, 0.36, z - 0.007, w - 0.37, 0.89, 0x203572, screen)
  const x = (f.seed % 2 ? 1 : -1) * w * 0.18
  for (let i = -3; i <= 3; i++) {
    f.panel(x, 1.75 + i * 0.18, z - 0.009, 1.32 - 0.091 * i * i, 0.18, 0xffcf63, light)
    f.panel(x + i * 0.1, 0.88 + i * 0.081, z - 0.018, 0.85 + 0.09 * i, 0.031, 0xff9574, light)
  }
  for (let i = 0; i < 17; i++) {
    const k = ((i - 8) * (w - 0.39)) / 17
    const rise = ((i * 19 + f.seed) % 11) * 0.06
    f.panel(k, 1.13, z - 0.014, (w - 0.39) / 17 + 0.01, 0.11 + rise, purple)
    f.panel(k, 0.481 + rise * 0.66, z - 0.019, 0.14 + rise, 0.043, aqua, light)
  }
  for (const s of [-1, 1]) {
    f.box(s * (w / 2 - 0.097), 0.04, z + 0.042, 0.069, h - 0.08, 0.13, tone, light)
    f.panel(s * w * 0.35, 0.14, z - 0.015, w * 0.19, 0.06, bright, light)
  }
}

function devices(f: Case) {
  const { w, item, close } = f
  const phone = item.stock === "phones",
    camera = item.stock === "photo"
  const games = item.stock === "gaming",
    sound = item.stock === "sound"
  const tint = f.color(0, monitor)
  const n = Math.round(w / (phone ? 0.87 : games ? 1.73 : 1.35))
  const base = games ? 0.76 : 0.91
  f.base(base, games || sound ? charcoal : 0xd5dbd9, games ? purple : pearl, metal)
  f.band(0, base - 0.084, f.d / 2 + 0.004, w - 0.03, 0.056, tint, light)
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5)
    const color = f.color(i * 3, monitor)
    if (!close) {
      f.box(x, base, 0, (w / n) * 0.47, f.h - base, 0.22, color, screen)
      continue
    }
    if (camera) {
      f.box(x, base, 0, 0.66, 0.29, 0.28, charcoal, metal)
      f.box(x, base + 0.29, 0, 0.19, 0.075, 0.2, ink)
      const y = base + 0.158
      f.g.tube(f.at(x, y, -0.12), f.at(x, y, -0.37), 0.154, 0.132, 0x40556c, 9, metal, metal)
      f.g.tube(f.at(x, y, -0.37), f.at(x, y, -0.381), 0.132, 0.002, 0x172136, 9, mirror, mirror)
    } else if (sound) {
      f.box(x, base, 0, 0.55, 0.75, 0.35, charcoal, metal)
      for (const k of [0, 1]) {
        const y = base + 0.194 + k * 0.37
        f.g.tube(f.at(x, y, -0.18), f.at(x, y, -0.193), 0.168, 0.145, tint, 8, light, light)
        f.g.tube(f.at(x, y, -0.193), f.at(x, y, -0.18), 0.145, 0.002, ink, 8, metal, metal)
      }
    } else if (phone) {
      f.box(x, base, -0.04, 0.36, 0.046, 0.37, 0x9baab4, metal)
      f.box(x, base + 0.046, -0.034, 0.181, 0.315, 0.04, charcoal, metal)
      f.panel(x, base + 0.063, -0.056, 0.156, 0.276, color, screen)
      for (const k of [-1, 0, 1]) f.panel(x + k * 0.042, base + 0.083, -0.06, 0.029, 0.031, pearl, light)
    } else {
      const width = games ? 0.98 : 0.63
      const y = base + (games ? 0.27 : 0.036)
      const shift = x - (games ? 0.19 : 0)
      if (games) {
        f.box(shift, base, 0.22, 0.065, 0.37, 0.073, charcoal)
        f.box(x + 0.57, base, 0.072, 0.37, 1.07, 0.72, charcoal, metal)
        for (let k = 0; k < 3; k++) {
          const y = base + 0.193 + 0.33 * k
          f.g.tube(f.at(x + 0.57, y, -0.29), f.at(x + 0.57, y, -0.298), 0.148, 0.099, color, 8, light, light)
        }
      }
      f.box(shift, y, 0.22, width, width * 0.62, 0.053, charcoal, metal)
      f.panel(shift, y + 0.032, 0.191, width - 0.053, width * 0.62 - 0.059, color, screen)
      f.panel(shift - width * 0.23, y + 0.075, 0.188, width * 0.31, width * 0.42, navy, screen)
      f.box(shift, base, -0.042, 0.63, 0.036, 0.51, games ? charcoal : 0x9eabb1, metal)
      for (let j = 0; j < 4; j++)
        mat(f, shift, base + 0.038, 0.113 - j * 0.057, 0.576, 0.042, games ? color : ink)
    }
    if (!games) mat(f, x, base + 0.004, -f.d * 0.34, 0.29, 0.16, navy, plaster)
  }
}

// Draped shirts hang clear of the floor. The sleeves, neckline and rail
// silhouette still read when viewed almost end-on down a long aisle.
function clothes(f: Case) {
  const { w, d, h } = f
  const n = Math.floor(w / 0.69)
  f.box(0, 0, 0, w, 0.13, d, 0xe3ccb2, planks)
  f.box(0, h - 0.08, 0, w, 0.08, 0.09, brass, metal)
  for (const s of [-1, 1]) f.box(s * (w / 2 - 0.085), 0.11, 0, 0.085, h - 0.11, 0.083, brass, metal)
  if (!f.close) {
    for (let i = 0; i < 4; i++)
      f.box((w * (i - 1.5)) / 4, 0.41, 0, w / 4 - 0.08, 1.29, 0.8, f.color(i), fabric)
    return
  }
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5)
    const low = 0.41 + (i % 3) * 0.067
    const color = f.color(Math.floor(i / 3))
    f.box(x, low, 0, 0.49, 1.69 - low, 0.72, color, fabric)
    f.box(x, 1.69, 0, 0.067, 0.16, 0.046, brass, metal)
    f.band(x, 1.585, 0.363, 0.146, 0.104, cream)
    for (const s of [-1, 1]) {
      const l = x + s * 0.18,
        r = x + s * 0.349
      f.face(
        [
          [l, 1.69, -0.34],
          [r, 1.518, -0.39],
          [r, 1.22, -0.39],
          [l, 1.31, -0.34],
        ],
        [0, 0, -1],
        color,
        fabric,
      )
      f.face(
        [
          [l, 1.69, 0.34],
          [r, 1.518, 0.39],
          [r, 1.22, 0.39],
          [l, 1.31, 0.34],
        ],
        [0, 0, 1],
        color,
        fabric,
      )
    }
  }
}

function mannequins(f: Case) {
  const { w } = f
  f.base(0.21, pearl, brass)
  const n = Math.round(w / 2.74)
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5)
    const coat = f.color(i * 2),
      pants = f.color(i * 2 + 3)
    f.box(x, 0.94, 0, 0.53, 0.79, 0.33, coat, fabric)
    if (f.close) {
      f.oval([x, 1.953, 0], [0.158, 0.189, 0.153], pearl, 6)
      f.box(x, 1.7, 0, 0.14, 0.11, 0.13, cream)
      f.box(x, 1.01, 0, 0.55, 0.053, 0.35, brass, metal)
      f.panel(x, 1.05, -0.169, 0.023, 0.68, cream)
    } else f.box(x, 1.73, 0, 0.26, 0.38, 0.26, pearl)
    for (const s of [-1, 1]) {
      const u = x + s * 0.146
      f.box(u, 0.21, 0, 0.221, 0.76, 0.28, pants, fabric)
      if (!f.close) continue
      f.box(u, 0.21, -0.056, 0.23, 0.14, 0.42, charcoal)
      rod(f.g, f.at(x + s * 0.23, 1.63, 0), f.at(x + s * 0.4, 1.27, -0.063), 0.11, coat, fabric)
      rod(f.g, f.at(x + s * 0.4, 1.27, -0.063), f.at(x + s * 0.34, 0.96, -0.15), 0.082, pearl, plaster)
    }
  }
}

function accessories(f: Case) {
  const { w, d, close } = f
  const shoes = f.item.stock === "shoes"
  f.box(0, 0, 0, w, 0.34, d, 0xb99377, planks)
  for (const s of [-1, 1]) f.box(s * (w / 2 - 0.065), 0.33, 0, 0.13, f.h - 0.33, 0.14, brass, metal)
  for (let row = 0; row < 3; row++) {
    const y = 0.34 + row * 0.52
    f.box(0, y - 0.067, 0, w, 0.067, d - row * 0.32, pearl, porcelain)
    if (!close) {
      f.box(0, y, 0, w - 0.51, 0.29, 0.62, f.color(row), fabric)
      continue
    }
    const n = shoes ? Math.floor(w / 1.29) : Math.ceil(w / 1.19)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * w,
        color = f.color(i + row * 3)
      if (shoes) {
        f.box(x, y, 0, 0.68, 0.082, 0.36, i % 2 ? bright : charcoal)
        f.box(x - 0.047, y + 0.082, 0, 0.59, 0.107, 0.34, color, fabric)
        f.box(x - 0.184, y + 0.19, 0, 0.31, 0.112, 0.32, color, fabric)
        f.face(
          [
            [x - 0.03, y + 0.301, -0.159],
            [x + 0.21, y + 0.189, -0.159],
            [x + 0.21, y + 0.189, 0.159],
            [x - 0.03, y + 0.301, 0.159],
          ],
          [0.42, 0.91, 0],
          color,
          fabric,
        )
        f.band(x - 0.08, y + 0.13, 0.171, 0.226, 0.038, cream)
      } else {
        f.box(x, y, 0, 0.58, 0.31, 0.36, color, fabric)
        f.band(x, y + 0.134, 0.182, 0.52, 0.14, f.color(i + row * 3 + 2))
        f.band(x, y + 0.114, 0.184, 0.08, 0.069, brass, metal)
        for (const s of [-1, 1]) f.panel(x + s * 0.12, y + 0.284, -0.039, 0.044, 0.153, brass, metal)
        f.panel(x, y + 0.396, -0.039, 0.27, 0.043, brass, metal)
      }
    }
  }
}

function cosmetics(f: Case) {
  const { w, d } = f
  const folded = f.item.stock === "folded"
  f.base(0.82, folded ? oak : plum, pearl)
  const n = Math.floor(w / 0.89)
  f.box(0, 0.82, 0, w - 0.5, 0.13, d * 0.4, folded ? 0xc9ac8c : brass)
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w
    if (folded) {
      for (let k = 0; k < (f.close ? 4 : 1); k++)
        f.box(x, 0.95 + 0.076 * k, 0, 0.68 - k * 0.016, f.close ? 0.073 : 0.29, 0.59, f.color(i + k), fabric)
    } else {
      const h = 0.19 + (i % 3) * 0.046
      f.box(x, 0.95, 0, 0.33, h, 0.17, f.color(i, packaging), porcelain)
      if (!f.close) continue
      f.band(x, 1.01, 0.086, 0.243, 0.127, pearl)
      f.box(x, 0.95 + h, 0, 0.172, 0.098, 0.117, i % 2 ? brass : charcoal, metal)
      for (const s of [-1, 1]) {
        f.box(x - 0.16, 0.82, s * 0.59, 0.14, 0.16, 0.14, f.color(i + 5))
        f.box(x - 0.16, 0.98, s * 0.59, 0.095, 0.081, 0.085, brass, metal)
      }
    }
  }
}
