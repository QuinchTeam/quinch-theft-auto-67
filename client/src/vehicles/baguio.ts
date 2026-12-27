import { Frame, glass, light, metal } from "../rendering/frame.js"
import { board } from "../world/props/signs/baguio.js"
import { brass, cream, iron, signboard } from "../world/props/fixtures.js"

const tyre = 0x252328,
  chrome = 0xc0c6c4,
  windowBlue = 0x22465a
function wheels(f: Frame, centres: number[], offset: number, r: number, detail: boolean) {
  for (const z of centres)
    for (const s of [-1, 1]) {
      const side = new Frame(f.g, s, offset)
      side.oval([s * z, r, -0.02], [r, r, 0.31], tyre, 10)
      if (!detail) continue
      side.oval([s * z, r, -0.28], [r * 0.58, r * 0.58, 0.08], chrome, 9, metal)
      side.oval([s * z, r, -0.36], [r * 0.26, r * 0.26, 0.04], iron)
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4
        side.oval(
          [s * z + Math.cos(a) * r * 0.42, r + Math.sin(a) * r * 0.42, -0.361],
          [0.045, 0.045, 0.023],
          tyre,
          4,
        )
      }
    }
}

export function cab(f: Frame, tint: number, detail: boolean) {
  f.box(0, 0.28, 0, 2.45, 0.76, 5.72, tint, metal)
  f.box(0, 0.99, 0.27, 2.37, 0.37, 5.12, tint, metal)
  f.box(0, 1.27, 0.39, 2.22, 0.81, 3.57, windowBlue, glass)
  f.box(0, 2.02, 0.39, 2.28, 0.14, 3.69, tint, metal)
  wheels(f, [-1.81, 1.91], 1.1, 0.48, detail)
  for (const s of [-1, 1]) {
    for (const z of [-1.4, 0.2, 2.18]) f.box(1.11 * s, 1.25, z, 0.13, 0.81, 0.12, tint, metal)
    f.box(1.39 * s, 1.37, -1.36, 0.52, 0.2, 0.28, iron)
    f.box(s * 0.88, 0.71, -2.87, 0.55, 0.24, 0.06, cream, light)
    f.box(s * 0.88, 0.77, 2.87, 0.58, 0.26, 0.06, 0xb43639)
    if (detail) {
      const side = new Frame(f.g, s, 1.24)
      for (const z of [-0.85, 1]) {
        side.box(z, 0.58, 0, 1.65, 0.13, 0.032, 0x377355)
        side.box(z + 0.62, 1.01, 0, 0.29, 0.064, 0.079, iron)
      }
      board(side, "Baguio 2600", 0, 0.68, -0.03, 1.23, 0.43)
    }
  }
  f.box(0, 0.57, -2.87, 1.14, 0.35, 0.06, iron)
  f.box(0, 2.13, 0, 0.87, 0.25, 0.46, brass, light)
  if (detail) signboard(f, "Taxi", 0, 2.14, -0.22, 0.76, 0.26)
}

export function jeepney(f: Frame, tint: number, detail: boolean) {
  f.box(0, 0.43, 0.61, 2.61, 0.99, 5.18, tint, metal)
  f.box(0, 0.73, -2.27, 1.93, 0.72, 1.93, chrome, metal)
  f.box(0, 1.38, -2.35, 2.07, 0.13, 1.92, tint, metal)
  f.box(0, 1.37, 0.66, 2.49, 1.01, 5.1, windowBlue, glass)
  f.box(0, 2.29, 0.65, 2.74, 0.24, 5.51, tint, metal)
  f.box(0, 2.49, 0.65, 2.59, 0.18, 5.35, chrome, metal)
  f.box(0, 0.46, -3.31, 2.83, 0.23, 0.24, chrome, metal)
  wheels(f, [-2.14, 2.05], 1.22, 0.561, detail)
  for (const s of [-1, 1]) {
    f.box(1.18 * s, 1.01, -2.18, 0.65, 0.16, 1.88, tint, metal)
    f.oval([s * 0.84, 1.12, -3.24], [0.21, 0.21, 0.15], cream, 8, light)
    f.box(1.31 * s, 0.53, 0.76, 0.28, 0.23, 4.9, chrome, metal)
    for (let i = 0; i <= 5; i++) f.box(1.258 * s, 1.37, -1.91 + i * 1.03, 0.12, 1.03, 0.116, chrome, metal)
    if (!detail) continue
    f.beam([1.28 * s, 1.5, -1.61], [1.69 * s, 2.11, -1.85], 0.05, chrome)
    f.oval([1.69 * s, 2.11, -1.85], [0.21, 0.25, 0.08], chrome, 7)
    const side = new Frame(f.g, s, 1.32)
    for (let i = 0; i < 4; i++) side.box(s * (i + 0.11), 1.5, 0, 0.9, 0.067, 0.075, chrome)
    side.box(0.66 * s, 0.7, 0, 5.08, 0.16, 0.052, brass)
    board(side, "Pines Line", 0.93 * s, 0.86, -0.042, 3.22, 0.52)
    f.beam([s * 1.02, 2.76, -1.88], [s * 1.02, 2.76, 3.16], 0.064, chrome)
  }
  f.panel(0, 0.75, -3.25, 1.16, 0.55, iron)
  f.box(0, 1.46, -1.925, 0.07, 0.92, 0.086, cream)
  board(f, "Baguio 2600", 0, 2.26, -2.13, 2.36, 0.43)
  if (detail) {
    for (let i = -3; i <= 3; i++) f.box(0.151 * i, 0.74, -3.28, 0.071, 0.61, 0.047, chrome, metal)
    for (const z of [-1.76, -0.18, 1.4, 2.98]) f.box(0, 2.64, z, 2.22, 0.15, 0.12, chrome, metal)
    f.oval([0, 1.57, -2.88], [0.1, 0.24, 0.17], brass)
    f.box(0, 0.29, 3.31, 1.25, 0.12, 0.48, chrome)
    f.box(0, 0.46, 3.2, 1.1, 1.79, 0.13, tyre)
  }
}

export function coach(f: Frame, name: string, tint: number, stripe: number, detail: boolean) {
  f.box(0, 0.46, 0, 4.46, 3.91, 14.3, cream, metal)
  f.box(0, 0.58, 0, 4.54, 0.96, 14.39, tint, metal)
  f.box(0, 2.2, 0, 4.51, 1.98, 14.34, windowBlue, glass)
  f.box(0, 4.24, 0.74, 4.24, 0.32, 12.21, cream)
  f.box(0, 4.54, 2.09, 3.6, 0.31, 3.92, chrome, metal)
  wheels(f, [-4.51, 3.16, 5.15], 2.14, 0.855, detail)
  for (const s of [-1, 1]) {
    const side = new Frame(f.g, s, 2.27)
    for (let i = -4; i <= 4; i++) side.box(1.75 * i, 2.17, 0, 0.116, 2.02, 0.12, iron)
    side.box(0, 1.68, 0, 14.34, 0.32, 0.051, stripe)
    signboard(side, name, 0, 0.9, -0.054, 5.54, 1.1)
    f.box(1.91 * s, 1.03, -7.2, 0.57, 0.35, 0.12, cream, light)
    f.box(1.91 * s, 1.03, 7.2, 0.51, 0.38, 0.12, 0xb03642)
    if (!detail) continue
    f.beam([s * 2.05, 4, -6.56], [s * 2.85, 3.87, -7.72], 0.12, iron)
    f.box(s * 2.85, 3.12, -7.72, 0.39, 0.87, 0.33, tint, metal)
    for (const z of [-3.32, -1.66, 0, 1.66]) side.box(z, 0.64, -0.06, 0.058, 1.49, 0.066, chrome, metal)
  }
  f.box(0, 1.77, -7.19, 4.17, 2.33, 0.19, windowBlue, glass)
  f.box(0, 1.77, -7.31, 0.086, 2.4, 0.08, chrome)
  f.box(0, 0.91, -7.24, 2.92, 0.42, 0.06, iron)
  signboard(f, "Day Trip", 0, 3.65, -7.35, 3.41, 0.77)
  if (detail) {
    for (const x of [-1, 1]) f.beam([x * 1.62, 1.8, -7.38], [x * 0.24, 2.36, -7.38], 0.046, tyre)
    for (let i = -1; i <= 1; i++) f.box(0, 1.13 + 0.13 * i, -7.29, 2.75, 0.073, 0.041, chrome)
  }
}
