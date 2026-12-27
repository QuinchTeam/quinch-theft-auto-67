import type { Property } from "../../../../shared/baguio/city.js"
import { Frame, glass, planks, woven } from "../../rendering/frame.js"
import { beam, bouquet, brass, cream, iron, ring, roses } from "./fixtures.js"
import { leaf } from "../vegetation/foliage.js"

export const pigments = [0x8f3d39, 0x28786d, 0xe29e3e, 0x495782, 0xe7ca89, 0xba6485, 0x6d904c]
export function crate(f: Frame, x: number, y: number, z: number, w: number, tint: number, kind = 0) {
  f.box(x, y, z, w, 0.36, 1.01, 0x925431, planks)
  for (const side of [-1, 1]) f.box(x, y + 0.31, z + side * 0.45, w + 0.07, 0.18, 0.12, 0xbd844c)
  const n = Math.floor(w / 0.36)
  for (let i = 0; i < n; i++)
    for (let j = -1; j <= 1; j++) {
      const u = x + (i - (n - 1) / 2) * 0.36,
        v = z + j * 0.276,
        h = y + 0.51 + 0.064 * Math.sin(i * 3 - j)
      if (kind === 1) {
        f.g.tube(f.at(u, h - 0.24, v - 0.21), f.at(u, h + 0.25, v + 0.14), 0.05, 0.14, tint, 6)
        for (const s of [-1, 1])
          leaf(f, [u, h + 0.24, v + 0.14], 1.6 + s, 0.136, 0.072, 0.24, s > 0 ? 0x508345 : 0x74a84f, 1)
      } else {
        f.oval([u, h, v], [0.19, kind === 2 ? 0.28 : 0.17, 0.184], tint, 6)
        if (kind === 3) f.oval([u + 0.04, h + 0.16, v], [0.105, 0.051, 0.064], 0xffde9c, 4)
        else leaf(f, [u, h + (kind === 2 ? 0.24 : 0.16), v], i * 2.4 + j, 0.139, 0.064, 0.068, 0x68953f, 1)
      }
    }
}
export function mug(f: Frame, x: number, y: number, z: number, tint: number) {
  f.oval([x, y + 0.03, z], [0.28, 0.056, 0.28], cream)
  f.g.tube(f.at(x, y + 0.07, z), f.at(x, y + 0.35, z), 0.12, 0.185, tint, 9)
  f.oval([x, y + 0.345, z], [0.168, 0.019, 0.168], 0x4e2a19, 8)
  ring(f, x + 0.18, y + 0.23, z, 0.095, 0.023, tint, true, 8)
}
export function camera(f: Frame, x: number, y: number, z: number) {
  for (const side of [-1, 1]) f.beam([x, y + 1.2, z], [x + side * 0.56, y, z - 0.43], 0.05, iron)
  f.beam([x, y + 1.2, z], [x, y, z + 0.55], 0.05, iron)
  f.box(x, y + 1.16, z, 0.94, 0.55, 0.6, 0x3a3029)
  f.box(x + 0.19, y + 1.71, z, 0.28, 0.16, 0.3, brass)
  f.g.tube(f.at(x, y + 1.43, z - 0.22), f.at(x, y + 1.43, z - 0.66), 0.24, 0.3, iron, 12)
  f.oval([x, y + 1.43, z - 0.65], [0.24, 0.22, 0.035], 0x497786, 10, glass)
}
export function guitar(f: Frame, x: number, y: number, z: number, tint: number) {
  f.oval([x, y + 0.42, z], [0.43, 0.46, 0.15], tint, 9)
  f.oval([x, y + 0.94, z], [0.32, 0.39, 0.145], tint, 8)
  f.box(x, y + 1, z, 0.155, 1.11, 0.12, beam)
  f.oval([x, y + 0.76, z - 0.165], [0.14, 0.14, 0.03], iron, 9)
  f.box(x, y + 0.39, z - 0.17, 0.37, 0.07, 0.05, beam)
  f.box(x, y + 2.01, z, 0.22, 0.33, 0.14, tint)
  for (let k = -1; k <= 1; k++)
    f.beam([x + 0.045 * k, y + 0.41, z - 0.195], [x + 0.045 * k, y + 2.15, z - 0.11], 0.009, cream)
}
export function pottery(f: Frame, x: number, y: number, z: number, r: number, tint: number) {
  const [u, v, w] = f.at(x, y, z)
  f.g.loft(
    [
      [v, r * 0.65, r * 0.65, u, w],
      [v + 0.36 * r, r, r, u, w],
      [v + 1.33 * r, 0.92 * r, 0.92 * r, u, w],
      [v + 1.73 * r, r * 0.43, r * 0.43, u, w],
      [v + 2 * r, r * 0.58, r * 0.58, u, w],
    ],
    tint,
    9,
  )
  f.oval([x, y + 1.95 * r, z], [0.54 * r, 0.02, 0.54 * r], 0x493633, 7)
}
export function painting(f: Frame, x: number, y: number, z: number, w: number, h: number, i: number) {
  f.panel(x, y, z, w, h, 0x573c2c)
  f.panel(x, y + 0.085, z - 0.04, w - 0.17, h - 0.17, cream)
  const l = x - 0.43 * w,
    r = x + 0.43 * w,
    u = z - 0.082
  f.panel(x, y + h * 0.09, u, w * 0.86, h * 0.82, [0xf7ae84, 0x8bcac3, 0xffcc77, 0x5794ba][i % 4])
  f.oval([x + w * 0.18, y + h * 0.7, u - 0.03], [0.127 * h, 0.127 * h, 0.015], 0xffedac, 10)
  for (let j = 0; j < 3; j++) {
    const v = u - 0.065 - j * 0.025
    f.face(
      [
        [l, y + h * 0.1, v],
        [r, y + h * 0.1, v],
        [x + w * (j * 0.287 - 0.29), y + h * (0.79 - j * 0.14), v],
      ],
      [0, 0, -1],
      [0x6d6580, 0x367175, 0x154f46][j],
    )
  }
}
export function album(f: Frame, x: number, y: number, z: number, i: number) {
  f.box(x, y, z, 0.9, 0.9, 0.14, pigments[i % 7])
  f.oval([x, y + 0.45, z - 0.086], [0.37, 0.37, 0.024], 0x241e27, 12)
  f.oval([x, y + 0.45, z - 0.117], [0.14, 0.14, 0.02], cream)
}
export function stock(f: Frame, b: Property, x: number, y: number, z: number, i: number) {
  const tint = pigments[i % 7]
  switch (b.trade) {
    case "coffee":
    case "tea":
    case "diner":
    case "noodles":
      mug(f, x, y, z, cream)
      pottery(f, x + 0.52, y, z, 0.22, b.trim)
      break
    case "flower":
      bouquet(f, x, y, z, roses[i % roses.length])
      break
    case "produce":
    case "grocery":
    case "farm":
      crate(f, x, y, z, 1.55, [0x6e9e48, 0xef8834, 0xe03c43, 0xc6d33a][i % 4], i % 3)
      break
    case "photo":
      camera(f, x, y, z)
      break
    case "music":
      if (i % 2) guitar(f, x, y, z, 0xb9632f)
      else album(f, x, y, z, i)
      break
    case "radio":
      album(f, x, y, z, i)
      break
    case "bakery":
      f.box(x, y, z, 1.53, 0.09, 0.73, brass)
      for (const u of [-0.48, 0, 0.48])
        f.oval([x + u, y + 0.25, z], [0.25, 0.18, 0.36], i % 2 ? 0xd28541 : 0xd69db2, 7)
      break
    case "books":
    case "library":
    case "post":
      for (let j = 0; j < 8; j++) {
        const u = x + (j - 3.5) * 0.18,
          h = 0.55 + ((j * 7 + i) % 5) * 0.083
        f.box(u, y, z, 0.171, h, 0.52, pigments[(j + i) % 7])
        f.panel(u, y + h * 0.64, z - 0.268, 0.13, 0.046, cream)
      }
      break
    case "wool":
    case "tailor":
    case "craft":
      for (let j = 0; j < 5; j++)
        f.box(x, y + 0.13 * j, z, 1.32 - 0.05 * j, 0.13, 0.72, pigments[(i + j) % 7], woven)
      break
    case "artist":
    case "gallery":
    case "studio":
      if (b.trade === "studio" || i % 2 === 0) pottery(f, x, y, z, 0.56, tint)
      else painting(f, x, y, z, 1.65, 1.3, i)
      break
    case "pharmacy":
    case "hardware":
    case "jewels":
      for (let j = -1; j <= 1; j++) {
        f.box(x + 0.39 * j, y, z, 0.32, 0.66, 0.37, j ? cream : tint)
        f.panel(x + 0.39 * j, y + 0.22, z - 0.197, 0.3, 0.17, b.trim)
      }
      break
    default:
      pottery(f, x, y, z, 0.4, tint)
  }
}
