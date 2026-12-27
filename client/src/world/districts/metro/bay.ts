import { piles, type BaySite } from "../../../../../shared/metro/bay.js"
import { Frame, light } from "../../../rendering/frame.js"
import type { Geometry, XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { cargo, gantry, rod, sailboat, vessel } from "./bay-harbor.js"
import { banca, fishmonger } from "./bay-market.js"
import { finish } from "./material.js"
import { label } from "./signs.js"
import { place } from "./transport.js"
export { baySites, type BaySite } from "../../../../../shared/metro/bay.js"

const steel = 0x2e3c4c,
  cream = 0xf5e7c9,
  brass = 0xe09f45,
  sea = 0x237787,
  pearl = 0xdfddcc,
  port = 0xbd492b

function apron(f: Frame, s: BaySite, d: Detail) {
  const dock = s.kind === "quay",
    w = s.width,
    h = s.depth / 2
  f.box(0, -0.82, 0, w, 0.839, s.depth, dock ? 0x797879 : 0xbc8d65, dock ? finish.cement : finish.boards)
  for (const side of [-1, 1]) {
    const z = side * (h - 0.37)
    f.box(0, -0.75, z, w, 0.82, 0.83, dock ? steel : pearl, finish.stone)
    if (!d) continue
    f.box(0, 0.076, z, w, 0.034, 0.36, dock ? brass : sea, finish.frame)
    if (dock)
      for (let x = -w / 2 + 0.76; x < w / 2; x += 1.6)
        f.box(x, 0.112, z, 0.69, 0.024, 0.388, steel, finish.frame)
    if (dock && !s.variant) {
      f.box(0, 0.026, side * 5.32, w, 0.012, 0.21, cream, finish.frame)
      for (let x = -w / 2 + 0.9; x < w / 2; x += 3.8)
        f.box(x, 0.026, side * 0.2, 2.2, 0.012, 0.18, brass, finish.frame)
    }
  }
  for (const [i, { x, z }] of piles(s).entries()) {
    f.box(x, -11.2, z, 1.27, 10.39, 1.27, 0x726960, finish.cement)
    if (!d) continue
    f.box(x, -2.2, z, 1.82, 1.38, 1.82, 0xb8ab90, finish.cement)
    f.box(x, -9.76, z, 1.34, 2.96, 1.34, 0x42635a, finish.algae)
    if (i % 2 === 0) f.box(x, -1.42, 0, 1.56, 0.6, s.depth - 0.21, 0x7a726a, finish.cement)
    if (!dock || d !== 2) continue
    const b = Math.sign(z) * h
    f.box(x, -5.8, b + 0.13 * Math.sign(z), 1.15, 5.35, 0.41, 0x212633, finish.frame)
    for (const offset of [-0.36, 0, 0.36])
      f.box(x + offset, -5.77, b + 0.34 * Math.sign(z), 0.18, 5.3, 0.16, steel, finish.pipe)
    rod(f, [x, 0.08, z], [x, 0.57, z], 0.255, steel, 8)
    rod(f, [x, 0.53, z], [x, 0.68, z], 0.37, brass, 8)
  }
}
function railing(f: Frame, s: BaySite, d: Detail) {
  const color = s.variant ? brass : sea
  f.box(0, 0.99, 0, s.width, 0.12, 0.16, color, finish.frame)
  if (!d) return
  const count = Math.ceil(s.width / 2.74)
  for (let j = 0; j <= count; j++) {
    const x = (j / count - 0.5) * s.width
    f.box(x, 0, 0, 0.105, 1.04, 0.105, color, finish.frame)
    if (d === 2) f.box(x, 0.04, 0, 0.24, 0.14, 0.24, steel, finish.frame)
  }
  for (const h of [0.41, 0.74]) f.box(0, h, 0, s.width, 0.052, 0.051, pearl, finish.frame)
  if (d === 2 && s.width > 15) {
    // Harbour lifebuoy, with contrasting retroreflective quadrants.
    const ring = (i: number): XYZ => [
      0.375 * Math.cos((i * Math.PI) / 8),
      0.64 + 0.375 * Math.sin((i * Math.PI) / 8),
      -0.165,
    ]
    for (let i = 0; i < 16; i++) rod(f, ring(i), ring(i + 1), 0.093, i % 4 === 0 ? cream : port, 6)
  }
}
function canopy(f: Frame, s: BaySite, d: Detail) {
  const tint = s.variant === 9 ? 0x619681 : sea
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      f.box(a * 4.75, 0, b * 2.5, 0.31, 4.3, 0.31, tint, finish.frame)
      if (!d) continue
      f.box(a * 4.75, 0, b * 2.5, 0.48, 0.59, 0.48, pearl, finish.stone)
      rod(f, [a * 4.75, 2.7, b * 2.5], [a * 3.36, 4.13, b * 2.5], 0.116, brass)
      rod(f, [a * 4.75, 2.7, b * 2.5], [a * 4.75, 4.72, 0], 0.112, tint)
    }
    f.box(0, 3.92, a * 2.5, 11.6, 0.22, 0.23, tint, finish.frame)
    if (d) f.box(0, 3.84, a * 2.5, 7.8, 0.07, 0.16, 0xffd995, light)
  }
  // A barrel vault in narrow, alternating shades. Ribs and purlins
  // remain visible between the perforated roof and the brass beams.
  const n = d ? 10 : 4,
    point = (x: number, i: number): XYZ => {
      const v = i / n - 0.5
      return [x, 5.34 - v * v * 6.1, v * 7]
    }
  for (let i = 0; i < n; i++) {
    f.face(
      [point(-6, i), point(6, i), point(6, i + 1), point(-6, i + 1)],
      [0, 1, 1.74 * ((i + 0.5) / n - 0.5)],
      i === 0 || i === n - 1 ? tint : i % 3 ? cream : 0xcfdad1,
      finish.panel,
    )
    for (const x of d === 2 ? [-5.9, -3, -0.1, 3, 5.9] : [-5.9, 5.9])
      rod(f, point(x, i), point(x, i + 1), 0.11, tint)
  }
  if (!d) return
  const title = s.variant === 0 ? "SAKAY" : s.variant === 9 ? "PASYALAN" : "BAYWALK"
  f.box(0, 2.71, -2.62, 4.9, 1.21, 0.15, steel, finish.frame)
  label(f, title, 0, 2.77, -2.71, 4.77, 1.09)
}
function seat(f: Frame, d: Detail) {
  f.box(0, 0.42, 0, 2.5, 0.107, 0.66, 0xac794d, finish.boards)
  f.box(0, 0.71, 0.29, 2.5, 0.21, 0.105, 0xc08a5d, finish.boards)
  if (!d) return
  for (const a of [-1, 1]) {
    f.box(a * 0.94, 0.015, 0, 0.14, 0.42, 0.61, steel, finish.frame)
    f.box(a * 0.94, 0.39, 0.34, 0.13, 0.56, 0.082, steel, finish.frame)
    f.box(a * 1.16, 0.63, 0, 0.14, 0.076, 0.65, steel, finish.frame)
    f.box(a * 1.16, 0.49, -0.245, 0.097, 0.18, 0.098, steel, finish.frame)
  }
}
function fixture(f: Frame, s: BaySite, d: Detail) {
  if (s.kind === "lamp") {
    rod(f, [0, 0, 0], [0, 5.19, 0], 0.111, sea)
    f.box(0, 4.72, 0, 0.51, 0.66, 0.51, cream, light)
    f.box(0, 5.38, 0, 0.71, 0.13, 0.71, sea, finish.frame)
    if (d) {
      f.box(0, 0, 0, 0.42, 0.68, 0.42, sea, finish.frame)
      f.box(0, 4.56, 0, 0.71, 0.16, 0.71, sea, finish.frame)
      rod(f, [0, 4.4, 0], [1.34, 4.4, 0], 0.05, brass)
      f.box(0.75, 2.55, 0, 0.88, 1.81, 0.033, s.variant % 2 ? port : sea, finish.panel)
      f.box(0.75, 2.6, -0.026, 0.88, 0.23, 0.03, brass, finish.frame)
    }
  } else if (s.kind === "gate") {
    for (const a of [-1, 1]) {
      f.box(a * 11, 0, 0, 1.5, 8, 1.5, steel, finish.frame)
      if (d) {
        rod(f, [a * 8, 6, 0], [a * 11, 3.9, 0], 0.29, port, 4)
        for (let i = 0; i < 4; i++) f.box(a * 11, 0.16 + i * 0.53, 0, 1.54, 0.28, 1.55, brass, finish.frame)
        f.box(a * 11, 8.38, 0, 0.5, 0.78, 0.5, 0xfc4d3e, finish.warning)
      }
    }
    f.box(0, 6, 0, 25, 2.4, 2, port, finish.sheet)
    f.box(0, 5.97, 0, 25, 0.12, 2.2, steel, finish.frame)
    if (d) {
      label(f, "PIER 06", -6, 6.14, -1.02, 10.9, 2.12)
      label(f, "DAUNGAN", 6, 6.14, -1.02, 10.9, 2.12)
      label(new Frame(f.g, 2), "MAYNILA", 0, 6.14, -1.02, 10.9, 2.12)
    }
  } else {
    f.box(0, 0.01, 0, 10, 0.36, 1.06, cream, finish.stone)
    f.box(0, 0.37, 0, 9.65, 1.84, 0.84, sea, finish.frame)
    if (d) {
      label(f, s.variant ? "LUNTIAN PARK" : "MANILA BAY", 0, 0.42, -0.43, 9.45, 1.72)
      f.box(0, 2.21, 0, 9.82, 0.12, 0.9, brass, finish.frame)
    }
  }
}
function lookout(f: Frame, d: Detail) {
  const shaft = (a: number, b: number, r: number, t: number, c: number, kind = finish.frame as number) =>
    f.g.tube([0, a, 0], [0, b, 0], r, t, c, d ? 12 : 8, kind, kind)
  shaft(0, 15, 2.73, 2.2, pearl, finish.cement)
  shaft(13.94, 15, 2.6, 5.35, steel)
  shaft(15, 15.59, 5.37, 5.37, brass)
  shaft(15.59, 17, 3.94, 3.94, cream)
  shaft(17, 20, 3.94, 4.7, 0x4d91a6, finish.windshield)
  shaft(20, 20.61, 5, 5, port)
  shaft(20.61, 21.5, 5, 0.02, steel)
  rod(f, [0, 21, 0], [0, 29, 0], 0.17, pearl)
  if (!d) return
  f.box(0, 28.86, 0, 0.41, 0.66, 0.41, 0xff573e, finish.warning)
  f.box(0, 24.16, 0, 5, 0.27, 0.81, sea, finish.frame)
  f.box(0, 8, -2.34, 3.1, 4.3, 0.47, steel, finish.frame)
  label(f, "06", 0, 8.12, -2.61, 2.84, 4)
  for (let i = 0; i < 12; i++) {
    const c = Math.cos((i * Math.PI) / 6),
      s = Math.sin((i * Math.PI) / 6)
    rod(f, [c * 3.94, 17, s * 3.94], [c * 4.71, 20, s * 4.71], 0.097, cream)
    if (d === 2) {
      const v = ((i + 1) * Math.PI) / 6
      rod(f, [c * 5.25, 15.54, s * 5.25], [c * 5.25, 16.54, s * 5.25], 0.062, brass)
      rod(f, [c * 5.25, 16.54, s * 5.25], [5.25 * Math.cos(v), 16.54, 5.25 * Math.sin(v)], 0.048, brass)
    }
  }
}
function blossom(f: Frame, d: Detail) {
  f.g.tube([0, 0, 0], [0, 0.64, 0], 2.4, 1.74, pearl, 10, finish.stone, finish.stone)
  f.g.tube([0, 0.64, 0], [0, 5, 0], 0.68, 0.22, sea, 8, finish.frame, finish.frame)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const p = (r: number, h: number, v: number): XYZ => [
      Math.cos(a) * r - Math.sin(a) * v,
      h,
      Math.sin(a) * r + Math.cos(a) * v,
    ]
    const center = p(0.12, 4.33, 0),
      tip = p(3.85, 7.68, 0)
    const edge = p(2.61, 5.48, -0.95),
      lip = p(2.61, 5.48, 0.95),
      spine = p(2.68, 5.18, 0)
    for (const point of [edge, lip]) {
      f.face(
        [center, point, spine],
        [Math.cos(a), -0.7, Math.sin(a)],
        i % 2 ? cream : 0xe1e6d4,
        finish.lacquer,
      )
      f.face([spine, point, tip], [Math.cos(a), -0.36, Math.sin(a)], pearl, finish.lacquer)
      if (d) rod(f, point, tip, 0.053, brass)
    }
    if (d) rod(f, center, spine, 0.066, brass)
  }
  f.oval([0, 6.36, 0], [1.3, 1.48, 1.3], brass, d ? 10 : 5, finish.lacquer)
}
export function drawBaySite(g: Geometry, s: BaySite, d: Detail) {
  place(g, s.x, s.y, s.z, s.angle, (f) => {
    switch (s.kind) {
      case "walk":
      case "quay":
      case "landing":
      case "market":
        return apron(f, s, d)
      case "fishmonger":
        return fishmonger(f, s, d)
      case "banca":
        return banca(f, s, d)
      case "rail":
        return railing(f, s, d)
      case "cargo":
        return cargo(f, s, d)
      case "gantry":
        return gantry(f, s, d)
      case "freighter":
      case "ferry":
        return vessel(f, s, d)
      case "sailboat":
        return sailboat(f, s, d)
      case "canopy":
        return canopy(f, s, d)
      case "seat":
        return seat(f, d)
      case "lookout":
        return lookout(f, d)
      case "flower":
        return blossom(f, d)
      case "gate":
      case "sign":
      case "lamp":
        return fixture(f, s, d)
    }
  })
}
