import { busBody, busVent, jeepBody, shuttles, type Shuttle } from "../../../../shared/moa/shuttle.js"
import { terminalY } from "../../../../shared/moa/terminal.js"
import { Frame, light, metal, plaster } from "../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import {
  bright,
  gold,
  ink,
  mirror,
  navy,
  pearl,
  rod,
  sign,
  tarmac,
  type Detail,
  type Exhibit,
} from "./kit.js"

const chrome = 0xd6e1e3,
  tin = 0x8ea7b9,
  rubber = 0x171d27,
  glass = 0x12324b
const lemon = 0xffd526,
  red = 0xdc2435,
  amber = 0xff9924,
  blue = 0x1348ae
const jeepPaint = [
  [0x087f92, lemon],
  [0xe93636, 0x1abac6],
  [0x6443b9, 0xff9e27],
  [0xffab1e, red],
  [0x1558b3, 0x39daab],
  [0xb52361, lemon],
]
const busPaint = [
  [0x1252ad, 0x28c3cc],
  [0x03766f, 0x9fc736],
  [blue, gold],
  [0xb51938, 0xffaf22],
  [0x42297a, 0x2494d6],
]

function distant(g: Geometry, vehicle: Shuttle) {
  const f = new Frame(g)
  if (vehicle.kind === "bus") {
    const { width, length, height } = busBody
    f.box(0, 0.222, 0, width, 1.152, length, pearl, metal)
    f.box(0, 1.374, 0, width, 1.48, length, glass, mirror)
    f.box(0, 2.854, 0, width, height - 2.854, length, busPaint[vehicle.paint][0], metal)
    for (const z of [-3.268, 3.216]) f.box(0, 0, z, 2.578, 1.016, 0.984, rubber, plaster)
  } else {
    const { width, height, front, rear } = jeepBody
    const z = (front + rear) / 2,
      length = rear - front,
      paint = jeepPaint[vehicle.paint][0]
    f.box(0, 0.342, -2.38, width, 0.916, 1.51, chrome, metal)
    f.box(0, 0.38, z, width, 1.012, length, paint, metal)
    f.box(0, 1.392, z, 2.016, 0.738, length, glass, mirror)
    f.box(0, 2.13, z - 0.121, 2.236, height - 2.13, length + 0.285, paint, metal)
    for (const v of [-2.369, 1.923]) f.box(0, 0, v, 2.157, 0.83, 0.758, rubber, plaster)
  }
}

// Fade the underbody shadow into the matching terminal asphalt.
function shadow(g: Geometry, half: number, end: number) {
  const rim = [
    [-half, -end],
    [half, -end],
    [half, end],
    [-half, end],
  ]
  const points = (spread: number, tint: number) =>
    rim.map(([x, z]) =>
      g.point(x + Math.sign(x) * spread, 0.019, z + Math.sign(z) * spread, tint, 0, 1, 0, tarmac),
    )
  const inner = points(-0.185, 0x1d242c),
    outer = points(0.151, 0x4e5965)
  g.quad(inner[0], inner[1], inner[2], inner[3])
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    g.quad(inner[i], inner[j], outer[j], outer[i])
  }
}

// The same destination tile appears on the windshield and the boarding side.
function destination(
  g: Geometry,
  route: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  side = 0,
) {
  sign(g, route, x, y, z, w, h, (side * Math.PI) / 2, 0x101d2a, 0xffcf47)
}

function badge(f: Frame, x: number, y: number, z: number, r: number, tint: number, n = 12, finish = metal) {
  const first = f.g.positions.length / 3
  f.point(x, y, z, tint, 0, 0, -1, finish)
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n
    f.point(x + r * Math.cos(a), y + r * Math.sin(a), z, tint, 0, 0, -1, finish)
    f.g.indices.push(first, first + 1 + i, first + 1 + ((i + 1) % n))
  }
}

// A folded steel panel, with short diagonal returns at each corner.
function shell(
  f: Frame,
  front: number,
  rear: number,
  w: number,
  y: number,
  top: number,
  bevel: number,
  tint: number,
  finish: number,
) {
  const b = w - bevel,
    a = front + bevel,
    c = rear - bevel
  const rim = [
    [-b, front],
    [b, front],
    [w, a],
    [w, c],
    [b, rear],
    [-b, rear],
    [-w, c],
    [-w, a],
  ]
  for (let i = 0; i < rim.length; i++) {
    const [x, z] = rim[i],
      [u, v] = rim[(i + 1) % rim.length]
    f.face(
      [
        [x, y, z],
        [u, y, v],
        [u, top, v],
        [x, top, z],
      ],
      [v - z, 0, x - u],
      tint,
      finish,
    )
    f.face(
      [
        [x, top, z],
        [u, top, v],
        [0, top, (front + rear) / 2],
      ],
      [0, 1, 0],
      tint,
      finish,
    )
  }
}

function wheel(g: Geometry, side: number, z: number, x: number, r: number, tint: number, d: Detail) {
  const f = new Frame(g, side),
    n = d === 2 ? 16 : 8
  const center = side * z
  rod(g, [side * (x - 0.255), r, z], [side * x, r, z], r, rubber, plaster, n)
  badge(f, center, r, -x, r, rubber, n, plaster)
  badge(f, center, r, -x - 0.012, r * 0.607, chrome, n)
  if (d !== 2) return
  badge(f, center, r, -x - 0.025, r * 0.488, tint)
  badge(f, center, r, -x - 0.036, r * 0.222, chrome, 10)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    badge(f, center + 0.355 * r * Math.cos(a), r + 0.355 * r * Math.sin(a), -x - 0.04, 0.036, rubber, 5)
  }
}

function arch(f: Frame, z: number, x: number, r: number, tint: number) {
  for (let i = 0; i < 8; i++) {
    const p = (j: number, dr: number): XYZ => {
      const a = (Math.PI * j) / 8
      return [z + (r + dr) * Math.cos(a), r + (r + dr) * Math.sin(a), -x]
    }
    f.face([p(i, 0.033), p(i, 0.097), p(i + 1, 0.097), p(i + 1, 0.033)], [0, 0, -1], tint, metal)
  }
}

function sideBand(
  f: Frame,
  side: number,
  start: number,
  end: number,
  low: number,
  high: number,
  thickness: number,
  x: number,
  tint: number,
) {
  const a = side * start,
    b = side * end
  f.face(
    [
      [a, low, -x],
      [b, high, -x],
      [b, high + thickness, -x],
      [a, low + thickness, -x],
    ],
    [0, 0, -1],
    tint,
  )
}

function wipers(g: Geometry, separation: number, y: number, z: number, length: number) {
  for (const s of [-1, 1]) {
    const x = s * separation
    rod(g, [x, y, z], [x + 0.22, y + length * 0.55, z - 0.025], 0.016, rubber, metal, 4)
    rod(g, [x - 0.05, y + 0.076, z - 0.025], [x + 0.47, y + length, z - 0.025], 0.019, rubber, metal, 4)
  }
}

function license(g: Geometry, y: number, z: number, side = 0) {
  sign(g, "QTA 067", 0, y, z, 0.426, 0.127, (side * Math.PI) / 2, 0xffdc58, ink)
}

function hoodOrnament(g: Geometry) {
  // A small brass galloping horse above the long centre seam.
  const y = jeepBody.hood,
    brass = 0xffb72c
  const stem = (a: number, z: number, b: number, w: number, r: number) =>
    rod(g, [0, y + a, z], [0, y + b, w], r, brass, metal, 5)
  stem(0.038, -2.89, 0.039, -2.64, 0.038)
  stem(0.041, -2.86, 0.165, -2.79, 0.025)
  stem(0.038, -2.69, 0.157, -2.675, 0.025)
  stem(0.157, -2.813, 0.158, -2.658, 0.061)
  stem(0.151, -2.797, 0.302, -2.873, 0.047)
  stem(0.306, -2.856, 0.266, -2.974, 0.038)
  stem(0.165, -2.667, 0.093, -2.541, 0.023)
}

function jeepFront(g: Geometry, route: string, paint: number, trim: number, d: Detail) {
  const { nose, front, hood } = jeepBody
  const f = new Frame(g)
  shell(f, nose, front, 0.615, 0.47, hood, 0.078, chrome, metal)
  for (const s of [-1, 1]) {
    f.box(0.806 * s, 0.948, -2.389, 0.547, 0.139, 1.523, paint, metal)
    f.box(0.806 * s, 0.535, -3.043, 0.526, 0.414, 0.195, chrome, metal)
    f.box(0.836 * s, 0.384, -1.716, 0.43, 0.564, 0.215, chrome, metal)
  }
  f.box(0, 0.314, nose - 0.037, 2.156, 0.22, 0.177, chrome, metal)
  f.panel(0, 0.612, nose - 0.014, 0.923, 0.627, rubber)
  f.box(0, 2.08, front - 0.06, 2.16, 0.305, 0.35, paint, metal)
  for (let i = -5; i <= 5; i++) {
    f.panel(i * 0.081, 0.625, nose - 0.037, 0.037, 0.61, chrome, metal)
  }
  f.panel(0, 0.88, nose - 0.041, 0.938, 0.03, tin, metal)
  f.box(0, 1.319, -2.395, 0.108, 0.03, 1.503, trim, metal)
  f.box(0, 1.326, front - 0.046, 0.051, 0.763, 0.037, chrome, metal)
  sign(g, "MABUHAY", 0, 2.084, front - 0.254, 1.61, 0.289, 0, red, pearl, "serif")
  destination(g, route, 0.496, 1.777, front - 0.082, 0.874, 0.211)
  license(g, 0.355, nose - 0.144)
  for (const s of [-1, 1]) {
    const x = s * 0.793
    badge(f, x, 0.781, nose - 0.022, 0.18, rubber)
    badge(f, x, 0.781, nose - 0.045, 0.149, chrome)
    badge(f, x, 0.781, nose - 0.061, 0.115, bright, 12, light)
    f.panel(x, 0.972, nose - 0.018, 0.151, 0.08, amber, light)
    f.box(0.956 * s, 1.32, front - 0.016, 0.067, 0.81, 0.073, chrome, metal)
    f.box(1.276 * s, 1.669, -1.769, 0.198, 0.286, 0.088, tin, mirror)
    rod(g, [s, 1.513, front], [1.28 * s, 1.72, -1.768], 0.023, chrome)
    if (d !== 2) continue
    rod(g, [0.526 * s, hood, -3.09], [0.526 * s, hood, front], 0.021, bright)
    rod(g, [0.687 * s, 0.437, nose - 0.211], [0.541 * s, 0.916, nose - 0.225], 0.046, chrome)
    rod(g, [0.672 * s, 0.45, nose - 0.227], [0.672 * s, 0.45, nose], 0.061, chrome)
    badge(f, 0.377 * s, 0.597, nose - 0.269, 0.131, tin)
    badge(f, 0.377 * s, 0.597, nose - 0.283, 0.097, lemon, 10, light)
    const y = 2.234
    g.tube([0.93 * s, y, -1.886], [0.93 * s, y, -2.058], 0.046, 0.115, chrome, 10, metal, metal)
    badge(f, 0.93 * s, y, -2.064, 0.086, rubber, 10)
    for (let i = 0; i < 3; i++) badge(f, s * (0.25 + i * 0.305), 2.448, -1.919, 0.041, amber, 6, light)
  }
  if (d === 2) {
    rod(g, [-0.535, 0.918, nose - 0.225], [0.535, 0.918, nose - 0.225], 0.04, chrome)
    rod(g, [-0.647, 0.592, nose - 0.227], [0.647, 0.592, nose - 0.227], 0.034, chrome)
    wipers(g, 0.443, 1.328, -1.676, 0.386)
    hoodOrnament(g)
  }
}

function sunburst(f: Frame, u: number, y: number, z: number, r: number) {
  badge(f, u, y, z, r * 0.55, lemon, 12, light)
  const p = (a: number, k: number): XYZ => [u + k * r * Math.cos(a), y + k * r * Math.sin(a), z]
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    f.face([p(a - 0.16, 0.615), p(a, 1), p(a + 0.16, 0.615)], [0, 0, -1], lemon, light)
  }
}

function jeepney(g: Geometry, vehicle: Shuttle, d: Detail) {
  const { front, rear, height, width } = jeepBody
  const [paint, trim] = jeepPaint[vehicle.paint]
  const f = new Frame(g),
    tail = new Frame(g, 2)
  // Deep chassis and side benches behind the barred, open windows.
  f.box(0, 0.262, 0.612, 1.586, 0.447, 4.77, rubber, plaster)
  f.box(0, 0.719, 0.687, 1.976, 0.124, 4.618, tin, metal)
  f.box(0, 1.286, -1.11, 1.944, 0.826, 1.04, glass, mirror)
  f.box(0, 0.405, -1.134, width, 0.913, 1, paint, metal)
  shell(f, front - 0.255, rear + 0.061, 1.132, 2.368, height, 0.152, chrome, metal)
  shell(f, front, rear, 1.07, 2.086, 2.36, 0.061, paint, metal)
  f.box(0, 2.068, 0.673, 2.057, 0.038, 4.59, ink, metal)
  for (const s of [-1, 1]) {
    const wall = new Frame(g, s)
    const x = 1.015 * s
    f.box(x, 0.399, 0.377, 0.111, 0.963, 2.124, chrome, metal)
    f.box(x, 0.855, 1.937, 0.111, 0.507, 1.01, chrome, metal)
    f.box(x, 0.399, 2.721, 0.111, 0.963, 0.605, chrome, metal)
    f.box(x, 1.343, 1.149, 0.137, 0.068, 3.754, trim, metal)
    f.box(0.978 * s, 1.318, -0.659, 0.125, 0.807, 0.154, chrome, metal)
    f.box(0.952 * s, 1.322, 2.931, 0.198, 0.802, 0.18, paint, metal)
    f.box(0.844 * s, 0.816, 1.104, 0.327, 0.283, 3.424, paint, plaster)
    f.box(0.767 * s, 0.431, rear - 0.096, 0.584, 0.922, 0.194, paint, metal)
    for (const z of [-2.369, 1.923]) {
      wheel(g, s, z, 1.062, 0.407, paint, d)
      arch(wall, s * z, 1.094, 0.407, paint)
    }
    for (const z of [0.235, 1.116, 1.997]) f.box(0.99 * s, 1.365, z, 0.092, 0.735, 0.077, chrome, metal)
    rod(g, [x, 1.548, -0.649], [x, 1.548, 2.957], 0.026, chrome)
    sideBand(wall, s, -1.587, 1.392, 0.434, 0.531, 0.135, 1.084, paint)
    sideBand(wall, s, 1.393, 1.508, 0.531, 0.88, 0.135, 1.084, paint)
    sideBand(wall, s, 1.508, 2.955, 0.88, 1.19, 0.135, 1.084, paint)
    sideBand(wall, s, -1.598, 1.393, 0.592, 0.684, 0.066, 1.084, trim)
    sideBand(wall, s, 1.393, 1.508, 0.684, 1.033, 0.066, 1.09, trim)
    sideBand(wall, s, 1.508, 2.943, 1.033, 1.264, 0.066, 1.09, trim)
    wall.panel(-1.118 * s, 0.741, -1.089, 0.712, 0.552, blue, metal)
    sunburst(wall, -1.118 * s, 1.015, -1.105, 0.256)
    destination(g, vehicle.route, s * 1.111, 0.944, 0.537, 1.942, 0.327, s)
    sign(g, "MALL OF ASIA", s * 1.094, 2.106, 0.536, 1.991, 0.236, (s * Math.PI) / 2, pearl)
    f.box(s * 1.051, 0.261, -0.114, 0.257, 0.094, 2.794, tin, metal)
    if (d !== 2) continue
    rod(g, [x, 1.774, -0.665], [x, 1.774, 2.966], 0.024, chrome)
    rod(g, [1.128 * s, 0.304, -1.54], [1.128 * s, 0.304, 1.313], 0.042, bright)
    rod(g, [0.932 * s, height + 0.057, -1.388], [0.932 * s, height + 0.057, 2.882], 0.033, chrome)
    for (let j = 0; j < 5; j++) {
      const z = -1.307 + j * 1.019
      rod(g, [0.93 * s, height, z], [0.93 * s, height + 0.071, z], 0.028, chrome, metal, 4)
      wall.panel(s * z, 2.387, -1.145, 0.144, 0.069, amber, light)
    }
    for (let i = 0; i < 8; i++) {
      const z = -0.411 + 0.419 * i
      f.box(0.901 * s, 1.103, z, 0.167, 0.216, 0.389, i % 2 ? ink : paint, plaster)
    }
    for (let i = 0; i < 4; i++) {
      const z = -2.686 + 0.115 * i
      wall.panel(s * z, 1.123, -0.632, 0.055, 0.145, rubber)
      const t = 1.852 + 0.286 * i
      const a = 0.132
      wall.face(
        [
          [s * t, 2.127, -1.09],
          [s * (t + a), 2.223, -1.09],
          [s * t, 2.319, -1.09],
          [s * (t - a), 2.223, -1.09],
        ],
        [0, 0, -1],
        i % 2 ? trim : pearl,
      )
    }
  }
  jeepFront(g, vehicle.route, paint, trim, d)
  // Folding rear gate and polished grab rails flanking the footboard.
  f.box(0, 0.301, rear + 0.046, 1.784, 0.129, 0.323, chrome, metal)
  f.box(0, 0.444, rear - 0.047, 0.991, 0.796, 0.079, tin, metal)
  destination(g, vehicle.route, 0, 2.115, rear + 0.026, 1.301, 0.226, 2)
  license(g, 0.608, rear + 0.04, 2)
  tail.panel(0, 0.817, -rear - 0.033, 0.905, 0.367, ink)
  sunburst(tail, 0, 1.003, -rear - 0.049, 0.177)
  for (const s of [-1, 1]) {
    rod(g, [0.498 * s, 0.421, 3.058], [0.498 * s, 2.088, 3.058], 0.046, chrome)
    for (const i of [0, 1, 2])
      badge(tail, s * 0.804, 0.632 + i * 0.243, -3.046, 0.091, [bright, red, amber][i], 8, light)
  }
}

function doors(g: Geometry, z: number, d: Detail) {
  const f = new Frame(g, -1)
  f.panel(-z, 0.243, -1.323, 1.404, 2.396, rubber)
  f.panel(-z, 0.27, -1.334, 1.353, 0.1, lemon)
  for (const s of [-1, 1]) {
    const x = -z + s * 0.338
    f.panel(x, 0.43, -1.336, 0.566, 2.122, glass, mirror)
    if (d === 2) {
      f.panel(x, 1.301, -1.346, 0.583, 0.066, rubber)
      f.panel(x - 0.198 * s, 0.829, -1.346, 0.039, 0.852, gold, metal)
      f.panel(x, 0.541, -1.346, 0.406, 0.067, bright)
    }
  }
}

function bus(g: Geometry, vehicle: Shuttle, d: Detail) {
  const { width, length, height } = busBody
  const [paint, trim] = busPaint[vehicle.paint]
  const f = new Frame(g),
    tail = new Frame(g, 2)
  const x = width / 2,
    end = length / 2
  const axles = [-3.268, 3.216]
  f.box(0, 0.251, 0, 2.011, 0.854, 11.388, rubber, plaster)
  shell(f, -end, end, x, 1.044, 1.373, 0.258, pearl, metal)
  shell(f, -end, end, x, 1.365, 2.878, 0.258, rubber, plaster)
  shell(f, -end - 0.009, end + 0.009, x, 2.866, 3.112, 0.274, paint, metal)
  shell(f, -end + 0.066, end - 0.052, x - 0.057, 3.112, height, 0.286, pearl, metal)
  for (const [a, b] of [
    [-end, -3.852],
    [-2.684, 2.632],
    [3.8, end],
  ]) {
    const cut = b - a
    f.box(0, 0.237, (a + b) / 2, width, 0.82, cut, pearl, metal)
    f.box(0, 0.255, (a + b) / 2, width + 0.026, 0.234, cut, paint, metal)
  }
  f.panel(0, 1.097, -end - 0.012, 2.161, 1.727, glass, mirror)
  tail.panel(0, 1.506, -end - 0.015, 2.025, 1.259, glass, mirror)
  for (const s of [-1, 1]) {
    const wall = new Frame(g, s)
    wall.panel(0, 1.46, -x - 0.012, 11.076, 1.345, glass, mirror)
    for (const z of axles) {
      wheel(g, s, z, 1.247, 0.509, tin, d)
      arch(wall, s * z, x + 0.024, 0.509, tin)
    }
    // A continuous wave breaks across the luggage panels.
    const sections = [
      [-5.884, 1.06],
      [-3.011, 1.061],
      [-2.37, 0.597],
      [1.903, 0.597],
      [2.877, 1.067],
      [5.876, 1.07],
    ]
    for (let i = 1; i < sections.length; i++) {
      const [a, h] = sections[i - 1],
        [b, k] = sections[i]
      sideBand(wall, s, a, b, h, k, 0.156, 1.306, paint)
      sideBand(wall, s, a, b, h + 0.172, k + 0.172, 0.092, 1.306, trim)
    }
    for (let j = 0; j < 8; j++) wall.panel(s * (-4.738 + j * 1.33), 1.421, -1.308, 0.084, 1.438, rubber)
    sign(g, "BAY CITY LINK", s * 1.316, 0.921, -1.355, 2.123, 0.395, (s * Math.PI) / 2, pearl, navy, "sport")
    destination(g, vehicle.route, s * 1.319, 2.485, -3.156, 1.898, 0.317, s)
    if (d !== 2) continue
    for (let j = 0; j < 7; j++) wall.panel(s * 4.938, 0.554 + j * 0.067, -1.308, 1.374, 0.037, rubber)
    for (const z of [-2.611, -0.147, 1.991]) {
      wall.panel(s * z, 0.494, -1.309, 0.019, 0.831, tin, metal)
      wall.panel(s * (z + 0.158), 0.533, -1.31, 0.181, 0.044, ink)
    }
    rod(g, [s * 1.151, 2.681, -5.563], [s * 1.503, 2.58, -6.093], 0.056, rubber)
    rod(g, [s * 1.492, 2.569, -6.091], [s * 1.53, 2.19, -6.104], 0.039, rubber)
    f.box(s * 1.52, 1.889, -6.101, 0.193, 0.479, 0.126, paint, metal)
    tail.panel(-s * 1.52, 1.921, 6.019, 0.137, 0.412, chrome, mirror)
    for (const z of [-5.362, -2.387, 2.316, 5.493]) wall.panel(z, 0.306, -1.304, 0.152, 0.09, amber, light)
  }
  // Both rows use the same local door side, facing the passenger island.
  doors(g, -4.881, d)
  doors(g, 0.799, d)
  destination(g, vehicle.route, 0, 2.384, -end - 0.037, 1.956, 0.398)
  destination(g, vehicle.route, 0, 2.302, end + 0.046, 1.783, 0.374, 2)
  for (const frame of [f, tail]) {
    frame.panel(0, 0.508, -end - 0.019, 1.224, 0.306, rubber)
    for (let j = 0; j < 3; j++) frame.panel(0, 0.552 + 0.084 * j, -end - 0.033, 1.188, 0.025, tin, metal)
    for (const s of [-1, 1]) {
      frame.panel(0.936 * s, 0.478, -end - 0.019, 0.515, 0.37, rubber)
      frame.panel(0.936 * s, 0.534, -end - 0.043, 0.397, 0.154, frame === f ? bright : red, light)
      frame.panel(0.936 * s, 0.736, -end - 0.043, 0.397, 0.071, amber, light)
    }
  }
  if (d !== 2) return
  license(g, 0.333, -end - 0.036)
  license(g, 0.333, end + 0.036, 2)
  wipers(g, 0.535, 1.143, -end - 0.042, 0.797)
  f.panel(0, 0.915, -end - 0.034, 2.51, 0.067, trim, metal)
  sunburst(f, 0, 0.947, -end - 0.051, 0.136)
  for (let j = 0; j < 7; j++) tail.panel(0, 0.89 + 0.071 * j, -end - 0.03, 1.618, 0.04, tin, metal)
  const casing = busVent.height - 0.022
  f.box(0, height, busVent.z, busVent.width, casing, busVent.length, tin, metal)
  for (let j = 0; j < 12; j++)
    f.box(0, height + casing, busVent.z + (j - 5.5) * 0.257, 1.633, 0.022, 0.116, ink, metal)
}

export const shuttleExhibits: Exhibit[] = shuttles.map((vehicle) => ({
  name:
    (vehicle.kind === "bus" ? "Bay City Link" : "Mabuhay jeepney") +
    " • " +
    vehicle.route +
    (vehicle.centerV > 0 ? " • North" : " • South"),
  u: vehicle.u,
  v: vehicle.v,
  y: terminalY,
  radius: vehicle.kind === "bus" ? 6.7 : 4.1,
  zone: "outside",
  draw(g, d) {
    const local = new Geometry()
    if (!d) distant(local, vehicle)
    else if (vehicle.kind === "bus") {
      shadow(local, 1.312, 5.857)
      bus(local, vehicle, d)
    } else {
      shadow(local, 1.174, 3.117)
      jeepney(local, vehicle, d)
    }
    g.append(local, vehicle.u, terminalY, vehicle.v, vehicle.angle)
  },
}))
