import type { bridges } from "../../../../../shared/province/wayside.js"
import { concrete, Frame, light, metal } from "../../../rendering/frame.js"
import { Geometry, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { at } from "../../props/fixtures.js"
import { text } from "../../props/pixel-letters.js"

type Span = (typeof bridges)[number]
const limestone = 0xd5c9a9,
  zinc = 0x778891,
  rust = 0xa3432e,
  red = 0xde5637
const iron = 0x3e4949,
  chalk = 0xffefcf,
  gold = 0xffba28
function rod(f: Frame, a: XYZ, b: XYZ, radius: number, tint: number, sides = 6) {
  f.g.tube(f.at(...a), f.at(...b), radius, radius, tint, sides, metal, metal)
}

function foundation(f: Frame, b: Span, detail: Detail) {
  const { width: w, depth: d, pierX: u } = b
  f.box(0, -0.52, 0, w, 0.46, d, limestone, concrete)
  f.box(0, -0.074, 0, w, 0.074, d - 0.14, 0x494c4c, concrete)
  for (const { u, z, foot } of b.legs) {
    f.box(u, foot, z, 1.56, -0.51 - foot, 1.62, 0x948c7e, concrete)
    if (detail) {
      f.box(u, foot - 0.22, z, 2.16, 1.78, 2.13, 0x6e736b, concrete)
      f.box(u, -1.92, z, 1.98, 0.69, 2.36, 0xaa9d83, concrete)
    }
  }
  for (const s of [-1, 1]) {
    f.box(s * u, -1.46, 0, 2.3, 0.99, d - 0.41, 0x918575, concrete)
    f.box(0, -0.75, s * (d / 2 - 0.84), w - 0.18, 0.38, 0.59, iron, metal)
    f.box(0, 0, s * (d / 2 - 0.97), w, 0.043, 1.94, 0x9f998d, concrete)
    if (!detail) continue
    f.box(0, -0.42, s * (d / 2 + 0.023), w, 0.22, 0.123, 0x967f62, concrete)
    f.box(0, 0.012, s * (d / 2 - 2.18), w, 0.012, 0.12, chalk)
    f.box(0, 0.008, s * 0.127, w, 0.013, 0.102, gold)
    for (let x = -w / 2 + 6; x < w / 2; x += 6) {
      f.box(x, 0.043, s * (d / 2 - 1), 0.037, 0.011, 1.84, 0x6d6d64, concrete)
      f.box(x, 0.024, s * (d / 2 - 2.22), 0.21, 0.018, 0.18, chalk, light)
    }
    for (const x of [-w / 2 + 0.47, -u, u, w / 2 - 0.47]) {
      f.box(x, 0, s * (d / 4 + 0.05), 0.155, 0.011, d / 2 - 0.17, iron, metal)
      f.box(x, -0.973, s * (d / 4 + 0.05), 0.29, 0.55, d / 2 - 0.16, 0x6c6f65, metal)
    }
    if (detail === 2) {
      for (let j = 1; j < 5; j++) {
        f.box(0, -1.12, s * j * 1.43, w - 0.24, 0.64, 0.17, zinc, metal)
        f.box(0, -1.15, s * j * 1.43, w - 0.24, 0.093, 0.34, iron, metal)
      }
      // Clear the roadway via slots in the curb and carry the flow down
      // beside the nearest footing.
      for (const x of [-u, u]) {
        const z = s * (d / 2 - 1.79)
        f.box(x, 0.043, z, 0.88, 0.009, 0.23, 0x252826, metal)
        for (let j = -3; j <= 3; j++) f.box(x + j * 0.107, 0.052, z, 0.034, 0.007, 0.22, zinc, metal)
        rod(f, [x, -0.1, s * (d / 2 - 0.18)], [x, -2.2, s * (d / 2 - 0.18)], 0.094, iron)
      }
    }
  }
}

function fence(f: Frame, b: Span, detail: Detail) {
  const d = b.depth / 2 - 0.16,
    w = b.width,
    n = Math.floor(w / 3.25)
  for (const side of [-1, 1]) {
    const z = side * d
    f.box(0, 0.033, z, w, 0.269, 0.32, 0xb7aca0, concrete)
    f.box(0, 1.13, z, w, 0.11, 0.193, b.arch ? rust : 0x426368, metal)
    if (!detail) {
      f.box(0, 0.302, z, w, 0.29, 0.13, zinc, metal)
      continue
    }
    for (let j = 0; j <= n; j++) {
      const x = (w - 0.34) * (j / n - 0.5)
      const pier = j % 4 === 0 || j === n
      if (pier) {
        f.box(x, 0.21, z, 0.32, 0.95, 0.28, limestone, concrete)
        f.box(x, 1.236, z, 0.34, 0.112, 0.32, iron, metal)
        f.box(x, 1.35, z, 0.239, 0.207, 0.216, 0xffcf73, light)
        f.box(x, 1.56, z, 0.306, 0.039, 0.284, iron)
      } else f.box(x, 0.25, z, 0.086, 0.93, 0.11, zinc, metal)
      if (j === n || detail < 2) continue
      const size = (w - 0.34) / n
      for (const k of [-1, 1])
        rod(f, [x + size * (0.5 - k * 0.46), 0.35, z], [x + size * (0.5 + k * 0.46), 1.04, z], 0.036, iron, 5)
      f.box(x + size / 2, 0.095, z - 0.173 * side, size * 0.54, 0.171, 0.046, j % 2 === 0 ? gold : iron)
    }
    for (const y of [0.42, 0.99]) f.box(0, y, z, w, 0.066, 0.091, zinc, metal)
  }
}

function bridgeName(g: Geometry, name: string, x: number, height: number, tint: number, sign: number) {
  at(g, x, height, 0, (-sign * Math.PI) / 2, (f) => {
    f.box(0, -0.07, 0, 6.34, 1.29, 0.13, tint, metal)
    f.panel(0, -0.029, -0.109, 6.13, 1.19, 0x235b53)
    for (const s of [-1, 1]) {
      f.panel(s * 3.04, -0.029, -0.121, 0.051, 1.19, chalk)
      f.panel(0, 0.546 + s * 0.569, -0.121, 6.09, 0.051, chalk)
    }
    text(f, name, 0, 0.298, -0.166, 0.097, chalk)
  })
}

// Tinago is a tied bowstring arch. Twin ribs carry the end bearings and
// a row of vertical hangers splits the load between the cross-girders.
function bowstring(f: Frame, b: Span, detail: Detail) {
  const half = b.width / 2 - 2.7,
    n = [8, 14, 22][detail]
  function arch(x: number) {
    return 0.97 + 11.17 * (1 - (x / half) ** 2)
  }
  for (const s of [-1, 1]) {
    const v = s * (b.depth / 2 + 0.219)
    f.box(0, 0.083, v, 2 * half, 0.61, 0.4, rust, metal)
    for (const x of [-half, half]) {
      f.box(x, -0.53, v, 1.38, 1.46, 0.78, 0x8d8c83, concrete)
      f.box(x, 0.91, v, 1.14, 0.23, 0.88, rust, metal)
    }
    for (let i = 0; i < n; i++) {
      const a = half * ((2 * i) / n - 1),
        c = half * ((2 * (i + 1)) / n - 1)
      const ha = arch(a),
        hc = arch(c)
      rod(f, [a, ha, v], [c, hc, v], detail ? 0.287 : 0.39, red, [4, 6, 8][detail])
      if (i > 0 && (detail || i % 2 === 0)) rod(f, [a, 0.58, v], [a, ha, v], 0.065, iron)
      if (!detail) continue
      rod(f, [a, ha + 0.63, v], [c, hc + 0.63, v], 0.113, rust)
      if (detail === 2) {
        rod(f, [a, ha, v], [c, hc + 0.63, v], 0.053, red, 5)
        f.box(a, ha - 0.24, v, 0.35, 0.57, 0.65, rust, metal)
        f.box(a, 0.42, v, 0.29, 0.68, 0.31, rust, metal)
        for (const dy of [-0.146, 0.146])
          f.box(a, ha + dy, v - s * 0.336, 0.124, 0.123, 0.042, limestone, metal)
      }
    }
  }
  for (let i = -2; i <= 2; i++) {
    if (!detail && Math.abs(i) === 2) continue
    const x = 9.55 * i,
      y = arch(x),
      d = b.depth / 2 + 0.22
    f.box(x, y - 0.21, 0, 0.374, 0.43, d * 2, red, metal)
    if (!detail) continue
    if (i !== 2)
      for (const s of [-1, 1]) rod(f, [x, y, -d * s], [x + 9.55, arch(x + 9.55), d * s], 0.076, rust)
    for (const s of [-1, 1]) {
      f.box(x, y - 0.32, s * 4.51, 1.163, 0.14, 0.43, iron, metal)
      f.box(x, y - 0.39, s * 4.51, 1.034, 0.09, 0.31, 0xffdea3, light)
    }
    if (Math.abs(i) === 2) bridgeName(f.g, "TINAGO RIVER", x, y - 1.374, rust, -Math.sign(x))
  }
}

// A separate concrete portal over Pansol carries a fan of stays. Every
// pair of cables lands on its own steel anchorage outside the footpath.
function stays(f: Frame, b: Span, detail: Detail) {
  const tower = -b.pierX,
    edge = b.depth / 2 + 0.27
  for (const s of [-1, 1]) {
    const z = s * edge
    f.box(tower, -1.39, z, 1.54, 20.29, 1.35, 0xe6dfca, concrete)
    f.box(tower, 0, z, 1.67, 2.41, 1.39, 0x426368, metal)
    f.box(tower, 18.84, z, 1.73, 0.21, 1.56, iron, metal)
    f.box(tower, 19.05, z, 0.36, 0.35, 0.36, 0xff672f, light)
    if (detail) {
      f.box(tower, 2.41, z + s * 0.684, 0.43, 16.41, 0.056, 0x2b7973, metal)
      for (let i = 0; i < 4; i++) f.box(tower, 2.41 + i * 3.56, z, 1.56, 0.059, 1.41, 0x9f9788, concrete)
    }
    for (let i = 0; i < 7; i++) {
      if (!detail && i % 2 === 1) continue
      const x = -6.46 + i * 6.08,
        y = 9.3 + i * 1.364
      rod(f, [tower + 0.66, y, z], [x, 0.28, z], 0.093, 0xf3ae35)
      if (detail) f.box(x, -0.33, z, 0.68, 1.02, 0.63, 0x2f5558, metal)
      if (i % 2 === 0) rod(f, [tower - 0.66, y, z], [-22.1 - i * 1.62, 0.36, z], 0.121, 0xeac665)
    }
    f.box(0, -0.418, z, b.width, 0.71, 0.61, 0x386863, metal)
  }
  for (const y of [8.45, 17.96]) f.box(tower, y, 0, 1.39, 0.794, edge * 2, 0xe6dfca, concrete)
  if (detail) {
    for (const s of [-1, 1]) {
      rod(f, [tower, 8.7, 0], [tower, 17.96, s * edge], 0.33, 0x426368)
      bridgeName(f.g, "PANSOL RIVER", tower + s * 0.9, 7.315, iron, -s)
    }
  }
}

export function spanModel(b: Span, detail: Detail) {
  const g = new Geometry(),
    f = new Frame(g)
  foundation(f, b, detail)
  fence(f, b, detail)
  if (b.arch) bowstring(f, b, detail)
  else stays(f, b, detail)
  return g
}
