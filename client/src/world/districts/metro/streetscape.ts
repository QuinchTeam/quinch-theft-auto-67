import type { Prop } from "../../../../../shared/metro/street.js"
import { businesses } from "../../../../../shared/metro/blocks.js"
import { Frame, concrete, fabric, glass, light, metal, plaster, wood } from "../../../rendering/frame.js"
import type { Geometry, XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { shrub } from "../../vegetation/foliage.js"
import { finish } from "./material.js"
import { canteen, directory, festoon, table } from "./market.js"
import { label, lights, posters } from "./signs.js"

const midnight = 0x211f2c,
  oxide = 0x863e27,
  brass = 0xcf8041,
  zinc = 0x74727d,
  cream = 0xd9c6a4
const carPaint = [0x705b4b, 0x993d3d, 0x354955, 0x315a54, 0xb87329, 0x564354]
const umbrellas = [0xbd363f, 0x2c857d, 0xc07b37, 0x62487b, 0x42679a, 0x82395f]
function wheel(f: Frame, x: number, y: number, z: number, r: number, d: Detail) {
  const side = Math.sign(z)
  f.g.tube([x, y, z - side * 0.25], [x, y, z], r, r, 0x1c1a23, d === 2 ? 10 : 6, plaster, plaster)
  f.oval([x, y, z], [r * 0.88, r * 0.88, 0.053], midnight, 6, metal)
  if (d === 2) f.oval([x, y, z + side * 0.036], [r * 0.47, r * 0.47, 0.066], 0x87837d, 7, finish.lacquer)
}
function bodywork(f: Frame, p: Prop, d: Detail) {
  const w = p.width,
    depth = p.depth,
    half = depth / 2,
    bus = p.kind === "bus"
  const color = bus ? 0x276887 : carPaint[p.seed % carPaint.length]
  f.box(0, 0.29, 0, w, 0.71, depth, color, bus ? finish.lacquer : metal)
  f.box(
    bus ? 0 : -0.14,
    0.91,
    0,
    bus ? w * 0.93 : w * 0.57,
    bus ? 1.76 : 0.45,
    depth * 0.92,
    bus ? 0x244453 : 0x2c2635,
    finish.windshield,
  )
  f.box(
    bus ? 0 : -0.11,
    bus ? 2.68 : 1.34,
    0,
    bus ? w * 0.98 : w * 0.54,
    0.16,
    depth * 0.95,
    bus ? brass : oxide,
    metal,
  )
  if (bus) {
    f.box(0.02, 1.06, 0, w * 0.97, 0.42, depth + 0.04, cream, finish.lacquer)
    f.box(0.02, 2.48, 0, w * 0.97, 0.23, depth + 0.04, cream, metal)
    for (let i = -3; i <= 3; i++) f.box(i * 0.95, 1.45, 0, 0.097, 1.04, depth, zinc, metal)
    f.box(0, 2.86, 0, w * 0.81, 0.28, depth * 0.61, zinc, finish.vent)
  }
  for (const side of [-1, 1]) {
    wheel(f, w * side * 0.315, 0.39, half, bus ? 0.5 : 0.39, d)
    wheel(f, w * side * 0.315, 0.39, -half, bus ? 0.5 : 0.39, d)
    if (d === 2) {
      f.box(side * w * 0.5, 0.57, 0, 0.14, 0.14, depth * 0.96, bus ? cream : zinc, finish.lacquer)
      for (const s of [-1, 1])
        f.oval(
          [side * w * 0.5, 0.81, depth * 0.33 * s],
          [0.086, 0.098, 0.16],
          side > 0 ? cream : 0xa32430,
          7,
          glass,
        )
    }
  }
  if (!bus && d === 2) {
    f.box(w * 0.34, 1.01, 0.06, 0.83, 0.26, 1.09, midnight, finish.vent)
    f.box(-0.36, 0.57, -half - 0.17, 0.99, 0.39, 0.11, oxide, metal)
    f.g.tube([-0.81, 0.25, 0.21], [-1.2, 0.34, half + 0.4], 0.068, 0.067, zinc, 6, metal, metal)
  } else if (bus) {
    label(f, "HULING BIYAHE", 0, 0.93, -half - 0.045, w * 0.68, 0.55)
    if (d === 2)
      for (let i = -3; i <= 3; i++)
        f.oval([i * 0.97, 2.64, -half - 0.07], [0.127, 0.063, 0.07], 0xffb548, 5, light)
  }
}
export function seller(f: Frame, seed: number) {
  const x = ((seed % 5) - 2) * 0.21
  const skin = [0xb97354, 0xb77a58, 0xdd9569, 0x9c5a4b][seed % 4]
  const coat = umbrellas[(seed + 3) % 6]
  f.oval([x, 1.23, 0.46], [0.31, 0.48, 0.23], coat, 7)
  f.oval([x, 1.71, 0.41], [0.18, 0.22, 0.18], skin, 8)
  f.oval([x, 1.87, 0.41], [0.21, 0.12, 0.2], 0x231b29, 8)
  f.oval([x, 1.86, 0.28], [0.22, 0.049, 0.18], coat, 7)
  for (const s of [-1, 1]) {
    f.oval([x + s * 0.077, 1.74, 0.24], [0.025, 0.015, 0.017], midnight, 5)
    f.g.tube([x + s * 0.23, 1.46, 0.4], [x + s * 0.32, 1.09, 0.14], 0.095, 0.08, skin, 6)
    f.g.tube([x + s * 0.33, 1.13, 0.12], [x + s * 0.25, 1.18, -0.18], 0.08, 0.068, skin, 5)
  }
}
function vendor(f: Frame, p: Prop, d: Detail) {
  const w = p.width,
    depth = p.depth,
    z = depth * 0.5
  const cloth = umbrellas[p.seed % 6]
  const lamp = lights[p.seed % 10]
  f.box(0, 0.03, 0, w, 0.92, depth, cloth, metal)
  f.box(0, 0.94, 0, w + 0.07, 0.12, depth + 0.08, cream, wood)
  for (const s of [-1, 1]) f.box(s * (w / 2 - 0.12), 0.3, z - 0.19, 0.085, 2.36, 0.085, zinc, metal)
  f.box(0, 2.58, 0, w + 0.32, 0.15, depth + 0.38, cloth, metal)
  f.box(0, 2.44, -z - 0.075, w + 0.32, 0.19, 0.24, lamp, finish.neon)
  if (d !== 2) return
  const n = Math.ceil(w / 0.39)
  for (let i = 0; i < n; i++)
    f.panel(
      ((i + 0.5) / n - 0.5) * (w + 0.32),
      2.23,
      -z - 0.21,
      (w + 0.32) / n,
      0.29,
      i % 2 ? cream : cloth,
      fabric,
    )
  const food = businesses.eatery[p.seed % businesses.eatery.length]
  label(f, food, 0, 0.23, -z - 0.04, w * 0.86, 0.56)
  if (p.seed % 3 !== 0) seller(f, p.seed)
  for (let j = -1; j <= 1; j++) {
    const x = j * w * 0.27
    f.box(x, 1.06, -z * 0.63, w * 0.26, 0.12, 0.58, 0xb17135, wood)
    for (let i = 0; i < 4; i++) {
      const tint = [0xd05a42, 0xd29d47, 0x91b45d][(j + 1 + p.seed) % 3]
      f.oval(
        [x + ((i % 2) - 0.5) * 0.22, 1.2, -z * 0.63 + (Math.floor(i / 2) - 0.5) * 0.26],
        [0.14, 0.14, 0.14],
        tint,
        5,
      )
    }
  }
  if (p.kind === "stall")
    for (const s of [-1, 1]) {
      f.g.tube([w * 0.37 * s, 2.58, -0.32], [w * 0.37 * s, 2.06, -0.32], 0.018, 0.018, midnight, 4)
      f.oval([w * 0.37 * s, 2.04, -0.32], [0.14, 0.22, 0.14], 0xff6833, 6, light)
    }
}
function power(f: Frame, p: Prop, d: Detail) {
  const h = p.height
  f.box(0, 0, 0, p.width, h, p.depth, p.kind === "lamp" ? midnight : 0x655153, concrete)
  f.box(0, 0, 0, 0.48, 0.89, 0.48, zinc, metal)
  if (p.kind === "lamp") {
    f.box(0, h - 0.16, -1.14, 0.14, 0.13, 2.41, zinc, metal)
    f.box(0, h - 0.28, -2.21, 0.52, 0.25, 1.4, midnight, metal)
    f.box(0, h - 0.37, -2.21, 0.39, 0.11, 1.27, p.seed % 3 ? 0xffcf91 : 0x5bfff7, finish.neon)
    if (d === 2 && p.seed % 3 === 0) {
      f.box(0.62, h - 1.46, 0, 1.36, 0.08, 0.08, zinc, metal)
      f.panel(0.73, h - 3.99, 0.02, 1.11, 2.46, umbrellas[p.seed % 6], fabric)
      label(f, posters[p.seed % posters.length][0], 0.73, h - 3.97, -0.031, 1.08, 2.4, true)
    }
  } else {
    for (let j = 0; j < 2; j++) f.box(0, h - 0.31 - j * 1.43, 0, 0.16, 0.14, 2.43, 0x654636, metal)
    f.box(0, h - 2.74, 0.49, 0.81, 1.09, 0.68, zinc, finish.vent)
    if (d === 2) {
      for (let i = -2; i <= 2; i++) f.oval([0, h - 0.14, i * 0.5], [0.12, 0.17, 0.123], 0x829999, 6, glass)
      for (let i = 0; i < 5; i++)
        f.box(0.18, 2.52 + i * 0.11, 0, 0.11, 0.043, 0.42, i % 2 ? 0xefd25d : midnight, finish.panel)
      label(f, "BABALA", 0, 1.59, -0.204, 0.31, 0.34)
    }
  }
}
export function prop(g: Geometry, p: Prop, d: Detail) {
  const f = new Frame(g)
  const w = p.width,
    h = p.height,
    depth = p.depth
  const lamp = lights[p.seed % 10]
  switch (p.kind) {
    case "wreck":
    case "bus":
      bodywork(f, p, d)
      break
    case "lamp":
    case "pole":
      power(f, p, d)
      break
    case "stall":
    case "cart":
      vendor(f, p, d)
      break
    case "barrier":
      f.box(0, 0, 0, w, h, depth, 0x954434, concrete)
      for (let i = -2; i <= 2; i++)
        f.box(i * 0.46, 0.19, 0, 0.23, 0.52, depth + 0.017, i % 2 ? 0xffcf47 : midnight, metal)
      f.oval([0, h + 0.09, 0], [0.12, 0.16, 0.12], 0xff7328, 6, finish.warning)
      break
    case "fence":
      for (const s of [-1, 1]) {
        f.box(w * 0.49 * s, 0, 0, 0.12, h, 0.13, zinc, metal)
        f.box(0, s > 0 ? h - 0.21 : 0.21, 0, w, 0.083, 0.1, zinc, metal)
      }
      for (let i = -6; i <= 6; i++) f.box(i * 0.43, 0.21, 0, 0.042, h - 0.34, 0.041, midnight, metal)
      if (d === 2) label(f, "BABALA", 0, 1.07, -0.086, 1.44, 0.57)
      break
    case "bin":
    case "crates":
      f.box(0, 0, 0, w, h, depth, p.kind === "bin" ? 0x335347 : 0x88513a, p.kind === "bin" ? metal : wood)
      for (const side of [-1, 1]) f.box(w * side * 0.34, 0, 0, 0.1, h + 0.021, depth + 0.048, zinc, metal)
      if (p.kind === "bin") {
        f.box(0, h - 0.19, 0, w + 0.1, 0.23, depth + 0.06, 0x213c39, finish.vent)
        if (d === 2)
          for (const s of [-1, 1]) {
            const x = s * w * 0.23
            f.oval([x, h + 0.12, 0], [0.31, 0.35, 0.38], 0x262435, 6, finish.lacquer)
            f.oval([x, h + 0.45, 0], [0.076, 0.12, 0.086], midnight, 5)
          }
      }
      break
    case "barrel":
      g.tube([0, 0, 0], [0, h, 0], 0.35, 0.35, oxide, 9, metal, metal)
      for (let i = 0; i < 3; i++)
        g.tube([0, 0.17 + i * 0.38, 0], [0, 0.24 + i * 0.38, 0], 0.38, 0.38, zinc, 9, metal, metal)
      f.oval([0, h, 0], [0.35, 0.044, 0.35], 0x734734, 8, metal)
      break
    case "bench":
      for (const side of [-1, 1]) f.box(w * 0.34 * side, 0, 0, 0.18, 0.45, 0.54, zinc, metal)
      f.box(0, 0.43, 0, w, 0.12, 0.76, 0x97644d, wood)
      f.box(0, 0.49, 0.34, w, 0.35, 0.09, 0x835544, wood)
      break
    case "planter":
      f.box(0, 0, 0, w, h, depth, 0x73635e, concrete)
      f.box(0, h - 0.14, 0, w + 0.06, 0.145, depth + 0.06, zinc, concrete)
      for (const i of [-1, 0, 1])
        shrub(f, [i * 1.31, h + 0.21, 0], [0.84, 0.59, 0.58], 0x3f7559, d, p.seed % 2 ? 0xdf6388 : undefined)
      break
    case "tank":
      g.loft(
        [
          [0, 3.46, 3.46],
          [h - 1, 3.46, 3.46],
          [h - 0.35, 2.9, 2.9],
          [h, 0.13, 0.13],
        ],
        zinc,
        d === 2 ? 16 : 8,
        finish.sheet,
      )
      for (const y of [1, 6.2, 9]) g.tube([0, y, 0], [0, y + 0.23, 0], 3.53, 3.53, brass, 12, metal, metal)
      break
    case "stack":
      g.loft(
        [
          [0, 1.82, 1.82],
          [h * 0.77, 1.26, 1.26],
          [h, 1.18, 1.18],
        ],
        0x654b47,
        d === 2 ? 14 : 7,
        finish.panel,
      )
      for (const y of [h - 5, h - 3, h - 1])
        g.tube([0, y, 0], [0, y + 1, 0], 1.32, 1.32, y === h - 3 ? cream : 0xd35140, 10, metal, metal)
      f.oval([0, h + 0.13, 0], [1.16, 0.11, 1.16], midnight, 8)
      for (let i = 0; i < 10; i++) {
        const size = 2.8 + i * 0.32
        f.oval(
          [0, h + 1, 0],
          [size, size * 1.6, size],
          0x53505a,
          d ? 7 : 5,
          finish.smoke + ((p.seed * 0.372 + i * 0.1) % 1),
        )
      }
      break
    case "monolith":
      f.box(0, 0, 0, w, h, depth, midnight, finish.panel)
      for (const side of [0, 2]) {
        const a = new Frame(g, side, depth * 0.5)
        label(a, "BANTAY", 0, 1.21, -0.04, w - 0.77, h - 2, true)
        a.box(-w * 0.47, 0.5, -0.11, 0.18, h - 0.5, 0.29, lamp, finish.neon)
      }
      break
    case "container":
      f.box(0, 0, 0, w, h, depth, umbrellas[p.seed % 6], finish.sheet)
      for (const s of [-1, 1]) f.box(s * w * 0.49, 0, 0, 0.19, h + 0.06, depth + 0.07, zinc, metal)
      label(f, "Tanso", 0, 0.83, -depth * 0.5 - 0.01, 3.24, 1.3)
      break
    case "canteen":
      canteen(f, p, d, seller)
      break
    case "dining":
      table(f, p, d)
      break
    case "directory":
      directory(f, p, d)
      break
    case "lantern":
      f.box(0, 0, 0, 0.23, h, 0.23, 0x574033, wood)
      f.oval([0, h, 0], [0.23, 0.25, 0.23], lamp, 6, light)
      break
    case "kiosk":
      f.box(0, 0, 0, w, h, depth, 0x5a4d58, finish.louvers)
      f.box(0, h - 0.41, 0, w + 0.21, 0.42, depth + 0.21, umbrellas[p.seed % 6], metal)
      f.panel(0, 0.77, -depth * 0.5 - 0.023, w * 0.78, h * 0.42, 0x292e41, finish.window)
      label(f, businesses.store[p.seed % 12], 0, h * 0.63, -depth * 0.5 - 0.038, w * 0.81, h * 0.25)
      f.box(0, h * 0.57, -depth * 0.5 - 0.084, w * 0.88, 0.099, 0.24, lamp, finish.neon)
      break
    case "sign":
    case "banner":
      f.box(0, 0, 0, 0.16, h, 0.17, zinc, metal)
      for (const side of [0, 2]) {
        const front = new Frame(g, side)
        const banner = p.kind === "banner"
        const span = banner ? 1.48 : 2.27,
          height = banner ? 3.57 : 0.84
        front.box(0, h - height - 0.1, 0, span + 0.13, height + 0.12, 0.13, midnight, metal)
        label(
          front,
          banner ? posters[p.seed % posters.length][0] : "HINAY",
          0,
          h - height - 0.04,
          -0.146,
          span,
          height,
          banner,
        )
      }
      break
  }
}

export function droop(g: Geometry, a: Prop, b: Prop, d: Detail) {
  if (a.kind === "lantern") return festoon(g, a, b, d)
  const length = Math.hypot(a.x - b.x, a.z - b.z),
    count = d === 2 ? 8 : 3
  const dx = (b.z - a.z) / length,
    dz = (a.x - b.x) / length
  for (let n = 0; n < count; n++) {
    const phase = (a.seed % 17) + n * 1.78
    const slack = 0.6 + 0.52 * (1 + Math.sin(phase)) + (n > 4 ? 0.75 : 0)
    const shift = ((n % 4) - 1.5) * 0.46
    const at = (t: number): XYZ => {
      const bow = 4 * t * (1 - t)
      const r = shift + Math.sin(phase) * bow * 0.54
      const y = a.y + a.height - 0.19 - (n < 4 ? 0 : 1.38) - slack * bow
      return [a.x + (b.x - a.x) * t + dx * r, y, a.z + (b.z - a.z) * t + dz * r]
    }
    const steps = d === 2 ? 8 : 4
    for (let i = 0; i < steps; i++)
      g.tube(
        at(i / steps),
        at((i + 1) / steps),
        n % 2 ? 0.026 : 0.055,
        n % 2 ? 0.026 : 0.055,
        n === 3 ? 0x584239 : 0x211c29,
        3,
        plaster,
        plaster,
      )
  }
}
