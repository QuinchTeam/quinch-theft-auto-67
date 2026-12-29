import { Geometry, TAU, type XYZ } from "../rendering/geometry.js"
import { Frame } from "../rendering/frame.js"

const iron = 0x313e4a,
  shade = 0x141a23,
  silver = 0x7d9099,
  wood = 0x9d4123,
  amber = 0xd67536,
  grain = 0x662f20,
  brass = 0xebad52

// Both models point down local +Z. The wrist is the grip pivot and the
// same sockets anchor the supporting palm, muzzle flash and spell effects.
export const muzzle: XYZ = [0, 0.129, 0.75]
export const sniperMuzzle: XYZ = [0, 0.129, 1.113]
export const foregrip: XYZ = [0, 0.073, 0.325]
export const crystalTip = 0.658

function band(g: Geometry, radius: number, y: number, z: number, thickness: number, color: number) {
  function at(i: number): XYZ {
    const t = (TAU * i) / 14
    return [radius * Math.sin(t), y + radius * Math.cos(t), z]
  }
  for (let i = 0; i < 14; i++) g.tube(at(i), at(i + 1), thickness, thickness, color, 5)
}

// The profile follows the tapered comb and the metal butt plate of the stock.
function stock(g: Geometry) {
  for (const [z, y, width, height, tint] of [
    [-0.377, 0.048, 0.043, 0.086, shade],
    [-0.358, 0.048, 0.043, 0.086, wood],
    [-0.218, 0.074, 0.035, 0.07, wood],
    [-0.164, 0.089, 0.026, 0.042, amber],
    [-0.101, 0.102, 0.027, 0.038, wood],
    [-0.062, 0.103, 0.03, 0.042, grain],
  ]) {
    const first = g.positions.length / 3
    for (let i = 0; i < 8; i++) {
      const t = (TAU * (i + 0.5)) / 8
      const x = Math.cos(t),
        h = Math.sin(t)
      g.point(x * width, y + h * height, z, h > 0.8 && tint === wood ? amber : tint, x, h, 0)
      if (first) g.quad(first - 8 + i, first - 8 + ((i + 1) % 8), first + ((i + 1) % 8), first + i)
    }
  }
  for (let i = 1; i < 7; i++) g.indices.push(0, i, i + 1)
  for (const s of [-1, 1]) {
    for (const depth of [0, 0.027]) {
      g.tube([0.039 * s, 0.04 + depth, -0.356], [0.032 * s, 0.068 + depth, -0.222], 0.0036, 0.002, grain, 5)
    }
  }
}

// Follow a bowed spine. A continuous curve keeps the magazine's tapered
// silhouette legible from just behind the firing shoulder.
function magazine(f: Frame) {
  function at(t: number, x: number, depth: number): XYZ {
    const angle = t * 0.77
    return [x, 0.067 - (0.394 - depth) * Math.sin(angle), 0.15 + 0.394 - (0.394 - depth) * Math.cos(angle)]
  }
  const g = f.g
  for (let i = 0; i < 9; i++) {
    const a = i / 9,
      b = (i + 1) / 9
    const edge = i === 8 || i === 0
    for (const s of [-1, 1]) {
      const x = s * 0.03
      f.face(
        [at(a, x, -0.055), at(a, x, 0.055), at(b, x, 0.055), at(b, x, -0.055)],
        [s, 0, 0],
        edge ? shade : iron,
      )
      f.face(
        [at(a, -0.03, s * 0.055), at(a, 0.03, s * 0.055), at(b, 0.03, s * 0.055), at(b, -0.03, s * 0.055)],
        [0, s * Math.sin(a), s * Math.cos(a)],
        shade,
      )
      for (const d of [-0.036, -0.012, 0.012, 0.036]) {
        if (!edge) g.tube(at(a, x, d), at(b, x, d), 0.0039, 0.0039, shade, 4)
      }
    }
  }
  f.face(
    [at(1, -0.03, -0.055), at(1, 0.03, -0.055), at(1, 0.03, 0.055), at(1, -0.03, 0.055)],
    [0, -1, 0.7],
    shade,
  )
}

export function rifle() {
  const g = new Geometry()
  const f = new Frame(g)
  stock(g)
  magazine(f)
  // The receiver and its rolled top cover sit high over the wooden grip.
  f.box(0, 0.064, 0.071, 0.084, 0.077, 0.31, iron, 0)
  g.tube([0, 0.138, -0.078], [0, 0.138, 0.242], 0.043, 0.041, shade, 10)
  g.tube([0, 0.172, -0.026], [0, 0.173, 0.186], 0.007, 0.007, silver, 6)
  g.tube([0, 0.083, 0.012], [0, -0.105, -0.033], 0.037, 0.031, grain, 8)
  g.tube([0, -0.094, -0.029], [0, -0.109, -0.035], 0.035, 0.035, shade, 8)
  for (const s of [-1, 1]) {
    for (const z of [-0.054, -0.019, 0.108, 0.206]) {
      g.oval([s * 0.042, 0.099, z], [0.005, 0.007, 0.007], silver, 6)
    }
    f.box(s * 0.043, 0.124, 0.073, 0.005, 0.012, 0.235, shade, 0)
    for (const z of [0.272, 0.304, 0.336, 0.368, 0.4]) {
      f.box(s * 0.036, 0.134, z, 0.008, 0.012, 0.02, grain, 0)
    }
  }
  g.tube([0.047, 0.11, 0.001], [0.048, 0.143, 0.138], 0.012, 0.007, silver, 5)
  g.tube([0.048, 0.144, 0.141], [0.077, 0.144, 0.141], 0.009, 0.012, shade, 5)
  g.tube([0, 0.018, 0.023], [0, 0.018, 0.093], 0.005, 0.005, shade, 5)
  g.tube([0, 0.018, 0.093], [0, 0.068, 0.106], 0.005, 0.005, shade, 5)
  g.tube([0, 0.061, 0.058], [0, 0.028, 0.069], 0.009, 0.003, silver, 5)
  // Two strips of walnut frame the slotted handguard.
  g.tube([0, 0.114, 0.22], [0, 0.119, 0.459], 0.051, 0.044, wood, 10)
  g.tube([0, 0.16, 0.253], [0, 0.163, 0.431], 0.028, 0.026, amber, 8)
  for (const s of [-1, 1]) g.tube([s * 0.05, 0.113, 0.24], [s * 0.042, 0.111, 0.447], 0.004, 0.003, amber, 5)
  const [x, y, z] = muzzle
  g.tube([x, y, 0.426], muzzle, 0.022, 0.014, iron, 9)
  for (const [at, r, w] of [
    [0.231, 0.053, 0.021],
    [0.458, 0.047, 0.023],
    [0.51, 0.034, 0.026],
    [0.69, 0.029, 0.033],
    [0.742, 0.022, 0.032],
  ]) {
    g.tube([0, y, at - w], [0, y, at], r, r, shade, 8)
  }
  g.tube([0, 0.17, 0.43], [0, y, 0.521], 0.02, 0.016, iron, 7)
  g.tube([0, y, z - 0.001], [0, y, z], 0.015, 0, 0x0b0e10, 9)
  f.box(0, 0.143, 0.669, 0.024, 0.064, 0.02, iron, 0)
  f.box(0, 0.169, 0.216, 0.053, 0.035, 0.046, shade, 0)
  band(g, 0.024, 0.205, 0.67, 0.005, shade)
  return g
}

// The long rifle shares the AK's wrist and foregrip sockets. Its open stock,
// flared optic and projecting brake keep the silhouette distinct at a distance.
export function sniperRifle() {
  const g = new Geometry()
  const f = new Frame(g)
  const blue = 0x338cec,
    lens = 0x79edff,
    pearl = 0xb8dae4
  const tube = (y: number, start: number, end: number, r: number, color: number, tip = r) =>
    g.tube([0, y, start], [0, y, end], r, tip, color, 10)
  f.box(0, -0.051, -0.362, 0.087, 0.217, 0.047, shade, 0)
  f.box(0, 0.082, -0.203, 0.076, 0.048, 0.32, iron, 0)
  f.box(0, 0.13, -0.242, 0.084, 0.038, 0.178, pearl, 0)
  g.tube([0, -0.025, -0.348], [0, 0.086, -0.025], 0.026, 0.018, blue)
  g.tube([0, -0.118, -0.043], [0, 0.091, 0.021], 0.032, 0.039, shade, 8)
  f.box(0, 0.05, 0.09, 0.092, 0.096, 0.317, iron, 0)
  f.box(0, -0.071, 0.154, 0.075, 0.13, 0.107, shade, 0)
  f.box(0, -0.073, 0.154, 0.08, 0.022, 0.115, blue, 0)
  tube(0.129, -0.095, 0.213, 0.05, silver)
  g.tube([0.035, 0.129, -0.039], [0.107, 0.079, -0.064], 0.011, 0.009, shade, 7)
  g.oval([0.107, 0.079, -0.064], [0.02, 0.02, 0.02], brass, 7)
  f.box(0, 0.064, 0.392, 0.092, 0.093, 0.334, pearl, 0)
  for (const s of [-1, 1]) {
    f.box(s * 0.047, 0.068, 0.278, 0.007, 0.022, 0.55, blue, 0)
    for (let i = 0; i < 8; i++)
      f.box(s * 0.047, 0.111, 0.263 + i * 0.038, 0.008, 0.023, 0.023, shade, 0)
  }
  tube(0.129, 0.515, 1.01, 0.032, iron, 0.019)
  tube(0.129, 0.545, 0.602, 0.041, shade)
  tube(0.129, 0.985, sniperMuzzle[2], 0.042, shade)
  for (const z of [0.603, 0.997, 1.034, 1.071]) tube(0.129, z, z + 0.012, 0.044, blue)
  // Paired mounting rings, elevation dial and blue-coated lenses at both ends.
  for (const z of [0.006, 0.172]) {
    f.box(0, 0.156, z, 0.063, 0.092, 0.04, shade, 0)
    tube(0.237, z - 0.018, z + 0.018, 0.052, brass)
  }
  tube(0.237, -0.161, -0.043, 0.057, shade)
  tube(0.237, -0.043, 0.211, 0.042, iron)
  tube(0.237, 0.211, 0.292, 0.043, shade, 0.076)
  tube(0.237, 0.292, 0.362, 0.077, iron)
  tube(0.237, 0.331, 0.345, 0.08, blue)
  tube(0.237, 0.36, 0.363, 0.065, lens, 0)
  tube(0.237, -0.159, -0.162, 0.046, lens, 0)
  g.tube([0, 0.27, 0.094], [0, 0.316, 0.094], 0.035, 0.035, shade, 8)
  g.tube([0, 0.307, 0.094], [0, 0.319, 0.094], 0.036, 0.036, blue, 8)
  return g
}

export function wand() {
  const g = new Geometry()
  const dark = 0x36235a,
    inlay = 0x9256d7,
    aqua = 0x4aeaff
  const ring = (z: number, r: number, length: number, tint: number) =>
    g.tube([0, 0, z], [0, 0, z + length], r, r, tint, 10)
  g.tube([0, 0, -0.17], [0, 0, 0.48], 0.032, 0.017, dark, 9)
  g.oval([0, 0, -0.147], [0.048, 0.048, 0.051], brass, 8)
  ring(-0.122, 0.034, 0.222, 0x211735)
  for (let i = 0; i < 8; i++) ring(-0.1 + i * 0.029, 0.035, 0.008, inlay)
  ring(0.112, 0.045, 0.023, brass)
  ring(0.144, 0.036, 0.011, aqua)
  ring(0.378, 0.037, 0.022, brass)
  ring(0.407, 0.046, 0.013, aqua)
  ring(0.429, 0.058, 0.028, brass)
  for (let j = 0; j < 4; j++) {
    let a = (TAU * j) / 4
    const p = (r: number, z: number): XYZ => [Math.cos(a) * r, Math.sin(a) * r, z]
    let last = p(0.029, 0.145)
    for (let i = 1; i <= 8; i++) {
      a += 0.268
      const next = p(0.03 + Math.sin((i * Math.PI) / 8) * 0.009, 0.145 + i * 0.03)
      g.tube(last, next, 0.006, 0.006, j % 2 ? aqua : brass, 5)
      last = next
    }
    const start = p(0.032, 0.443),
      crown = p(0.123, 0.553),
      point = p(0.097, 0.656)
    g.tube(start, crown, 0.025, 0.018, brass, 6)
    g.tube(crown, point, 0.019, 0.003, 0xffe5ab, 6)
    g.oval(crown, [0.02, 0.02, 0.021], inlay, 7)
  }
  band(g, 0.113, 0, 0.541, 0.007, brass)
  g.tube([0, 0, 0.459], [0, 0, 0.56], 0, 0.078, inlay, 6)
  g.tube([0, 0, 0.56], [0, 0, crystalTip], 0.078, 0, aqua, 6)
  return g
}
