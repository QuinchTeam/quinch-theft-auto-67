import { door, lobby } from "../../../../../shared/metro/interiors.js"
import type { Lot } from "../../../../../shared/metro/blocks.js"
import { Frame, fabric, light } from "../../../rendering/frame.js"
import type { Geometry } from "../../../rendering/geometry.js"
import { alloy, dark, fin, porcelain, wallColour } from "./cladding.js"
import { closePorch, porch } from "./porches.js"
import { finish } from "./material.js"
import { label, lights, posters } from "./signs.js"
import { billboard, blade } from "./signmounts.js"
import { sill } from "./windows.js"

const copper = 0xbb8052

// Different trades rent the ground floor of the same block. A workshop
// has a roller shutter and matching valance, a bank has stone piers.
function trade(b: Lot) {
  return {
    corporate: b.use === "tower" || b.use === "office",
    shade: b.use === "shophouse" || b.use === "garage",
    shop: b.shop === "eatery" || b.shop === "store" || b.shop === "arcade",
  }
}

function awning(f: Frame, span: number, ink: number, detail: number) {
  const n = detail === 2 ? Math.min(19, Math.ceil(span / 0.62)) : 1
  for (let j = 0; j < n; j++) {
    const w = span / n,
      l = j * w - span / 2,
      r = l + w
    const tint = j % 2 ? porcelain : ink
    f.face(
      [
        [l, 3.37, -0.19],
        [r, 3.37, -0.19],
        [r, 2.861, -1.586],
        [l, 2.861, -1.586],
      ],
      [0, 0.94, -0.343],
      tint,
      fabric,
    )
    f.panel(l + w / 2, 2.673, -1.586, w, 0.188, tint, fabric)
  }
  if (detail === 2)
    for (const sign of [-1, 1]) {
      const u = sign * (span / 2 - 0.14)
      f.g.tube(f.at(u, 2.24, 0), f.at(u, 2.86, -1.52), 0.033, 0.033, dark, 4, finish.frame, finish.frame)
      f.g.tube(f.at(u, 3.31, 0), f.at(u, 2.86, -1.52), 0.038, 0.038, dark, 4, finish.frame, finish.frame)
    }
}

export function storefront(g: Geometry, b: Lot, d: 1 | 2) {
  const w = b.width,
    fw = new Frame(g, 0, b.depth / 2)
  if (b.use === "house") return porch(fw, b, d)
  const { corporate, shade, shop } = trade(b)
  const luminous = lights[b.paint]
  const height = b.open ? 3.49 : 3.36
  const span = Math.min(w * (corporate ? 0.69 : 0.81), corporate ? 16.7 : 12.64)
  const service = corporate ? finish.stone : finish.stucco
  const tone = corporate ? 0xd3d2c1 : wallColour(b)
  const fascia = corporate ? 0x455865 : b.seed % 3 === 1 ? 0x805139 : dark
  if (!b.open) {
    fw.panel(0, 0.08, -0.015, span, 3.12, 0x4c5d60, finish.louvers)
    for (const s of [-1, 1]) fin(fw, (span / 2 + 0.081) * s, 0.027, 0.167, 3.29, 0.16, tone, service)
    fw.panel(0, 0.062, -0.036, 0.093, 3.15, dark, finish.frame)
    fw.panel(0, 0.13, -0.037, span, 0.118, 0xb9b195, finish.frame)
  }
  const signWidth = span
  const belowBalcony = b.use === "shophouse" && b.seed % 3 === 1
  const signHeight = corporate ? 1.462 : belowBalcony ? lobby - height - 0.19 : 1.141
  const marquee = b.seed % 5 === 0
  const offset = marquee ? 0.344 : 0.533
  const z = -offset - 0.21
  fw.box(0, height - 0.093, z / 2, signWidth + 0.241, signHeight + 0.17, -z, fascia, service)
  label(fw, b.label, 0, height, z - 0.016, signWidth, signHeight)
  fw.box(0, height - 0.175, z * 0.63, signWidth + 0.336, 0.092, -z * 1.26, luminous, finish.neon)
  if (d === 2)
    fw.box(0, height + signHeight + 0.074, z * 0.55, signWidth + 0.345, 0.071, -z * 1.1, alloy, finish.frame)
  if (shade && b.seed % 4 !== 1)
    awning(fw, Math.min(w - 0.269, span + 0.339), [0x3f6978, 0x964047, 0xcd7642, 0x497867][b.paint % 4], d)
  else if (corporate || shop) {
    const reach = corporate ? 2.354 : 1.35
    const cap = Math.min(w - 0.25, signWidth + 1.46)
    fw.box(
      0,
      3.221,
      -reach / 2,
      cap,
      0.128,
      reach,
      corporate ? 0x8ba2a5 : fascia,
      corporate ? finish.window : finish.panel,
    )
    fw.box(0, 3.161, -reach, cap + 0.042, 0.164, 0.07, alloy, finish.frame)
    for (const s of [-1, 1]) {
      const x = s * (cap / 2 - 0.159)
      fw.g.tube(
        fw.at(x, 3.269, -reach + 0.127),
        fw.at(x, 4.54, 0),
        0.032,
        0.032,
        alloy,
        4,
        finish.frame,
        finish.frame,
      )
    }
  }
  if ((b.seed % 4 === 0 || b.shop === "arcade") && b.podium > 11.25) blade(g, b, d)
  if (b.use === "factory" || b.seed % 7 === 1) {
    const side = new Frame(g, 1, w / 2)
    const size = Math.min(b.depth * 0.628, 13.51, b.podium * 1.248)
    const y = Math.max(3.54, b.podium * 0.47 - size * 0.2)
    billboard(side, 0, y, size, size * 0.386, posters[b.id % posters.length][0], d)
  }
  if (d === 1) return
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.167)
    fin(fw, x, 0, 0.255, Math.min(height + signHeight, lobby), 0.211, tone, service)
  }
  if (b.through) {
    const rear = new Frame(g, 2, b.depth / 2)
    const span = Math.min(9, w * 0.74)
    rear.box(0, 3.492, -0.112, span + 0.136, 0.973, 0.269, dark, finish.frame)
    label(rear, b.label, 0, 3.521, -0.267, span, 0.885)
  }
}

function threshold(f: Frame, b: Lot) {
  const width = door(b),
    half = width / 2
  // A shallow stone landing and sloped centre threshold keep the through
  // route clear of steps. Raised edges terminate before the actual aisle.
  const w = half + 0.163
  f.box(0, 0.021, -0.27, w * 2, 0.035, 0.592, 0x998d78, finish.stone)
  f.face(
    [
      [-w, 0.056, -0.566],
      [w, 0.056, -0.566],
      [w, 0.008, -1.053],
      [-w, 0.008, -1.053],
    ],
    [0, 0.995, -0.099],
    0xb4aa91,
    finish.stone,
  )
  for (const s of [-1, 1]) {
    const x = (half + 0.116) * s
    f.box(x, 0.024, -0.094, 0.16, 3.247, 0.24, alloy, finish.frame)
    f.box(x, 0.06, -0.241, 0.266, 0.249, 0.179, 0x7f8382, finish.stone)
    f.box(x, 2.849, -0.265, 0.196, 0.209, 0.157, dark, finish.frame)
    f.panel(x, 2.891, -0.358, 0.134, 0.082, 0xffdc9a, light)
    // Folded doors lie against the inner reveal. The opening is real.
    const leaf = (half - 0.047) * s
    f.face(
      [
        [leaf, 0.091, 0.059],
        [leaf, 0.091, 1.31],
        [leaf, 2.942, 1.31],
        [leaf, 2.942, 0.059],
      ],
      [-s, 0, 0],
      0x5b7b8a,
      finish.display,
    )
    for (const z of [0.061, 1.296]) f.box(leaf, 0.051, z, 0.093, 2.968, 0.079, dark, finish.frame)
    for (const y of [0.061, 1.026, 2.936]) f.box(leaf, y, 0.68, 0.079, 0.06, 1.227, alloy, finish.frame)
    f.box(leaf - 0.071 * s, 0.867, 1.164, 0.066, 0.787, 0.066, copper, finish.frame)
    for (const y of [0.876, 1.586])
      f.box(leaf - 0.04 * s, y, 1.164, 0.084, 0.054, 0.046, copper, finish.frame)
  }
  f.box(0, 3.067, -0.068, width + 0.292, 0.112, 0.197, alloy, finish.frame)
  if (b.use === "tower" || b.use === "office") label(f, "LOBBY", 0, 2.667, -0.037, 1.256, 0.391)
}

function display(f: Frame, b: Lot, side: number) {
  const span = (b.width - door(b)) * 0.5
  const centre = (b.width + door(b)) * 0.25 * side
  const band = span - 0.63
  const left = centre - band * 0.5
  const count = Math.max(1, Math.round(band / 1.76))
  for (let i = 1; i < count; i++) fin(f, left + (i * band) / count, 0.721, 0.061, 2.331, 0.115, alloy)
  sill(f, centre, 0.587, band + 0.147, 0.137, 0.258, porcelain, finish.stone)
  sill(f, centre, 2.972, band + 0.22, 0.112, 0.179, alloy)
  // Unequal, hand-filled shop windows. A sliver of empty glass separates
  // each cluster of tins and cartons. They sit on the recessed stone shelf.
  if (b.shop === "store" || b.shop === "eatery" || b.shop === "arcade") {
    const shelves = b.shop === "store" ? 2 : 1
    for (let i = 0; i < shelves; i++) {
      const y = 0.731 + i * 0.729
      const n = Math.min(16, Math.floor(band / 0.295))
      for (let j = 0; j < n; j++) {
        if ((j + b.seed) % 4 === 0) continue
        const x = centre + (j + 0.5 - n / 2) * 0.28
        const tone = [0xe98d3e, 0x93aca4, 0xd45849, 0xe6daaa][(j + i + b.paint) % 4]
        const h = 0.181 + 0.044 * ((j + b.id) % 4)
        f.box(x, y, -0.078, 0.209, h, 0.177, tone, finish.stucco)
        f.panel(x, y + h * 0.49, -0.172, 0.134, 0.043, porcelain, finish.frame)
      }
      if (i + 1 < shelves) sill(f, centre, y + 0.679, band, 0.061, 0.21, alloy)
    }
  } else if (span > 2.34 && side === 1 && b.use !== "house") {
    const h = Math.min(1.19, band * 0.353)
    label(f, posters[b.paint][0], centre, 1.553, -0.156, h * 2.23, h)
  }
}

export function closeFront(g: Geometry, b: Lot) {
  const f = new Frame(g, 0, b.depth / 2)
  if (b.open) {
    threshold(f, b)
    for (const side of [-1, 1]) display(f, b, side)
  } else if (b.use !== "house") {
    for (const sign of [-1, 1]) f.box(sign * 0.079, 0.861, -0.096, 0.047, 0.425, 0.07, alloy, finish.frame)
  }
  if (b.use === "house") closePorch(f, b)
  const number = String(b.id + 1)
  const x = b.width * 0.5 - 0.632
  const w = 0.128 * number.length
  f.box(x, 1.827, -0.263, w + 0.112, 0.294, 0.104, porcelain, finish.stone)
  for (const [i, digit] of [...number].entries())
    label(f, digit, x + (i + 0.5) * 0.128 - w / 2, 1.862, -0.323, 0.129, 0.226)
  // Bundled service pipes descend to a wall-mounted junction box.
  for (let i = 0; i < 2; i++)
    f.box(-b.width * 0.5 + 0.239 + i * 0.114, 0.091, -0.18, 0.073, 3.546, 0.125, alloy, finish.pipe)
  f.box(-b.width * 0.5 + 0.383, 0.993, -0.215, 0.463, 0.682, 0.293, 0xa48651, finish.vent)
  f.panel(-b.width * 0.5 + 0.383, 1.413, -0.363, 0.228, 0.058, 0x8affb5, light)
}
