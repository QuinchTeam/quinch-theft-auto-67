import {
  Frame,
  concrete,
  fabric,
  glass,
  jalousie,
  light,
  masonry,
  metal,
  planks,
  plaster,
} from "../../../rendering/frame.js"
import { flowerBox, hoop } from "../../props/crafts.js"
import { gold, scarlet } from "../../palettes/pantalan.js"
import { type Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import { charcoal, ivory, timber } from "../../props/household.js"
import { bench } from "./parks.js"
import { sign } from "../../props/signs/panel.js"

function flagpole(f: Frame, x: number, z: number) {
  f.box(x, 0, z, 0.818, 0.39, 0.818, ivory, concrete)
  f.beam([x, 0, z], [x, 7.88, z], 0.054, 0x737c7e)
  f.oval([x, 7.947, z], [0.098, 0.112, 0.098], gold)
  const point = (u: number, v: number): XYZ => [x + u, 7.56 - v - 0.08 * u, z + Math.sin(u * 4) * 0.115]
  const middle = point(0.99, 0.656)
  for (const s of [0, 1]) {
    const y = s * 1.312
    const edge = s === 0 ? 0x154d95 : 0xc42131
    f.face([point(0, y), point(2.61, y), point(2.61, 0.656), middle], [0, 0, -1], edge, fabric)
  }
  f.face([point(0, 0), point(0, 1.312), middle], [0, 0, -1], ivory, fabric)
  for (const [u, v, r] of [
    [0.35, 0.656, 0.139],
    [0.1, 0.185, 0.042],
    [0.1, 1.12, 0.042],
    [0.747, 0.656, 0.047],
  ]) {
    const [px, py, pz] = point(u, v)
    f.oval([px, py, pz], [r, r, 0.126], gold, 7, fabric)
  }
}

export function paaralan(g: Geometry) {
  const f = new Frame(g)
  const blue = 0x195b96,
    green = 0x175448,
    cream = 0xe8d3ad
  f.box(0, -0.19, 0, 31.8, 0.274, 22.6, 0xb6ada1, concrete)
  f.box(0, -0.15, 5, 30, 5.098, 9, cream, concrete)
  f.box(0, 0, 5, 30.11, 1.184, 9.08, blue, concrete)
  f.box(0, 4.87, 5, 30.97, 0.178, 9.73, 0x315e80, metal)
  f.box(0, 4.24, -1.3, 31, 0.26, 3.7, blue, metal)
  f.box(0, 4.127, -3.128, 31.18, 0.18, 0.14, ivory)
  for (let i = -3; i <= 3; i++) {
    const x = i * 4.95
    f.box(x, 0, -2.891, 0.217, 4.28, 0.239, cream, concrete)
    f.box(x, 0, -2.891, 0.341, 1.142, 0.347, blue, concrete)
    f.box(x, 3.92, -2.891, 0.619, 0.28, 0.4, ivory)
  }
  for (const x of [-10, 0, 10]) {
    f.box(x - 3.38, 0.062, 0.356, 1.927, 3.068, 0.168, green, planks)
    f.panel(x - 3.38, 1.616, 0.265, 1.308, 1.164, 0x406275, glass)
    f.panel(x - 2.819, 1.183, 0.228, 0.084, 0.231, gold)
    f.box(x + 1.12, 1.149, 0.251, 6.188, 2.176, 0.327, 0x35585f, jalousie)
    f.box(x + 1.12, 1.091, 0.089, 6.285, 0.165, 0.427, ivory, concrete)
    for (let j = -2; j <= 2; j++) f.box(x + 1.12 + j * 1.156, 1.193, 0.068, 0.107, 2.16, 0.115, blue)
    for (let j = 0; j < 5; j++)
      f.panel(x - 3.973 + j * 0.288, 3.417, 0.221, 0.213, 0.361, j % 2 ? scarlet : gold)
    flowerBox(f, x + 1, 0.057, -0.35, 5.381, x ? gold : scarlet)
  }
  f.box(0, 3.73, -3.21, 8.56, 1.77, 0.163, ivory)
  sign(f, 51, 0, 3.804, -3.349, 8.339, 1.611)
  flagpole(f, 8.49, -6.25)
  // A half-finished game of piko and the drums waiting for band practice.
  for (let i = 0; i < 8; i++) {
    const double = i === 2 || i === 5
    for (const side of double ? [-1, 1] : [0]) {
      const x = -5.8 + side * 0.421,
        z = -10.379 + i * 0.826
      const chalk = i === 7 ? 0xe0ac4e : ivory
      for (const s of [-1, 1]) {
        f.box(x + s * 0.403, 0.09, z, 0.036, 0.012, 0.841, chalk, plaster)
        f.box(x, 0.09, z + s * 0.407, 0.839, 0.012, 0.036, chalk, plaster)
      }
      if (i === 4) f.oval([x - 0.18, 0.131, z + 0.113], [0.12, 0.045, 0.088], 0xbc6947)
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = 9.23 + i * 1.23,
      z = -2.26
    g.tube([x, 0.15, z], [x, 0.988, z], 0.48, 0.48, i % 2 ? blue : scarlet, 12, plaster)
    g.loft(
      [
        [0.937, 0.498, 0.498, x, z],
        [1.015, 0.5, 0.5, x, z],
        [1.015, 0, 0, x, z],
      ],
      ivory,
      12,
    )
    for (let j = 0; j < 12; j++) {
      const p = (j: number): XYZ => [
        x + 0.493 * Math.sin((TAU * j) / 12),
        j % 2 ? 0.18 : 0.978,
        z + 0.493 * Math.cos((TAU * j) / 12),
      ]
      f.beam(p(j), p(j + 1), 0.019, gold)
    }
    for (const s of [-1, 1])
      f.beam([x + s * 0.26, 1.034, z + 0.174], [x - s * 0.267, 1.042, z - 0.25], 0.029, timber)
  }
  bench(f, -12.16, -6.4, blue)
  bench(f, 12.76, -8.04, blue)
}

export function rotonda(g: Geometry) {
  const f = new Frame(g)
  const teal = 0x1b5662,
    red = 0xaf3435,
    cream = 0xf5dbab
  g.loft(
    [
      [-0.31, 15.91, 15.91],
      [0.092, 15.91, 15.91],
      [0.092, 0, 0],
    ],
    0xcbb89d,
    32,
    masonry,
  )
  for (const x of [-10.46, -4.38]) {
    f.box(x, 0, 0, 0.39, 4.083, 0.387, teal, concrete)
    f.box(x, 0, 0, 0.612, 0.726, 0.603, cream, masonry)
    for (const s of [-1, 1]) f.beam([x, 3.058, 0], [x, 3.935, s * 1.61], 0.096, red)
  }
  f.box(-7.426, 3.86, 0, 8.871, 0.241, 4.41, cream, concrete)
  f.box(-7.426, 4.077, 0, 8.984, 0.194, 4.51, red, concrete)
  for (const s of [-1, 1]) {
    const face = new Frame(g, s === 1 ? 0 : 2)
    bench(face, -7.42 * s, -0.98, teal)
    face.box(-7.42 * s, 3.413, -2.21, 4.41, 1.225, 0.207, teal)
    sign(face, 62, -7.42 * s, 3.466, -2.327, 4.286, 1.096)
    flowerBox(f, 8.2, 0, 3.344 * s, 5.92, s > 0 ? scarlet : gold)
  }
  f.box(8, 0, 0, 3.08, 11.821, 3.08, cream, concrete)
  for (const y of [0, 0.781, 1.14, 7.428, 7.8, 10.95, 11.37, 11.807])
    f.box(8, y, 0, 3.61, 0.282, 3.61, y === 0 ? teal : red, plaster)
  for (let i = 0; i < 4; i++) {
    const side = new Frame(g, i)
    const x = 8 * Math.cos((i * TAU) / 4),
      z = -8 * Math.sin((i * TAU) / 4) - 1.584
    for (const s of [-1, 0, 1]) side.box(x + s * 0.413, 1.25, z, 0.28, 6.32, 0.181, teal)
    side.oval([x, 9.477, z], [1.266, 1.27, 0.092], 0xffe492, 16, light)
    hoop(side, x, 9.477, z - 0.037, 1.268, 0.118, teal, 24)
    for (let j = 0; j < 12; j++) {
      const p = (r: number): XYZ => [
        x + Math.sin((j * TAU) / 12) * r,
        9.477 + Math.cos((j * TAU) / 12) * r,
        z - 0.111,
      ]
      side.beam(p(j % 3 ? 0.967 : 0.834), p(1.133), 0.043, charcoal)
    }
    side.beam([x, 9.477, z - 0.166], [x + 0.908, 9.477, z - 0.166], 0.052, charcoal)
    side.beam([x, 9.477, z - 0.166], [x - 0.375, 10.007, z - 0.166], 0.061, charcoal)
    side.oval([x, 9.477, z - 0.201], [0.128, 0.131, 0.054], red)
  }
  for (let j = -2; j <= 2; j++) f.box(8 + j * 0.246, 12.08, 0, 0.145, 1.78 - 0.422 * Math.abs(j), 0.24, teal)
}
