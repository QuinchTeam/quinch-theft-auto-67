import { door, roofRise, type Property } from "../../../../../shared/baguio/city.js"
import {
  Frame,
  concrete,
  glass,
  light,
  masonry,
  metal,
  plaster,
  planks,
  tile,
  wood,
  woven,
} from "../../../rendering/frame.js"
import { Geometry } from "../../../rendering/geometry.js"
import {
  arch,
  at,
  beam,
  bouquet,
  brass,
  canopy,
  clockFace,
  cream,
  cycle,
  iron,
  planter,
  railing,
  roof,
  roses,
  signboard,
} from "../../props/fixtures.js"
import type { Detail } from "../../../rendering/lod.js"
import { interior } from "./interiors.js"
import { guitar, painting } from "../../props/merchandise.js"
import { board } from "../../props/signs/baguio.js"
import { porch, roofGarden } from "./houses.js"
import { gallery } from "./galleries.js"
import { WindowWall, roomPane } from "./windows.js"

const timber = (b: Property) => ["chalet", "log", "halfTimber"].includes(b.facade)
const horizontal = (b: Property) => ["streamline", "terrace", "ribbon"].includes(b.facade)

function windows(wall: WindowWall, b: Property, width: number, side: number, detail: Detail) {
  const f = wall.f
  const skin = b.facade,
    front = side === 0,
    close = detail === 2
  const band = horizontal(b)
  const woodwork = timber(b)
  const n = Math.max(2, Math.floor((width - 1) / (band ? 5.6 : skin === "arcade" ? 5.1 : 4.2)))
  const gap = (width - 1.6) / n
  for (let floor = front ? 1 : 0; floor < b.floors; floor++) {
    const y = floor === 0 ? 0.85 : 6.1 + (floor - 1) * 4.15
    const height = floor === 0 ? 3 : skin === "fin" || skin === "tower" ? 2.98 : 2.39
    if (band && detail) {
      f.panel(0, y - 0.13, -0.075, width - 0.91, 0.13, b.trim)
      f.box(0, y + height + 0.11, -0.28, width + 0.24, 0.24, 0.86, b.paint)
    }
    if (!detail) {
      for (let j = 0; j < n; j++)
        roomPane(f, (j - (n - 1) / 2) * gap, y, -0.09, gap * (band ? 0.95 : 0.66),
          height * 0.97, j + side * 7, b.paint, b.trade === "home")
      continue
    }
    for (let j = 0; j < n; j++) {
      const x = (j - (n - 1) / 2) * gap
      if (front && skin === "fin" && Math.abs(x) < 1.8) continue
      const w = gap * (band ? 0.95 : skin === "fin" ? 0.49 : 0.67)
      const bay = (skin === "bay" || skin === "mansard") && front && (j === 0 || j === n - 1) &&
        !(b.trade === "home" && floor === 1)
      const z = bay ? -1.05 : band ? -0.119 : -0.09
      if (bay) {
        f.box(x, y - 0.35, -0.46, w + 0.52, 0.35, 1.06, b.trim)
        f.box(x, y + height, -0.46, w + 0.52, 0.35, 1.06, b.trim)
        for (const s of [-1, 1]) f.box(x + s * (w / 2 + 0.12), y, -0.46, 0.24, height, 1.06, b.trim)
        f.box(x, y + height + 0.34, -0.49, w + 0.83, 0.23, 1.36, cream)
      }
      const french = front && b.trade === "home" && floor === 1 && j === Math.floor(n / 2)
      const view = french ? "home" : floor ? "upper" : b.open ? "open" : "home"
      wall.pane(x, french ? 5.39 : y, w, height + (french ? 0.71 : 0), woodwork ? beam : band ? b.trim : cream, view, z)
      if (front && close && (j + floor) % 3 === 0) {
        f.panel(x - w * 0.29, y + 0.27, z - 0.059, w * 0.26, height * 0.83, 0xb9af91, woven)
        f.panel(x + w * 0.31, y + 0.27, z - 0.067, w * 0.21, height * 0.83, 0xd6c7ad, woven)
      }
      if (skin === "halfTimber" || skin === "chalet") {
        const u = x + gap / 2
        f.box(u, y - 0.8, -0.145, 0.19, 4.15, 0.22, b.trim)
        if (close || front) {
          for (const s of [-1, 1])
            f.beam([u, y - 0.78, -0.17], [u + s * 0.73, y + 0.43, -0.17], 0.103, b.trim)
        }
      }
      if (front && skin === "arcade" && floor === 1)
        arch(f, x, y + height - 0.03, -0.27, gap * 0.45, 0.71, b.trim, 0.17)
      if (b.trade !== "home" && front && close && floor === 1 && (j === 1 || j === n - 2) && !band)
        planter(f, x, y - 0.66, z - 0.41, w * 0.9, roses[j % 6])
    }
    if (woodwork) f.box(0, y - 0.82, -0.084, width + 0.26, 0.28, 0.35, b.trim)
    if (b.trade === "home" || (!front && !(skin === "terrace" && side === 2))) continue
    if (
      skin === "terrace" ||
      (skin === "chalet" && floor === 1) ||
      (skin === "streamline" && floor % 2 === 1)
    ) {
      const span = width - (skin === "terrace" ? 1.54 : 3.2)
      const level = y - 0.79
      f.box(0, level, -0.78, span, 0.26, 1.72, woodwork ? beam : cream)
      if (close) {
        railing(f, 0, level + 0.23, -1.56, span - 0.09, 0.97, b.trim)
        for (const s of [-1, 1]) f.box(s * (span / 2 - 0.08), level + 0.23, -0.81, 0.11, 0.99, 1.58, b.trim)
        if (floor === 1)
          for (const s of [-1, 1]) planter(f, s * span * 0.31, level + 0.25, -0.97, 2.6, 0xe74e68)
      } else f.box(0, level + 0.96, -1.46, span, 0.14, 0.16, b.trim)
    }
  }
}

function crown(f: Frame, b: Property, detail: Detail) {
  const { width: w, depth: d, paint, trim, height: h, facade: style } = b
  const rise = roofRise(b)
  const face = new Frame(f.g, 0, d / 2)
  const front = -d / 2
  if (rise) {
    roof(f, 0, h, 0, w + 0.84, d + 0.56, rise, trim, style === "mill" ? metal : tile)
    if (style !== "mill") {
      const chim = w * 0.31
      f.box(chim, h - 0.1, d * 0.13, 1.38, rise + 1.71, 1.44, 0xa76345, masonry)
      f.box(chim, h + rise + 1.6, d * 0.13, 1.63, 0.3, 1.73, cream)
    }
    if (!detail) return
    if (style === "mansard" || style === "chalet") {
      for (const side of [-1, 1]) {
        const u = w * 0.28 * side
        f.box(u, h + 0.24, -d * 0.36, 3.3, 2.56, d * 0.21, paint)
        const dormer = new Frame(f.g, 0, d * 0.465)
        roomPane(dormer, u, h + 0.49, -0.06, 2.57, 1.92, side + 2, trim)
        for (const s of [-1, 0, 1]) dormer.box(u + s * 1.28, h + 0.39, -0.15, 0.08, 2.11, 0.22, cream)
        roof(f, u, h + 2.76, -d * 0.36, 4, d * 0.25, 1.34, trim)
      }
    }
    if (style === "portico" || style === "halfTimber") {
      const r = Math.min(5.5, w * 0.21)
      face.face(
        [
          [-r, h, -0.28],
          [0, h + 2.74, -0.28],
          [r, h, -0.28],
        ],
        [0, 0, -1],
        paint,
      )
      for (const s of [-1, 1]) face.beam([r * s, h, -0.37], [0, h + 2.74, -0.37], 0.18, trim)
      face.box(0, h, -0.31, 0.21, 2.54, 0.28, trim)
    }
    return
  }
  f.box(0, h - 0.34, 0, w + 0.36, 0.37, d + 0.33, trim, concrete)
  if (style === "sawtooth") {
    for (let i = 0; i < 4; i++) {
      const u = -w / 2 + (i * w) / 4
      f.face(
        [
          [u, h, front],
          [u + w / 4, h + 2.55, front],
          [u + w / 4, h + 2.55, d / 2],
          [u, h, d / 2],
        ],
        [-0.38, 1, 0],
        trim,
        metal,
      )
      f.face(
        [
          [u + w / 4, h, front],
          [u + w / 4, h + 2.55, front],
          [u + w / 4, h + 2.55, d / 2],
          [u + w / 4, h, d / 2],
        ],
        [1, 0, 0],
        0x41687a,
        glass,
      )
      face.face(
        [
          [u, h, 0],
          [u + w / 4, h, 0],
          [u + w / 4, h + 2.55, 0],
        ],
        [0, 0, -1],
        paint,
      )
    }
  } else if (style === "steps" || style === "fin" || style === "tower") {
    for (let i = 0; i < 3; i++) {
      const wide = style === "steps" ? 0.79 - i * 0.185 : 0.33 - i * 0.09
      face.box(0, h + i * 1.02, -0.17, w * wide, 1.12, 0.71, i === 2 ? trim : paint)
      if (detail) face.box(0, h + i * 1.02 + 0.91, -0.56, w * wide + 0.3, 0.22, 0.24, cream)
    }
    if (style === "fin" || style === "tower") {
      for (let i = -1; i <= 1; i++)
        face.box(i * 0.82, 4.93, -0.66, 0.49, h - 1.27 - Math.abs(i) * 1.6, 0.94, i ? trim : cream)
    }
    if (style === "tower") {
      f.box(0, h, 0, w * 0.41, 4.8, d * 0.48, paint, concrete)
      f.box(0, h + 4.8, 0, w * 0.43, 0.46, d * 0.5, trim)
      if (b.name !== "Cobalt") f.g.tube([0, h + 4.8, 0], [0, h + 13.6, 0], 0.22, 0.073, iron)
      if (detail) clockFace(face, 0, h - 0.21, -1.18, 2.03)
    }
  } else if (style === "atrium") {
    roof(f, 0, h, 0, w * 0.52, d * 0.6, 3.72, 0x54848e, glass)
    if (detail)
      for (let i = -3; i <= 3; i++) {
        for (const s of [-1, 1])
          f.beam([i * w * 0.083, h, s * d * 0.3], [i * w * 0.083, h + 3.87, 0], 0.16, cream)
      }
  } else if (style === "streamline") {
    for (let k = 0; k < 3; k++) face.box(0, h - 0.2 + k * 0.37, -0.13, w + 0.4, 0.17, 1.12, cream)
    for (const s of [-1, 1])
      f.g.tube(
        [s * (w / 2 - 1.24), 0, front + 0.52],
        [s * (w / 2 - 1.24), h + 1, front + 0.52],
        1.61,
        1.61,
        paint,
        14,
      )
  }
  if (detail && style !== "sawtooth") {
    for (const side of [-1, 1]) {
      f.box(side * (w / 2 - 0.11), h, 0, 0.22, 0.31, d, trim)
      f.box(0, h, side * (d / 2 - 0.18), w, 0.31, 0.25, trim)
    }
    if (style === "terrace" || style === "ribbon") {
      for (const s of [-1, 1])
        planter(f, s * w * 0.27, h + 0.01, -d * 0.43, Math.min(8, w * 0.21), 0xed7362, detail === 2)
    }
  }
}

function entrance(wall: WindowWall, b: Property, detail: Detail) {
  const f = wall.f
  const { name, width: w, trim, facade: style } = b
  if (b.trade === "home") {
    gallery(f, b, detail)
    return porch(wall, b, detail)
  }
  const close = detail === 2
  const span = Math.min(w * 0.69, Math.max(7, 3.45 + name.length * 0.76))
  if (!detail) {
    roomPane(f, 0, 0.65, -0.07, w - 0.94, 3.18, name.length, trim, false)
    return
  }
  if (!b.open) {
    f.panel(0, 0.01, -0.116, 4, 3.66, beam)
    for (const side of [-1, 1]) {
      f.panel(side * 0.93, 0.09, -0.13, 1.72, 3.27, trim)
      roomPane(f, side * 0.93, 0.92, -0.149, 1.49, 2.25, name.length + side, trim, false)
      if (close) {
        f.box(side * 0.17, 1.15, -0.22, 0.085, 0.75, 0.12, brass)
        f.box(side * 0.91, 2.73, -0.2, 1.63, 0.08, 0.09, cream)
      }
    }
  } else {
    wall.opening(0, 0, door, 4.75)
    for (const side of [-1, 1]) {
      f.box(side * (door / 2 + 0.12), 0, 0, 0.32, 4.73, 0.54, trim)
      if (close) f.box(side * door * 0.5, 0.05, 0.01, 0.11, 4.45, 0.7, brass)
    }
  }
  for (const side of [-1, 1]) {
    const inner = b.open ? door / 2 : 2.03
    const width = w / 2 - inner - 1.91,
      u = side * (inner + 0.38 + width / 2)
    const arcade = style === "arcade" || style === "portico"
    wall.pane(u, 0.44, width, 2.96, trim, b.open ? "open" : "shop")
    if (close) {
      if (b.trade === "cinema") {
        for (let i = -1; i <= 1; i++) {
          const x = u + (i * width) / 3
          painting(f, x, 0.58, 0.79, width * 0.28, 2.58, i + 2)
          board(f, side === 1 ? "After Rain" : "Mga Tala", x, 0.6, 0.58, width * 0.261, 0.79)
        }
      } else if (b.trade === "hotel" || b.trade === "inn")
        planter(f, u, 0.04, -0.59, Math.min(width, 5.1), side < 0 ? 0xe3555b : 0xeaa84b)
      if (arcade) {
        f.box(side * (w / 2 - 1.21), 0, -0.92, 0.58, 4.46, 0.56, cream)
        f.box(side * (w / 2 - 1.21), 0, -0.92, 0.91, 0.74, 0.91, trim, masonry)
      }
    }
  }
  const marquee = b.trade === "cinema"
  const signY = marquee ? 4.44 : style === "fin" || style === "tower" ? 3.53 : 3.85
  const shade = ["arcade", "bay", "steps", "ribbon", "streamline"].includes(style) && !marquee
  if (shade) {
    for (const s of [-1, 1]) {
      const half = (w - 5.72) / 2
      canopy(f, s * (w / 2 - half / 2 - 0.39), 3.33, -0.23, half, 1.42, trim, cream, Math.ceil(half / 0.84))
    }
  } else {
    f.box(
      0,
      3.49,
      -0.83,
      marquee ? w - 0.25 : span + 0.96,
      marquee ? 0.82 : 0.32,
      marquee ? 4.35 : 1.91,
      trim,
    )
    f.box(0, 3.64, -1.65, marquee ? w : span + 0.76, 0.13, marquee ? 3.12 : 0.41, brass)
  }
  const height = marquee ? 3.45 : 2.25
  signboard(
    f,
    name,
    0,
    signY,
    marquee ? -3.12 : -1.48,
    marquee ? w * 0.77 : span,
    height,
    style === "fin" ? brass : trim,
  )
  if (marquee) {
    for (let i = -14; i <= 14; i++)
      f.oval([(i * w) / 31, 3.83, -3.27], [0.18, 0.18, 0.18], 0xffce62, 5, light)
    for (const s of [-1, 1])
      for (let j = 0; j < 4; j++)
        f.box(s * (w * 0.34 + j * 0.8), 8, -0.58, 0.46, 9.6 - j * 1.5, 0.8, j % 2 ? 0xe8b64d : trim)
  }
  if (!close) return
  if (b.open) {
    f.box(4.58, 2.28, -0.3, 2.67, 0.22, 0.3, trim)
    signboard(f, "Open", 4.58, 1.27, -0.55, 2.37, 0.96, brass)
  }
  if (["bakery", "coffee", "flower", "tea", "diner"].includes(b.trade)) {
    for (const side of [-1, 1]) bouquet(f, side * 3.8, 0, -1, side === 1 ? 0xff6753 : 0xffbc49)
  }
  if (b.trade === "bike") for (let k = 0; k < 4; k++) cycle(f, -w * 0.39 + 2.37 * k, 0.08, -1.21, roses[k])
  if (b.trade === "music") guitar(f, w * 0.41, 0.08, -1.48, 0xdf8e36)
  if (b.trade === "pharmacy")
    for (let i = 0; i < 2; i++)
      f.box(-w * 0.32, 7 + (i ? 0.78 : 0), -1.37, i ? 2.55 : 1, i ? 1 : 2.55, 0.39, 0x47dd78, light)
  if (b.trade === "radio") for (const k of [0, 1, 2]) ringOrDish(f, w * 0.25, b.height + k * 0.65, k)
  if (b.trade === "hotel")
    at(f.g, w * 0.37, 0, -b.depth / 2, Math.PI / 2, (s) => {
      s.box(-1.69, 6, 0, 3.9, 9.5, 0.37, trim)
      for (let j = 0; j < 5; j++) s.oval([-1.69, 7.28 + j * 1.74, -0.26], [0.53, 0.57, 0.12], brass, 8, light)
    })
}
function ringOrDish(f: Frame, x: number, y: number, k: number) {
  f.beam([x, y, -0.52], [x, y + 2.9, -0.52], 0.15, iron)
  f.oval([x, y + 2, -0.98], [1.34 - k * 0.26, 0.67, 0.37], cream, 9)
}

export function propertyGeometry(g: Geometry, b: Property, detail: Detail) {
  const f = new Frame(g),
    { width: w, depth: d, paint, trim, height: h } = b
  const base = b.open ? 4.75 : -10
  const finish =
    b.facade === "log" ? planks : b.facade === "mill" || b.facade === "sawtooth" ? masonry : plaster
  if (!detail) f.box(0, base, 0, w, h - base, d, paint, finish)
  else f.box(0, h - 0.13, 0, w, 0.13, d, paint, finish)
  if (b.open) {
    f.box(0, -9, 0, w, 9.03, d, 0x75624e, masonry)
    if (detail) f.box(0, 4.72, 0, w, 0.03, d, trim)
    if (!detail) {
      f.box(0, 0, d / 2 - 0.26, w, 4.75, 0.52, trim)
      for (const s of [-1, 1]) f.box(s * (w / 2 - 0.26), 0, 0, 0.52, 4.75, d, paint)
      f.box(0, 0, -d / 2 + 0.36, w, 4.75, 0.52, trim)
    }
  } else if (detail) f.box(0, -9, 0, w + 0.12, 9.39, d + 0.12, 0x67594f, masonry)
  crown(f, b, detail)
  if (b.trade === "home") roofGarden(f, b, detail)
  for (let side = 0; side < 4; side++) {
    const width = side % 2 ? d : w
    const wall = new Frame(g, side, (side % 2 ? w : d) / 2)
    const skin = new WindowWall(wall, detail, b.name.length + side * 11, b)
    windows(skin, b, width, side, detail)
    if (detail) {
      wall.box(0, 4.82, -0.12, width + 0.19, 0.35, 0.35, trim)
      wall.box(0, h - 0.36, -0.15, width + 0.34, 0.31, 0.42, trim)
      for (const s of [-1, 1]) {
        wall.box(
          s * (width / 2 - 0.31),
          -0.08,
          -0.081,
          0.54,
          h + 0.12,
          0.25,
          trim,
          timber(b) ? wood : concrete,
        )
        if (detail === 2 && side === 0)
          wall.box(s * (width / 2 - 0.73), 4.8, -0.24, 0.18, h - 4.81, 0.32, cream)
      }
      if ((b.facade === "fin" || b.facade === "tower" || b.facade === "portico") && side % 2 === 0) {
        const count = Math.max(2, Math.floor((width - 1.6) / 4.2))
        for (let i = 1; i < count; i++)
          wall.box((i / count - 0.5) * (width - 1.6), 4.84, -0.21, 0.44, h - 4.5, 0.53, trim)
      }
    }
    if (side === 0) entrance(skin, b, detail)
    if (detail) skin.finish(width, 0, h, paint, finish)
  }
  if (detail === 2 && b.open) interior(f, b)
}
