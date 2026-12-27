import { door, lobby, stack, type Stack } from "../../../../../shared/metro/interiors.js"
import type { Lot } from "../../../../../shared/metro/blocks.js"
import { Geometry } from "../../../rendering/geometry.js"
import { Frame, concrete, fabric, glass, light, metal, plaster } from "../../../rendering/frame.js"
import type { Detail } from "../../../rendering/lod.js"
import { vine } from "../../vegetation/foliage.js"
import { lobbyGeometry } from "./interiors.js"
import { label, lights, posters } from "./signs.js"
import { finish } from "./material.js"

const zinc = 0x536071,
  shadow = 0x242733,
  gold = 0xe7b877
const walls = [
  0x766874, 0x426168, 0x6e4939, 0x80757c, 0x557184, 0x796255, 0x887558, 0x688579, 0x96514a, 0x586979,
]
const curtain = [
  0x562840, 0x124345, 0x554229, 0x3f3155, 0x22506a, 0x743637, 0x5d542e, 0x254a45, 0x5d2852, 0x2e4265,
]

function shaft(g: Geometry, b: Lot, p: Stack, i: number, d: Detail, skyline: boolean) {
  const lamp = lights[b.paint],
    tint = curtain[b.paint]
  const w = p.w,
    h = p.end - p.start,
    depth = p.d
  const f = new Frame(g)
  const skin =
    b.use === "condo"
      ? finish.apartment
      : b.form === "bridge" || b.form === "eclipse" || b.form === "twin"
        ? finish.tint
        : b.form === "blade" || b.form === "crown"
          ? finish.copper
          : b.form === "ribbon" || b.form === "helix"
            ? finish.gallery
            : finish.offices
  f.box(0, 0, 0, w, h, depth, tint, skin)
  if (skyline) return
  f.box(0, h - 0.48, 0, w + 0.22, 0.5, depth + 0.22, zinc, finish.panel)
  if (p.end >= b.height - 0.01 && w > 4.1 && depth > 4.1) {
    const mast = Math.min(18, b.height * 0.117)
    const x = w * 0.19
    f.box(0, h, 0, w * 0.49, Math.min(mast * 0.21, 3), depth * 0.52, shadow, finish.vent)
    if (b.seed % 3 !== 1 || b.landmark) {
      f.g.tube([x, h, 0], [x, h + mast, 0], 0.37, 0.094, zinc, 4, metal, metal)
      f.box(x, h + mast - 0.136, 0, 0.34, 0.4, 0.34, 0xff4245, finish.warning)
      if (d) {
        f.g.tube([-x, h, 0], [-x, h + mast * 0.59, 0], 0.23, 0.11, shadow, 4, metal, metal)
        for (let j = 0; j < 3; j++) f.box(x, h + mast * (0.48 + j * 0.118), 0, 1.43, 0.2, 0.16, lamp, light)
      }
    }
  }
  if (!d && !b.landmark) return
  for (const side of [-1, 1]) {
    const u = (w - 0.46) * 0.5 * side,
      v = side * (depth - 0.46) * 0.5
    f.box(u, 0, v, 0.71, h, 0.71, lamp, finish.neon)
    f.box(u, 0, -v, 0.91, h, 0.91, 0x748093, finish.panel)
    if (h > 16) {
      f.box(w * side * 0.219, 0, 0, w * 0.048, h, depth + 0.21, zinc, finish.panel)
      f.box(0, 0, side * depth * 0.311, w + 0.23, h, d === 2 ? 0.72 : 0.52, tint, metal)
    }
  }
  if (b.landmark || b.form === "shelf" || b.form === "helix")
    f.box(0, h - 0.84, 0, w + 0.34, 0.31, depth + 0.34, lamp, finish.neon)
  if (h > 24 && w > 6.6 && b.form !== "eclipse") {
    const panels = Math.max(1, Math.floor(h / 23))
    for (const s of [-1, 1]) {
      const z = s * (depth * 0.5 + 0.2)
      if ((b.seed % 4 === 0 || b.form === "bridge") && panels < 12) {
        for (let j = 0; j < panels; j++) {
          const y = (j * h) / panels,
            u = 0.41 * w * (j % 2 ? 1 : -1)
          f.g.tube(
            [u, y, z],
            [-u, y + h / panels, z],
            0.29,
            0.29,
            b.landmark ? lamp : zinc,
            4,
            b.landmark ? finish.neon : metal,
            b.landmark ? finish.neon : metal,
          )
        }
      } else if (!b.landmark && b.seed % 3 === 1) {
        const sign = new Frame(g, s === 1 ? 2 : 0, depth * 0.5)
        const high = Math.min(h * 0.69, 33),
          span = Math.min(w * 0.71, high * 0.404)
        sign.box(0, h * 0.23, -0.284, span + 0.31, high + 0.37, 0.51, shadow, metal)
        label(sign, posters[(b.seed + i) % posters.length][0], 0, h * 0.23 + 0.18, -0.56, span, high, true)
      }
    }
  }
  if (b.landmark && (i === 0 || h > 62)) {
    const top = h > 42 ? Math.min(h * 0.66, 56) : h * 0.3
    const badge = posters[(b.id + i) % posters.length][0]
    for (const side of [0, 2]) {
      const ad = new Frame(g, side, depth * 0.5)
      const size = Math.min(w * 0.81, top * 2.8)
      ad.box(0, h * 0.31, -0.21, size + 0.7, size * 0.41 + 0.6, 0.43, shadow, metal)
      label(ad, badge, 0, h * 0.31 + 0.3, -0.445, size, size * 0.41)
    }
  }
  if (d === 2 && h > 31) {
    for (let level = 5.3; level < h - 3; level += 11.4)
      f.box(0, level, 0, w + 0.21, 0.24, depth + 0.21, 0x1d2533, finish.panel)
    if (b.use === "condo")
      for (let j = 0; j < 5; j++) f.box(0, 2.1 + j * 4.1, -depth / 2, w * 0.66, 0.32, 1.38, zinc, concrete)
  }
}

function landmark(g: Geometry, b: Lot, d: Detail) {
  const f = new Frame(g),
    w = b.width,
    h = b.height,
    depth = b.depth
  const lamp = lights[b.paint]
  if (b.form === "eclipse") {
    // A captive sun floats inside the negative space between the two towers.
    const y = b.podium + (h - b.podium) * 0.494
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16,
        beta = a + Math.PI / 16
      f.g.tube(
        [Math.cos(a) * w * 0.174, y + Math.sin(a) * w * 0.174, 0],
        [Math.cos(beta) * w * 0.174, y + Math.sin(beta) * w * 0.174, 0],
        1.26,
        1.26,
        0xffb245,
        d ? 7 : 4,
        finish.neon,
        finish.neon,
      )
    }
    f.oval([0, y, 0], [w * 0.126, w * 0.126, w * 0.126], 0xff632e, d ? 16 : 8, finish.screen)
  } else if (b.form === "blade" || b.form === "helix") {
    for (const s of [-1, 1])
      f.g.tube(
        [b.form === "blade" ? 0.29 * w : s * 3, h, 0],
        [b.form === "blade" ? 0.38 * w : s * 3, h + 17 + s * 8, 0],
        1.85,
        0.15,
        s > 0 ? lamp : zinc,
        6,
        finish.neon,
        finish.neon,
      )
  } else if (b.form === "bridge" || b.form === "gate") {
    f.box(0, h - 7, 0, w * 0.75, 4, depth * 0.77, lamp, finish.screen)
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * w * 0.15
      f.g.tube([x, h, 0], [x, h + 6 + i * 2, 0], 0.56, 0.34, lamp, 5, finish.neon, finish.neon)
    }
  }
  if (b.form === "twin" || b.form === "bridge") {
    // The fifth-storey passage continues through the tower footprint.
    // A suspended sign on both ends marks the opening between the shafts.
    for (const side of [0, 2]) {
      const hall = new Frame(g, side, depth * 0.5 - 5.4)
      const span = b.form === "twin" ? 12.8 : 24.4
      hall.box(0, b.podium + 5.3, 0, span, 3.86, 0.6, shadow, metal)
      hall.box(0, b.podium + 5.1, 0, span + 0.26, 0.19, 0.72, lamp, finish.neon)
      label(hall, b.name, 0, b.podium + 5.55, -0.321, span - 0.59, 3.39)
      for (const s of [-1, 1]) hall.box(s * span * 0.486, b.podium, 0, 0.42, 5.4, 0.48, zinc, metal)
    }
  }
  if (!d) return
  for (const side of [0, 1, 2, 3]) {
    const end = side % 2 !== 0
    const fs = new Frame(g, side, (end ? w : depth) / 2)
    const width = Math.min((end ? depth : w) * 0.65, 27)
    const y = Math.min(b.podium - 4.2, 8.5)
    if (y >= 5.78) {
      fs.box(0, y - 0.23, -0.48, width + 0.56, 4.11, 1.02, shadow, metal)
      label(fs, b.name, 0, y, -1.018, width, 3.58)
    }
    for (const s of [-1, 1])
      fs.box((end ? depth : w) * 0.41 * s, 0, -0.175, 1.2, b.podium, 0.69, lamp, finish.neon)
  }
}

function roof(g: Geometry, b: Lot, level: Detail) {
  const f = new Frame(g)
  const h = b.height,
    w = b.width,
    d = b.depth
  if (b.use === "factory") {
    const n = w > 16 ? 3 : 1
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) * 0.5) * 4
      const high = b.landmark ? 21 : 4 + ((b.seed + i) % 8)
      f.g.tube(
        [x, h, d * 0.25],
        [x, h + high, d * 0.25],
        0.91,
        0.63,
        i % 2 ? zinc : 0x914634,
        6,
        metal,
        metal,
      )
      f.g.tube(
        [x, h + high - 0.66, d * 0.25],
        [x, h + high, d * 0.25],
        0.71,
        0.72,
        gold,
        6,
        finish.warning,
        finish.warning,
      )
    }
    for (const side of [-1, 1]) f.box(w * 0.22 * side, h, 0, w * 0.165, 1.86, d * 0.22, 0x414044, finish.vent)
    return
  }
  if (b.height !== b.podium || !level) return
  f.box(-w * 0.21, h, d * 0.16, w * 0.23, 1.48, d * 0.24, 0x424255, finish.vent)
  if (b.seed % 3 === 0) {
    f.g.loft(
      [
        [h, 0.71, 0.71, w * 0.19, 0],
        [h + 1.76, 0.71, 0.71, w * 0.19, 0],
        [h + 2.12, 0.27, 0.27, w * 0.19, 0],
      ],
      0x3a6d80,
      9,
      finish.sheet,
    )
    f.g.tube([w * 0.19, h + 1.95, 0], [w * 0.19, h + 2.12, 0], 0.34, 0.34, 0x19242d, 8, metal, metal)
  }
  if (level === 2 && b.id % 2 === 0) {
    const x = -w * 0.25,
      z = d * 0.09
    f.box(x, h, z, 0.066, 4.44, 0.066, zinc, metal)
    for (let i = -1; i <= 1; i++) f.box(x, h + 3.61 + i * 0.39, z, 1.73, 0.05, 0.056, zinc, metal)
  }
}

function balconies(g: Geometry, b: Lot) {
  const d = b.depth,
    w = b.width
  const f = new Frame(g, 0, d / 2)
  const top = Math.min(b.podium, 23)
  for (let y = 6.9; y < top - 1.4; y += 3.18) {
    const s = (b.id + Math.floor(y)) % 2 === 0 ? 1 : -1
    const u = w * 0.206 * s
    f.box(u, y, -0.51, w * 0.38, 0.17, 1.16, 0x686779, concrete)
    f.box(u, y + 0.88, -1.04, w * 0.38, 0.056, 0.08, zinc, metal)
    for (let i = 0; i < 5; i++)
      f.box(u + w * 0.09 * (i - 2), y + 0.15, -1.04, 0.06, 0.71, 0.07, shadow, metal)
    if (b.id % 3 !== 0) {
      for (let i = -1; i <= 1; i++)
        f.panel(
          u + i * 0.52,
          y + 0.31,
          -1.11,
          0.432,
          0.65,
          [0xfc9969, 0xcd5178, 0xbfcbbb, 0x64b8ba][(b.paint + i + 1) % 4],
          fabric,
        )
    } else if (y === 6.9) vine(f, [u, y + 0.89, -1.18], [u + 0.22, y - 0.88, -1.26], 0.19, 0x56965b, 2)
    f.box(-u, y + 0.32, -0.26, 0.91, 0.61, 0.58, 0xacaa99, finish.vent)
    f.oval([-u, y + 0.63, -0.59], [0.235, 0.23, 0.053], shadow, 7)
  }
}

function storefront(g: Geometry, b: Lot, detail: Detail) {
  const fw = new Frame(g, 0, b.depth * 0.5)
  const width = b.width,
    emitter = lights[b.paint]
  const top = b.open ? lobby : 4.2
  const w = Math.min(width * 0.84, 12.4)
  if (!b.open) {
    fw.panel(0, 0.05, -0.02, width * 0.77, 3.69, 0x313445, finish.louvers)
    fw.panel(0, 0.36, -0.046, 0.18, 3.2, zinc, metal)
  }
  fw.box(0, top - 0.115, -0.36, Math.min(width - 0.19, w + 0.66), 1.5, 0.72, shadow, metal)
  fw.box(0, top - 0.25, -0.5, w + 0.42, 0.12, 1.05, emitter, finish.neon)
  label(fw, b.label, 0, top, -0.742, w, 1.21)
  if (b.height > 16 && b.id % 3 === 0) {
    const signHeight = Math.min(12, b.height - 7)
    const u = width * 0.45
    fw.box(u, 5.71, -1.72, 0.58, signHeight, 2.49, shadow, metal)
    const title = posters[(b.seed + 5) % posters.length][0]
    for (const side of [1, 3]) {
      const blade = new Frame(g, side)
      const v = side === 1 ? 1 : -1
      label(blade, title, -v * (b.depth * 0.5 + 1.72), 5.79, -v * u - 0.315, 2.3, signHeight - 0.16, true)
    }
  }
  if (detail !== 2) return
  const storefrontColor = b.id % 2 ? 0x315a69 : 0x83424c
  if (b.open) {
    for (const s of [-1, 1]) {
      const span = (width - door(b)) * 0.5
      const x = (width + door(b)) * 0.25 * s
      fw.panel(x, 0.79, -0.021, span * 0.78, 2.62, 0x4a6375, glass)
      for (const v of [0.68, 3.44]) fw.box(x, v, -0.071, span * 0.84, 0.11, 0.15, 0x667070, metal)
      fw.box(x, 0.81, -0.061, 0.083, 2.71, 0.16, zinc, metal)
      if (span > 1.7 && s === 1) {
        const h = Math.min(0.98, span * 0.32)
        label(fw, posters[b.paint][0], x, 1.72, -0.151, h * 2.45, h)
      }
    }
  }
  if (b.use === "shophouse" || b.use === "garage") {
    const count = Math.floor(w / 0.55)
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) * w) / count - w * 0.5
      const ink = i % 2 ? storefrontColor : 0xced1b5
      fw.face(
        [
          [x - (w / count) * 0.5, 3.94, -0.04],
          [x + (w / count) * 0.5, 3.94, -0.04],
          [x + (w / count) * 0.5, 3.37, -1.56],
          [x - (w / count) * 0.5, 3.37, -1.56],
        ],
        [0, 1, -0.375],
        ink,
        fabric,
      )
      fw.panel(x, 3.13, -1.56, w / count, 0.25, ink, fabric)
    }
  }
  if (b.use === "house" || b.use === "condo" || b.use === "shophouse") balconies(g, b)
  // Bundled service pipes descend to a wall-mounted junction box.
  for (let i = 0; i < 2; i++)
    fw.box(-width * 0.45 + i * 0.105, 0, -0.107, 0.072, 4.07, 0.104, zinc, finish.pipe)
  fw.box(-width * 0.44, 1.03, -0.14, 0.42, 0.53, 0.28, 0xa48651, finish.vent)
  fw.panel(-width * 0.44, 1.4, -0.29, 0.18, 0.047, 0x86ffab, light)
}

export function tower(g: Geometry, b: Lot, detail: Detail | "skyline") {
  // Keep each setback, angled shaft and landmark crown in the distant
  // skyline. Ordinary roof trim and aerials are narrower than a pixel.
  const skyline = detail === "skyline" && !b.landmark
  const d = detail === "skyline" ? 0 : detail
  const f = new Frame(g),
    w = b.width,
    depth = b.depth
  const h = b.podium
  const color = walls[b.paint]
  const use =
    b.use === "factory" || b.use === "garage"
      ? finish.workshop
      : b.use === "office"
        ? finish.offices
        : finish.apartment
  const cut = d && b.open ? lobby : 0
  f.box(0, cut, 0, w, h - cut, depth, color, use)
  if (!skyline)
    f.box(0, h - 0.34, 0, w + 0.15, 0.355, depth + 0.15, b.seed % 3 === 0 ? 0x774b44 : 0x394555, finish.panel)
  const parts = stack(b)
  for (const [i, p] of parts.entries()) {
    const part = new Geometry()
    shaft(part, b, p, i, d, skyline)
    g.append(part, p.x, p.start, p.z, p.angle)
  }
  if (b.landmark) landmark(g, b, d)
  if (b.height === b.podium) roof(g, b, d)
  if (!d) return
  if (b.open) lobbyGeometry(g, b, d === 2)
  storefront(g, b, d)
  if (b.use === "factory" || b.id % 5 === 1) {
    const left = new Frame(g, 1, w * 0.5)
    const size = Math.min(depth * 0.68, 13.5, h * 1.84)
    left.box(0, h * 0.38, -0.18, size + 0.24, size * 0.41 + 0.21, 0.37, shadow, metal)
    label(left, posters[b.id % posters.length][0], 0, h * 0.38 + 0.106, -0.381, size, size * 0.41)
  }
  if (d === 2) {
    if (!b.through) f.box(0, 0.02, depth * 0.5, w + 0.094, 0.51, 0.24, 0x514853, concrete)
    if (b.through) {
      const rear = new Frame(g, 2, depth * 0.5)
      label(rear, b.label, 0, 4.57, -0.026, Math.min(9, w * 0.74), 1.24)
    }
    if (b.id % 4 === 0) {
      const r = new Frame(g, 3, w * 0.5)
      r.panel(0, 0.26, -0.04, depth * 0.82, 2.3, 0x713352, finish.mural)
      r.box(0, 2.61, -0.17, depth * 0.83, 0.11, 0.33, 0x848482, plaster)
    }
  }
}
