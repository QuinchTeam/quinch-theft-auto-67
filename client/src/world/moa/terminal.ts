import { ends } from "../../../../shared/moa/galleries.js"
import {
  benchPlan,
  canopyPosts,
  platformY,
  queueRails,
  shelter,
  terminalBays,
  terminalCenters,
  terminalU,
  terminalY,
  type TerminalBay,
} from "../../../../shared/moa/terminal.js"
import { Frame, concrete, fabric, glass, light, metal, plaster } from "../../rendering/frame.js"
import { Geometry, type XYZ } from "../../rendering/geometry.js"
import { flat } from "./boulevard.js"
import {
  aqua,
  bright,
  gold,
  ink,
  navy,
  pearl,
  rod,
  screen,
  sign,
  solar,
  terrazzo,
  type Detail,
  type Exhibit,
} from "./kit.js"

const steel = 0x7e94a3,
  shade = 0x344956,
  iceBlue = 0x84dcd9,
  safety = 0xf7bd31
const curb = platformY - terminalY
const tint = (center: number) => (center > 0 ? 0x1554a1 : 0x08756e)
const name = (center: number) => (center > 0 ? "NORTH TERMINAL" : "SOUTH TERMINAL")

// The central island has two pedestrian approaches from the city and a
// four-metre crossing between parked vehicles on both sides of the shelter.
function pavement(f: Frame, detail: Detail) {
  const y = 0.018 - curb
  f.box(0, -curb, 0, 89, curb, 10.6, 0xe2d8c2, terrazzo)
  for (const side of ends) {
    flat(f, 0, y, side * 21.84, 106.97, 0.168, bright)
    flat(f, 0, y, side * 11.39, 106.97, 0.115, pearl)
    flat(f, 0, 0.013, side * 4.853, 88.92, 0.313, safety)
    if (!detail) continue
    for (const x of [-31.5, -10.5, 10.5, 31.5]) {
      const z = 8.23 * side
      for (const end of ends) {
        flat(f, x + 8.12 * end, y, z, 0.14, 4.89, bright)
        flat(f, x + 7.18 * end, y + 0.002, z + 2.38 * side, 1.94, 0.132, bright)
      }
      for (let i = 0; i < 6; i++) flat(f, x + (i - 2.5) * 2.11, y, z + side * 2.38, 1.18, 0.13, gold)
    }
    for (let i = -8; i <= 8; i++) flat(f, 6.03 * i, y, 16.51 * side, 3.22, 0.121, bright)
    for (const x of [-33, -13, 13, 33]) {
      const z = 13.97 * side
      flat(f, x, y, z, 3.1, 0.335, bright)
      f.face(
        [
          [x + side * 1.47, y, z - 0.8],
          [x + side * 3.04, y, z],
          [x + side * 1.47, y, z + 0.8],
        ],
        [0, 1, 0],
        bright,
      )
    }
    // Zebra crossings end at the edges of the repaved lawn.
    for (let i = 0; i < 12; i++) flat(f, 0, y + 0.011, side * (6.07 + i * 1.35), 4.8, 0.59, pearl)
    for (let i = 0; i < 6; i++) flat(f, side * (45.48 + i * 1.36), y, 0, 0.64, 5.46, pearl)
    flat(f, side * 43.93, 0.012, 0, 0.385, 10.51, safety)
    for (let j = 0; j < 54; j++)
      f.box((j - 26.5) * 1.646, -curb, side * 5.299, 1.64, curb, 0.045, j % 2 ? safety : shade, concrete)
    if (detail === 2) {
      for (const offset of [-0.076, 0.076]) flat(f, 0, 0.018, side * 4.853 + offset, 88.97, 0.039, 0xc28c24)
      for (let j = -14; j <= 14; j++) flat(f, j * 3, 0.009, side * 2.62, 0.028, 5.21, 0xaa9f8c)
    }
  }
}

function directory(g: Geometry, center: number, end: number, detail: Detail) {
  const local = new Geometry(),
    f = new Frame(local)
  const base = tint(center)
  f.box(0, 3.04, 0, 6.45, 1.38, 0.33, ink, metal)
  for (const s of ends) {
    f.box(s * 2.318, 0, 0, 1.946, 2.75, 0.28, ink, metal)
    if (!detail) continue
    rod(local, [s * 2.78, 4.42, 0], [s * 2.78, 4.58, 0], 0.043, steel)
    sign(
      local,
      name(center),
      0,
      3.088,
      -s * 0.171,
      6.31,
      1.287,
      s > 0 ? 0 : Math.PI,
      base,
      bright,
      "directory",
    )
    const x = s * 2.318
    for (const side of ends) {
      const front = side * -0.147,
        a = side > 0 ? 0 : Math.PI
      sign(local, "ROUTES", x, 2.191, front, 1.852, 0.439, a, base, bright, "directory")
      for (let j = 0; j < 4; j++) {
        const n = j + (end * s < 0 ? 0 : 4)
        const bay = terminalBays.find((b) => b.centerV === center && b.number === n + 1)!
        sign(local, bay.number + "   " + bay.route, x, 1.745 - j * 0.385, front, 1.803, 0.317, a, ink, pearl)
      }
    }
  }
  g.append(local, end * (shelter.inner + 0.19), 0, 0, (-end * Math.PI) / 2)
}

function canopy(f: Frame, center: number, detail: Detail) {
  const { inner, outer, half, low, high, post } = shelter
  const base = tint(center),
    span = outer - inner
  for (const end of ends) {
    const x = (end * (outer + inner)) / 2
    f.box(x, low, 0, span, high - low, half * 2, pearl, metal)
    f.box(x, low + 0.12, 0, span + 0.034, 0.272, half * 2 + 0.062, base, metal)
    directory(f.g, center, end, detail)
    for (const side of ends) {
      const z = post * side
      for (const offset of canopyPosts) {
        const u = end * offset
        f.box(u, 0, z, 0.6, low, 0.66, bright, concrete)
        if (!detail) continue
        f.box(u, 0.047, z, 0.612, 0.942, 0.68, base, metal)
        f.box(u, 0.982, z, 0.625, 0.083, 0.687, safety, metal)
        // Cantilever toward the island centre, keeping the climbing side clear.
        rod(f.g, [u, low - 1.24, z], [u, low, side * 1.42], 0.103, steel)
        rod(f.g, [u, low - 0.892, z], [u + (x - u) * 0.092, low, z], 0.093, steel)
      }
      if (!detail) continue
      f.box(x, low - 0.045, side * (half - 0.22), span - 0.076, 0.054, 0.088, 0xffefb9, light)
      f.box(x, low - 0.109, side * 0.793, span - 0.182, 0.117, 0.167, steel, metal)
      for (let i = 0; i < 7; i++) {
        const u = x + (i - 3) * 5.08
        f.box(u, low - 0.146, side * 0.793, 3.59, 0.061, 0.213, bright, light)
        // Flush panels leave a walkable strip beside each eave.
        flat(f, u, high + 0.018, side * 1.935, 4.946, 3.246, steel, metal)
        flat(f, u, high + 0.026, side * 1.935, 4.807, 3.096, 0x234472, solar)
        if (detail === 2) {
          flat(f, u, high + 0.033, side * 1.935, 0.051, 3.096, pearl, metal)
          f.box(u, low - 0.078, side * 2.742, 0.097, 0.084, 3.241, steel, metal)
        }
      }
    }
  }
}

// The seated pose is built around a 46 cm bench, with both feet at the
// pavement and the hands resting on a book or holding a phone.
function commuter(f: Frame, x: number, seed: number, close: boolean) {
  const g = f.g,
    z = -1.94
  const skin = [0xab6545, 0x99543e, 0xd68b62, 0xc27d54, 0xe0a070][seed % 5]
  const shirt = [0xefb446, 0xe06556, 0x47948c, 0xd7c7e7, 0x385e9a, 0xefe9db][seed % 6]
  const jeans = [0x294364, 0x523944, 0x364953][seed % 3]
  const hair = seed % 2 ? 0x211920 : 0x4b2e22,
    phone = seed % 3 !== 0
  const p = (u: number, y: number, d: number): XYZ => [x + u, y, z - d]
  g.loft(
    [
      [0.47, 0.157, 0.119, x, z],
      [0.661, 0.144, 0.122, x, z - 0.028],
      [0.977, 0.208, 0.133, x, z - 0.062],
      [1.049, 0.103, 0.072, x, z - 0.073],
    ],
    shirt,
    7,
    fabric,
  )
  rod(g, p(0, 1.032, 0.076), p(0, 1.151, 0.093), 0.068, skin, plaster)
  g.oval(p(0, 1.212, 0.11), [0.133, 0.166, 0.137], skin, close ? 8 : 5)
  g.oval(p(0, 1.307, 0.077), [0.147, 0.109, 0.151], hair, 6, fabric)
  if (seed % 4 === 1) g.oval(p(0, 1.183, -0.071), [0.086, 0.146, 0.093], hair, 6, fabric)
  for (const s of ends) {
    const knee = p(s * 0.113, 0.52, 0.411)
    const ankle = p(s * 0.114, 0.089, 0.418 + s * 0.046)
    rod(g, p(s * 0.089, 0.554, 0), knee, 0.096, jeans, fabric)
    rod(g, knee, ankle, 0.073, jeans, fabric)
    f.box(ankle[0], 0.002, ankle[2] - 0.079, 0.149, 0.112, 0.302, pearl, fabric)
    const elbow = p(s * 0.205, 0.72, 0.13)
    rod(g, p(s * 0.163, 0.961, 0.059), elbow, 0.064, shirt, fabric)
    rod(g, elbow, p(s * (phone ? 0.053 : 0.148), phone ? 0.809 : 0.665, 0.351), 0.045, skin, plaster)
    if (close) f.panel(x + 0.055 * s, 1.198, z - 0.237, 0.025, 0.025, ink)
  }
  if (!close) return
  if (phone) {
    f.box(x, 0.765, z - 0.348, 0.106, 0.189, 0.032, ink, metal)
    f.panel(x, 0.891, z - 0.365, 0.036, 0.036, steel, screen)
  } else {
    f.box(x, 0.653, z - 0.348, 0.322, 0.048, 0.212, navy, fabric)
    f.box(x, 0.701, z - 0.348, 0.306, 0.015, 0.198, pearl, plaster)
  }
}

function stand(g: Geometry, bay: TerminalBay, detail: Detail) {
  const local = new Geometry(),
    f = new Frame(local)
  const { side, u, centerV, number, route } = bay
  const base = tint(centerV)
  const { x, seed, seats } = benchPlan(bay)
  const bench = (u - x) * side
  f.box(0, 3.22, -4.31, 8.18, 1.088, 0.23, ink, metal)
  if (detail) {
    for (const s of ends) {
      const angle = s > 0 ? 0 : Math.PI
      sign(local, "BAY " + number, -s * 3.054, 3.289, -4.31 - s * 0.123, 1.864, 0.939, angle, safety, ink)
      sign(local, route, s * 0.992, 3.289, -4.31 - s * 0.123, 6.046, 0.939, angle, base, bright, "directory")
      rod(local, [s * 3.47, 4.308, -4.31], [s * 3.47, 4.58, -4.31], 0.043, steel)
    }
    // Bay rails are open at both ends. The tactile strip on the platform
    // stays continuous around the lanes and across the two ends.
    for (const offset of queueRails) {
      const at = (y: number, s: number): XYZ => [-offset, y, -2.635 + s * 1.084]
      for (const s of ends) {
        rod(local, at(0, s), at(1.026, s), 0.061, steel)
        if (detail === 2) rod(local, at(0.81, s), at(0.92, s), 0.065, safety)
      }
      rod(local, at(1.008, -1), at(1.008, 1), 0.048, steel)
      rod(local, at(0.48, -1), at(0.48, 1), 0.033, base)
    }
    // A clear splash guard behind the seats gives the central aisle a view
    // through to arriving vehicles. The door side of the seats stays open.
    f.panel(bench, 0.12, -1.466, 4.74, 2.43, 0x91c5d6, glass)
    for (const y of [0.131, 2.47]) f.box(bench, y, -1.466, 4.74, 0.083, 0.103, steel, metal)
    for (const s of ends) {
      f.box(bench + s * 2.328, 0, -1.466, 0.085, 2.543, 0.103, shade, metal)
      f.box(bench + s * 1.647, 0, -1.94, 0.211, 0.385, 0.489, shade, metal)
    }
    for (const y of [1.658, 1.752]) f.box(bench, y, -1.466, 4.63, 0.034, 0.026, pearl, plaster)
    const n = detail === 2 ? 6 : 1,
      pitch = 4.61 / n
    for (let i = 0; i < n; i++) {
      const seat = bench + pitch * (i - (n - 1) / 2)
      f.box(seat, 0.377, -1.94, pitch - 0.035, 0.083, 0.76, base, metal)
      f.box(seat, 0.461, -1.616, pitch - 0.035, 0.556, 0.11, base, metal)
      if (detail === 2) f.box(seat, 0.844, -1.676, 0.23, 0.055, 0.02, iceBlue, metal)
    }
    for (const [index, seat] of seats.entries()) commuter(f, bench - side * seat, seed + index, detail === 2)
    if (detail === 2) {
      // Painted waiting positions and a pair of flush deck lights.
      for (const x of [2.255, 4.085]) {
        for (const z of [1.883, 2.664, 3.445]) flat(f, -x, 0.023, -z, 0.769, 0.052, gold)
      }
      for (const x of [-3.88, 3.88]) flat(f, x, 0.024, -4.44, 0.67, 0.116, aqua, light)
    }
  }
  g.append(local, u - terminalU, 0, 0, side > 0 ? Math.PI : 0)
}

export const terminalExhibits: Exhibit[] = terminalCenters.map((center) => ({
  name: name(center),
  zone: "outside",
  u: terminalU,
  v: center,
  y: platformY,
  radius: Math.hypot(53.5, 22),
  draw(g, detail) {
    const local = new Geometry(),
      f = new Frame(local)
    pavement(f, detail)
    canopy(f, center, detail)
    for (const bay of terminalBays) if (bay.centerV === center) stand(local, bay, detail)
    g.append(local, terminalU, platformY, center)
  },
}))
