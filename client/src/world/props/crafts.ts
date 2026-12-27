import { Frame, blossom, concrete, fabric, light, metal, plaster, wood } from "../../rendering/frame.js"
import { fan, stem } from "../vegetation/foliage.js"
import { TAU, type XYZ } from "../../rendering/geometry.js"
import type { Detail } from "../../rendering/lod.js"
import { charcoal, ivory, timber } from "./household.js"
import { gold, scarlet, cane } from "../palettes/pantalan.js"

export function hoop(
  f: Frame,
  x: number,
  y: number,
  z: number,
  r: number,
  thickness: number,
  c: number,
  n = 16,
) {
  const p = (a: number): XYZ => [x + r * Math.sin(a), y + r * Math.cos(a), z]
  for (let i = 0; i < n; i++) f.beam(p((i * TAU) / n), p(((i + 1) * TAU) / n), thickness, c)
}

export function jar(f: Frame, x: number, y: number, z: number, h: number, c: number) {
  const [u, , v] = f.at(x, y, z)
  f.g.loft(
    [
      [y, h * 0.21, h * 0.21, u, v],
      [y + h * 0.17, h * 0.29, h * 0.29, u, v],
      [y + h * 0.59, h * 0.36, h * 0.36, u, v],
      [y + h * 0.8, h * 0.31, h * 0.31, u, v],
      [y + h * 0.92, h * 0.19, h * 0.19, u, v],
      [y + h * 0.98, h * 0.235, h * 0.235, u, v],
      [y + h, h * 0.225, h * 0.225, u, v],
      [y + h, h * 0.168, h * 0.168, u, v],
      [y + h * 0.91, h * 0.155, h * 0.155, u, v],
    ],
    c,
    10,
    plaster,
  )
  f.g.loft(
    [
      [y + h * 0.91, h * 0.16, h * 0.16, u, v],
      [y + h * 0.92, 0, 0, u, v],
    ],
    0x512f25,
    10,
    plaster,
  )
  for (const level of [0.72, 0.757]) {
    const r = (0.36 - (level - 0.59) * 0.24) * h
    f.g.loft(
      [
        [y + h * level, r + 0.007, r + 0.007, u, v],
        [y + h * (level + 0.018), r + 0.004, r + 0.004, u, v],
      ],
      0x73412f,
      10,
    )
  }
}

export function basket(f: Frame, x: number, y: number, z: number, r: number, deep = false) {
  const [u, , v] = f.at(x, y, z)
  const h = r * (deep ? 1.54 : 0.67)
  f.g.loft(
    [
      [y, r * 0.66, r * 0.66, u, v],
      [y + h, r, r, u, v],
      [y + h, r - 0.04, r - 0.04, u, v],
      [y + 0.03, r * 0.65, r * 0.65, u, v],
      [y + 0.03, 0, 0, u, v],
    ],
    0xbd8040,
    10,
    wood,
  )
  for (const t of [0.61, 0.97]) {
    const size = (0.68 + t * 0.34) * r
    f.g.loft(
      [
        [y + t * h, size, size, u, v],
        [y + t * h + 0.03, size + 0.01, size + 0.01, u, v],
      ],
      cane,
      10,
    )
  }
}

export function star(f: Frame, x: number, y: number, z: number, r: number, color: number, open = false) {
  const point = (i: number): XYZ => {
    const a = (i * Math.PI) / 5,
      d = i % 2 ? r * 0.414 : r
    return [x + Math.sin(a) * d, y + Math.cos(a) * d, z]
  }
  for (let i = 0; i < 10; i++) {
    const a = point(i),
      b = point(i + 1)
    if (!open) f.face([a, b, [x, y, z - r * 0.25]], [0, 0, -1], i % 2 ? color : gold, i % 2 ? light : plaster)
    f.beam(a, b, r * 0.031, open ? cane : ivory)
    if (open || i % 2 === 0) f.beam(a, [x, y, z - r * 0.26], r * 0.018, cane)
  }
  if (open) return
  f.oval([x, y, z - r * 0.245], [r * 0.153, r * 0.153, r * 0.054], ivory, 6, light)
  for (const side of [-1, 1]) {
    const [u, v] = point(side * 4)
    for (const i of [-1, 0, 1])
      f.face(
        [
          [u, v, z],
          [u + i * r * 0.145, v - r * 0.36, z - 0.05],
          [u + (i + 0.9) * r * 0.21, v - r * (i ? 0.74 : 0.9), z + 0.05],
        ],
        [0, 0, -1],
        i ? color : gold,
        fabric,
      )
  }
}

export function kite(f: Frame, x: number, y: number, z: number, r: number, c: number, tail = true) {
  const a: XYZ = [x, y + r, z],
    b: XYZ = [x, y - 1.26 * r, z],
    o: XYZ = [x, y + 0.22 * r, z - r * 0.12]
  for (const s of [-1, 1]) {
    const p: XYZ = [x + s * r * 0.81, y + 0.22 * r, z]
    f.face([o, p, a], [0, 0, -1], s === 1 ? c : gold)
    f.face([o, p, b], [0, 0, -1], s === 1 ? scarlet : c)
    f.beam(p, a, 0.02 * r, ivory)
    f.beam(p, b, 0.02 * r, ivory)
    f.beam(p, o, 0.025 * r, timber)
    f.face(
      [p, [p[0] + s * r * 0.48, p[1] + r * 0.19, z], [p[0] + s * r * 0.51, p[1] - r * 0.31, z]],
      [0, 0, -1],
      ivory,
      fabric,
    )
  }
  f.beam(a, o, 0.018 * r, cane)
  f.beam(o, b, 0.018 * r, cane)
  if (tail) {
    let last = b
    for (let i = 1; i < 14; i++) {
      const u = x + r * 0.42 * Math.sin(i * 0.5),
        v = b[1] - r * i * 0.27
      const p: XYZ = [u, v, z + i * r * 0.087]
      f.beam(last, p, 0.012 * r, ivory)
      if (i % 2 === 0)
        for (const side of [-1, 1])
          f.face(
            [p, [u + side * r * 0.18, v + r * 0.091, p[2]], [u + side * r * 0.18, v - r * 0.091, p[2]]],
            [0, 0, -1],
            i % 4 ? c : gold,
            fabric,
          )
      last = p
    }
  }
}

export function bloom(f: Frame, x: number, y: number, z: number, r: number, tint: number) {
  // These flowers face out from a window or stall, perpendicular to the bed.
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    const u = Math.sin(a) * r,
      v = Math.cos(a) * r
    const tip: XYZ = [x + u, y + v, z - r * 0.27]
    const ridge: XYZ = [x + u * 0.61, y + v * 0.61, z - r * 0.34]
    for (const s of [-1, 1]) {
      const edge: XYZ = [x + u * 0.57 + s * v * 0.45, y + v * 0.57 - s * u * 0.45, z - r * 0.1]
      f.face(
        [[x, y, z], edge, tip, ridge],
        [s * Math.cos(a) * 0.42, -s * Math.sin(a) * 0.42, -1],
        tint,
        blossom,
      )
    }
  }
  f.oval([x, y, z - r * 0.28], [r * 0.29, r * 0.29, r * 0.21], gold, 5, blossom)
}
export function flowerBox(
  f: Frame,
  x: number,
  y: number,
  z: number,
  width: number,
  tint: number,
  detail: Detail = 2,
) {
  f.box(x, y, z, width, 0.27, 0.4, 0xa55532, concrete)
  f.box(x, y + 0.22, z, width + 0.055, 0.09, 0.45, 0xd48c53, concrete)
  const count = Math.ceil(width / (detail === 2 ? 0.34 : 0.59))
  for (let i = 0; i < count; i++) {
    const u = x + ((i + 0.5) / count - 0.5) * width,
      v = y + 0.43 + 0.1 * Math.cos(i * 2)
    const green = i % 2 ? 0x417944 : 0x72983c
    fan(f, [u, y + 0.297, z], [detail === 2 ? 0.32 : 0.56, 0.21, 0.31], green, detail === 2 ? 1 : 0, i * 1.47)
    if (!detail || (detail === 1 && i % 2)) continue
    stem(f, [u, y + 0.297, z], [u, v + 0.085, z - 0.16], 0.014, green)
    bloom(f, u, v + 0.085, z - 0.16, 0.122, i % 3 === 1 ? ivory : tint)
  }
}

export function fish(f: Frame, x: number, y: number, z: number, scale: number, tint: number) {
  const s = scale
  f.oval([x, y, z], [s * 0.102, s * 0.058, s * 0.272], tint, 6, plaster)
  f.face(
    [
      [x, y, z - 0.154 * s],
      [x - 0.119 * s, y + s * 0.026, z - 0.383 * s],
      [x + 0.112 * s, y + s * 0.039, z - 0.386 * s],
    ],
    [0, 1, 0],
    0x58838e,
  )
  f.oval([x + 0.036 * s, y + 0.046 * s, z + 0.166 * s], [0.018 * s, 0.017 * s, 0.019 * s], charcoal, 4)
}

export function net(f: Frame, x: number, y: number, z: number, width: number, height: number) {
  const n = Math.ceil(width / 0.176)
  const p = (i: number, t: number): XYZ => [
    x + width * (i / n - 0.5),
    y + height * (1 - t) - 0.26 * Math.sin((i * Math.PI) / n),
    z - 0.12 * Math.sin(t * 3.14),
  ]
  for (let i = 0; i <= n; i++) {
    const color = i % 2 ? 0x448c8d : 0x346868
    f.beam(p(i, 0), p(i, 0.55), 0.012, color)
    f.beam(p(i, 0.55), p(i, 1), 0.009, color)
    if (i % 2 === 0) f.oval(p(i, 0), [0.076, 0.064, 0.059], i % 4 ? 0xe27b33 : ivory, 5)
  }
  for (let j = 0; j < 9; j++) {
    const t = j / 8
    f.beam(p(0, t), p(n / 2, t), 0.012, 0x3a716f)
    f.beam(p(n / 2, t), p(n, t), 0.012, 0x3a716f)
  }
}

export function spool(f: Frame, x: number, y: number, z: number, r: number, c: number) {
  for (const dy of [0, 1.48 * r]) f.g.tube(f.at(x, y + dy, z), f.at(x, y + dy + 0.09 * r, z), r, r, cane, 10)
  f.g.tube(f.at(x, y, z), f.at(x, y + 1.52 * r, z), r * 0.88, r * 0.88, c, 10, plaster)
  f.g.tube(f.at(x, y, z), f.at(x, y + 2 * r, z), r * 0.18, r * 0.18, timber, 7)
}

export function oar(f: Frame, x: number, y: number, z: number, sign: number, c: number) {
  f.beam([x, y, z], [x + sign * 0.52, y + 2.83, z], 0.047, cane)
  f.face(
    [
      [x - 0.11, y, z - 0.022],
      [x + 0.14, y, z - 0.022],
      [x + 0.23 * sign + 0.06, y + 0.86, z - 0.022],
      [x + 0.22 * sign - 0.12, y + 0.86, z - 0.022],
    ],
    [0, 0, -1],
    c,
  )
  f.box(x + sign * 0.52, y + 2.77, z, 0.29, 0.11, 0.083, timber)
}

export function paintTin(f: Frame, x: number, y: number, z: number, color: number) {
  f.g.tube(f.at(x, y, z), f.at(x, y + 0.32, z), 0.154, 0.156, color, 8, plaster)
  f.oval([x, y + 0.318, z], [0.17, 0.021, 0.17], 0xb9b8b0, 8, metal)
  f.panel(x, y + 0.08, z - 0.157, 0.17, 0.124, ivory)
}
