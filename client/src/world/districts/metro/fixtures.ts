import type { Branch } from "../../../../../shared/metro/chains.js"
import { furnish, type Item } from "../../../../../shared/metro/interiors.js"
import { Frame, light, metal } from "../../../rendering/frame.js"
import type { Geometry } from "../../../rendering/geometry.js"
import { finish } from "./material.js"
import { label } from "./signs.js"

const red = 0xc12728,
  golden = 0xf2ab32,
  cream = 0xf6e6c7,
  wine = 0x732432
const green = 0x125539,
  aqua = 0x48c2a1,
  dark = 0x303339,
  silver = 0xa3afb0
const packets = [0xfba143, 0xb84432, 0x49ae91, 0xdfb44b, 0x738ac7, 0xc66a91, 0x509051, 0xf7f1c3]

function booth(f: Frame, o: Item, trim: boolean, i: number) {
  const { x, z, width: w, depth: d } = o
  if (trim) {
    f.box(x, 0.792, z, 0.82, 0.024, 0.55, red, finish.lacquer)
    f.oval([x - 0.14, 0.853, z], [0.187, 0.054, 0.196], cream, 6, finish.lacquer)
    f.oval([x - 0.14, 0.89, z], [0.122, 0.067, 0.115], 0xcd7730, 5, finish.boards)
    f.g.tube(
      f.at(x + 0.224, 0.807, z + 0.088),
      f.at(x + 0.224, 1.034, z + 0.088),
      0.062,
      0.08,
      red,
      7,
      finish.lacquer,
      finish.lacquer,
    )
    f.box(x + 0.224, 1.032, z + 0.088, 0.159, 0.024, 0.151, cream, finish.frame)
    f.box(x + 0.232, 1.052, z + 0.088, 0.014, 0.124, 0.014, red, finish.frame)
    for (const s of [-1, 1]) {
      const v = z + s * (d / 2 - 0.066)
      f.box(x, 0.99, v, w + 0.024, 0.045, 0.18, golden, finish.frame)
      for (const sign of [-1, 1])
        f.box(x + sign * w * 0.32, 0.49, v - s * 0.085, 0.024, 0.49, 0.036, cream, finish.lacquer)
    }
    return
  }
  // Opposing benches share a pedestal table and leave the aisle side open.
  for (const s of [-1, 1]) {
    const v = z + s * (d / 2 - 0.257)
    f.box(x, 0, v, w - 0.14, 0.368, 0.43, dark, finish.panel)
    f.box(x, 0.36, v, w, 0.128, 0.532, i % 3 ? red : wine, finish.lacquer)
    f.box(x, 0.46, z + s * (d / 2 - 0.066), w, 0.56, 0.153, i % 3 ? wine : red, finish.lacquer)
  }
  f.box(x, 0, z, 0.18, 0.73, 0.22, silver, metal)
  f.box(x, 0.718, z, w - 0.092, 0.074, 0.747, cream, finish.boards)
}

function rack(g: Geometry, o: Item, trim: boolean, seq: number) {
  const { x, z, depth: d, width: w, height: h } = o
  if (!trim) {
    const f = new Frame(g)
    f.box(x, 0, z, w, 0.16, d, dark, finish.panel)
    f.box(x, 0.152, z, 0.095, h - 0.152, d - 0.16, silver, finish.panel)
    for (let i = 1; i <= 3; i++) f.box(x, 0.128 + i * 0.358, z, w, 0.047, d - 0.17, cream, finish.frame)
    for (const s of [-1, 1]) {
      const v = z + s * (d / 2 - 0.051)
      f.box(x, 0.145, v, w + 0.012, h - 0.145, 0.109, green, finish.lacquer)
      f.box(x, 1.33, v, w + 0.028, 0.14, 0.119, cream, finish.frame)
    }
    return
  }
  // Single strips for the shelf lips. Short runs of similar colours read
  // as grouped packages even at the low resolution of the game canvas.
  const n = Math.min(10, Math.ceil((d - 0.2) / 0.334))
  const size = (d - 0.21) / n
  for (const s of [-1, 1]) {
    const a = new Frame(g, s > 0 ? 1 : 3)
    const v = -s * x - w / 2
    for (let j = 0; j < 4; j++) {
      const y = 0.178 + j * 0.358
      a.panel(s * z, y - 0.051, v - 0.003, d - 0.2, 0.052, j % 2 ? red : green, finish.lacquer)
      for (let i = 0; i < n; i++) {
        const u = s * z + (i + 0.5 - n / 2) * size
        const paint = packets[(Math.floor(i / 2) + j * 3 + seq) % packets.length]
        const height = 0.178 + ((i + j + seq) % 4) * 0.033
        a.box(u, y, v + 0.196, size * 0.91, height, 0.246, paint, finish.lacquer)
        a.panel(u, y + 0.059, v + 0.066, size * 0.795, 0.061, cream, finish.frame)
      }
    }
  }
}

function cooler(g: Geometry, o: Item, trim: boolean) {
  const side = o.width < o.depth
  const f = new Frame(g, side ? 1 : 0)
  const { x, z, height: h } = o
  const u = side ? z : x,
    w = Math.max(o.width, o.depth),
    d = Math.min(o.width, o.depth)
  const v = (side ? -x : z) - d / 2
  if (!trim) {
    f.box(u, 0, v + d * 0.5, w, h, d, dark, finish.panel)
    f.box(u, h - 0.382, v, w, 0.378, 0.084, side ? red : green, finish.lacquer)
    label(f, side ? "Cold Drinks" : x > 0 ? "Ice" : "Coffee", u, h - 0.356, v - 0.05, 1.26, 0.306)
    f.panel(u, 0.14, v - 0.008, w - 0.103, h - 0.55, 0x426877, finish.window)
    return
  }
  const n = Math.max(2, Math.round(w / 1.03))
  for (let j = 0; j < n; j++) {
    const at = u + ((j + 0.5) / n - 0.5) * w
    f.box(at - w / (2 * n) + 0.027, 0.08, v - 0.059, 0.061, h - 0.406, 0.117, silver, metal)
    f.box(at + w / (2 * n) - 0.09, 0.69, v - 0.134, 0.048, 0.526, 0.094, silver, metal)
    f.box(at, 1.765, v - 0.068, w / n - 0.11, 0.054, 0.038, 0xd4f7fc, light)
    for (let k = 0; k < 4; k++) {
      const y = 0.21 + k * 0.388
      f.box(at, y, v - 0.064, w / n - 0.08, 0.044, 0.104, 0x859899, metal)
      for (let i = -1; i <= 1; i++) {
        const top = packets[(j * 3 + k + 1) % packets.length]
        const p = at + (i * w) / (n * 4)
        f.panel(p, y + 0.049, v - 0.057, w / (n * 5), 0.232, top, finish.lacquer)
        f.panel(p, y + 0.173, v - 0.063, w / (n * 5), 0.043, cream, finish.lacquer)
      }
    }
    f.panel(at, 0.164, v - 0.097, w / n - 0.087, h - 0.593, 0x86acaf, finish.display)
  }
}

// Draw substantial fixtures with the room. Add products, glass and small
// hardware when near enough to see them through the display windows.
export function fitShop(g: Geometry, site: Branch, trim: boolean) {
  const f = new Frame(g)
  const store = site.brand === "7-Eleven"
  for (const [i, o] of furnish(site.lot).entries()) {
    const { x, z, width: w, depth: d, height: h } = o
    switch (o.type) {
      case "table":
        booth(f, o, trim, i + site.variant)
        break
      case "chiller":
        cooler(g, o, trim)
        break
      case "shelf":
        rack(g, o, trim, i + site.variant)
        break
      case "cabinet":
        if (!trim) {
          f.box(x, 0, z, w, 0.132, d, dark, metal)
          f.box(x, 0.12, z, 0.28, h - 0.2, 0.229, cream, finish.frame)
          f.box(x, 0.804, z, w, h - 0.804, 0.257, red, finish.lacquer)
          f.panel(x, 0.845, z - 0.139, w - 0.096, 0.96, 0xe0b67f, finish.screen)
        } else {
          label(f, "Order Here", x, 1.514, z - 0.142, 0.593, 0.22)
          f.box(x, 0.848, z - 0.169, 0.19, 0.072, 0.139, dark, metal)
        }
        break
      case "counter":
        if (!trim) {
          f.box(x, 0, z, w, h - 0.105, d, store ? green : 0x895341, store ? finish.tiles : finish.boards)
          f.box(x, h - 0.132, z, w + 0.053, 0.132, d + 0.074, cream, finish.stone)
          f.box(x, h - 0.225, z, w + 0.032, 0.085, d + 0.034, store ? aqua : golden, finish.neon)
        } else if (!store) {
          for (const side of [-1, 1]) {
            const v = z + side * d * 0.32
            f.box(x, h, v, w * 0.86, 0.05, 0.768, red, finish.lacquer)
            f.box(x, h + 0.05, v, 0.62, 0.422, 0.51, cream, finish.panel)
            f.box(x, h + 0.442, v, 0.64, 0.059, 0.53, red, finish.lacquer)
            f.box(x + 0.3, h + 0.19, v, 0.039, 0.086, 0.516, golden, finish.frame)
          }
        }
    }
  }
}
