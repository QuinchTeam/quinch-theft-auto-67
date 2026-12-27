import { Geometry, type XYZ } from "../geometry.js"
import { Frame, light, plaster, wood } from "../architecture.js"
import { at, bench, bouquet, column, cycle, disc, parasol, type Detail } from "../baguio/details.js"
import {
  streetItems,
  type StreetItem,
  fordMarkers,
  highwayRails,
  motorwaySigns,
  ridgeBoards,
} from "../../../../shared/bgc/streetscape.js"
import { cityY } from "../../../../shared/bgc/roads.js"
import { elevation } from "../../../../shared/terrain.js"
import { ink, zinc, marble, brass, shopGlass } from "./towers.js"
import { board } from "./signs.js"
import type { BlockModel } from "./district.js"

const evergreen = 0x214338,
  bark = 0x76604c
export function palm(g: Geometry, detail: boolean, key: number) {
  const h = 9.7 + 1.5 * Math.sin(key * 2.71)
  g.loft(
    [
      [0, 0.49, 0.49],
      [0.64, 0.35, 0.35],
      [h * 0.56, 0.25, 0.25, 0.12, 0.11],
      [h - 0.67, 0.26, 0.26],
      [h, 0.41, 0.41],
    ],
    0x83684c,
    detail ? 9 : 6,
  )
  const n = detail ? 14 : 9
  for (let j = 0; j < n; j++) {
    const a = 2.4 * j + 0.61 * key
    const l = 3.25 + 1.3 * Math.cos(j * 1.62)
    const color = [0x538b40, 0x376a42, 0x729b42, 0x285942, 0x5d963c][j % 5]
    const leaf = (k: number, w: number): XYZ => {
      const u = l * k,
        v = h + 3.6 * k - (3.35 + 0.88 * (j % 3)) * k * k - 0.27 * Math.abs(w)
      return [Math.sin(a) * u + Math.cos(a) * w, v, Math.cos(a) * u - Math.sin(a) * w]
    }
    const span = detail ? 9 : 4
    for (let i = 0; i < span; i++) {
      const u = i / span,
        v = (i + 1) / span
      for (const s of [-1, 1]) {
        const k = g.positions.length / 3
        const edge = (t: number) => Math.sin(Math.PI * t) ** 0.62 * 0.74 * s
        for (const r of [
          leaf(u, 0),
          leaf(v, 0),
          leaf(Math.min(1, v + 0.08), edge(v)),
          leaf(u + 0.08, edge(u)),
        ]) {
          g.point(
            ...r,
            color,
            Math.sin(a) * u + s * 0.37 * Math.cos(a),
            0.87,
            Math.cos(a) * u - s * 0.37 * Math.sin(a),
          )
        }
        g.quad(k, k + 1, k + 2, k + 3)
      }
    }
  }
  if (detail) {
    for (let i = 0; i < 12; i++) {
      const t = 1 + i * 0.49
      g.tube([0.02 * t, t, 0], [0.02 * t, t + 0.064, 0.02], 0.351 - 0.01 * t, 0.349 - 0.01 * t, 0xc9a47b, 8)
    }
    for (let i = 0; i < 5; i++)
      g.oval(
        [0.47 * Math.cos(i * 1.24), h - 0.33, 0.47 * Math.sin(i * 1.24)],
        [0.24, 0.34, 0.24],
        0xb68a3b,
        6,
      )
  }
}
export function rainTree(g: Geometry, detail: boolean, key: number) {
  const h = 5.7 + 1.1 * Math.sin(key * 1.97)
  g.tube([0, 0, 0], [0, h, 0], 0.4, 0.18, bark, 7)
  for (let j = 0; j < (detail ? 8 : 5); j++) {
    const a = (j + key) * 2.4,
      r = j === 0 ? 0 : 2.28
    const x = r * Math.cos(a),
      z = r * Math.sin(a),
      y = h + 1.1 * Math.cos(j * 4.5)
    const tint = [0x639841, 0x2b6847, 0x4d8442, 0x386834, 0x558e39][j % 5]
    g.tube([0, 2.24, 0], [x, y, z], 0.18, 0.08, bark, 5)
    g.oval([x, y, z], [2.71, 2.32, 2.43], tint, detail ? 8 : 5)
    if (detail) g.oval([x + 0.63, y + 1.16, z], [1.94, 1.61, 2.34], j % 2 ? 0x6da249 : 0x51873c, 6)
  }
}
function pocketGarden(f: Frame, key: number, near: boolean) {
  // A continuous slatted seat wraps the planter at both ends.
  f.box(0, 0.03, 0.14, 10.13, 0.59, 3.16, 0xb5b9ad, plaster)
  f.box(0, 0.61, 0.14, 10.16, 0.092, 3.18, marble, plaster)
  for (let i = 0; i < 4; i++) {
    const off = i * 0.165
    f.box(0, 0.51, -2.045 + off, 11.26 - 2 * off, 0.14, 0.146, 0xbe743c, wood)
    for (const s of [-1, 1])
      f.box(s * (5.59 - off), 0.51, 0.057 + off / 2, 0.146, 0.14, 4.07 - off, 0xbe743c, wood)
  }
  for (let i = -2; i <= 2; i++) f.box(i * 2.45, 0, -1.74, 0.14, 0.56, 0.49, ink, plaster)
  for (let i = -4; i <= 4; i++) {
    const green = (i + key) % 3 === 0 ? 0x6a9930 : i % 2 ? 0x246446 : 0x4e832d
    f.oval([i * 1.04, 0.87, 0.14], [1.19, 0.57, 1.53], green, near ? 7 : 5)
    if (near && i % 2)
      for (const side of [-1, 1]) {
        bouquet(f, i * 1.04, 1.31, 0.14 + side * 0.79, [0xff9355, 0xf58989, 0xffcf36, 0xfff4bc][key % 4])
      }
  }
  const high = 8.85 + Math.cos(key) * 0.86,
    hue = key % 5 === 1
  f.g.tube([0, 0.65, 0], [0.32, high * 0.63, 0.14], 0.51, 0.29, bark, 9)
  for (let i = 0; i < (near ? 9 : 6); i++) {
    const a = 2.39996 * i + key,
      r = i ? 3.55 : 0
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      y = high + Math.cos(i * 3.61)
    f.g.tube([0.21, 3.4 + (i % 3) * 0.64, 0.12], [x * 0.61, y - 1.72, z * 0.61], 0.23, 0.17, bark, 6)
    f.g.tube([x * 0.61, y - 1.72, z * 0.61], [x, y, z], 0.17, 0.1, bark, 5)
    f.oval(
      [x, y, z],
      [3.98, 2.47, 3.74],
      (hue ? [0x9c982e, 0x6f8b2b, 0x629631] : [0x2a7544, 0x2c6340, 0x53892e])[i % 3],
      near ? 8 : 6,
    )
    if (near) f.oval([x - 0.77, y + 1.12, z + 0.19], [3.3, 1.65, 3.24], i % 2 ? 0x6c993a : 0x62943f, 7)
  }
}

function lamp(f: Frame, p: StreetItem, near: boolean) {
  const h = p.variant === 4 ? 8.2 : 7
  column(f, 0, 0.04, 0, h, 0.105, ink)
  if (near) column(f, 0, 0, 0, 0.85, 0.24, zinc)
  f.beam([0, h, 0], [0, h + 0.58, -1.98], 0.105, ink)
  f.box(0, h + 0.53, -2.19, 0.5, 0.17, 1.37, zinc, plaster)
  f.box(0, h + 0.5, -2.19, 0.42, 0.09, 1.2, 0xffedb4, light)
  if (p.variant === 4) {
    f.box(0.83, 3.58, 0, 1.51, 2.95, 0.08, 0x1a4b55)
    for (const side of [0, 2])
      board(new Frame(f.g, side), "BGC", side === 0 ? 0.83 : -0.83, 4.15, -0.052, 1.49, 1.12)
    f.box(0.83, 3.58, 0, 1.51, 0.23, 0.105, 0xedb362)
  }
}
function signals(f: Frame, p: StreetItem, near: boolean) {
  const cross = Math.abs(p.angle) === Math.PI / 2
  column(f, 0, 0, 0, 6.7, 0.175, evergreen)
  f.box(0, 4.19, -0.21, 0.88, 2.39, 0.65, 0x122526, plaster)
  f.box(0, 1.91, -0.26, 0.63, 1.38, 0.37, ink, plaster)
  for (let i = 0; i < 3; i++) {
    const y = 6.12 - i * 0.71
    f.oval(
      [0, y, -0.567],
      [0.295, 0.295, 0.105],
      [0xff3a22, 0xffbe23, 0x56ff9b][i],
      10,
      (cross ? 30 : 27) + i,
    )
    if (near) f.box(0, y + 0.32, -0.65, 0.65, 0.08, 0.34, ink)
  }
  f.oval([0, 2.92, -0.46], [0.17, 0.19, 0.052], 0xff493d, 8, cross ? 27 : 30)
  f.oval([0, 2.27, -0.46], [0.17, 0.19, 0.052], 0x48ffa2, 8, cross ? 29 : 32)
  f.box(2.56, 4.42, 0, 4.75, 1.18, 0.13, evergreen)
  board(f, p.label, 2.56, 4.45, -0.09, 4.64, 1.13)
  if (near) board(new Frame(f.g, 2), p.label, -2.56, 4.45, -0.09, 4.64, 1.13)
  if (near) f.box(0, 0.72, 0, 0.38, 0.31, 0.38, 0xffc34f)
}
function parked(f: Frame, p: StreetItem, near: boolean) {
  const bus = p.kind === "shuttle",
    van = p.kind === "van",
    d = p.depth,
    w = p.width
  const h = bus ? 3.27 : van ? 2.21 : 1.49
  const tint = bus ? 0x147779 : van ? 0x8291a9 : 0xeeeae1
  f.box(0, 0.22, 0, w, h * 0.52, d, tint, plaster)
  f.box(0, h * 0.51, 0, w * 0.96, h * 0.46, d * (bus ? 0.98 : van ? 0.92 : 0.64), 0x1a3849, shopGlass)
  f.box(0, h * 0.94, 0, w * 0.94, 0.15, d * (bus ? 0.98 : van ? 0.92 : 0.59), tint, plaster)
  if (!bus && !van) f.box(0, h + 0.02, 0, 0.67, 0.25, 0.41, 0xe3a233, light)
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      const radius = bus ? 0.5 : 0.345
      const z = k * d * 0.32
      f.g.tube([s * (w / 2 - 0.32), radius, z], [s * (w / 2 + 0.04), radius, z], radius, radius, 0x14252e, 12)
      f.oval([s * (w / 2 + 0.044), radius, z], [0.048, radius * 0.94, radius * 0.94], ink, 10)
      f.oval([s * (w / 2 + 0.09), radius, z], [0.058, radius * 0.62, radius * 0.62], zinc, 8)
      f.box(s * w * 0.32, 0.6, k * d * 0.501, 0.46, 0.16, 0.056, k > 0 ? 0xc4453c : 0xffefd3, light)
    }
    if (near)
      for (let j = 0; j < (bus ? 7 : 3); j++)
        f.box(
          s * w * 0.48,
          h * 0.47,
          (j - (bus ? 3 : 1)) * (bus ? 1.32 : d * 0.29),
          0.087,
          h * 0.54,
          0.096,
          tint,
        )
    f.box(s * w * 0.49, 0.87, 0, 0.09, 0.15, d * 0.96, bus ? 0xf8b464 : evergreen)
  }
  if (bus) board(f, "Bus", 0, 2.39, -5.02, 2.41, 0.76)
}
function fixture(g: Geometry, p: StreetItem, d: Detail) {
  const f = new Frame(g),
    near = d === 2
  if (p.kind === "lamp") return lamp(f, p, near)
  if (p.kind === "signal") return signals(f, p, near)
  if (p.kind === "grove") return pocketGarden(f, p.variant, near)
  if (p.kind === "palm" || p.kind === "rain") {
    disc(f, 0, 0.051, 0, 0.95, 0x765d38, 0, 10)
    if (p.kind === "palm") palm(g, near, p.variant)
    else rainTree(g, near, p.variant)
    return
  }
  switch (p.kind) {
    case "board":
    case "monolith": {
      const big = p.kind === "monolith",
        h = big ? 4.97 : 2.43
      f.box(0, 0, 0, 3.49, h, 0.52, ink, plaster)
      f.box(0, 0.12, 0, 3.61, 0.36, 0.57, brass)
      for (const s of [0, 2]) board(new Frame(g, s), p.label, 0, big ? 2.16 : 0.94, -0.289, 3.35, 1.25)
      if (big) f.box(0, 4.61, 0, 3.5, 0.15, 0.55, 0x84f2dd, light)
      break
    }
    case "line":
      column(f, 0, 0, 0, 1.09, 0.115, evergreen)
      column(f, 0, 0.6, 0, 0.19, 0.123, 0xfdda6f)
      f.oval([0, 1.08, 0], [0.13, 0.078, 0.13], 0xffd257)
      break
    case "bench":
      if (near) bench(f, 0, 0, 0, 0xb47342, 4.5)
      else f.box(0, 0.15, 0, 4.55, 0.53, 1, 0xa06843, wood)
      break
    case "flower":
      column(f, 0, 0, 0, 0.67, 1.55, marble)
      f.oval([0, 0.78, 0], [1.51, 0.61, 1.51], 0x397349, 8)
      if (near)
        for (const s of [-1, 1]) bouquet(f, s * 0.51, 1.27, s * 0.21, p.variant === 2 ? 0xff8068 : 0xf5c756)
      break
    case "box":
      f.box(0, 0.02, 0, 5.98, 0.69, 2.88, marble, plaster)
      for (let i = -2; i <= 2; i++) {
        f.oval(
          [i * 1.08, 0.99, 0],
          [1.05, 0.69, 1.45],
          (p.variant + i) % 2 ? 0x66983c : 0x467633,
          near ? 7 : 5,
        )
        if (near && i % 2 === 0) bouquet(f, i * 1.08, 1.54, 0, p.variant % 2 ? 0xffcb52 : 0xe86289)
      }
      break
    case "stop":
      f.box(0, 0, 0.86, 8.6, 3.24, 0.16, 0x5c8686, shopGlass)
      f.box(0, 3.13, 0, 9, 0.36, 2.71, evergreen)
      for (const s of [-1, 1]) column(f, s * 4, 0, 0, 3.2, 0.097, zinc)
      f.box(0, 0.39, 0.31, 5, 0.29, 0.72, 0x9b6537)
      board(f, "Bus", 2.35, 1.65, 0.73, 3.15, 1.04)
      board(f, p.label, -2.13, 1.65, 0.71, 3.57, 1.04)
      break
    case "taxi":
    case "van":
    case "shuttle":
      parked(f, p, near)
      break
    case "kiosk":
      f.box(0, 0, 0, 5.11, 1.24, 3.25, p.label === "Zest" ? 0xf2bb3e : 0x9d3449)
      f.box(0, 1.14, 0, 5.38, 0.17, 3.62, marble)
      f.box(0, 3.25, 0, 5.6, 0.24, 3.9, marble)
      f.box(0, 1.29, 1.42, 4.9, 2, 0.34, evergreen)
      for (const s of [-1, 1]) column(f, s * 2.3, 0, -1.32, 3.41, 0.112, ink)
      f.box(0, 2.73, -1.81, 4.92, 1.03, 0.26, ink)
      board(f, p.label, 0, 2.81, -1.96, 4.8, 0.98)
      if (near)
        for (let j = 0; j < 9; j++)
          column(f, -1.55 + j * 0.4, 1.32, -1.22, 0.37, 0.133, j % 2 ? 0xef8563 : 0xc3ca53)
      break
    case "shade":
      parasol(f, 0, 0, 0, 2, p.variant % 2 ? 0xee674c : 0x128d82)
      column(f, 0, 0, 0, 1.05, 0.19, zinc)
      f.box(0, 1, 0, 1.9, 0.17, 1.91, 0xca8545)
      for (const s of [-1, 1]) f.box(s * 1.56, 0.14, 0, 0.57, 0.41, 1.62, 0xad6842)
      break
    case "key":
      f.box(0, 0, 0, 0.87, 1.35, 0.72, ink)
      f.box(0, 1.35, 0, 1.05, 0.13, 0.82, 0x43ecbf, light)
      for (const i of [0, 2]) board(new Frame(g, i), "Play", 0, 0.6, -0.383, 0.85, 0.56)
      break
    case "news":
      f.box(0, 0, 0, 1.66, 2.39, 0.8, ink)
      f.panel(0, 0.25, -0.417, 1.49, 1.76, 0x00a3dc, 25)
      break
    case "bike":
      if (near) cycle(f, 0, 0, 0, p.variant % 2 ? 0xe18825 : 0x2a8366)
      for (const s of [-1, 1]) f.box(s * 1.19, 0, 0, 0.09, 1, 0.93, zinc)
      break
    case "bin":
      for (const s of [-1, 1]) {
        f.box(s * 0.32, 0, 0, 0.6, 1.12, 0.67, s > 0 ? 0x46896c : 0x3874a1)
        f.box(s * 0.32, 0.81, -0.339, 0.43, 0.18, 0.04, ink)
      }
      break
  }
}

export function streetModels() {
  const bins = new Map<string, BlockModel & { draws: ((g: Geometry, d: Detail) => void)[] }>()
  function bin(x: number, z: number) {
    const u = Math.floor(x / 52),
      v = Math.floor(z / 52),
      id = u + "/" + v
    if (!bins.has(id)) {
      const draws: ((g: Geometry, d: Detail) => void)[] = []
      const b = {
        x: u * 52 + 26,
        z: v * 52 + 26,
        y: cityY,
        name: "Public realm " + id,
        angle: 0,
        reach: 38,
        dense: true,
        draws,
        build: (g: Geometry, d: Detail) => {
          for (const draw of draws) draw(g, d)
        },
      }
      bins.set(id, b)
    }
    return bins.get(id)!
  }
  for (const p of streetItems) {
    const b = bin(p.x, p.z)
    b.draws.push((g, d) => {
      const piece = new Geometry()
      fixture(piece, p, d)
      g.append(piece, p.x - b.x, 0, p.z - b.z, p.angle)
    })
  }
  for (const p of fordMarkers) {
    const b = bin(p.x, p.z)
    b.draws.push((g) =>
      at(g, p.x - b.x, elevation(p.x, p.z) - cityY, p.z - b.z, 0, (f) => {
        column(f, 0, -0.81, 0, 2.42, 0.158, ink)
        for (let i = 0; i < 5; i++)
          column(f, 0, 1.45 - i * 0.27, 0, 0.262, 0.167, i % 2 ? 0xfdf2ce : 0xd6452c)
        column(f, 0, 1.71, 0, 0.12, 0.181, 0xffca58, light)
        column(f, 0, 1.83, 0, 0.047, 0.186, zinc)
      }),
    )
  }
  for (const r of highwayRails) {
    const b = bin(r.x, r.z)
    const end = (k: number): XYZ => {
      const x = r.x + r.cos * k * r.width,
        z = r.z + r.sin * k * r.width
      return [x - b.x, elevation(x, z) - cityY, z - b.z]
    }
    const [x, y, z] = end(-0.51),
      [u, v, w] = end(0.51)
    b.draws.push((g, d) => {
      g.tube([x, y - 0.51, z], [x, y + 1.06, z], 0.111, 0.11, zinc)
      for (const h of [0.44, 0.89]) g.tube([x, y + h, z], [u, v + h, w], 0.133, 0.133, 0xc3c8c1, 5)
      if (d === 2) g.oval([x, y + 1.08, z], [0.141, 0.119, 0.141], 0xffcf48, 6, light)
    })
  }
  for (const p of ridgeBoards) {
    const b = bin(p.x, p.z)
    b.draws.push((g) =>
      at(g, p.x - b.x, elevation(p.x, p.z) - cityY, p.z - b.z, p.angle, (f) => {
        column(f, 0, -1, 0, 3.42, 0.16, 0x5f5344)
        for (let i = 0; i < 5; i++) column(f, 0, 0.32 + i * 0.29, 0, 0.29, 0.17, i % 2 ? ink : 0xf0b632)
        f.box(0, 2.42, 0, 5.25, 1.65, 0.23, 0x6a4834, wood)
        f.box(0, 4.07, 0, 5.48, 0.12, 0.54, 0x8a654f)
        board(f, p.front, 0, 2.48, -0.122, 5.1, 1.51)
        at(f.g, 0, 0, 0, Math.PI, (back) => board(back, p.back, 0, 2.48, -0.122, 5.1, 1.51))
        for (const side of [-1, 1]) f.box(side * 2.36, 4.21, 0, 0.35, 0.18, 0.32, 0xffbb3b, light)
      }),
    )
  }
  for (const [i, p] of motorwaySigns.entries()) {
    const b = bin(p.x, p.z)
    b.draws.push((g) =>
      at(g, p.x - b.x, elevation(p.x, p.z) - cityY, p.z - b.z, p.angle - (p.side * Math.PI) / 2, (f) => {
        const w = p.z > 400 ? 12 : 8.75
        column(f, 0, -1, 0, 11.1, 0.19, zinc)
        f.box(-p.side * w * 0.38, 7.36, 0, w, 2.93, 0.39, ink, plaster)
        board(f, "road" + i, -p.side * w * 0.38, 7.43, -0.207, w - 0.16, 2.82)
        for (const y of [7.44, 10.14]) f.box(-p.side * w * 0.38, y, 0.31, w, 0.09, 0.22, zinc)
        for (const j of [-1, 1])
          f.box(-p.side * w * 0.38 + j * w * 0.29, 10.32, 0, 1.69, 0.11, 0.51, 0xffe6a5, light)
        for (let n = 0; n < 4; n++) column(f, 0, n * 0.46 + 0.4, 0, 0.29, 0.2, n % 2 ? 0xffca50 : ink)
      }),
    )
  }
  return [...bins.values()]
}
