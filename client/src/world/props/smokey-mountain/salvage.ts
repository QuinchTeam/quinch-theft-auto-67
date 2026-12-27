import { concrete, glass, metal, planks, wood } from "../../../rendering/frame.js"
import { Kit } from "./kit.js"
import {
  ash,
  birch,
  brass,
  cloth,
  frost,
  iron,
  lead,
  moss,
  ochre,
  oil,
  ore,
  red,
  rust,
  snow,
  soot,
  tin,
} from "../../palettes/smokey-mountain.js"
import type { Detail } from "../../../rendering/lod.js"

export const scrap = [
  rust,
  oil,
  0x7a5540,
  0x22313c,
  tin,
  0x77695c,
  0xbb8b60,
  0x393b39,
  0x6e8183,
  ash,
  lead,
  0x985039,
  iron,
  0xb2916e,
  0x6c634e,
  0xc5b79d,
  0x636566,
  0xa14029,
]
const plastics = [
  0x1d2632, 0x424b45, 0x293238, 0x60666d, 0x5d7181, 0x212426, 0x3d3635, 0xbdbdb3, 0x343335, 0x212127,
]
const paint = [cloth, 0x518185, ochre, 0x837252, 0xa35238, 0x46889a, moss, red]

export function drum(g: Kit, tint: number, cold: boolean, burning = false) {
  const h = burning ? 1.04 : 1.17,
    r = burning ? 0.54 : 0.44
  const n = g.detail === 2 ? 12 : 7
  g.g.loft(
    [
      [0, r, r],
      [h, r, r],
      [h, 0, 0],
    ],
    tint,
    n,
    metal,
  )
  if (!g.detail) return
  for (const t of [0.08, 0.33, 0.71, 0.95]) {
    g.g.loft(
      [
        [t * h, r + 0.018, r + 0.018],
        [t * h + 0.056, r + 0.018, r + 0.018],
      ],
      iron,
      n,
      metal,
    )
  }
  g.g.loft(
    [
      [h + 0.01, r * 0.86, r * 0.86],
      [h + 0.01, 0, 0],
    ],
    burning ? soot : cold ? snow : lead,
    n,
  )
  if (burning) {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.5
      g.beam(
        [-0.24 * Math.sin(a), h - 0.17, -0.26 * Math.cos(a)],
        [0.51 * Math.sin(a), h + 0.32, 0.47 * Math.cos(a)],
        0.072,
        ore,
      )
    }
  } else if (g.detail === 2) {
    g.pole(0.23, 0.12, h - 0.01, 0.067, 0.074, iron)
    g.sheet(0, 0.43, -r - 0.004, 0.32, 0.23, 0, 0, birch, 0)
    g.slab([-0.09, 0.48, -r - 0.009], [0.09, 0.62, -r - 0.009], 0.045, red)
    g.slab([-0.09, 0.62, -r - 0.009], [0.09, 0.48, -r - 0.009], 0.045, red)
  }
}

export function pallet(g: Kit, y: number, w: number, d: number) {
  for (const x of [-0.44, 0, 0.44]) g.box(x * w, y, 0, 0.12, 0.15, d, ore, wood)
  for (let i = -3; i <= 3; i++)
    g.box(0, y + 0.15, (i * d) / 7, w, 0.08, d / 8.4, i % 2 === 0 ? brass : birch, planks)
}

function sack(g: Kit, tint: number, cold: boolean) {
  g.g.loft(
    [
      [-0.05, 0.26, 0.29],
      [0.14, 0.43, 0.4],
      [0.41, 0.39, 0.37, 0.066],
      [0.68, 0.21, 0.24, 0.014],
      [0.77, 0.05, 0.05, 0.086],
      [0.89, 0.14, 0.12, 0.04],
      [0.87, 0, 0, 0.067],
    ],
    tint,
    g.detail === 2 ? 8 : 6,
    0,
  )
  if (cold)
    g.g.loft(
      [
        [0.55, 0.33, 0.32, 0.054],
        [0.69, 0.21, 0.24, 0.01],
        [0.77, 0.05, 0.05, 0.08],
      ],
      snow,
      6,
    )
  if (g.detail === 2) {
    g.g.loft(
      [
        [0.74, 0.094, 0.086, 0.076],
        [0.79, 0.094, 0.086, 0.076],
      ],
      brass,
      7,
    )
    g.slab([0.35, 0.37, -0.21], [0.08, 0.75, 0], 0.026, iron)
  }
}
function carton(g: Kit, tint: number, cold: boolean, open: boolean) {
  const h = 0.73
  if (open && g.detail === 2) {
    for (const s of [-1, 1]) {
      g.box(0.48 * s, 0, 0, 0.03, h, 0.78, tint, 0)
      g.box(0, 0, s * 0.38, 0.98, h, 0.04, tint, 0)
      g.sheet(0, h, s * 0.38, 0.98, 0.31, 0, s * 0.22, tint, 0)
    }
    g.box(0, 0, 0, 0.92, 0.32, 0.76, ore, 0)
  } else {
    g.box(0, 0, 0, 1, h, 0.78, tint, 0)
    g.box(0, 0.4, 0, 0.12, 0.344, 0.797, 0xdec9a9, 0)
  }
  if (g.detail === 2) {
    g.panel(-0.26, 0.34, -0.405, 0.25, 0.16, 0xe5dac1)
    for (let i = 0; i < 5; i++) g.panel(-0.34 + i * 0.03, 0.38, -0.408, 0.018, 0.068, iron)
  }
  if (cold) g.box(0, h - 0.015, 0.04, 0.99, 0.11, 0.73, snow, 0)
}
function appliance(g: Kit, tv: boolean, cold: boolean) {
  const tint = tv ? 0x45362e : 0xc6b99b,
    h = tv ? 0.86 : 1.28
  g.box(0, 0, 0, 1.1, h, 0.94, tint, metal)
  if (tv) {
    g.box(-0.09, 0.09, -0.47, 0.8, 0.68, 0.11, soot, 0)
    g.box(-0.09, 0.133, -0.53, 0.71, 0.58, 0.03, 0x5e8584, glass)
    for (const y of [0.53, 0.68]) g.oval([0.414, y, -0.493], [0.082, 0.082, 0.03], ash, 5)
    if (g.detail === 2) {
      g.slab([-0.35, 0.69, -0.557], [0.09, 0.38, -0.557], 0.012, soot)
      g.slab([0.09, 0.38, -0.557], [-0.02, 0.17, -0.557], 0.024, soot)
      for (let i = 0; i < 5; i++) g.panel(0.41, 0.14 + i * 0.057, -0.485, 0.15, 0.024, soot)
      for (const s of [-1, 1])
        g.beam([0.23, 0.83, 0.3], [s * 0.39, 0.96 + 0.64 * (s < 0 ? 0.3 : 1), 0.4], 0.013, iron)
    }
  } else {
    g.box(0, 0.98, -0.49, 1.07, 0.2, 0.085, ash, metal)
    g.g.tube([0, 0.51, -0.47], [0, 0.51, -0.54], 0.38, 0.38, lead, 9)
    g.g.tube([0, 0.51, -0.54], [0, 0.51, -0.548], 0.38, 0, oil, 9)
    if (g.detail === 2) {
      g.arch(0, 0.51, -0.55, 0.36, 0.36, 0.055, tin, 10)
      g.oval([0.35, 1.08, -0.54], [0.092, 0.092, 0.055], soot)
      g.box(-0.23, 1.04, -0.54, 0.4, 0.082, 0.012, lead)
      g.sheet(-0.43, 0.03, -0.48, 0.16, 0.32, 0.04, 0, rust)
    }
  }
  if (cold) g.box(0, h, 0, 1.13, 0.13, 0.96, snow, 0)
}
function wheel(g: Kit, cold: boolean) {
  g.g.loft(
    [
      [0.04, 0.26, 0.26],
      [0.04, 0.53, 0.53],
      [0.31, 0.53, 0.53],
      [0.33, 0.27, 0.27],
      [0.04, 0.26, 0.26],
    ],
    soot,
    11,
  )
  if (cold)
    g.g.loft(
      [
        [0.31, 0.52, 0.52],
        [0.39, 0.49, 0.49],
        [0.39, 0.23, 0.23],
      ],
      snow,
      10,
    )
  if (g.detail === 2) {
    for (const y of [0.1, 0.24])
      g.g.loft(
        [
          [y, 0.54, 0.54],
          [y + 0.039, 0.54, 0.54],
        ],
        0x30333a,
        11,
      )
  }
}
function bottle(g: Kit, tint: number, cold: boolean) {
  g.g.loft(
    [
      [0, 0.11, 0.11],
      [0.25, 0.11, 0.11],
      [0.34, 0.05, 0.05],
      [0.44, 0.05, 0.05],
      [0.44, 0, 0],
    ],
    tint,
    6,
    glass,
  )
  if (g.detail === 2) {
    g.g.loft(
      [
        [0.07, 0.114, 0.114],
        [0.21, 0.114, 0.114],
      ],
      cold ? frost : 0xd3c4a5,
      6,
    )
    g.g.loft(
      [
        [0.412, 0.057, 0.057],
        [0.466, 0.057, 0.057],
        [0.466, 0, 0],
      ],
      red,
      6,
    )
  }
}
function crate(g: Kit, tint: number, cold: boolean) {
  g.box(0, 0, 0, 1.04, 0.62, 0.73, tint, planks)
  for (const y of [0.05, 0.49]) g.box(0, y, 0, 1.1, 0.1, 0.78, ore, wood)
  if (g.detail === 2) g.slab([-0.5, 0.05, -0.395], [0.5, 0.5, -0.395], 0.077, birch)
  if (cold) g.box(0, 0.595, 0, 1.1, 0.14, 0.75, snow, 0)
}

// Reuse small meshes across the landfill. The terrain batches them into cells
// after applying each object's own position and angle, including the snow line.
const library = new Map<number, Kit>()
export function junk(detail: Detail, index: number, cold: boolean) {
  const variant = Math.floor(index) % 144
  const key = variant + 144 * (detail + (cold ? 3 : 0))
  const known = library.get(key)
  if (known) return known
  const g = new Kit(detail),
    tint = paint[Math.floor(variant / 16) % paint.length]
  switch (variant % 16) {
    case 2:
    case 13:
      carton(g, [brass, 0x986949, 0xbc9066][variant % 3], cold, variant % 5 === 2)
      break
    case 3:
    case 11:
      wheel(g, cold)
      break
    case 4:
    case 6:
      drum(g, tint, cold)
      break
    case 5:
      appliance(g, variant % 3 !== 0, cold)
      break
    case 8:
      crate(g, tint, cold)
      break
    case 12:
      bottle(g, tint, cold)
      break
    case 14: {
      g.sheet(0, -0.12, -0.43, 1.32, 0.5, 0.26, 1.04, tint)
      g.box(0.04, -0.12, 0.24, 1.06, 0.29, 0.62, oil, concrete)
      if (cold) g.sheet(0, 0.02, -0.29, 1.29, 0.45, 0.25, 0.92, snow, 0)
      break
    }
    default:
      sack(g, plastics[Math.floor(variant / 3) % plastics.length], cold)
  }
  library.set(key, g)
  return g
}
