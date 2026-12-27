import { pews, stairTreads } from "../../../../../shared/baguio/city.js"
import { churchBase, flightLength, landmarks, steps } from "../../../../../shared/baguio/grade.js"
import { Frame, concrete, light, masonry, metal, plaster, planks, woven } from "../../../rendering/frame.js"
import { TAU, type XYZ } from "../../../rendering/geometry.js"
import {
  arch,
  at,
  beam,
  bouquet,
  brass,
  clockFace,
  column,
  cream,
  iron,
  lamp,
  planter,
  ring,
  roof,
  signboard,
  site,
} from "../../props/fixtures.js"
import type { Detail } from "../../../rendering/lod.js"
import type { Feature } from "../../sites.js"

const blush = 0xf4a897,
  stucco = 0xffedcf,
  red = 0x99423e,
  russet = 0x963c30,
  eaves = 0x456055
const tesserae = [0xb33242, 0x448fab, 0xffbb55, 0x765892, 0x299582, 0xe56d47]

function cross(f: Frame, x: number, y: number, z: number, h: number, color = brass) {
  f.box(x, y, z, 0.083 * h, h, 0.081 * h, color, metal)
  f.box(x, y + 0.61 * h, z, 0.66 * h, 0.093 * h, 0.08 * h, color, metal)
}
function rosette(f: Frame, x: number, y: number, z: number, r: number, close: boolean) {
  f.oval([x, y, z], [r, r, 0.17], 0x234365, 24)
  ring(f, x, y, z - 0.22, r, 0.08 * r, stucco, true, 24)
  if (!close) return
  ring(f, x, y, z - 0.25, 0.78 * r, 0.037 * r, brass, true)
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    const p = (d: number, t = 0): XYZ => [x + r * d * Math.cos(a + t), y + r * d * Math.sin(a + t), z - 0.28]
    f.face([p(0.14), p(0.52, -0.19), p(0.9), p(0.52, 0.19)], [0, 0, -1], tesserae[i % 6], light)
    f.oval(p(0.68, 0.26), [0.078 * r, 0.078 * r, 0.11], cream, 6, light)
    f.beam(p(0.09, 0.26), p(0.98, 0.26), 0.021 * r, brass)
  }
  f.oval([x, y, z - 0.34], [r * 0.21, r * 0.21, 0.13], brass, 10, light)
}

function lancet(f: Frame, x: number, y: number, z: number, w: number, h: number, i: number, close: boolean) {
  const r = w / 2
  f.panel(x, y, z, w, h - r, 0x25384e)
  f.oval([x, y + h - r, z], [r, r, 0.09], 0x304965, 10)
  for (const s of [-1, 1]) f.box(x + s * r, y, z, 0.16, h - r, 0.31, stucco, plaster)
  f.box(x, y - 0.22, z, w + 0.68, 0.3, 0.53, stucco, concrete)
  if (!close) return
  arch(f, x, y + h - r, z - 0.09, r, r, stucco, 0.114)
  for (const s of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const u = x + s * w * 0.216,
        v = y + 0.14 + (h - r) * 0.239 * j,
        rise = (h - r) * 0.235
      f.panel(u, v, z - 0.119, 0.362 * w, rise * 0.91, tesserae[(i + j + s + 7) % 6], light)
      f.face(
        [
          [u - r * 0.34, v + rise * 0.43, z - 0.161],
          [u, v + rise * 0.89, z - 0.161],
          [u + r * 0.34, v + rise * 0.43, z - 0.161],
          [u, v, z - 0.161],
        ],
        [0, 0, -1],
        tesserae[(i + j + 4) % 6],
        light,
      )
    }
  f.oval([x, y + h - r * 0.71, z - 0.16], [r * 0.48, r * 0.48, 0.087], brass, 8, light)
}

function belfry(f: Frame, s: number, detail: Detail) {
  const close = detail === 2
  f.box(0, -0.86, 0, 11, 23.8, 13, blush, plaster)
  f.box(0, 22.85, 0, 9.7, 11, 11.3, blush, plaster)
  for (const [y, w, h, d] of [
    [0, 11.46, 1.56, 13.39],
    [10, 11.43, 0.66, 13.42],
    [21.94, 11.93, 0.86, 13.79],
    [32.1, 10.36, 0.72, 11.94],
    [33.09, 11.27, 0.97, 12.85],
  ]) {
    f.box(0, y, 0, w, h, d, stucco, concrete)
    if (detail) f.box(0, y + h, 0, w - 0.14, 0.18, d - 0.14, red, plaster)
  }
  // Octagonal cap with a flared skirt, lantern and gilt finial.
  f.g.loft(
    [
      [34, 6.6, 7.5],
      [35.8, 4.59, 5.5],
      [43.8, 0.64, 0.88],
      [46, 0.15, 0.15],
    ],
    eaves,
    8,
    metal,
  )
  f.oval([0, 45.16, 0], [0.63, 0.78, 0.63], brass)
  cross(f, 0, 45.47, 0, 3.89)
  if (!detail) return
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8,
      x = Math.sin(a),
      z = Math.cos(a)
    f.beam([4.64 * x, 35.74, 5.55 * z], [0.72 * x, 43.78, 0.96 * z], 0.116, brass)
  }
  for (const x of [-4.48, 4.48])
    for (const z of [-5.3, 5.3]) {
      f.box(x, 22.71, z, 0.91, 10.42, 0.81, stucco, plaster)
      f.g.tube([x, 33.86, z], [x, 37.32, z], 0.92, 0.031, red, 6)
      f.oval([x, 37.19, z], [0.245, 0.3, 0.245], brass)
    }
  for (const side of [-1, 0, 1, 2]) {
    const b = new Frame(f.g, side, side % 2 ? 5.5 : 6.5)
    for (const x of [-4.46, 4.46]) {
      b.box(x, 0.6, 0, 0.91, 21.5, 0.73, stucco, plaster)
      b.box(x, 1.33, -0.1, 1.25, 1.64, 0.83, blush, masonry)
      b.box(x, 20.44, 0, 1.6, 1.62, 0.99, stucco, concrete)
    }
    if (side === 0) {
      lancet(b, 0, 2.52, -0.075, 4.18, 6.32, s + 2, close)
      if (s < 0) clockFace(b, 0, 16.25, -0.15, 3.39)
      else rosette(b, 0, 16.25, -0.15, 3.34, close)
    } else if (side === s) for (const x of [-2, 2]) lancet(b, x, 4, 0.01, 2.47, 13, 3 + s, close)
    const d = side % 2 ? 0.56 : 0.76
    for (const x of [-1.82, 1.82]) {
      b.panel(x, 24, d, 2.59, 5.33, 0x38262c)
      b.oval([x, 29.21, d], [1.31, 1.52, 0.17], 0x38262c, 9)
      if (close) {
        arch(b, x, 29.21, d - 0.16, 1.31, 1.56, stucco, 0.146)
        b.beam([x, 29.58, d - 0.13], [x, 28.59, d - 0.13], 0.081, brass)
        b.g.tube(b.at(x, 27.58, d - 0.32), b.at(x, 28.91, d - 0.32), 0.89, 0.48, brass, 10)
        b.oval([x, 27.45, d - 0.31], [0.224, 0.25, 0.237], brass)
      }
      for (let j = 0; j < 4; j++) b.box(x, 24.15 + 0.69 * j, d - 0.14, 2.61, 0.261, 0.43, beam)
    }
  }
}

function portal(f: Frame, close: boolean) {
  const z = -21.65
  for (const s of [-1, 1]) {
    f.box(s * 10, -0.4, -21, 12, 24.4, 1.2, blush, plaster)
    f.box(s * 7.6, 0.08, z, 7.5, 1.41, 0.46, stucco, masonry)
    for (const x of [4.3, 5.78, 10.41]) {
      column(f, x * s, 0, z, 12.3, 0.534, stucco)
      f.box(s * x, 0.14, z, 1.22, 1.31, 1.24, stucco, concrete)
      f.box(s * x, 11.9, z, 1.42, 0.78, 1.27, stucco)
    }
    lancet(f, s * 8, 3.6, z - 0.08, 2.69, 6.63, s + 1, close)
    lancet(f, s * 8, 14.5, z - 0.08, 2.34, 7.13, s + 2, close)
    f.beam([0, 30, -21.94], [s * 15.6, 24.1, -21.94], 0.43, stucco)
    f.beam([0, 29, -21.96], [s * 12.86, 24.1, -21.96], 0.18, red)
    f.box(s * 3.99, 0.03, -19.52, 0.21, 7.6, 3.72, beam, planks)
    if (close) {
      for (const h of [1.25, 4, 6.55]) f.box(s * 3.86, h, -19.46, 0.13, 0.17, 3.47, brass)
      planter(f, 8 * s, 0, -22.24, 5.43, red, true)
    }
  }
  f.box(0, 7.7, -21, 8, 16.3, 1.2, blush, plaster)
  f.box(0, 12.61, z, 23, 0.71, 1.06, stucco, concrete)
  f.box(0, 23.41, z, 23, 0.57, 1, stucco, plaster)
  f.face(
    [
      [-16.5, 24, z],
      [16.5, 24, z],
      [0, 30, z],
    ],
    [0, 0, -1],
    blush,
  )
  for (const r of [4.06, 4.71, 5.28]) arch(f, 0, 7.57, z - 0.09, r, r * 0.86, stucco, 0.207)
  for (let i = 0; i <= 10; i++) {
    const a = (Math.PI * i) / 10
    const b = (Math.PI * (i + 1)) / 10
    if (i < 10)
      f.face(
        [
          [0, 7.71, z - 0.16],
          [3.88 * Math.cos(a), 7.71 + 3.24 * Math.sin(a), z - 0.16],
          [3.88 * Math.cos(b), 7.71 + 3.24 * Math.sin(b), z - 0.16],
        ],
        [0, 0, -1],
        i % 2 ? 0x3c5971 : 0x51789b,
        light,
      )
    f.beam([0, 7.71, z - 0.3], [3.8 * Math.cos(a), 7.71 + 3.14 * Math.sin(a), z - 0.3], 0.069, brass)
  }
  rosette(f, 0, 18.23, z - 0.05, 4.49, true)
  cross(f, 0, 24.56, z - 0.42, 4.05, stucco)
  cross(f, 0, 30, -21.9, 4.89)
}

function chandelier(f: Frame, z: number) {
  column(f, 0, 10.8, z, 10, 0.066, brass)
  ring(f, 0, 11.14, z, 2, 0.11, brass, false, 16)
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8,
      x = 2 * Math.sin(a),
      u = z + 2 * Math.cos(a)
    f.beam([0, 12.8, z], [x, 11.14, u], 0.054, brass)
    column(f, x, 11.13, u, 0.62, 0.134, cream)
    f.oval([x, 11.74, u], [0.2, 0.32, 0.21], 0xffde82, 6, light)
  }
}
function nave(f: Frame) {
  f.box(0, -0.24, 4, 32.86, 0.31, 50.55, 0xd5bf9c, concrete)
  f.box(0, 0.074, 0.63, 4, 0.027, 43, russet, woven)
  for (const s of [-1, 1]) {
    f.box(s * 1.76, 0.1, 0.61, 0.12, 0.013, 43, brass)
    f.box(s * 15.49, 0, 4, 0.18, 2.21, 50, beam, planks)
    const inside = new Frame(f.g, -s, -15.45)
    for (const [i, z] of [-16, -9, -2, 5, 12, 19, 26].entries()) {
      lancet(inside, -s * z, 3.17, -0.01, 4.17, 11.69, i, true)
    }
    for (const z of [-13, -8, -3, 2, 7, 12]) {
      const x = s * 12
      f.box(x, 0.06, z, 1.36, 1.56, 1.36, blush, masonry)
      column(f, x, 1.41, z, 14.16, 0.59, stucco)
      for (const h of [1.51, 12.76, 14.33, 15.53]) column(f, x, h, z, 0.38, 0.81, brass)
      f.beam([x, 13.68, z], [s * 5.3, 20.65, z], 0.23, beam)
      f.beam([x, 13.68, z], [s * 15.58, 17.61, z], 0.23, beam)
    }
  }
  for (const z of [-16, -10, 0, 10, 18, 25]) {
    f.box(0, 20.51, z, 32, 0.53, 0.46, beam)
    arch(f, 0, 14.61, z, 12, 6, beam, 0.33)
    f.beam([0, 20.52, z], [0, 23.89, z], 0.27, beam)
  }
  for (const z of [-10, 0, 10]) chandelier(f, z)
  for (const [x, z] of pews) {
    f.box(x, 0.51, z, 7.42, 0.19, 1.04, 0xa3522a, planks)
    f.box(x, 0.57, z - 0.49, 7.42, 0.68, 0.16, beam, planks)
    f.box(x, 1.21, z - 0.49, 7.52, 0.1, 0.29, 0xa0642a)
    for (const s of [-1, 0, 1]) {
      f.box(x + 3.51 * s, 0.045, z, 0.29, 0.59, 1.13, beam)
      if (s) f.box(x + 3.51 * s, 0.58, z, 0.24, 0.35, 1.1, beam)
    }
  }
  for (let j = 0; j < 4; j++) f.box(0, 0.01, 17.55 - 0.9 * j, 12, 0.305 * (4 - j), 0.91, stucco, concrete)
  f.box(0, 0.04, 21, 20, 1.18, 6, stucco, concrete)
  f.box(0, 1.21, 21, 5.4, 1.18, 2.11, blush, masonry)
  f.box(0, 2.34, 21, 6.1, 0.33, 2.36, cream)
  f.panel(0, 1.23, 19.89, 1.46, 1.28, red, woven)
  cross(f, 0, 1.38, 19.81, 1)
  f.panel(0, 0.11, 28.72, 29.61, 18.5, russet)
  for (let j = -4; j <= 4; j++) {
    const h = 14.64 - 1.76 * Math.abs(j)
    f.box(j * 3, 0, 27.86, 2.94, h, 0.79, j % 2 ? 0x5b2632 : 0x763734, planks)
    f.box(j * 3, h - 0.32, 27.63, 3.24, 0.38, 1.17, brass)
    if (Math.abs(j) > 1) lancet(f, j * 3, 1.4, 27.35, 1.92, h - 2.23, j + 4, true)
    f.box(j * 3, 0, 27.16, 0.34, h, 0.37, brass)
  }
  rosette(f, 0, 16.78, 27.15, 3.17, true)
  cross(f, 0, 4.69, 26.49, 8.52, 0xffcd68)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = s * (3.93 + i * 1.74)
      bouquet(f, x, 1.22, 19.2, i % 2 ? blush : cream)
      column(f, x, 1.22, 21, 0.78 + i * 0.44, 0.128, brass)
      column(f, x, 2 + i * 0.44, 21, 0.86, 0.171, cream)
      f.oval([x, 2.93 + i * 0.44, 21], [0.16, 0.29, 0.17], 0xffc44b, 6, light)
    }
  }
}

function cathedral(f: Frame, detail: Detail) {
  const close = detail === 2
  f.box(0, 0, 29.4, 33, 24, 1.2, blush, plaster)
  f.box(0, 23.56, 4, 33, 0.44, 51, stucco, plaster)
  at(f.g, 0, 24, 4, Math.PI / 2, (r) => roof(r, 0, 0, 0, 53, 34.75, 6, red))
  for (const s of [-1, 1]) {
    f.box(s * 16, -0.43, 4, 1, 24.43, 51, blush, plaster)
    at(f.g, s * 17, 0, -23, 0, (b) => belfry(b, s, detail))
    const side = new Frame(f.g, s, 16.5)
    for (const [i, z] of [-13, -6, 1, 8, 15, 22].entries()) {
      if (detail) lancet(side, s * z, 5, -0.07, 3.71, 12, i, close)
      else side.panel(s * z, 5, -0.04, 3.61, 12, 0x3d485a)
      side.box(s * (z + 3.5), 0, -0.32, 1.11, 18.66, 1.36, stucco, concrete)
    }
    side.box(4 * s, 19, -0.17, 51, 0.65, 0.7, stucco)
    side.box(4 * s, 23.1, -0.17, 51, 0.59, 1.04, stucco)
  }
  if (!detail) {
    f.box(0, 0, -21, 32.91, 24, 1.2, blush, plaster)
    f.panel(0, 0, -21.65, 7.9, 9, beam)
    f.oval([0, 18, -21.69], [4.4, 4.4, 0.6], eaves, 10)
    return
  }
  portal(f, close)
  if (close) nave(f)
  else f.box(0, 0, 21, 20, 1.2, 6, cream)
}

function stairs(): Feature {
  return {
    name: "Cathedral Steps",
    minDetail: 1,
    x: steps.x,
    y: churchBase,
    z: steps.z,
    angle: 0,
    radius: 58,
    draw: (g, detail) => {
      if (!detail) return
      const f = new Frame(g)
      for (const [i, t] of stairTreads.entries()) {
        const x = t.x - steps.x,
          y = t.y - churchBase,
          landing = t.length > 1
        f.box(x, y - 0.79, 0, t.length + 0.006, 0.79, steps.width, landing ? 0xe5c39b : 0xc2a299, concrete)
        if (detail === 2) f.box(x - t.length * 0.5, y - 0.075, 0, 0.086, 0.083, steps.width, cream)
        for (const s of [-1, 1]) {
          f.box(x, y - 0.71, s * 5.49, t.length, 0.96, 0.32, 0xb56654, masonry)
          if (i % 2 === 0 || landing) f.box(x, y, s * 5.49, 0.12, 1.14, 0.12, iron)
        }
      }
      for (const side of [-1, 1]) {
        const z = side * 5.48
        for (let i = 0; i < 4; i++) {
          const x = i * (flightLength + steps.landing),
            y = i * steps.rise * steps.flight
          const end = x + flightLength,
            h = y + steps.flight * steps.rise
          for (const lift of [0.52, 1.16]) {
            f.beam([x, y + lift, z], [end, h + lift, z], 0.084, iron)
            if (i !== 3) f.beam([end, h + lift, z], [end + steps.landing, h + lift, z], 0.084, iron)
          }
          f.box(end, h, side * 5.66, 0.74, 1.61, 0.74, stucco, masonry)
          f.oval([end, h + 1.92, side * 5.66], [0.377, 0.47, 0.377], cream, 7, light)
          if (detail === 2)
            at(g, end - 0.3, h, side * 6.64, side < 0 ? 0 : Math.PI, (b) => planter(b, 0, 0, 0, 2.57, red))
        }
        at(g, -0.25, 0, 6.1 * side, 0, (b) => lamp(b, true, true))
      }
      at(g, -1.1, 0, 9.38, -Math.PI / 2, (b) => {
        for (const x of [-2.65, 2.65]) b.box(x, -0.42, 0, 0.24, 3.49, 0.24, iron)
        signboard(b, "Baguio Cathedral", 0, 0.92, -0.19, 7.36, 2.06)
      })
    },
  }
}
export function cathedralFeatures() {
  return [site(landmarks.cathedral, cathedral), stairs()]
}
