import type { Lot } from "../../../../../shared/metro/blocks.js"
import type { Residence } from "../../../../../shared/metro/residences.js"
import { Frame, light, metal } from "../../../rendering/frame.js"
import type { XYZ } from "../../../rendering/geometry.js"
import { vine } from "../../vegetation/foliage.js"
import { finish } from "./material.js"

const steel = 0x3d494e,
  pale = 0xe2d9bd,
  teak = 0x965835,
  iron = 0x9ba9b1,
  orange = 0xd04922
function bar(f: Frame, a: XYZ, b: XYZ, r: number, color: number) {
  f.g.tube(f.at(...a), f.at(...b), r, r, color, 5, finish.frame, finish.frame)
}

function court(f: Frame, p: Residence, y: number, trim: boolean) {
  const { x, back: v } = p.amenity
  const z = v - 0.724
  if (!trim) {
    f.box(x, y + 0.98, v - 0.07, 0.175, 2.5, 0.175, steel, metal)
    f.box(x, y + 3.3, v - 0.41, 0.131, 0.14, 0.75, steel, metal)
    f.box(x, y + 2.94, z, 1.82, 1.16, 0.148, 0xe3dfc8, finish.boards)
    f.box(x, y + 3.041, z - 0.2, 0.147, 0.072, 0.301, orange, finish.frame)
    return
  }
  for (const s of [-1, 1]) {
    f.box(x + s * 0.88, y + 2.94, z - 0.085, 0.061, 1.16, 0.049, steel, finish.frame)
    f.box(x + s * 0.309, y + 3.043, z - 0.079, 0.052, 0.467, 0.02, orange, finish.frame)
    bar(f, [x + s * 0.611, y + 3.79, z + 0.047], [x, y + 3.301, v - 0.074], 0.049, steel)
  }
  for (const h of [3.043, 3.487]) f.panel(x, y + h, z - 0.09, 0.664, 0.054, orange, finish.frame)
  const rim = (i: number, r: number, offset: number): XYZ => [
    x + r * Math.cos((i * Math.PI) / 8),
    y + 3.064 + offset,
    z - 0.432 + r * Math.sin((i * Math.PI) / 8),
  ]
  for (let i = 0; i < 16; i++) {
    bar(f, rim(i, 0.233, 0), rim(i + 1, 0.233, 0), 0.021, orange)
    bar(f, rim(i, 0.23, -0.014), rim(i + 2, 0.143, -0.366), 0.008, pale)
    if (i % 2 === 0) bar(f, rim(i, 0.23, -0.014), rim(i - 2, 0.143, -0.366), 0.008, pale)
  }
  // The blue key, chipped lines, free-throw circle and backboard share an axis.
  const floor = (u: number, v: number, w: number, d: number, h: number, c: number) =>
    f.face(
      [
        [x + u - w / 2, y + h, v - d / 2],
        [x + u + w / 2, y + h, v - d / 2],
        [x + u + w / 2, y + h, v + d / 2],
        [x + u - w / 2, y + h, v + d / 2],
      ],
      [0, 1, 0],
      c,
      finish.lane,
    )
  const line = z - 5.42
  floor(0, z - 2.72, 3.82, 5.41, 0.016, 0x476574)
  for (const s of [-1, 1]) {
    floor(s * 1.91, z - 2.72, 0.078, 5.42, 0.022, pale)
    for (let i = 0; i < 4; i++) floor(s * 2.035, z - i * 1.13 - 0.83, 0.232, 0.082, 0.023, pale)
  }
  for (const v of [z - 0.058, line]) floor(0, v, 3.84, 0.084, 0.022, pale)
  for (let i = 0; i < 36; i++) {
    if (i < 18 && i % 3 === 0) continue
    const point = (i: number, r: number): XYZ => [
      x + Math.cos((i * Math.PI) / 18) * r,
      y + 0.029,
      line + Math.sin((i * Math.PI) / 18) * r,
    ]
    f.face(
      [point(i, 1.77), point(i, 1.843), point(i + 1, 1.843), point(i + 1, 1.77)],
      [0, 1, 0],
      pale,
      finish.lane,
    )
  }
}

function laundry(f: Frame, b: Lot, p: Residence, y: number, trim: boolean) {
  const { x, back, width } = p.amenity
  const w = width - 0.206
  for (const s of [-1, 1]) f.box(x + (s * w) / 2, y + 2.75, back, 0.13, 0.094, 1.09, steel, metal)
  const n = Math.max(3, Math.floor(w / 0.672))
  for (const s of [-1, 1]) {
    const point = (i: number): XYZ => [
      x + (i / n - 0.5) * w,
      y + 2.83 - Math.sin((i * Math.PI) / n) * 0.123,
      back + s * 0.42,
    ]
    for (let i = 0; i < n; i++) {
      const a = point(i),
        c = point(i + 1)
      if (trim) bar(f, a, c, 0.013, iron)
      if ((i + b.paint + s) % 4 === 0) continue
      const u = (a[0] + c[0]) / 2
      const h = (a[1] + c[1]) / 2
      const d = a[2]
      const v = d + 0.054 * Math.sin(b.seed + i)
      const ink = [0x3c6c7e, 0xc07e47, 0xddcab0, 0x9f3d47, 0x737580][(i + b.paint + s + 2) % 5]
      const leg = h - 0.69 - ((i + 3 * s + b.seed) % 3) * 0.081
      f.face(
        [
          [u - 0.25, h, d],
          [u + 0.25, h, d],
          [u + 0.224, leg, v],
          [u - 0.206, leg + 0.013, v + 0.032],
        ],
        [0, 0, -1],
        ink,
        finish.boards,
      )
      if (trim)
        for (const k of [-1, 1]) f.box(u + k * 0.202, h - 0.048, d, 0.023, 0.078, 0.033, teak, finish.boards)
    }
  }
}

export function roofDeck(f: Frame, b: Lot, p: Residence, trim: boolean) {
  const y = b.height
  const { x, back: v, width: w, depth: d, kind } = p.amenity
  if (kind === "court") return court(f, p, y, trim)
  const solar = kind === "solar"
  const c = solar ? iron : teak
  if (!trim)
    for (const s of [-1, 1]) {
      const u = x + s * (w / 2 - 0.104)
      f.box(u, y + 0.94, v, 0.144, 2.04, 0.144, kind === "laundry" ? steel : c, metal)
      if (kind === "laundry") continue
      f.box(u, y + 2.861, v - d / 2, 0.162, 0.141, d + 0.206, c, finish.frame)
      bar(f, [u, y + 1.47, v], [u, y + 2.92, v - d * 0.63], 0.063, steel)
    }
  if (kind === "laundry") return laundry(f, b, p, y, trim)
  if (!trim) {
    if (solar) f.box(x, y + 2.959, v - d / 2, w, 0.07, d, 0x2a4363, finish.window)
    else
      for (let i = 0; i < 10; i++)
        f.box(x, y + 2.948, v - (d * (i + 0.5)) / 10, w, 0.08, d * 0.062, c, finish.boards)
    return
  }
  for (const s of [-1, 1]) {
    f.box(x + s * w * 0.37, y + 1.031, v - 0.081, 0.098, 1.171, 0.184, steel, metal)
    f.box(x + s * w * 0.37, y + 2.07, v - 0.126, 0.289, 0.326, 0.191, 0xffcf86, light)
    f.box(x + s * w * 0.37, y + 2.38, v - 0.119, 0.363, 0.079, 0.262, steel, metal)
  }
  if (solar) {
    const n = Math.round(w / 0.62)
    for (let i = 0; i <= n; i++)
      f.box(x + w * (i / n - 0.5), y + 3.025, v - d / 2, 0.054, 0.025, d, iron, metal)
    for (let j = 0; j <= 6; j++) f.box(x, y + 3.026, v - (d * j) / 6, w, 0.021, 0.034, iron, metal)
  } else {
    for (const s of [-1, 1]) {
      const u = x + s * (w / 2 - 0.095)
      vine(f, [u, y + 1.14, v], [u, y + 3.04, v], 0.379, 0x5b984c, 2, 0xed7154)
      vine(f, [u, y + 3.04, v], [u, y + 3.03, v - d], 0.391, 0x6b872f, 2, 0xed7154)
      vine(f, [u, y + 3.03, v - d], [u, y + 2.31, v - d], 0.286, 0x488541, 1)
    }
  }
}
