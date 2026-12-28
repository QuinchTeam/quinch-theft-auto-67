import { arcadeBays, vendors, type MarketCart, type Vendor } from "../../../../shared/moa/arcade.js"
import { ends } from "../../../../shared/moa/galleries.js"
import { levelY } from "../../../../shared/moa/site.js"
import { Frame, fabric, foliage, glass, light, metal, planks, plaster, wood } from "../../rendering/frame.js"
import { Geometry, type XYZ } from "../../rendering/geometry.js"
import { flat } from "./boulevard.js"
import {
  aqua,
  bright,
  gold,
  ink,
  navy,
  pearl,
  porcelain,
  rod,
  screen,
  sign,
  terrazzo,
  type Exhibit,
} from "./kit.js"

const brass = 0xdca958,
  oak = 0xc6844e,
  cocoa = 0x533324,
  pandan = 0x297858
const lime = 0x8cc94e,
  coral = 0xec6547,
  ube = 0x8f519e,
  ice = 0xb5eaf3
type Goods = Exclude<Vendor, "desk">
// Fascia, trim, canopy style and a smaller board above the collection hatch.
const brands: Record<Goods, [number, number, "cafe" | "tech" | "craft", string]> = {
  coffee: [0x4e2f25, 0xf8c359, "cafe", "BARAKO  85    •    LATTE  115"],
  bakery: [0x9f372c, 0xffcd86, "cafe", "FRESH PANDESAL    •    6 PCS"],
  fruit: [0x266150, 0xf6bd46, "cafe", "MANGO    •    POMELO"],
  halo: [0x6f3b81, 0xffaec2, "cafe", "UBE    •    LECHE FLAN"],
  rice: [0x175941, 0xb3d462, "cafe", "SALTED EGG    •    CHEESE"],
  juice: [0x0a7469, 0xd2f474, "cafe", "FRESH BUKO    •    CALAMANSI"],
  flowers: [0x922e57, 0xf0979d, "craft", "FRESH CUT    •    BOUQUETS"],
  pots: [0xa3462c, 0xe8c08b, "craft", "BURNAY    •    ILOCOS SUR"],
  woven: [0x904915, 0xeec864, "craft", "HANDWOVEN IN SAMAR"],
  cloth: [0x323f69, 0xfd9f6d, "craft", "INABEL    •    PIÑA"],
  paper: [0x22666b, 0xffb18d, "craft", "CARDS    •    JOURNALS"],
  books: [0x693c35, 0xf4cf8b, "craft", "LOCAL AUTHORS"],
  audio: [0x322865, 0xe896ff, "tech", "TRY THE HEADPHONES"],
  camera: [0x242c35, 0xefd354, "tech", "FILM    •    DIGITAL"],
  toys: [0x17577d, 0xf5734c, "craft", "TOYS    •    PUZZLES"],
  tech: [0x102743, 0x59e4f1, "tech", "POWER    •    MOBILE"],
}

function vessel(
  g: Geometry,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  color: number,
  finish: number,
) {
  g.loft(
    [
      [y, r * 0.81, r * 0.81, x, z],
      [y + h, r, r, x, z],
      [y + h, 0.007, 0.007, x, z],
    ],
    color,
    7,
    finish,
  )
}

// Shelf items are small enough to use the same designs in the illuminated
// countertop case. They sit behind the glass, with a clear view from above.
function sample(f: Frame, goods: Goods, x: number, y: number, z: number, i: number) {
  const g = f.g
  const paint = [coral, gold, pandan, ice, ube, bright][i % 6]
  switch (goods) {
    case "coffee":
    case "juice":
    case "halo": {
      const color = goods === "coffee" ? cocoa : goods === "halo" ? ube : pandan
      vessel(g, x, y, z, 0.139, 0.31, i % 2 ? color : pearl, porcelain)
      vessel(g, x, y + 0.31, z, 0.159, 0.041, i % 2 ? pearl : color, plaster)
      if (goods === "halo") {
        g.oval([x, y + 0.36, z], [0.13, 0.088, 0.13], i % 2 ? ube : gold, 6, plaster)
      } else if (goods === "juice") rod(g, [x, y + 0.29, z], [x + 0.09, y + 0.49, z], 0.02, coral)
      else f.panel(x, y + 0.106, z - 0.139, 0.11, 0.11, brass, metal)
      break
    }
    case "fruit":
    case "rice":
    case "bakery": {
      const mango = goods === "fruit",
        sweet = goods === "rice"
      const color = mango ? (i % 2 ? gold : lime) : sweet ? 0xf2c368 : 0xd08a41
      if (sweet) flat(f, x, y + 0.01, z, 0.47, 0.39, pandan, foliage)
      g.oval([x, y + 0.13, z], [0.215, mango ? 0.14 : 0.124, 0.157], color, 7, plaster)
      if (mango) f.box(x + 0.12, y + 0.239, z, 0.13, 0.031, 0.08, pandan, foliage)
      else for (const s of ends) f.box(x + s * 0.074, y + 0.229, z, 0.052, 0.025, 0.12, sweet ? coral : pearl)
      break
    }
    case "flowers":
      vessel(g, x, y, z, 0.164, 0.23, ice, porcelain)
      for (const s of [-1, 0, 1]) {
        const u = x + s * 0.116,
          h = y + 0.435 - Math.abs(s) * 0.077
        rod(g, [x, y + 0.19, z], [u, h, z], 0.019, pandan, foliage, 4)
        g.oval([u, h, z], [0.093, 0.079, 0.1], s ? paint : bright, 5, fabric)
      }
      break
    case "pots":
    case "woven": {
      const clay = goods === "pots",
        neck = clay ? 0.122 : 0.22
      g.loft(
        [
          [y, 0.14, 0.14, x, z],
          [y + 0.19, 0.21, 0.21, x, z],
          [y + 0.35, neck, neck, x, z],
          [y + 0.39, neck + 0.02, neck + 0.02, x, z],
          [y + 0.39, neck - 0.02, neck - 0.02, x, z],
          [y + 0.24, 0.06, 0.06, x, z],
        ],
        clay ? (i % 2 ? 0xb56544 : 0x97554e) : oak,
        9,
        clay ? porcelain : wood,
      )
      g.loft(
        [
          [y + 0.15, 0.202, 0.202, x, z],
          [y + 0.21, 0.216, 0.216, x, z],
        ],
        clay ? pearl : paint,
        9,
        fabric,
      )
      break
    }
    case "books":
    case "paper":
    case "cloth":
      for (let j = 0; j < 3; j++) {
        const color = j === 1 ? pearl : j ? paint : navy
        if (goods === "books") {
          const h = 0.31 + ((j + i) % 3) * 0.077
          f.box(x + (j - 1) * 0.137, y, z, 0.121, h, 0.28, color, fabric)
          f.panel(x + (j - 1) * 0.137, y + h * 0.67, z - 0.142, 0.079, 0.06, brass, metal)
        } else {
          const h = goods === "cloth" ? 0.1 : 0.056
          f.box(x, y + j * h, z, 0.418 - 0.014 * j, h - 0.006, 0.32, color, fabric)
          if (goods === "paper") f.panel(x, y + j * h + 0.008, z - 0.162, 0.39, h * 0.57, bright)
        }
      }
      break
    case "audio":
      for (const s of ends) {
        f.box(x + s * 0.153, y, z, 0.12, 0.232, 0.223, ink, metal)
        f.box(x + s * 0.16, y + 0.18, z, 0.037, 0.231, 0.082, paint, metal)
      }
      f.box(x, y + 0.397, z, 0.35, 0.046, 0.082, paint, metal)
      break
    case "tech":
      f.box(x, y, z, 0.32, 0.042, 0.26, bright, metal)
      f.box(x, y + 0.042, z, 0.217, 0.394, 0.048, ink, metal)
      f.panel(x, y + 0.066, z - 0.026, 0.189, 0.33, paint, screen)
      f.panel(x, y + 0.193, z - 0.028, 0.087, 0.059, bright, light)
      break
    case "camera":
      f.box(x, y, z, 0.41, 0.254, 0.18, i % 2 ? ink : pearl, metal)
      f.box(x + 0.071, y + 0.254, z, 0.129, 0.058, 0.12, ink, metal)
      rod(g, [x, y + 0.125, z], [x, y + 0.125, z - 0.222], 0.106, 0x4a4f54, metal, 8)
      f.panel(x, y + 0.052, z - 0.225, 0.146, 0.143, navy, screen)
      break
    case "toys":
      f.box(x, y + 0.073, z, 0.44, 0.175, 0.21, paint, wood)
      f.box(x, y + 0.25, z, 0.29, 0.076, 0.22, pearl, wood)
      for (const s of ends) f.box(x + s * 0.134, y, z, 0.099, 0.109, 0.24, cocoa, wood)
  }
}

function terminal(f: Frame, x: number, y: number, z: number, close: boolean) {
  f.box(x, y, z, 0.81, 0.091, 0.438, ink, metal)
  f.box(x, y + 0.09, z, 0.126, 0.166, 0.117, brass, metal)
  f.box(x, y + 0.175, z, 0.748, 0.304, 0.084, ink, metal)
  if (!close) return
  f.panel(x, y + 0.198, z - 0.045, 0.692, 0.26, navy, screen)
  for (let i = 0; i < 3; i++) {
    const k = y + 0.24 + i * 0.08
    f.panel(x - 0.117, k, z - 0.051, 0.325 - 0.047 * i, 0.023, i ? bright : aqua, light)
    f.panel(x + 0.19, k, z - 0.051, 0.109, 0.023, gold, light)
  }
  f.box(x, y + 0.106, z + 0.135, 0.51, 0.046, 0.147, 0x5d7181, metal)
}

function showcase(f: Frame, goods: Goods, trim: number, close: boolean) {
  const x = 1.29,
    z = -1.43
  f.box(x, 1.03, z, 3.96, 0.072, 0.98, ink, metal)
  if (close) {
    f.panel(x, 1.102, z - 0.489, 3.92, 0.53, ice, glass)
    flat(f, x, 1.662, z, 3.96, 0.98, ice, glass)
    for (const s of ends) {
      const u = x + s * 1.944
      f.box(u, 1.11, z, 0.046, 0.561, 0.98, trim, metal)
      f.box(x, 1.63, z + s * 0.46, 3.96, 0.04, 0.06, trim, metal)
    }
    f.box(x, 1.578, z + 0.415, 3.86, 0.042, 0.077, bright, light)
    for (let i = 0; i < 7; i++) sample(f, goods, x + (i - 3) * 0.539, 1.102, z, i)
  } else {
    f.box(x, 1.102, z, 3.91, 0.53, 0.91, ice, glass)
    f.box(x, 1.632, z, 3.96, 0.038, 0.98, trim, metal)
    f.box(x, 1.102, z, 3.64, 0.275, 0.55, trim, fabric)
  }
}

function booth(f: Frame, goods: Goods, close: boolean) {
  const [base, trim, kind, menu] = brands[goods]
  const cafe = kind === "cafe",
    tech = kind === "tech"
  const frame = tech ? metal : wood,
    edge = tech ? aqua : brass
  const material = tech ? 0x52647a : cafe ? cocoa : oak
  const g = f.g
  // Counter, warm stone worktop, brass foot rail and under-counter lighting.
  f.box(0, 0, -1.43, 7.68, 0.16, 1.05, material, frame)
  f.box(0, 0.16, -1.43, 7.72, 0.762, 1.078, base, frame)
  f.box(0, 0.922, -1.43, 7.8, 0.108, 1.14, pearl, porcelain)
  f.panel(0, 0.849, -1.971, 7.62, 0.037, trim, light)
  if (close) {
    for (let i = -12; i <= 12; i++)
      f.box(i * 0.3, 0.194, -1.974, 0.039, 0.635, 0.047, tech ? material : oak, frame)
    f.box(0, 0.087, -1.97, 7.69, 0.04, 0.059, edge, metal)
  }
  terminal(f, -2.63, 1.03, -1.46, close)
  showcase(f, goods, trim, close)

  // Shelves face the open service aisle. A light box in the middle leaves
  // the display bays at each end visible between the front uprights.
  f.box(0, 0, 1.59, 7.8, 0.96, 0.96, material, frame)
  f.box(0, 0.96, 1.975, 7.8, 2.3, 0.19, base, frame)
  f.box(0, 0.96, 1.59, 7.8, 0.078, 0.96, pearl, porcelain)
  f.box(0, 1.58, 1.74, 3.75, 1.063, 0.27, ink, metal)
  sign(g, menu, 0, 1.626, 1.6, 3.65, 0.971, 0, ink, pearl, cafe ? "menu" : "sans")
  for (const s of ends) {
    f.box(s * 3.76, 1.03, -1.39, 0.19, 2.23, 0.19, material, frame)
    f.box(s * 3.82, 1.032, 1.59, 0.16, 2.228, 0.96, material, frame)
    for (let j = 0; j < 3; j++) {
      const h = 1.038 + j * 0.65
      if (j) f.box(s * 2.84, h - 0.072, 1.59, 1.78, 0.072, 0.91, trim, frame)
      if (close) {
        for (let i = 0; i < 3; i++) sample(f, goods, s * (2.84 + (i - 1) * 0.555), h, 1.41, 3 * j + i)
      } else f.box(s * 2.84, h, 1.49, 1.33, 0.34, 0.52, j === 1 ? trim : pearl, frame)
    }
    if (close) {
      f.box(s * 3.76, 1.08, -1.39, 0.214, 0.146, 0.214, edge, metal)
      f.box(s * 2.84, 3.16, 1.24, 1.62, 0.109, 0.139, pearl, light)
    }
  }

  // Distinct eaves read across the arcade even before the small goods stream in.
  f.box(0, 3.26, 0, 8.7, 0.94, 4.64, base, frame)
  f.box(0, 4.096, 0, 8.728, 0.092, 4.669, trim, tech ? light : metal)
  f.box(0, 3.243, -1.237, 7.46, 0.018, 0.231, tech ? ice : 0xffedb3, light)
  sign(
    g,
    vendors[goods],
    0,
    3.332,
    -2.326,
    5.16,
    0.717,
    0,
    base,
    pearl,
    tech ? "neon" : cafe ? "serif" : "sans",
  )
  for (const s of ends) {
    const n = tech ? 3 : 5
    for (let i = 0; i < n; i++) {
      const a = s * (2.68 + i * (1.665 / n)),
        b = a + s * (1.665 / n)
      if (cafe) f.panel((a + b) / 2, 3.27, -2.325, Math.abs(a - b), 0.81, i % 2 ? pearl : trim, fabric)
      else if (tech) f.panel((a + b) / 2, 3.671 - 0.084 * i, -2.325, 0.211, 0.122 + 0.169 * i, trim, light)
      else
        f.face(
          [
            [a, 4.04, -2.325],
            [b, 4.04, -2.325],
            [(a + b) / 2, 3.31, -2.325],
          ],
          [0, 0, -1],
          i % 2 ? pearl : trim,
          fabric,
        )
    }
    if (close)
      sign(
        g,
        vendors[goods],
        s * 4.356,
        3.32,
        0,
        3.83,
        0.743,
        (s * Math.PI) / 2,
        base,
        pearl,
        tech ? "neon" : cafe ? "serif" : "sans",
      )
  }
  if (!close) return
  // Café lamps hang over the protected counter, away from the staff aisle.
  if (cafe)
    for (const x of [-2.25, 0, 2.25]) {
      rod(g, [x, 3.265, -1.24], [x, 2.875, -1.24], 0.023, cocoa)
      g.loft(
        [
          [2.72, 0.225, 0.225, x, -1.24],
          [2.88, 0.057, 0.057, x, -1.24],
        ],
        brass,
        8,
        metal,
      )
      vessel(g, x, 2.707, -1.24, 0.201, 0.032, 0xffe6a4, light)
    }
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.094
    f.box(x, 0.088, 2.079, 1.042, 2.963, 0.038, i % 2 ? material : base, tech ? metal : planks)
  }
}

function concierge(f: Frame, north: boolean, floor: number, close: boolean) {
  const g = f.g
  f.box(0, 0, -1.26, 6.18, 0.177, 1.28, navy, metal)
  f.box(0, 0.177, -1.26, 6.29, 0.769, 1.33, pearl, terrazzo)
  f.box(0, 0.946, -1.26, 6.4, 0.144, 1.42, navy, porcelain)
  f.panel(0, 0.183, -1.929, 6.25, 0.041, aqua, light)
  sign(g, "CONCIERGE", 0, 0.282, -1.932, 3.4, 0.598, 0, pearl, navy)
  f.box(0, 0, 1.54, 4.2, 3.46, 0.42, ink, metal)
  f.panel(0, 0.39, 1.326, 3.96, 2.201, navy, screen)
  sign(g, north ? "NORTH ARCADE" : "SOUTH ARCADE", 0, 2.647, 1.324, 3.98, 0.707, 0, navy, bright, "directory")
  sign(g, "GUEST SERVICES", 0, 1.874, 1.757, 3.96, 0.742, Math.PI, navy, pearl, "directory")
  for (const s of ends) {
    terminal(f, s * 1.85, 1.09, -1.22, close)
    f.box(s * 2.04, 0.07, 1.328, 0.059, 3.25, 0.032, aqua, light)
  }
  // The miniature floor plan uses the same five doors and central axis
  // as the two gallery walls; the amber marker points at this arcade.
  for (const s of ends) {
    f.panel(0, s > 0 ? 1.07 : 1.78, 1.32, 3.46, 0.069, bright, light)
    for (const x of [-1.31, -0.77, 0, 0.77, 1.31]) {
      f.panel(x, s > 0 ? 0.69 : 1.85, 1.318, 0.074, 0.374, bright, light)
    }
  }
  f.panel(0, north ? 1.59 : 1.196, 1.31, 0.352, 0.137, gold, light)
  if (close) {
    for (let i = 0; i < 3; i++) {
      f.panel(0.273 * (i - 1), 2.32, 1.311, 0.174, 0.077, i === floor - 1 ? gold : ice, light)
      f.box(-0.502 + i * 0.383, 1.09, -1.36, 0.292, 0.087, 0.376, i === 1 ? gold : bright, fabric)
    }
  }
}

function topiary(g: Geometry, x: number, variant: number, close: boolean) {
  const n = close ? 10 : 6
  const shade = [0x20704e, 0x5aab50, 0x368b4c][variant % 3]
  vessel(g, x, 0, 0, 0.74, 0.76, variant % 2 ? pearl : 0xbc6541, porcelain)
  rod(g, [x, 0.76, 0], [x, 2.44, 0], 0.087, cocoa, wood)
  if (variant % 3 === 1) {
    g.loft(
      [
        [1.26, 0.34, 0.34, x],
        [1.42, 0.705, 0.705, x],
        [2.61, 0.474, 0.474, x],
        [3.07, 0.045, 0.045, x],
      ],
      shade,
      n,
      foliage,
    )
  } else {
    g.oval([x, 1.89, 0], [0.729, 0.544, 0.729], shade, n, foliage)
    g.oval([x, 2.625, 0], [0.507, 0.445, 0.507], variant % 2 ? lime : 0x6bb950, n, foliage)
  }
  if (!close) return
  vessel(g, x, 0.761, 0, 0.651, 0.027, pandan, foliage)
  for (let j = 0; j < 8; j++) {
    const t = (j * Math.PI) / 4
    g.oval(
      [x + 0.513 * Math.cos(t), 0.835, 0.513 * Math.sin(t)],
      [0.137, 0.083, 0.12],
      j % 3 ? lime : coral,
      5,
      foliage,
    )
  }
}

function garden(f: Frame, tables: boolean, variant: number, close: boolean) {
  const cushion = [pandan, 0xaa4963, 0x327897, 0xd86c32][variant % 4]
  flat(f, 0, 0.014, 0, 9.78, 4.39, 0xb69476, terrazzo)
  flat(f, 0, 0.017, 0, 9.51, 4.15, 0xf4deba, terrazzo)
  for (const s of ends) {
    topiary(f.g, s * 3.76, variant, close)
    if (tables) {
      const x = s * 1.43
      vessel(f.g, x, 0, 0, 0.342, 0.096, ink, metal)
      rod(f.g, [x, 0.093, 0], [x, 0.684, 0], 0.089, brass)
      vessel(f.g, x, 0.677, 0, 0.625, 0.093, pearl, porcelain)
      if (close) {
        vessel(f.g, x, 0.77, 0, 0.107, 0.162, cushion, porcelain)
        f.box(x + 0.282, 0.77, 0, 0.187, 0.045, 0.238, navy, fabric)
      }
      for (const end of ends) {
        const z = end * 1.13
        f.box(x, 0, z, 0.445, 0.376, 0.43, oak)
        f.box(x, 0.376, z, 0.62, 0.11, 0.59, cushion, fabric)
        f.box(x, 0.484, z + end * 0.246, 0.61, 0.446, 0.098, cushion, fabric)
      }
    } else {
      f.box(0, 0, s * 0.81, 5.49, 0.342, 0.643, cocoa)
      f.box(0, 0.342, s * 0.81, 5.58, 0.156, 0.74, cushion, fabric)
      f.box(0, 0.498, s * 0.512, 5.58, 0.412, 0.143, cushion, fabric)
      if (close) for (let i = -2; i <= 2; i++) f.box(i * 1.104, 0.498, s * 0.813, 0.045, 0.12, 0.482, oak)
    }
  }
  if (!tables) {
    f.box(0, 0, 0, 5.58, 0.969, 0.88, oak, planks)
    f.box(0, 0.969, 0, 5.49, 0.219, 0.743, 0x5ca651, foliage)
    if (close)
      for (let j = -6; j <= 6; j++)
        f.g.oval([j * 0.39, 1.17, 0.15 * (j % 2)], [0.204, 0.105, 0.187], j % 3 ? lime : bright, 5, foliage)
  }
}

function cart(f: Frame, flavor: MarketCart["flavor"], close: boolean) {
  const g = f.g,
    base = flavor === "Sorbetes" ? 0xbd354b : flavor === "Taho" ? 0x753d28 : 0x147c72
  const stripe = flavor === "Sorbetes" ? gold : flavor === "Taho" ? 0xf4b582 : 0x99dd72
  const point = (j: number, r: number, h: number): XYZ => [
    r * Math.cos((j * Math.PI) / 6),
    h,
    r * Math.sin((j * Math.PI) / 6),
  ]
  rod(g, [0, 1, 0], [0, 3.32, 0], 0.0475, brass)
  for (let j = 0; j < 12; j++) {
    const a = point(j, 2.11, 2.76),
      b = point(j + 1, 2.11, 2.76)
    const cloth = j % 2 ? pearl : j % 4 ? stripe : base
    f.face([a, b, [0, 3.32, 0]], point(j + 0.5, 0.26, 0.965), cloth, fabric)
    f.face([a, b, point(j + 1, 2.11, 2.56), point(j, 2.11, 2.56)], point(j + 0.5, 1, 0), cloth, fabric)
    if (close && !(j % 2)) rod(g, [0, 3.286, 0], a, 0.022, cocoa, wood, 4)
  }
  f.box(0, 0.322, 0, 3.21, 0.66, 1.12, base, wood)
  f.box(0, 0.981, 0, 3.34, 0.092, 1.29, pearl, metal)
  f.box(0, 0.329, 0, 3.26, 0.076, 1.145, stripe, metal)
  sign(g, flavor, 0, 0.448, -0.564, 1.72, 0.46, 0, base, bright, "serif")
  for (const s of ends) {
    const x = s * 1.207
    rod(g, [x, 0.344, -0.73], [x, 0.344, 0.73], 0.344, ink, metal, 10)
    for (const face of ends) {
      const c = face * 0.734
      for (let i = 0; i < 10; i++) {
        const p = point(i * 1.2, 0.276, 0),
          q = point((i + 1) * 1.2, 0.276, 0)
        f.face(
          [
            [x, 0.344, c],
            [x + p[0], 0.344 + p[2], c],
            [x + q[0], 0.344 + q[2], c],
          ],
          [0, 0, face],
          close && i % 2 ? brass : stripe,
          metal,
        )
      }
    }
    for (const j of [0, 1]) {
      const a = s * (0.41 + 0.768 * j)
      vessel(g, a, 1.073, 0, 0.29, 0.109, 0xb9c6cb, metal)
      vessel(g, a, 1.182, 0, 0.301, 0.048, j ? base : stripe, metal)
      f.box(a, 1.23, 0, 0.137, 0.06, 0.064, cocoa)
    }
  }
}

export const arcadeExhibits: Exhibit[] = arcadeBays.map((bay) => {
  const { u, v, floor } = bay,
    y = levelY(floor)
  const radius = Math.max(
    ...bay.gardens.map((g) => Math.hypot(Math.abs(g.u - u) + 4.89, Math.abs(g.v - v) + 2.195)),
    ...bay.kiosks.map((k) => Math.hypot(Math.abs(k.u - u) + 4.36, Math.abs(k.v - v) + 2.34)),
    bay.cart ? Math.hypot(bay.cart.u - u, bay.cart.v - v) + 2.11 : 0,
  )
  return {
    name: (v > 0 ? "North" : "South") + " Arcade " + floor + " · " + u,
    u,
    v,
    y,
    radius,
    zone: "inside",
    draw(g, detail) {
      if (!detail) return
      const close = detail === 2
      for (const k of bay.kiosks) {
        const local = new Geometry(),
          f = new Frame(local)
        if (k.stock === "desk") concierge(f, v > 0, floor, close)
        else booth(f, k.stock, close)
        g.append(local, k.u, y, k.v, k.sign > 0 ? 0 : Math.PI)
      }
      for (const seat of bay.gardens) {
        const local = new Geometry()
        garden(new Frame(local), seat.tables, seat.variant, close)
        g.append(local, seat.u, y, seat.v)
      }
      if (bay.cart) {
        const local = new Geometry()
        cart(new Frame(local), bay.cart.flavor, close)
        g.append(local, bay.cart.u, y, bay.cart.v, bay.cart.sign > 0 ? 0 : Math.PI)
      }
    },
  }
})
