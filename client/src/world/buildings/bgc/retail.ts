import { type Frame, light, plaster, wood } from "../../../rendering/frame.js"
import { showroomGT } from "../../../vehicles/cars.js"
import { displayGlass } from "../../../rendering/materials/fenestration.js"
import { brass, ink, marble, oak, walnut } from "../../palettes/bgc.js"
import { board } from "../../props/signs/bgc.js"
import { fan } from "../../vegetation/foliage.js"
import type { BuildingBGC } from "../../../../../shared/bgc/blocks.js"
import { condominium, grandLobby } from "../../../../../shared/bgc/condo.js"

export const shopDepth = 5.8
const gilt = 0xffd588
const colours = [0x884232, 0x206854, 0x234661, 0xf3b878, 0xd6e2db, 0x7c3550]

function chandelier(f: Frame, x: number, z: number, y: number) {
  f.box(x, y, z, 0.033, 6.67 - y, 0.033, brass, plaster)
  f.oval([x, y, z], [0.36, 0.31, 0.36], gilt, 5, light)
  f.box(x, y + 0.16, z, 0.35, 0.15, 0.35, brass, plaster)
}

function supper(f: Frame, x: number, width: number, colour: number) {
  const count = width > 14 ? 3 : 2
  f.box(x, 0.31, 4.44, width - 0.7, 0.34, 1.04, colour, plaster)
  f.box(x, 0.61, 4.91, width - 0.7, 1.29, 0.24, colour, plaster)
  for (let i = 0; i < count; i++) {
    const u = x + (i + 0.5 - count / 2) * Math.min(5, width / count)
    f.box(u, 0.13, 2.78, 0.22, 0.94, 0.22, brass, plaster)
    f.box(u, 1, 2.78, 1.99, 0.15, 1.31, marble, plaster)
    for (const s of [-1, 1]) {
      const a = u + s * 0.54
      f.box(a, 0.13, 1.56, 0.71, 0.48, 0.65, walnut)
      f.box(a, 0.59, 1.29, 0.74, 0.78, 0.14, colour, plaster)
      f.oval([a, 1.17, 2.78], [0.26, 0.038, 0.26], 0xfff7df, 5)
      f.box(a - s * 0.22, 1.16, 3.15, 0.12, 0.25, 0.12, 0xc7ecea, plaster)
    }
    f.box(u, 1.16, 2.87, 0.15, 0.35, 0.15, gilt, light)
    chandelier(f, u, 2.78, 3.56 + (i % 2) * 0.42)
  }
}

function roastery(f: Frame, x: number, width: number) {
  const bar = Math.min(7, width - 1)
  f.box(x, 0.12, 2.84, bar, 1.11, 1.19, oak)
  f.box(x, 1.22, 2.84, bar + 0.27, 0.15, 1.4, marble, plaster)
  f.panel(x, 1.08, 2.23, bar, 0.055, gilt, light)
  f.box(x - 1.21, 1.37, 2.8, 1.37, 0.74, 0.73, 0x274344, plaster)
  f.box(x - 1.21, 1.76, 2.44, 1.42, 0.19, 0.21, brass, plaster)
  for (const s of [-1, 1]) {
    f.box(x - 1.21 + s * 0.3, 1.38, 2.28, 0.19, 0.22, 0.21, marble, plaster)
    f.box(x, 2.09 + s * 0.39, 5.31, bar, 0.13, 0.59, oak)
    for (let i = 0; i < 8; i++) {
      const u = x + (i - 3.5) * 0.59
      f.box(u, 2.22 + s * 0.39, 5.23, 0.39, 0.52, 0.36, colours[(i + 1 + s) % 6], plaster)
      f.panel(u, 2.32 + s * 0.39, 5.04, 0.29, 0.14, marble)
    }
    chandelier(f, x + s * 1.85, 2.5, 3.27)
  }
  f.box(x + 1.46, 1.37, 2.84, 2.15, 0.09, 0.87, ink)
  f.panel(x + 1.46, 1.45, 2.38, 2.15, 0.67, 0xb6dedf, displayGlass)
  f.box(x + 1.46, 2.11, 2.84, 2.15, 0.06, 0.87, brass, plaster)
  for (let j = 0; j < 4; j++)
    f.oval([x + 0.72 + j * 0.49, 1.57, 2.85], [0.2, 0.16, 0.24], j % 2 ? 0xdb873b : 0xb35c32, 5)
}

function boutique(f: Frame, x: number, width: number, seed: number) {
  for (let i = -1; i <= 1; i++) {
    const u = x + i * Math.min(3.61, width / 3)
    f.box(u, 0.12, 2.7, 1.37, 0.5 + Math.abs(i) * 0.28, 1.13, marble, plaster)
    const v = 0.62 + Math.abs(i) * 0.28
    const fabric = colours[(seed + i + 1) % colours.length]
    f.box(u, v, 2.7, 0.13, 1.02, 0.13, brass, plaster)
    f.box(u, v + 0.87, 2.7, 0.68, 1.05, 0.34, fabric, plaster)
    for (const s of [-1, 1]) f.box(u + s * 0.41, v + 1.49, 2.7, 0.26, 0.39, 0.36, fabric, plaster)
    f.panel(u, v + 1.48, 2.52, 0.38, 0.095, marble)
    f.oval([u, v + 2.04, 2.7], [0.18, 0.24, 0.18], brass, 5)
    f.box(u, 6.42, 2.49, 1.32, 0.11, 0.58, 0xffecd1, light)
  }
}

// Front and rear rooms stop short of both returns. The stone corner piers
// close the gap without folding two interiors through one another.
export function displayRooms(f: Frame, b: BuildingBGC, span: number, side: number) {
  const gap = b === condominium && side === 0 ? grandLobby.half : 2.39
  const width = span / 2 - gap - shopDepth
  const seed = b.x + 3 * b.z + side
  for (const s of [-1, 1]) {
    const x = (gap + width / 2) * s
    const gt = side === 0 && s === -1 && (b === condominium || b.form === "prism" || b.form === "grid")
    const theme = gt ? "GT" : ["Brew", "Shop", "After", "Bakery", "Taste"][(seed + (s > 0 ? 2 : 0)) % 5]
    const wall =
      theme === "GT" ? 0x153047 : theme === "After" ? 0x602f34 : theme === "Shop" ? 0x2b4753 : 0x73533d
    const end = ((span - shopDepth) * s) / 2
    f.box(end, 0, shopDepth / 2, shopDepth, 6.7, shopDepth, marble, plaster)
    f.panel(end, 0.88, -0.023, shopDepth - 0.34, 5.57, oak, wood)
    for (let j = -3; j <= 3; j++) f.box(end + j * 0.69, 0.85, -0.063, 0.081, 5.62, 0.13, brass, plaster)
    f.panel(x, 0, shopDepth, width, 6.7, wall, wood)
    f.box(x, 0.01, shopDepth / 2, width, 0.12, shopDepth, 0xd8d4c8, plaster)
    f.panel(x, 0.13, -0.04, width, 6.51, 0x80b6bc, displayGlass)
    for (const k of [-1, 1]) {
      const u = x + (k * (width - 0.18)) / 2
      f.box(u, 0.12, shopDepth / 2, 0.18, 6.53, shopDepth, walnut)
      f.box(u, 0.13, -0.074, 0.23, 6.53, 0.21, brass, plaster)
    }
    const signWidth = Math.min(width * 0.64, 6.9)
    board(f, theme, x, 3.48, shopDepth - 0.05, signWidth, 1.86)
    f.box(x, 6.41, 4.89, width - 0.31, 0.1, 0.14, gilt, light)
    if (gt) {
      f.box(x, 0.13, 2.9, 6.32, 0.24, 4.41, ink, plaster)
      f.panel(x, 0.25, 0.68, 6.12, 0.057, 0x8af4ff, light)
      f.g.append(showroomGT(b.paint % 2 ? 0xde392c : 0xe3a42f), ...f.at(x, 0.37, 2.9), Math.PI * 0.62)
      for (const k of [-1, 0, 1]) f.box(x + k * 2.32, 6.26, 2.9, 0.23, 0.11, 4.55, 0xf1fffc, light)
    } else if (theme === "After" || theme === "Taste")
      supper(f, x, width, theme === "After" ? 0x90354b : 0x376558)
    else if (theme === "Brew" || theme === "Bakery") roastery(f, x, width)
    else boutique(f, x, width, seed)
    if (width > 10)
      for (const k of [-1, 1]) {
        const u = x + k * (width / 2 - 0.97)
        f.box(u, 0.13, 1.3, 1.02, 0.87, 1.02, marble, plaster)
        fan(f, [u, 1, 1.3], [0.82, 1.48, 0.94], 0x599862, 1, u)
      }
  }
}
