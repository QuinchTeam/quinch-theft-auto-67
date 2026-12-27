import { Frame, concrete, fabric, metal, plaster } from "./architecture.js"
import type { XYZ } from "./geometry.js"

export const charcoal = 0x293038,
  ivory = 0xede6cb,
  timber = 0x78503c
export const iron = [
  0x9a4834, 0x9da5a3, 0x67858c, 0x63767d, 0x8c5342, 0x9f674c, 0x416981, 0x358285, 0xbd573e, 0x938779,
]
export const paint = [
  0xda7957, 0xdab47a, 0x58b9c4, 0x67aa94, 0x3e82ad, 0xf1d6a2, 0xd6d1b4, 0xeab2aa, 0xffd568, 0xd6dfbc,
  0xb4c6cf, 0xd1c2aa,
]
const laundry = [0xf6edce, 0x3862a0, 0xdd5348, 0xf4ad3d, 0x4bb9af, 0xc6487e, 0x363e5d, 0xadc9cf]
export type Random = () => number
export const pick = (colors: number[], rnd: Random) => colors[Math.floor(rnd() * colors.length)]

export function line(f: Frame, x: number, y: number, z: number, w: number, rnd: Random) {
  const left = x - w / 2,
    count = Math.max(3, Math.floor(w / 0.69))
  const dip = (t: number) => y - 0.71 * t * (1 - t)
  for (const side of [-1, 1])
    f.beam([x + (side * w) / 2, y - 1.29, z + 0.28], [x + (side * w) / 2, y + 0.14, z], 0.038, timber)
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count,
      u = left + t * w,
      h = dip(t),
      col = pick(laundry, rnd)
    f.beam(
      [left + (i * w) / count, dip(i / count), z],
      [left + ((i + 1) * w) / count, dip((i + 1) / count), z],
      0.012,
      charcoal,
    )
    const size = 0.44 + rnd() * 0.26
    if (rnd() < 0.38) {
      for (const s of [-1, 1]) f.panel(u + s * 0.117, h - size - 0.14, z, 0.19, size + 0.14, col, fabric)
      f.panel(u, h - 0.24, z - 0.008, 0.43, 0.24, col, fabric)
    } else if (rnd() < 0.71) {
      f.panel(u, h - size, z, 0.408, size, col, fabric)
      f.panel(u, h - 0.23, z, 0.63, 0.189, col, fabric)
      f.panel(u, h - 0.064, z - 0.013, 0.16, 0.065, charcoal, fabric)
    } else f.panel(u, h - size - 0.31, z, 0.51, size + 0.31, col, fabric)
    f.panel(u - 0.14, h - 0.045, z - 0.019, 0.032, 0.091, 0xd2ad66)
  }
}

export function planter(f: Frame, x: number, y: number, z: number, rnd: Random) {
  const [u, , v] = f.at(x, y, z),
    c = pick([0x995235, 0x9c6650, 0x496979, 0xdba656, 0xe0dfcb], rnd)
  f.g.loft(
    [
      [y, 0.16, 0.16, u, v],
      [y + 0.39, 0.238, 0.238, u, v],
      [y + 0.42, 0.25, 0.25, u, v],
      [y + 0.45, 0.01, 0.01, u, v],
    ],
    c,
    7,
  )
  for (let i = 0; i < 7; i++) {
    const a = i * 2.39,
      len = 0.22 + rnd() * 0.43
    const root: XYZ = [x, y + 0.38, z]
    const tip: XYZ = [x + Math.cos(a) * 0.36, y + 0.42 + len, z + Math.sin(a) * 0.36]
    const mid: XYZ = [x + Math.cos(a) * 0.21, y + 0.43 + len * 0.76, z + Math.sin(a) * 0.21]
    const tint = i % 2 ? 0x4c863e : 0x74ab46
    f.g.tube(f.at(...root), f.at(...mid), 0.021, 0.092, tint, 4)
    f.g.tube(f.at(...mid), f.at(...tip), 0.092, 0.004, tint, 4)
  }
}

export function drum(f: Frame, x: number, y: number, z: number, r: number, h: number, tint: number) {
  const [u, , v] = f.at(x, y, z)
  f.g.loft(
    [
      [y, r * 0.9, r * 0.9, u, v],
      [y + 0.07, r, r, u, v],
      [y + h - 0.06, r, r, u, v],
      [y + h, r * 0.95, r * 0.95, u, v],
      [y + h, 0.001, 0.001, u, v],
    ],
    tint,
    12,
  )
  for (const a of [0.22, 0.79])
    f.g.loft(
      [
        [y + h * a, r * 1.026, r * 1.026, u, v],
        [y + h * a + 0.04, r * 1.026, r * 1.026, u, v],
      ],
      0x465258,
      12,
    )
}

export function chair(f: Frame, x: number, y: number, z: number, c: number) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) f.box(x + a * 0.205, y, z + b * 0.218, 0.064, 0.46, 0.065, c, plaster)
  f.box(x, y + 0.44, z, 0.55, 0.076, 0.52, c, plaster)
  for (const a of [-1, 0, 1]) f.box(x + a * 0.196, y + 0.51, z + 0.202, 0.087, 0.39, 0.064, c, plaster)
  f.box(x, y + 0.87, z + 0.206, 0.541, 0.14, 0.063, c, plaster)
}

export function rail(f: Frame, x: number, y: number, z: number, w: number, tint: number) {
  f.box(x, y + 0.961, z, w + 0.056, 0.072, 0.093, tint, plaster)
  f.box(x, y + 0.17, z, w, 0.049, 0.051, tint, plaster)
  const n = Math.ceil(w / 0.28)
  for (let i = 0; i <= n; i++)
    f.panel(x - w / 2 + (w * i) / n, y, z - 0.021, i % 4 ? 0.039 : 0.081, 0.98, tint)
}

export function shadeRoof(
  f: Frame,
  x: number,
  y: number,
  w: number,
  depth: number,
  color: number,
  striped: boolean,
) {
  const n = striped ? Math.ceil(w / 0.49) : 1
  for (let i = 0; i < n; i++) {
    const a = x - w / 2 + (i * w) / n,
      b = a + w / n
    const c = striped && i % 2 ? ivory : color
    f.face(
      [
        [a, y + 0.36, -0.025],
        [b, y + 0.36, -0.025],
        [b, y, -depth],
        [a, y, -depth],
      ],
      [0, 1, -0.36 / depth],
      c,
      striped ? plaster : metal,
    )
    f.panel((a + b) / 2, y - (striped ? 0.194 : 0.095), -depth, b - a, striped ? 0.202 : 0.1, c)
  }
  for (const s of [-1, 1]) {
    const u = x + s * (w / 2 - 0.14)
    f.beam([u, y - 0.66, -0.07], [u, y, -depth + 0.08], 0.048, charcoal)
    f.beam([u, y + 0.334, -0.054], [u, y, -depth], 0.042, charcoal)
  }
}

export function condenser(f: Frame, x: number, y: number) {
  f.box(x, y, -0.214, 1.02, 0.63, 0.47, 0xd2d1c1, concrete)
  f.oval([x - 0.15, y + 0.31, -0.463], [0.27, 0.262, 0.021], 0x3a4647, 10)
  for (let i = 0; i < 6; i++) f.panel(x - 0.15, y + 0.105 + 0.084 * i, -0.489, 0.52, 0.022, 0xb7b5ac)
  f.panel(x + 0.296, y + 0.42, -0.461, 0.219, 0.073, 0x345988)
  f.beam([x + 0.43, y, -0.146], [x + 0.43, y - 0.91, -0.145], 0.04, ivory)
}
