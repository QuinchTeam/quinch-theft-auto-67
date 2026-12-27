import { landmarks } from "../../../../../shared/baguio/grade.js"
import { skateRail } from "../../../../../shared/baguio/city.js"
import { Frame, concrete, fabric, light, metal, planks } from "../../../rendering/frame.js"
import { TAU, type XYZ } from "../../../rendering/geometry.js"
import {
  at,
  beam,
  bench,
  brass,
  column,
  cream,
  disc,
  iron,
  lamp,
  railing,
  ring,
  roof,
  roses,
  signboard,
  site,
} from "../../props/fixtures.js"
import type { Detail } from "../../../rendering/lod.js"
import { flag } from "./street.js"

const red = 0xc44c34,
  blue = 0x287298,
  green = 0x21714c,
  white = 0xfff4d8

function playground(f: Frame, detail: Detail) {
  const close = detail === 2
  // A pine climbing house with a slide facing west and steps facing north.
  f.box(10, -0.3, 8, 8, 3.38, 8, 0x9e5d37, planks)
  f.box(10, 2.79, 8, 8.3, 0.31, 8.3, brass)
  for (const x of [6.5, 13.5]) for (const z of [4.5, 11.5]) f.box(x, 3.1, z, 0.35, 3.79, 0.35, blue)
  roof(f, 10, 6.8, 8, 9.2, 9.2, 2.7, red)
  if (detail) {
    railing(f, 10, 3.1, 4.4, 7, 1.26, green)
    at(f.g, 13.54, 3.1, 8, Math.PI / 2, (b) => railing(b, 0, 0, 0, 7, 1.26, green))
    for (let i = 0; i < 10; i++) f.box(10, -0.31, 12.4 + 0.8 * i, 4, 3.41 - i * 0.31, 0.81, beam, planks)
    for (const x of [8.1, 11.9]) {
      f.beam([x, 4.15, 11.91], [x, 1.03, 20.5], 0.11, blue)
      for (let i = 0; i <= 4; i++) f.box(x, 2.86 - i * 0.74, 12 + i * 2, 0.14, 1.37, 0.14, blue)
    }
    for (const z of [6.65, 9.35]) {
      f.beam([6.1, 3.35, z], [-4.9, 0.27, z], 0.236, red)
      f.beam([6.1, 3.21, z], [-4.9, 0.14, z], 0.21, red)
    }
    f.face(
      [
        [6.12, 3.16, 6.65],
        [6.12, 3.16, 9.35],
        [-4.85, 0.11, 9.35],
        [-4.85, 0.11, 6.65],
      ],
      [-0.27, 1, 0],
      brass,
      metal,
    )
    for (let i = 0; i < 6; i++) {
      const x = 7.12 + i * 1.16
      f.oval([x, 1.42 + 0.73 * Math.sin(i * 4), 3.93], [0.31, 0.23, 0.25], roses[i])
    }
  }
  for (const x of [-20, -7]) for (const z of [-15.4, -10.6]) f.beam([x, -0.13, z], [x, 4.51, -13], 0.152, red)
  f.box(-13.5, 4.27, -13, 14, 0.42, 0.51, blue)
  for (const [i, x] of [-17.7, -13.5, -9.3].entries()) {
    f.box(x, 0.69, -13, 2, 0.17, 0.88, [brass, green, red][i])
    for (const s of [-1, 1]) f.beam([x + 0.91 * s, 0.73, -13], [x + s, 4.34, -13], 0.041, iron)
  }
  f.box(11, -0.1, -12, 0.97, 0.97, 1.82, green)
  f.beam([6.5, 0.43, -12], [15.5, 1.39, -12], 0.21, red)
  for (const s of [-1, 1]) {
    f.box(11 + s * 4.09, 0.96 + s * 0.43, -12, 1.2, 0.22, 1.7, brass)
    f.box(11 + s * 3.3, 1 + s * 0.37, -12, 0.17, 0.83, 0.17, blue)
    f.box(11 + s * 3.3, 1.74 + s * 0.37, -12, 0.17, 0.17, 1.35, blue)
  }
  column(f, -14, -0.1, 15, 0.57, 3.8, blue)
  disc(f, -14, 0.47, 15, 3.8, brass)
  column(f, -14, 0.47, 15, 1.9, 0.32, red)
  if (detail) {
    ring(f, -14, 1.44, 15, 3.5, 0.088, green)
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6
      const x = -14 + 3.5 * Math.cos(a),
        z = 15 + 3.5 * Math.sin(a)
      column(f, x, 0.47, z, 1, 0.076, blue)
      f.beam([x, 1.41, z], [-14, 1.41, 15], 0.075, red)
    }
    for (const x of [-18, -7, 4, 15]) bench(f, x, 0, -22, close ? red : beam, 4)
    for (let i = 0; i < 7; i++) f.oval([20, 0.68, 11 - i * 4], [1.1, 1, 1.13], roses[i % 6], 7)
  }
}

function grandstand(f: Frame, detail: Detail) {
  for (let i = 0; i < 7; i++) {
    const h = 0.35 * (i + 1),
      z = -5.8 + 1.8 * i
    f.box(0, -0.3, z, 82, h + 0.3, 1.8, 0xbca993, concrete)
    f.box(0, h - 0.12, z, 82, 0.12, 1.82, i % 2 ? green : 0x55a276)
    if (detail) for (let k = -4; k <= 4; k++) f.box(k * 9.6, h - 0.08, z, 2.5, 0.105, 1.83, cream, concrete)
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 10
    f.box(x, 0, 6.3, 0.68, 9, 0.68, white, concrete)
    if (detail) {
      f.beam([x, 6.14, 6.3], [x, 9.11, -6.6], 0.21, green)
      f.beam([x, 7.44, 0.27], [x, 9.38, 0.27], 0.12, green)
    }
  }
  f.box(0, 9, 0, 85, 1, 15.6, green, metal)
  f.box(0, 9.75, 0, 86, 0.41, 16.24, cream)
  signboard(f, "Melvin Jones", 0, 8.21, -8.11, 24.52, 3.3, green)
  if (!detail) return
  for (const end of [-1, 1]) {
    for (const x of [end * 15, end * 27, end * 38]) {
      f.box(x, 8.68, -6.4, 3.88, 0.37, 0.86, iron)
      f.box(x, 8.64, -6.56, 3.42, 0.28, 0.86, white, light)
    }
    flag(f, end * 43.54, 0, 4.23, 14)
    const x = 3 + 53 * end
    for (const z of [-50, -38]) {
      column(f, x, -0.13, z, 3.85, 0.135, white)
      f.beam([x + end * 2.81, 0.11, z], [x, 3.61, z], 0.081, white)
    }
    f.box(x, 3.49, -44, 0.23, 0.24, 12.3, white)
    if (detail === 2) {
      for (let i = -10; i <= 10; i++)
        f.beam([x + end * 2.81, 0.11, -44 + i * 0.59], [x, 3.61, -44 + i * 0.59], 0.019, white)
      for (let i = 0; i <= 7; i++) f.box(x + end * i * 0.35, 3.54 - 0.43 * i, -44, 0.047, 0.04, 12, white)
      for (const z of [-71, -17]) {
        column(f, x, 0, z, 2.21, 0.057, iron)
        f.face(
          [
            [x, 2.18, z],
            [x, 1.45, z],
            [x + 1.33, 2.09, z],
          ],
          [0, 0, -1],
          brass,
          fabric,
        )
      }
    }
  }
  f.oval([3, 0.32, -44], [0.334, 0.334, 0.334], cream, 9)
  for (let i = 0; i < 5; i++)
    f.oval(
      [3 + 0.292 * Math.cos(i * 1.26), 0.32, -44 + 0.292 * Math.sin(i * 1.26)],
      [0.102, 0.125, 0.103],
      iron,
      5,
    )
}

function skating(f: Frame, detail: Detail) {
  const rim = (i: number, y: number): XYZ => [skateRail[i].x, y, skateRail[i].z]
  if (!detail) return
  for (let i = 0; i < 48; i++) {
    if (i % 24 === 0 || i % 24 === 23) continue
    f.beam(rim(i, 0), rim(i, 1.21), 0.092, red)
    f.beam(rim(i, 1.13), rim(i + 1, 1.13), 0.107, white)
    f.beam(rim(i, 0.42), rim(i + 1, 0.42), 0.066, red)
  }
  for (const x of [-14, 14])
    for (const s of [-1, 1]) {
      at(f.g, x, 0, s * 19.5, s === 1 ? 0 : Math.PI, (b) => bench(b, 0, 0, 0, blue, 4.25))
      at(f.g, x * 1.59, 0, s * 15.77, 0, (b) => lamp(b, detail === 2, true))
    }
  for (const x of [-4.4, 4.4]) column(f, x, 0, -18.91, 5.6, 0.15, red)
  signboard(f, "Skating Rink", 0, 3.44, -19.1, 9.72, 2.26)
}

function track(f: Frame, detail: Detail) {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      f.box(s * 31, -0.1, -21.1 - 1.5 * i, 23, 0.45 + i * 0.35, 1.5, i % 2 ? cream : blue, concrete)
    }
    if (detail)
      for (const x of [20, 42]) {
        const u = x * s
        column(f, u, -0.23, -24.5, 11, 0.23, iron)
        f.box(u, 10.2, -24.56, 4.5, 1.8, 0.44, iron)
        for (let k = -2; k <= 2; k++)
          for (const y of [10.72, 11.49])
            f.oval([u + k * 0.85, y, -24.27], [0.36, 0.34, 0.16], cream, 5, light)
      }
  }
  if (!detail) return
  for (let i = -2; i <= 2; i++) {
    const x = i * 15
    for (const z of [4, 7.6]) {
      f.box(x, 0.02, z, 1.76, 0.09, 0.11, iron)
      f.box(x, 0, z, 0.116, 1.08, 0.13, red)
    }
    f.box(x, 0.98, 5.8, 0.15, 0.27, 3.69, white)
    for (const z of [4.51, 5.81, 7.11]) f.box(x, 0.98, z, 0.18, 0.28, 0.53, red)
  }
  for (const x of [6, 14]) f.box(x, -0.33, -23, 0.32, 5.76, 0.31, blue)
  signboard(f, "Athletic Bowl", 10, 3.58, -23.19, 11.15, 2.34)
}

export function recreationFeatures() {
  return [
    site(landmarks.playground, playground),
    site(landmarks.grandstand, grandstand, 90),
    { ...site(landmarks.rink, skating), minDetail: 1 as const },
    site(landmarks.bowl, track),
  ]
}
