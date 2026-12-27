import type { Lot } from "../../../../../shared/metro/blocks.js"
import { lobby } from "../../../../../shared/metro/interiors.js"
import { Frame, light } from "../../../rendering/frame.js"
import type { Geometry } from "../../../rendering/geometry.js"
import { alloy, dark, porcelain } from "./cladding.js"
import { finish } from "./material.js"
import { pictures } from "./murals.js"
import { label } from "./signs.js"
import { sill } from "./windows.js"

const brass = 0xd59a5a
const paint = [0x798884, 0x727f86, 0xa4b6a8, 0xb4a28c]

// These use both banks of the same atlas as signs. Paint receives the
// surface light, grit and worn edges rather than an electrical glow.
function decal(f: Frame, title: string, x: number, y: number, z: number, w: number, h: number) {
  const from = f.g.colors.length
  label(f, title, x, y, z, w, h)
  for (let i = from + 3; i < f.g.colors.length; i += 4) f.g.colors[i] = f.g.colors[i] === 17 ? 52 : 51
}

function meterBank(f: Frame, x: number, water: boolean) {
  const hue = water ? 0x457593 : 0x989180
  f.box(x, 0.763, -0.119, 1.013, 1.384, 0.236, hue, finish.frame)
  for (const s of [-1, 1]) {
    const u = x + s * 0.248
    f.box(u, 0.043, -0.145, 0.061, 0.763, 0.074, hue, finish.pipe)
    f.panel(u, 1.32, -0.251, 0.416, 0.685, 0x454e58, finish.vent)
    f.box(u, 1.683, -0.284, 0.246, 0.195, 0.071, porcelain, finish.frame)
    f.panel(u, 1.749, -0.334, 0.162, 0.064, dark, finish.window)
    f.box(u, 2.163, -0.149, water ? 0.098 : 0.063, 1.407, 0.082, hue, finish.pipe)
  }
  f.box(x, 2.13, -0.139, 1.051, 0.077, 0.268, alloy, finish.frame)
  decal(f, water ? "TUBIG" : "MATAAS NA BOLTAHE", x, 0.884, -0.258, 0.847, 0.314)
}

function doorBay(f: Frame, x: number, span: number, hue: number, close: boolean) {
  if (!close) {
    f.panel(x, 0.044, -0.037, span, 2.653, hue, finish.boards)
    f.panel(x, 2.23, -0.064, span, 0.322, dark, finish.louvers)
    return
  }
  for (const s of [-1, 1]) {
    f.box(x + s * span * 0.5, 0.07, -0.077, 0.11, 2.573, 0.167, dark, finish.frame)
    f.box(x + s * 0.088, 0.866, -0.116, 0.043, 0.347, 0.086, brass, finish.frame)
  }
  f.panel(x, 0.043, -0.063, 0.039, 2.62, dark, finish.frame)
  sill(f, x, 2.686, span + 0.39, 0.156, 0.397, porcelain, finish.cement)
  f.box(x, 2.519, -0.156, 0.342, 0.067, 0.18, 0xffd197, light)
  decal(f, "BAWAL MAGKALAT", x, 1.658, -0.082, Math.min(1.175, span * 0.74), 0.384)
}

function ventBay(f: Frame, x: number, w: number, hue: number, close: boolean) {
  const n = Math.max(1, Math.floor(w / 2.84))
  const span = w / n
  if (!close) {
    f.panel(x, 1.873, -0.048, w, 1.06, hue, finish.louvers)
    return
  }
  sill(f, x, 2.925, w + 0.207, 0.101, 0.324, alloy)
  sill(f, x, 1.772, w + 0.164, 0.116, 0.206, hue)
  for (let i = 0; i <= n; i++)
    f.box(x + span * (i - n * 0.5), 1.881, -0.097, 0.084, 1.019, 0.144, alloy, finish.frame)
  for (let i = 1; i < 5; i++) {
    const y = 1.852 + i * 0.204
    f.face(
      [
        [x - w * 0.5, y, -0.078],
        [x + w * 0.5, y, -0.078],
        [x + w * 0.5, y - 0.104, -0.19],
        [x - w * 0.5, y - 0.104, -0.19],
      ],
      [0, 0.735, -0.678],
      hue,
      finish.frame,
    )
  }
}

// Service bays respect the through-shop exit and leave the residential
// front free. Keep the silhouette in the tile, stream only the hardware.
export function serviceWalls(g: Geometry, b: Lot, mode: 1 | 2 | "near") {
  const close = mode === "near"
  for (const side of [1, 2, 3]) {
    if (side === 2 && b.through) continue
    const f = new Frame(g, side, (side === 2 ? b.depth : b.width) / 2)
    const w = side === 2 ? b.width : b.depth
    if (mode === 2) {
      f.panel(0, 0.037, -0.027, w, 0.421, 0x696c6a, finish.stone)
      f.panel(0, 3.516, -0.039, w, 0.169, alloy, finish.frame)
    }
    if (close) sill(f, 0, 3.749, w, 0.091, 0.146, dark)
    let ledge = -w / 2
    const count = Math.max(1, Math.round(w / 8.2))
    const span = w / count
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5 - count / 2) * span
      const choice = (Math.floor(b.seed / 157) + i * 3 + side * 7) % 11
      const hue = paint[(choice + b.paint) % 4]
      const width = Math.min(7.58, span * 0.769)
      if (choice < 3 && b.use !== "factory") {
        if (!close) {
          const height = Math.min(2.846, width * 0.426)
          decal(f, pictures[choice], x, 1.898 - height / 2, -0.056, width, height)
        }
      } else if (choice === 3 || choice === 4 || choice === 5) {
        const opening = Math.min(width * 0.54, 2.829)
        doorBay(f, x, opening, hue, close)
        if (close) {
          const edge = x - opening / 2 - 0.05
          sill(f, (ledge + edge) / 2, 0.443, edge - ledge, 0.079, 0.116, alloy)
          ledge = x + opening / 2 + 0.05
        }
      } else if (choice > 8) {
        const side = choice === 10 ? 1 : -1
        const u = x + side * span * 0.246
        if (close) meterBank(f, u, choice === 10)
        else f.panel(u, 0.752, -0.031, 1, 1.411, hue, finish.vent)
        ventBay(f, x - side * span * 0.119, span * 0.347, hue, close)
      } else ventBay(f, x, width * 0.781, hue, close)
      if (i && mode === 2) f.box(x - span / 2, 0, -0.073, 0.178, lobby, 0.155, hue, finish.cement)
    }
    if (close) sill(f, (ledge + w / 2) / 2, 0.443, w / 2 - ledge, 0.079, 0.116, alloy)
  }
}
