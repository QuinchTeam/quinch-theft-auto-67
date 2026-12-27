import { Frame, concrete, glass, light, masonry, plaster, planks, tile } from "../../rendering/frame.js"
import { bloom, fan, stem } from "../vegetation/foliage.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { board } from "./signs/baguio.js"
import { rosette } from "../vegetation/flowers/rosette.js"
import type { Feature } from "../sites.js"
import type { Rectangle } from "../../../../shared/plots.js"
import type { Detail } from "../../rendering/lod.js"

export function site(
  p: Rectangle & { name: string; y: number },
  draw: (f: Frame, detail: Detail) => void,
  radius = Math.hypot(p.width, p.depth) / 2,
): Feature {
  return {
    name: p.name,
    x: p.x,
    y: p.y,
    z: p.z,
    angle: Math.atan2(p.sin, p.cos),
    radius,
    draw: (g, d) => draw(new Frame(g), d),
  }
}
export const cream = 0xffedc9,
  iron = 0x253d3c,
  brass = 0xe0ae50,
  beam = 0x683c2a,
  slate = 0x384e5c
export const roses = [0xd03354, 0xff6984, 0xffd649, 0xfff5d4, 0xcd5688, 0xff7d40]

export function at(g: Geometry, x: number, y: number, z: number, angle: number, draw: (f: Frame) => void) {
  const item = new Geometry()
  draw(new Frame(item))
  g.append(item, x, y, z, angle)
}
export function column(
  f: Frame,
  x: number,
  y: number,
  z: number,
  h: number,
  r: number,
  tint: number,
  finish = plaster,
) {
  f.g.tube(f.at(x, y, z), f.at(x, y + h, z), r, r, tint, 10, finish, finish)
}
export function disc(
  f: Frame,
  x: number,
  y: number,
  z: number,
  r: number,
  tint: number,
  finish = plaster,
  n = 20,
) {
  const k = f.g.positions.length / 3
  f.g.point(...f.at(x, y, z), tint, 0, 1, 0, finish)
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n
    f.g.point(...f.at(x + r * Math.cos(a), y, z + r * Math.sin(a)), tint, 0, 1, 0, finish)
    f.g.indices.push(k, k + i + 1, k + ((i + 1) % n) + 1)
  }
}
export function ring(
  f: Frame,
  x: number,
  y: number,
  z: number,
  r: number,
  thick: number,
  tint: number,
  vertical = false,
  n = 28,
) {
  const point = (a: number): XYZ =>
    vertical ? [x + r * Math.cos(a), y + r * Math.sin(a), z] : [x + r * Math.cos(a), y, z + r * Math.sin(a)]
  for (let i = 0; i < n; i++) f.beam(point((i * TAU) / n), point(((i + 1) * TAU) / n), thick, tint)
}
export function roof(
  f: Frame,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  rise: number,
  tint: number,
  finish = tile,
) {
  const half = w / 2,
    edge = d / 2
  for (const side of [-1, 1]) {
    const e = z + edge * side
    f.face(
      [
        [x - half, y, e],
        [x + half, y, e],
        [x + half, y + rise, z],
        [x - half, y + rise, z],
      ],
      [0, edge, rise * side],
      tint,
      finish,
    )
    f.face(
      [
        [x + side * half, y, z - edge],
        [x + side * half, y, z + edge],
        [x + side * half, y + rise, z],
      ],
      [side, 0, 0],
      tint,
      finish,
    )
    f.box(x, y - 0.15, e, w + 0.15, 0.23, 0.19, beam)
  }
  f.box(x, y + rise - 0.06, z, w + 0.3, 0.2, 0.32, tint, plaster)
}
export function canopy(
  f: Frame,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  a: number,
  b: number,
  count = 9,
) {
  const step = w / count
  for (let i = 0; i < count; i++) {
    const u = x - w / 2 + i * step,
      tone = i % 2 ? a : b
    f.face(
      [
        [u, y + 0.55, z],
        [u + step, y + 0.55, z],
        [u + step, y, z - d],
        [u, y, z - d],
      ],
      [0, d, -0.55],
      tone,
    )
    f.panel(u + step / 2, y - 0.26, z - d, step, 0.27, tone)
    f.face(
      [
        [u, y - 0.25, z - d],
        [u + step, y - 0.25, z - d],
        [u + step / 2, y - 0.43, z - d],
      ],
      [0, 0, -1],
      tone,
    )
  }
  for (const side of [-1, 1])
    f.beam([x + side * (w / 2 - 0.11), y - 0.68, z], [x + side * (w / 2 - 0.11), y, z - d + 0.09], 0.05, iron)
}
export function railing(f: Frame, x: number, y: number, z: number, w: number, h = 1.05, tint = iron) {
  const n = Math.ceil(w / 0.82)
  f.box(x, y + h, z, w + 0.16, 0.11, 0.15, tint)
  f.box(x, y + 0.23, z, w, 0.065, 0.085, tint)
  for (let i = 0; i <= n; i++) f.box(x - w / 2 + (w * i) / n, y, z, 0.068, h, 0.068, tint)
}
export function arch(
  f: Frame,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  tint: number,
  size = 0.18,
) {
  const n = 16
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI) / n,
      b = ((i + 1) * Math.PI) / n
    f.beam(
      [x + r * Math.cos(a), y + h * Math.sin(a), z],
      [x + r * Math.cos(b), y + h * Math.sin(b), z],
      size,
      tint,
    )
  }
}
export function clockFace(f: Frame, x: number, y: number, z: number, r: number) {
  f.oval([x, y, z], [r, r, 0.12], cream, 20)
  ring(f, x, y, z - 0.09, r, 0.09, brass, true)
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12,
      c = Math.cos(a),
      s = Math.sin(a)
    f.beam(
      [x + 0.7 * r * c, y + 0.7 * r * s, z - 0.15],
      [x + 0.87 * r * c, y + 0.87 * r * s, z - 0.15],
      0.047 * r,
      iron,
    )
  }
  for (const a of [0.59, 2.83])
    f.beam(
      [x, y, z - 0.19],
      [x + Math.cos(a) * r * 0.63, y + Math.sin(a) * r * 0.63, z - 0.19],
      r * 0.055,
      iron,
    )
  f.oval([x, y, z - 0.2], [r * 0.11, r * 0.11, 0.13], brass)
}
export function signboard(
  f: Frame,
  name: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  trim = iron,
) {
  f.box(x, y - 0.1, z, w + 0.24, h + 0.2, 0.21, trim)
  board(f, name, x, y, z - 0.15, w, h)
}
export function placard(f: Frame, name: string, width = 5.9, h = 1.85, y = 1.15) {
  for (const side of [-1, 1]) {
    f.box(side * width * 0.387, -0.48, 0, 0.19, y + h + 0.62, 0.22, iron)
    f.oval([side * width * 0.387, y + h + 0.18, 0], [0.16, 0.21, 0.16], brass)
  }
  signboard(f, name, 0, y, -0.19, width, h)
}
export function lamp(f: Frame, detail: boolean, double = false) {
  column(f, 0, -0.7, 0, 1.8, 0.29, iron)
  column(f, 0, 0.9, 0, 5.9, 0.127, iron)
  for (const h of [1.04, 5.76, 6.53]) column(f, 0, h, 0, 0.15, 0.22, brass)
  f.oval([0, 6.8, 0], [0.23, 0.25, 0.23], brass)
  for (const s of double ? [-1, 1] : [1]) {
    f.beam([0, 5.88, 0], [s * 1.32, 6.7, 0], 0.11, iron)
    f.beam([0, 6.6, 0], [s * 1.67, 6.6, 0], 0.085, iron)
    const a = s * 1.38
    f.box(a, 6.31, 0, 0.9, 0.14, 0.9, iron)
    f.g.tube(f.at(a, 6.47, 0), f.at(a, 6.81, 0), 0.55, 0.03, iron, 6)
    f.oval([a, 5.92, 0], [0.35, 0.52, 0.35], 0xffdf92, 8, light)
    f.box(a, 5.47, 0, 0.56, 0.1, 0.56, iron)
    if (detail)
      for (const edge of [-1, 1])
        f.beam([a + 0.21 * edge, 5.5, -0.25], [a + 0.35 * edge, 6.33, -0.31], 0.029, iron)
  }
}
export function bench(f: Frame, x: number, y: number, z: number, tint = 0x9e6237, w = 3) {
  for (const side of [-1, 1]) {
    const u = x + side * w * 0.38
    for (const d of [-0.29, 0.29]) f.box(u, y - 0.12, z + d, 0.14, 0.62, 0.14, iron)
    f.box(u, y + 0.39, z, 0.15, 0.11, 0.92, iron)
    f.beam([u, y + 0.42, z + 0.33], [u, y + 1.26, z + 0.57], 0.057, iron)
    f.beam([u, y + 0.77, z - 0.3], [u, y + 0.77, z + 0.42], 0.05, iron)
    f.beam([u, y + 0.44, z - 0.29], [u, y + 0.77, z - 0.29], 0.05, iron)
  }
  for (let i = 0; i < 4; i++) f.box(x, y + 0.47, z - 0.3 + i * 0.2, w, 0.08, 0.177, tint)
  for (let i = 0; i < 3; i++) f.box(x, y + 0.68 + i * 0.19, z + 0.42 + i * 0.04, w, 0.154, 0.08, tint)
}
export function flower(f: Frame, x: number, y: number, z: number, r: number, tint: number) {
  rosette(f, x, y, z, r, x * 2.9 + z * 3.7, tint)
}
export function planter(f: Frame, x: number, y: number, z: number, w: number, tint: number, detail = true) {
  f.box(x, y, z, w, 0.54, 0.69, 0xa45836, planks)
  f.box(x, y + 0.46, z, w + 0.1, 0.13, 0.78, 0xc67843)
  f.box(x, y + 0.58, z, w - 0.12, 0.048, 0.62, 0x51392a)
  const n = Math.ceil(w / 0.55)
  for (let i = 0; i < n; i++) {
    const u = x - w / 2 + ((i + 0.5) * w) / n,
      v = 0.13 * Math.sin(i * 3.7)
    const root: XYZ = [u, y + 0.622, z + v]
    const head: XYZ = [u, y + 0.93 + v, z - 0.18]
    fan(
      f,
      root,
      [0.48, 0.39 + 0.11 * Math.cos(i * 1.91), 0.49],
      i % 2 ? 0x438038 : 0x246044,
      detail ? 2 : 1,
      i * 1.4,
    )
    stem(f, root, head, 0.025, 0x3b7642)
    bloom(f, head, 0.246, i * 1.7, tint, detail)
    if (detail) {
      const bud: XYZ = [u + 0.14, y + 0.99 - v, z + 0.15]
      stem(f, root, bud, 0.02, 0x50843f)
      bloom(f, bud, 0.17, i, i % 2 ? tint : cream)
    }
  }
}
export function bouquet(f: Frame, x: number, y: number, z: number, tint: number) {
  f.g.tube(f.at(x, y, z), f.at(x, y + 0.52, z), 0.21, 0.36, 0x9c5134, 8)
  for (let k = 0; k < 5; k++) {
    const a = k * 2.4
    const p: XYZ = [x + 0.32 * Math.cos(a), y + 1 + 0.2 * Math.sin(k * 4), z + 0.28 * Math.sin(a)]
    f.beam([x, y + 0.36, z], p, 0.025, 0x3f713f)
    fan(
      f,
      [p[0] - 0.07 * Math.cos(a), p[1] - 0.19, p[2] - 0.07 * Math.sin(a)],
      [0.24, 0.16, 0.21],
      0x347145,
      1,
      a,
    )
    flower(f, ...p, 0.195, k % 3 ? tint : 0xffdcab)
  }
}
export function parasol(f: Frame, x: number, y: number, z: number, r: number, a: number, b = cream) {
  column(f, x, y, z, 3.6, 0.066, beam)
  for (let i = 0; i < 12; i++) {
    const p = (TAU * i) / 12,
      q = p + TAU / 12
    const left: XYZ = [x + r * Math.cos(p), y + 2.66, z + r * Math.sin(p)],
      right: XYZ = [x + r * Math.cos(q), y + 2.66, z + r * Math.sin(q)]
    f.face([[x, y + 3.58, z], left, right], [Math.cos(p), r, Math.sin(p)], i % 2 ? a : b)
    f.face(
      [left, right, [(left[0] + right[0]) / 2, y + 2.36, (left[2] + right[2]) / 2]],
      [Math.cos(p), 0, Math.sin(p)],
      i % 2 ? a : b,
    )
    f.beam([x, y + 3.51, z], left, 0.026, beam)
  }
  f.oval([x, y + 3.65, z], [0.13, 0.17, 0.13], brass)
}
export function cycle(f: Frame, x: number, y: number, z: number, tint: number) {
  for (const s of [-1, 1]) {
    const u = x + s * 0.65
    ring(f, u, y + 0.42, z, 0.41, 0.061, 0x252729, true, 15)
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI) / 5
      f.beam(
        [u - 0.37 * Math.cos(a), y + 0.42 - 0.37 * Math.sin(a), z],
        [u + 0.37 * Math.cos(a), y + 0.42 + 0.37 * Math.sin(a), z],
        0.013,
        cream,
      )
    }
    f.beam([u, y + 0.42, z], [x, y + 0.43, z], 0.041, tint)
    f.beam([u, y + 0.42, z], [x + s * 0.42, y + 1.08, z], 0.047, tint)
    f.beam([x, y + 0.43, z], [x + s * 0.39, y + 0.92, z], 0.046, tint)
  }
  f.beam([x - 0.35, y + 0.95, z], [x + 0.42, y + 0.95, z], 0.042, tint)
  f.box(x - 0.38, y + 1.08, z, 0.45, 0.1, 0.25, iron)
  f.beam([x + 0.48, y + 1.12, z - 0.38], [x + 0.48, y + 1.12, z + 0.38], 0.036, iron)
  f.box(x + 0.8, y + 0.91, z, 0.41, 0.3, 0.48, 0xad8050, planks)
}
export function multiPane(
  f: Frame,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  trim: number,
  detail: boolean,
  arched = false,
) {
  f.panel(x, y, z, w, h, trim)
  f.panel(x, y + 0.13, z - 0.035, w - 0.28, h - 0.27, 0x234452, glass)
  if (!detail) return
  f.box(x, y - 0.14, z - 0.13, w + 0.43, 0.18, 0.34, cream, concrete)
  for (const s of [-1, 1]) f.box(x + s * (w / 2 - 0.115), y, z - 0.07, 0.14, h, 0.13, trim)
  const n = Math.ceil(w / 1.6)
  for (let i = 1; i < n; i++) f.box(x - w / 2 + (w * i) / n, y, z - 0.07, 0.076, h, 0.1, trim)
  f.box(x, y + h * 0.68, z - 0.09, w, 0.1, 0.11, trim)
  if (arched) arch(f, x, y + h * 0.81, z - 0.13, w / 2, h * 0.32, cream, 0.19)
}
export function stoneBase(f: Frame, w: number, d: number, y = -4, h = 4.1) {
  f.box(0, y, 0, w, h, d, 0x776957, masonry)
}
