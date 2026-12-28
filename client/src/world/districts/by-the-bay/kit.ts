import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import type { Detail } from "../../../rendering/lod.js"
import { Frame, light, plaster } from "../../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import { text } from "../../props/pixel-letters.js"

export type Part = { name: string; g: Geometry; animate?: (mesh: Mesh, time: number) => void }
export type Show = { x: number; z: number; radius: number; draw: (d: Detail) => Part[] }

export const navy = 0x153453,
  ocean = 0x136b97,
  turquoise = 0x1bb8b8,
  sky = 0x91e2e6
export const ivory = 0xfff2d9,
  white = 0xf8fcff,
  gold = 0xffb52f,
  coral = 0xe94940,
  pink = 0xea5685
export const steel = 0xa6bdc6,
  shadow = 0x243847,
  oak = 0x98603d,
  rope = 0xe7b873
export const candy = [coral, gold, turquoise, pink, ocean, 0x8c5acf]

export function bar(f: Frame, a: XYZ, b: XYZ, r: number, tint: number, n = 5, finish = plaster) {
  f.g.tube(f.at(...a), f.at(...b), r, r, tint, n, finish, finish)
}

export function bulb(f: Frame, point: XYZ, r: number, tint: number) {
  const [x, y, z] = point
  // Six vertices make a little cut-glass lamp. Keep the emissive facet
  // normal independent of the shadows on its mounting bracket.
  const base = f.g.positions.length / 3
  f.point(x, y + r, z, tint, 0, 1, 0, light)
  f.point(x, y - r, z, tint, 0, -1, 0, light)
  for (let i = 0; i < 4; i++) {
    const dx = Math.cos((i * TAU) / 4),
      dz = Math.sin((i * TAU) / 4)
    f.point(x + r * dx, y, z + r * dz, tint, dx, 0, dz, light)
    const a = base + 2 + i,
      b = base + 2 + ((i + 1) % 4)
    f.g.indices.push(base, a, b, base + 1, b, a)
  }
}

export function plaque(
  f: Frame,
  title: string,
  y: number,
  z: number,
  width: number,
  tint = navy,
  ink = ivory,
) {
  const unit = width / (title.length * 4 + 3)
  f.box(0, y - unit, z, width, 7 * unit, 0.14, tint, plaster)
  f.box(0, y - unit, z - 0.006, width, 0.37 * unit, 0.16, gold, light)
  // Give luminous lettering relief. At boardwalk distances two planes a
  // centimetre apart fight for depth when viewed from the boulevard.
  text(f, title, 0, y, z - Math.max(0.18, 0.028 * width), unit, ink)
}
