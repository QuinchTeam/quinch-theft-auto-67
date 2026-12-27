import type { Lot } from "../../../../../shared/metro/blocks.js"
import { branchAt, type Branch } from "../../../../../shared/metro/chains.js"
import { door, furnish, lobby, wall } from "../../../../../shared/metro/interiors.js"
import type { Geometry, XYZ } from "../../../rendering/geometry.js"
import { Frame, light, metal } from "../../../rendering/frame.js"
import { finish } from "./material.js"
import { label } from "./signs.js"
import { plaque } from "./galleries.js"
import { fitShop } from "./fixtures.js"

// A late-night convenience store and a chicken restaurant share openings with
// the other shops. Each chain has curbside, corner and canopy frontages.
const white = 0xfff7df,
  red = 0xcb1428,
  green = 0x047154,
  orange = 0xfa7330
const black = 0x292d34,
  steel = 0x777e82,
  honey = 0xf7ae37,
  walnut = 0x814431
const bar = (f: Frame, a: XYZ, b: XYZ, r: number, ink: number) =>
  f.g.tube(f.at(...a), f.at(...b), r, r, ink, 5, finish.pipe, finish.pipe)

function stripes(f: Frame, x: number, y: number, z: number, w: number, h: number) {
  for (const [i, ink] of [green, red, orange].entries())
    f.panel(x, y + (h * i) / 3, z, w, h / 3 + 0.001, ink, finish.neon)
}

// Wrap a sign round a projecting drum. Facets also carry its stainless
// steel rim. There is no flat slice floating in front of the corner.
function bullnose(f: Frame, x: number, y: number, z: number, r: number, h: number, ink: number) {
  f.g.tube(f.at(x, y, z), f.at(x, y + h, z), r, r, ink, 14, finish.lacquer, finish.lacquer)
  for (const v of [y, y + h])
    f.g.tube(
      f.at(x, v - 0.031, z),
      f.at(x, v + 0.03, z),
      r + 0.04,
      r + 0.04,
      white,
      14,
      finish.frame,
      finish.frame,
    )
}

function fascia(f: Frame, site: Branch, d: 1 | 2) {
  const { lot: b, brand, variant } = site
  const store = brand === "7-Eleven"
  const w = b.width
  const side = variant === 1 ? -1 : 1
  const x = variant === 0 ? 0 : side * Math.min(w * 0.19, (w - 6.3) / 2)
  const main = store ? green : red
  const extent = variant === 2 ? 1.74 : variant === 1 ? 1.15 : 0.81
  const signW = Math.min(w * 0.51, store ? 4.82 : 5.75)
  const ink = store ? white : red
  f.box(0, 2.878, -extent / 2, w + 0.08, 0.172, extent + 0.08, steel, finish.panel)
  f.box(0, 3.05, -extent + 0.132, w + 0.12, 1.39, 0.31, ink, finish.lacquer)
  f.box(0, 4.412, -extent / 2, w + 0.18, 0.11, extent + 0.18, white, finish.frame)
  if (store) stripes(f, 0, 3.19, -extent - 0.028, w + 0.12, 0.965)
  else {
    f.box(0, 3.017, -extent - 0.038, w + 0.11, 0.102, 0.075, honey, finish.lacquer)
    f.box(0, 4.24, -extent - 0.017, w + 0.11, 0.075, 0.06, 0xe0473c, finish.neon)
  }
  if (!store && variant === 0) {
    // A retro red crown with a shallow round canopy over the main entrance.
    bullnose(f, 0, 2.869, -0.184, 1.242, 0.211, red)
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.652
      f.box(x, 4.451, -0.221, 0.655, 1.51 - 0.081 * i * i, 0.43, red, finish.lacquer)
    }
  }
  if (variant === 1) {
    const postX = side * (w / 2 - 0.66)
    bullnose(f, postX, 0.12, -0.124, 0.57, 4.47, main)
    const a = new Frame(f.g, side > 0 ? 1 : 3, w / 2)
    const at = side * (2.62 - b.depth / 2)
    a.box(at, 3.05, -0.201, 5.26, 1.39, 0.42, ink, finish.panel)
    if (store) stripes(a, at, 3.24, -0.417, 5.26, 0.95)
    label(a, brand, at, 3.06, -0.451, 3.7, 1.36)
  }
  const base = variant === 2 ? 3.18 : 3.028
  const size = variant === 2 ? 1.61 : 1.426
  f.box(x, base - 0.068, -extent - 0.119, signW + 0.21, size + 0.13, 0.215, ink, finish.frame)
  label(f, brand, x, base, -extent - 0.237, signW, size)
  if (d === 1) return
  const n = Math.max(3, Math.ceil(w / 3.68))
  for (let i = 0; i <= n; i++) {
    const u = (i / n - 0.5) * (w - 0.28)
    f.box(u, 2.817, -extent / 2, 0.091, 0.105, extent, black, metal)
    f.box(u, 3.058, -0.116, 0.133, 1.373, 0.204, steel, metal)
    bar(f, [u, 3.1, -0.13], [u, 4.36, -extent + 0.137], 0.049, steel)
    if (i < n) f.box(u + (w - 0.28) / (2 * n), 2.847, -extent / 2, 1.51, 0.04, 0.11, 0xffebaf, light)
  }
  if (variant === 2) {
    for (const side of [-1, 1]) {
      const x = side * (w / 2 - 0.39)
      f.box(x, 0, -0.184, 0.8, 4.89, 0.45, store ? green : walnut, finish.boards)
      for (let j = -1; j <= 1; j++)
        f.box(x + j * 0.202, 0.14, -0.46, 0.091, 4.66, 0.104, store ? white : honey, finish.frame)
    }
  }
}

// Brass hangers and two tension struts attach the perpendicular blade to
// the post. Both faces are readable when walking along the shopfront.
function blade(f: Frame, site: Branch) {
  const { lot: b, brand, variant } = site
  const side = variant === 1 ? 1 : -1
  const x = side * (b.width / 2 - 0.6),
    reach = 2.34
  const z = b.depth / 2 + reach / 2 + 0.11
  const ink = brand === "7-Eleven" ? green : red
  f.box(x, 4.58, -0.14, 0.21, 1.69, 0.23, steel, metal)
  for (const i of [4.78, 5.67]) {
    f.box(x, i, -reach / 2, 0.104, 0.118, reach, steel, metal)
    bar(f, [x, i + 0.05, -reach + 0.04], [x, i + 0.51, -0.143], 0.045, steel)
  }
  f.box(x, 4.83, -reach / 2 - 0.11, 0.184, 0.88, reach - 0.31, ink, finish.lacquer)
  for (const s of [-1, 1]) {
    const frame = new Frame(f.g, s > 0 ? 1 : 3)
    label(frame, brand, -s * z, 4.865, -s * x - 0.101, reach - 0.37, 0.79)
  }
}

function counterWindow(f: Frame, b: Lot, side: number, store: boolean, d: 1 | 2) {
  const span = (b.width - door(b)) / 2
  const middle = (side * (b.width + door(b))) / 4
  const ink = store ? green : red
  f.box(middle, 0, wall / 2, span, 0.54, wall, store ? white : 0x965140, store ? finish.tiles : finish.bricks)
  f.box(middle, 2.65, wall / 2, span, lobby - 2.65, wall, ink, finish.panel)
  f.box(middle, 0.53, 0.06, span, 0.08, 0.42, black, finish.stone)
  f.box(middle, 2.592, 0.052, span, 0.083, 0.285, black, metal)
  // Mount the hours or menu on the cashier's window. A board suspended
  // over the doorway obscures the third-person camera as it passes under.
  if (side < 0) {
    f.box(middle, 2.221, -0.131, 1.67, 0.6, 0.112, ink, metal)
    label(f, store ? "24 HOURS" : "Chickenjoy", middle, 2.257, -0.194, 1.59, 0.52)
  }
  const n = Math.max(2, Math.round((span - 0.36) / 1.56))
  const unit = (span - 0.36) / n
  for (let j = 0; j <= n; j++) {
    const x = middle + (j - n / 2) * unit
    f.box(x, 0.51, 0.028, j === 0 || j === n ? 0.157 : 0.068, 2.17, 0.17, black, metal)
    if (j === n) continue
    const u = x + unit / 2
    // Low and high panes frame a clear view of actual shelves and tables.
    f.panel(u, 0.611, 0.044, unit - 0.036, 0.441, 0x578089, finish.window)
    f.panel(u, 1.053, 0.044, unit - 0.036, 1.247, 0x7393a0, finish.display)
    f.panel(u, 2.3, 0.044, unit - 0.036, 0.28, 0x60949c, finish.window)
    f.box(u, 1.052, 0.032, unit, 0.062, 0.093, steel, metal)
    if (store) stripes(f, u, 1.1, -0.037, unit, 0.127)
    else f.panel(u, 1.1, -0.041, unit, 0.104, ink, finish.neon)
    if (d === 2) {
      f.box(u, 2.241, 0.019, unit, 0.075, 0.07, black, finish.frame)
      if ((j + b.id + (side > 0 ? 1 : 0)) % 3 === 1)
        label(
          f,
          store ? (side > 0 ? "Coffee" : "Ice") : side > 0 ? "Yumburger" : "Palabok",
          u,
          1.5,
          -0.061,
          unit * 0.81,
          0.56,
        )
    }
  }
  const edge = side * (door(b) / 2 + 0.082)
  f.box(edge, 0, -0.046, 0.177, 2.809, 0.192, white, finish.frame)
  f.box(edge, 1, -0.18, 0.056, 0.57, 0.095, steel, finish.frame)
  f.box(side * (b.width / 2 - 0.18), 0.04, -0.099, 0.36, 2.94, 0.276, ink, finish.stucco)
  if (d === 2 && store) f.box(middle, 0.253, -0.031, span, 0.061, 0.046, green, finish.neon)
}

export function branch(g: Geometry, b: Lot, d: 1 | 2) {
  const site = branchAt(b)
  if (!site) return false
  const f = new Frame(g, 0, b.depth / 2)
  const store = site.brand === "7-Eleven"
  fascia(f, site, d)
  for (const sign of [-1, 1]) counterWindow(f, b, sign, store, d)
  f.box(0, 2.65, wall / 2, door(b), lobby - 2.65, wall, store ? white : red, finish.panel)
  if (b.through) {
    const rear = new Frame(g, 2, b.depth / 2)
    rear.box(0, 3.02, -0.068, 4.342, 1.446, 0.224, store ? green : red, metal)
    label(rear, site.brand, 0, 3.086, -0.189, 4.174, 1.329)
  }
  if (d === 2) blade(f, site)
  if (d === 2) fitShop(g, site, false)
  return true
}

const stock = [0xffdd71, 0xd94528, 0x5b913e, 0x47a9bf, 0xd7607b, 0xed8d32, 0xd3c9ab, 0x508275]

// Low product shelves fit within the solid window sill. The cashier and
// menu mounts use the actual counter from the shared furnishing survey.
export function shopCloseup(g: Geometry, site: Branch) {
  fitShop(g, site, true)
  const { lot: b, variant, brand } = site
  const store = brand === "7-Eleven"
  const f = new Frame(g, 0, b.depth / 2)
  const inside = new Frame(g)
  const main = store ? green : red
  const span = (b.width - door(b)) / 2
  const middle = (b.width + door(b)) / 4
  const side = variant === 1 ? -1 : 1
  // Bands of shop tile and a staff service door close off the back of
  // dead-end shops. A through shop leaves its actual rear exit clear.
  if (!b.through) {
    const v = b.depth - wall
    f.panel(0, 0.07, v - 0.013, b.width - wall * 2, 1.222, main, finish.tiles)
    f.box(0, 1.27, v - 0.031, b.width - wall * 2, 0.091, 0.063, store ? orange : honey, finish.frame)
    f.box(0, 0.04, v - 0.066, 1.54, 2.53, 0.146, steel, metal)
    f.panel(0, 0.06, v - 0.146, 1.348, 2.414, 0x3b4646, finish.panel)
    f.box(0, 1.24, v - 0.163, 0.814, 0.888, 0.077, black, finish.frame)
    f.panel(0, 1.303, v - 0.209, 0.707, 0.759, 0x83a8a4, finish.window)
    f.box(0, 0.945, v - 0.21, 1.218, 0.098, 0.143, steel, metal)
    const name = store ? "Rice Meals" : "Salamat!"
    for (const s of [-1, 1]) {
      const u = s * b.width * 0.275
      const w = Math.min(b.width * 0.31, 5.28)
      f.box(u, 2.62, v - 0.112, w + 0.128, 1.255, 0.21, black, metal)
      label(f, s > 0 ? brand : name, u, 2.69, v - 0.23, w, 1.114)
      for (const side of [-1, 1])
        f.box(u + side * w * 0.43, 3.84, v - 0.075, 0.077, 0.501, 0.112, steel, metal)
    }
  } else {
    f.box(0, 3.18, b.depth - 0.117, 1.64, 0.694, 0.128, black, metal)
    label(f, "EXIT", 0, 3.24, b.depth - 0.191, 1.51, 0.564)
  }
  plaque(f, b.id + 1, -side * (b.width / 2 - 0.45), 1.92, -0.292, 0.22)
  f.box(0, 0.024, -0.16, Math.min(door(b) - 0.2, 3.16), 0.029, 1.08, main, finish.tiles)
  for (let j = -3; j <= 3; j++)
    f.box(0, 0.052, j * 0.124 - 0.16, Math.min(door(b) - 0.28, 3.09), 0.006, 0.028, black, finish.panel)
  for (const s of [-1, 1]) {
    const x = s * middle
    const sign = new Frame(g, s > 0 ? 3 : 1)
    const title = store ? (s > 0 ? "Merienda" : "Cold Drinks") : s > 0 ? "Palabok" : "Yumburger"
    const band = b.width / 2 - wall
    sign.panel(0, 0.08, band - 0.016, b.depth - 0.83, 1.21, main, finish.tiles)
    sign.panel(0, 1.28, band - 0.019, b.depth - 0.82, 0.084, store ? orange : honey, finish.neon)
    label(sign, title, 0, 2.164, band - 0.077, 4.68, 1.58)
    sign.box(0, 2.08, band - 0.034, 4.89, 1.74, 0.078, black, metal)
    for (let j = -1; j <= 1; j++) {
      const u = s * door(b) * 0.47,
        v = (j * 2 + 3) * b.depth * 0.15
      f.box(u, 3.48, v, 0.071, 0.82, 0.071, black, metal)
      if (store) {
        f.box(u, 3.42, v, 1.69, 0.116, 0.27, white, finish.panel)
        f.box(u, 3.35, v, 1.64, 0.065, 0.22, 0xfff798, light)
      } else {
        f.g.tube(f.at(u, 3.293, v), f.at(u, 3.696, v), 0.338, 0.142, red, 9, finish.lacquer, finish.lacquer)
        f.oval([u, 3.285, v], [0.25, 0.091, 0.25], 0xffcd68, 6, light)
      }
    }
    if (store) {
      const width = Math.min(span * 0.77, 2.46)
      const columns = Math.max(6, Math.floor(width * 6.2))
      const unit = width / columns
      for (let r = 0; r < 3; r++) {
        const y = 0.74 + r * 0.36
        f.box(x, y, 0.205, width + 0.07, 0.06, 0.18, white, finish.frame)
        for (let k = 0; k < columns; k++) {
          const u = x + (k + 0.5 - columns / 2) * unit
          const h = 0.136 + ((b.id + k + r * 2) % 5) * 0.026
          const ink = stock[(Math.floor(k / 3) + r * 2 + variant) % stock.length]
          f.box(u, y + 0.06, 0.19, unit * 0.879, h, 0.107, ink, finish.lacquer)
          f.panel(u, y + 0.095, 0.131, unit * 0.81, 0.048, white, finish.boards)
        }
      }
    } else {
      const w = Math.min(1.03, span * 0.28)
      for (const k of [-1, 1]) {
        const u = x + k * span * 0.214
        f.box(u, 0.56, 0.191, w, 0.704, 0.052, honey, finish.panel)
        f.panel(u, 0.597, 0.16, w - 0.08, 0.624, red, finish.lacquer)
        f.oval([u, 0.95, 0.103], [w * 0.32, 0.156, 0.041], 0xeb8a2b, 6, finish.boards)
        f.oval([u - 0.083, 1, 0.08], [w * 0.163, 0.132, 0.049], 0xffbc5d, 5, finish.boards)
        f.panel(u, 0.706, 0.142, w * 0.694, 0.054, white, light)
        f.panel(u, 0.661, 0.141, w * 0.426, 0.029, honey, light)
      }
    }
  }
  const counter = furnish(b).find((o) => o.type === "counter")
  if (counter) {
    const { x, z, width, depth, height } = counter
    const length = Math.max(width, depth)
    inside.box(x, height + 0.004, z, 0.53, 0.087, 0.411, black, finish.panel)
    inside.box(x, height + 0.09, z, 0.132, 0.31, 0.116, black, finish.frame)
    inside.box(x, height + 0.32, z, 0.636, 0.426, 0.075, black, finish.frame)
    inside.panel(x, height + 0.364, z - 0.046, 0.56, 0.341, store ? 0x8cedc8 : 0xffad6f, light)
    inside.box(x, height * 0.47, z - depth / 2 - 0.025, width * 0.876, 0.161, 0.061, main, finish.lacquer)
    if (!store) {
      const a = new Frame(g, 1)
      const span = Math.min(length, 5.8)
      for (let j = 0; j < 3; j++) {
        const u = z + ((j - 1) * span) / 3
        a.box(u, 2.28, -x, span / 3 - 0.04, 0.96, 0.122, black, metal)
        label(a, ["Order Here", "Chickenjoy", "Pick Up"][j], u, 2.34, -x - 0.074, span / 3 - 0.12, 0.832)
        a.box(u, 3.19, -x, 0.068, 1.16, 0.084, steel, metal)
      }
    }
  }
}
