import { stops } from "../../../../shared/baguio/grade.js"
import { arrows, circle, directionsSites, edges, roadLights } from "../../../../shared/baguio/roadside.js"
import { Frame, concrete, light, masonry, metal, plaster, planks, tile } from "../../rendering/frame.js"
import { type XYZ } from "../../rendering/geometry.js"
import {
  at,
  beam,
  bench,
  brass,
  clockFace,
  column,
  cream,
  disc,
  iron,
  planter,
  railing,
  ring,
  roof,
  signboard,
  site,
} from "../props/fixtures.js"
import type { Detail } from "../../rendering/lod.js"
import { shrub } from "../vegetation/foliage.js"
import type { Feature } from "../sites.js"
import { border } from "../vegetation/flowers/bed.js"
import { crate, mug } from "../props/merchandise.js"
import { board } from "../props/signs/baguio.js"

const green = 0x17544b,
  red = 0xa23928,
  stone = 0x8c8173,
  hazard = 0xffbe21,
  charcoal = 0x313236
const turn = Math.PI / 2

function gateway(f: Frame, detail: Detail, high: boolean) {
  const trim = high ? red : green
  for (const side of [-1, 1]) {
    const z = side * 13.5
    f.box(0, -2.9, z, 2.24, 5.16, 1.87, stone, masonry)
    f.box(0, 1.53, z, 1.65, 10, 1.38, trim, concrete)
    for (const h of [2.07, 2.62, 7.91, 10.61, 11.36]) f.box(0, h, z, 2.31, 0.34, 2.21, brass)
    f.beam([0, 6, z], [0, 9, side * 9.4], 0.41, trim)
    f.oval([0, 12, z], [0.56, 0.79, 0.56], cream, 7, light)
    if (detail)
      for (let i = 0; i < 5; i++)
        f.box(0, -0.25 + i * 0.5, z, 2.29, 0.51, 1.9, i % 2 ? charcoal : hazard, plaster)
  }
  f.box(0, 8.54, 0, 3.94, 2.85, 28.1, trim, concrete)
  f.box(0, 8.51, 0, 4.09, 0.31, 27.61, brass)
  f.box(0, 11.31, 0, 4.13, 0.24, 28, brass)
  at(f.g, 0, 11.44, 0, -turn, (b) => roof(b, 0, 0, 0, 30, 4.35, high ? 2.53 : 1.26, high ? green : red))
  if (!detail) return
  const face = new Frame(f.g, -1, 2.24)
  signboard(face, high ? "BAGUIO" : "ERNESTO GLOBAL CITY", 0, 8.88, -0.09, high ? 14.7 : 22.72, 3.64, trim)
  signboard(new Frame(f.g, 1, 2.23), "SOUTHBOUND", 0, 8.91, -0.11, 15.6, 2.59, trim)
  if (high)
    for (const x of [-10.4, 10.4]) {
      for (let i = 0; i < 3; i++)
        f.g.tube(
          face.at(x, 9.26 + i * 0.71, -0.37),
          face.at(x, 11.42 + i * 0.71, -0.37),
          1.43 - 0.31 * i,
          0,
          brass,
          7,
        )
    }
  for (const z of [-9, -4.5, 0, 4.5, 9]) {
    f.box(0, 8.39, z, 1.54, 0.17, 1.41, iron)
    f.box(0, 8.32, z, 1.4, 0.16, 1.26, cream, light)
  }
}

// Hand-carved roadside lion. The mane follows the outline of the rock in three layers.
function lion(f: Frame, detail: Detail) {
  const hair = 0x945025,
    ochre = 0xcb772b,
    fur = 0xe89d3e,
    muzzle = 0xffca76,
    dark = 0x34241c
  f.box(0, -1.56, 0, 16, 2.43, 13.9, 0x615043, masonry)
  f.g.loft(
    [
      [0.73, 7.96, 6.56],
      [3.26, 7.6, 6.36],
      [9.59, 7.51, 5.76],
      [13, 5.83, 4.06],
      [14.69, 2.68, 2.88],
    ],
    hair,
    11,
  )
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = s * (4.61 + 1.56 * Math.cos((i - 2.8) * 0.63)),
        y = 2.93 + i * 1.86
      f.oval([x, y, -2.74], [1.82, 2.36, 2.81], i % 2 ? 0x773419 : hair, 6)
      f.g.tube([x, y + 0.54, -4.12], [x + s * 0.41, y - 2.09, -5.68], 1.44, 0.12, i % 2 ? ochre : hair, 6)
      if (detail) f.beam([x, y + 0.51, -5.47], [x + s * 0.38, y - 1.71, -5.62], 0.115, 0x783820)
    }
    f.oval([s * 4.78, 13.12, -3.15], [1.73, 1.73, 0.98], fur, 9)
    f.oval([s * 4.88, 13.22, -3.94], [1.14, 1.14, 0.44], dark, 7)
  }
  f.oval([0, 10.31, -3.62], [5.24, 4.86, 3.74], fur, 11)
  f.oval([0, 5, -4.86], [3.51, 2.76, 2.82], muzzle, 9)
  f.oval([0, 6.46, -6.54], [3.08, 2.84, 1.84], dark, 10)
  f.oval([0, 4.86, -7.75], [1.82, 0.75, 0.77], 0xc25147, 8)
  for (const s of [-1, 1]) {
    f.oval([s * 3.26, 8.1, -5.62], [1.97, 2.56, 1.17], ochre, 9)
    f.oval([s * 2.01, 10.36, -6.78], [1.33, 0.81, 0.53], dark, 8)
    f.oval([s * 1.91, 10.34, -7.13], [0.75, 0.56, 0.22], 0xf8b744, 7)
    f.oval([s * 1.87, 10.33, -7.26], [0.35, 0.43, 0.17], dark, 8)
    f.oval([s * 1.75, 10.57, -7.41], [0.11, 0.125, 0.09], cream)
    f.g.tube([s * 0.62, 10.81, -7.27], [s * 3.51, 11.97, -6.43], 0.58, 0.76, ochre, 7)
    f.g.tube([s * 1.96, 7.24, -8.13], [s * 1.72, 5.31, -8.38], 0.49, 0.086, cream, 7)
    f.g.tube([s * 2.1, 4.84, -7.81], [s * 2.26, 5.86, -8.11], 0.28, 0.06, cream, 6)
    f.oval([s * 1.37, 7.85, -7.08], [1.97, 1.32, 1.73], muzzle, 9)
    if (detail === 2) {
      for (let i = 0; i < 5; i++) {
        f.g.tube(
          [s * (1.14 + 0.3 * i), 7.47 + 0.24 * Math.sin(i * 2), -8.67 + i * 0.07],
          [s * (3.79 + 0.42 * i), 6.91 + 0.48 * i, -7.21],
          0.057,
          0.023,
          0x69402b,
          5,
        )
        f.oval(
          [s * (1.17 + 0.33 * i), 7.82 + 0.22 * Math.sin(i * 2), -8.81 + i * 0.069],
          [0.079, 0.08, 0.081],
          hair,
        )
      }
    }
  }
  f.oval([0, 9.63, -6.85], [1.18, 1.96, 1.39], fur, 9)
  f.oval([0, 8.74, -8.16], [1.57, 0.86, 1.09], dark, 8)
  for (let i = -3; i <= 3; i++) {
    f.g.tube(
      [i * 1.26, 13.42, -4.67],
      [i * 1.67, 15.87 - Math.abs(i * 0.33), -3.04],
      1.42,
      0.26,
      i % 2 ? hair : ochre,
      6,
    )
    if (detail) f.g.tube([i * 0.39, 6.97, -8.27], [i * 0.4, 6.44, -8.35], 0.22, 0.159, cream, 7)
  }
  signboard(f, "LION’S HEAD", 0, 0.54, -7.02, 11.94, 2.4, dark)
  if (detail) for (const s of [-1, 1]) planter(f, s * 6.47, 0.82, -6.95, 2.58, red, detail === 2)
}

function gallery(f: Frame, detail: Detail) {
  f.box(0, 8.92, 0, 29.11, 2.56, 28.41, stone, concrete)
  for (const s of [-1, 1]) {
    const x = s * 14.54
    f.box(x, 8.49, 0, 1.31, 3.56, 28.86, 0x70695c, masonry)
    signboard(new Frame(f.g, s, x * s + 0.75), "MOUNTAIN PASS", 0, 8.75, -0.12, 14.33, 3.1, iron)
    for (let i = -2; i <= 2; i++) {
      const z = s * 13.52,
        u = i * 6.5
      f.box(u, -3, z, 1.41, 12.61, 1.38, stone, concrete)
      f.beam([u, 5.51, z], [u, 9.11, s * 10], 0.56, stone)
      f.box(u, 8.49, 0, 0.94, 0.52, 26, iron)
      if (!detail) continue
      for (let j = -1; j <= 4; j++) f.box(u, j * 0.64, z, 1.48, 0.65, 1.41, j % 2 ? charcoal : hazard)
      f.box(u, 8.38, s * 6, 0.68, 0.15, 2.93, cream, light)
    }
  }
  for (let i = -3; i <= 3; i++) {
    const u = 3.05 * i
    f.oval([u, 11.5, -7], [4.62, 2.24 + 1.22 * Math.sin(i * 2.5), 6], i % 2 ? 0x62594e : stone, 8)
    f.oval([u, 11.3, 6], [5.19, 2.66 + 1.5 * Math.cos(i), 7.2], i % 2 ? stone : 0x787361, 6)
    if (detail) shrub(f, [u, 13.02, 1.16 * i], [3.86, 1.39, 4.26], 0x597744, detail)
  }
}

function stopShelter(f: Frame, detail: Detail, s: (typeof stops)[number]) {
  const gazebo = s.id === "gazebo",
    snacks = s.id === "snacks"
  const w = s.width,
    d = s.depth,
    tint = gazebo ? green : snacks ? red : 0x354c73
  for (const x of [-(w / 2 - 0.7), w / 2 - 0.7])
    for (const z of [-d / 2 + 0.7, d / 2 - 0.7]) {
      f.box(x, -0.97, z, 0.44, 6.59, 0.44, beam)
      f.box(x, -0.68, z, 0.96, 1.88, 0.91, stone, masonry)
      f.beam([x, 3.72, z], [x * 0.69, 5.62, z], 0.18, beam)
    }
  f.box(0, 5.5, 0, w, 0.53, d, beam)
  roof(f, 0, 6, 0, w + 1.74, d + 1.58, gazebo ? 3.2 : 2.1, tint)
  signboard(
    f,
    snacks ? "Taho" : gazebo ? "VIEW DECK" : "CAMP SEVEN",
    0,
    4.45,
    -d / 2 - 0.88,
    w * 0.64,
    2.26,
    beam,
  )
  if (gazebo) {
    railing(f, 0, 0, d / 2 - 0.7, w - 1.4)
    for (const x of [-6, 0, 6]) bench(f, x, 0, 3.72, beam, 4)
    if (detail) for (const x of [-7, 7]) planter(f, x, 0, -5.29, 4.32, red)
  } else {
    f.box(0, -0.41, 1, w - 2.7, 1.7, 4, tint, planks)
    f.box(0, 1.11, 1, w - 2.36, 0.19, 4.25, cream)
    f.box(0, 0, d / 2 - 0.87, w - 1.3, 5.55, 0.2, 0xab6b34, planks)
    if (!detail) return
    for (let i = -2; i <= 2; i++) {
      const x = i * w * 0.145
      f.oval([x, 4.18, 0], [0.37, 0.48, 0.39], brass, 6, light)
      if (snacks) crate(f, x, 1.32, 0.03, 1.97, i % 2 ? 0xc61d3a : 0xe6ae3d)
      else {
        column(f, x, 1.31, 0.42, 0.89, 0.39, 0xb5b5ab, metal)
        f.oval([x, 2.21, 0.42], [0.43, 0.1, 0.44], iron)
        mug(f, x + 0.66, 1.31, -0.54, cream)
      }
    }
    signboard(f, snacks ? "Strawberries" : "Kape", 0, 1.97, d / 2 - 1.09, 6.7, 1.93, beam)
  }
}

function victory(f: Frame, detail: Detail) {
  // Low plinth and four-faced clock marked at the cardinal points of the roundabout.
  f.g.loft(
    [
      [-1.23, 5.1, 5.1],
      [1.17, 5.11, 5.11],
      [1.24, 4.34, 4.34],
      [3, 3.72, 3.72],
      [3.36, 3.94, 3.94],
    ],
    stone,
    24,
    masonry,
  )
  disc(f, 0, 3.37, 0, 3.95, cream)
  f.box(0, 3.31, 0, 4.17, 7.56, 4.17, red, masonry)
  f.box(0, 9.56, 0, 5.21, 4.73, 5.21, green, plaster)
  for (const y of [3.55, 4.18, 9.39, 14.11]) f.box(0, y, 0, 5.59, 0.31, 5.59, cream)
  f.g.loft(
    [
      [14.41, 4.51, 4.51],
      [14.81, 4.65, 4.65],
      [15.87, 2.4, 2.4],
      [18.43, 0.5, 0.5],
    ],
    green,
    8,
    tile,
  )
  f.oval([0, 18.68, 0], [0.64, 0.67, 0.64], brass)
  if (!detail) return
  for (let i = 0; i < 4; i++) {
    const face = new Frame(f.g, i, 2.61)
    clockFace(face, 0, 11.92, -0.11, 1.85)
    for (const s of [-1, 1]) column(face, s * 2.1, 3.34, 0.48, 6.17, 0.23, cream)
    signboard(face, i % 2 ? "Baguio 2600" : "BAGUIO", 0, 6.12, 0.28, 3.38, 1.39, brass)
    for (const a of [0, 0.78]) {
      at(f.g, 0, 0, 0, a + i * turn, (b) =>
        border(b, 0, -10.61, 7.62, 4.74, a ? 0xfcbb21 : 0xda3549, detail === 2),
      )
    }
  }
  ring(f, 0, 0.23, 0, 15.56, 0.24, cream, false, 48)
}

function rails(e: (typeof edges)[number]): Feature {
  const p = e.points[Math.floor(e.points.length / 2)]
  const minDetail = e.height < 2 ? 1 : 0
  return {
    name: "Kennon " + e.from,
    minDetail,
    x: p.x,
    z: p.z,
    y: p.y,
    angle: 0,
    radius: (e.to - e.from) * 0.76,
    draw: (g, detail) => {
      if (detail < minDetail) return
      const f = new Frame(g)
      const points = e.points.map((a) => [a.x - p.x, a.y - p.y, a.z - p.z] as XYZ)
      const high = e.height > 2
      for (const [i, [x, y, z]] of points.entries()) {
        if (high) {
          f.box(x, y - 1.81, z, 1.58, e.height + 2.16, 1.58, stone, concrete)
          if (detail === 2 && i % 2)
            shrub(f, [x, y + e.height + 0.86, z], [1.94, 0.71, 1.69], i % 4 === 1 ? 0x49703a : green, 2)
        } else {
          f.box(x, y - 0.37, z, 0.32, 1.46, 0.32, charcoal, metal)
          f.box(x, y + 0.94, z, 0.34, 0.26, 0.34, i % 2 ? hazard : cream, light)
        }
        if (!i) continue
        const [u, v, w] = points[i - 1]
        if (high) {
          const dx = x - u,
            dz = z - w,
            d = Math.hypot(dx, dz)
          const nx = (-dz / d) * e.side,
            nz = (dx / d) * e.side
          f.face(
            [
              [x, y - 1.33, z],
              [u, v - 1.33, w],
              [u, v + e.height, w],
              [x, y + e.height, z],
            ],
            [nx, 0.06, nz],
            i % 2 ? 0x786e68 : 0x706662,
            masonry,
          )
          f.beam([x, y + e.height, z], [u, v + e.height, w], 0.41, stone)
          if (detail) for (const h of [0.43, 1.21]) f.beam([x, y + h, z], [u, v + h, w], 0.164, stone)
        } else
          for (const h of [0.43, 0.88])
            f.beam([x, y + h, z], [u, v + h, w], 0.121, h > 0.5 ? 0xb9bbaf : stone)
      }
    },
  }
}

function traffic(): Feature[] {
  const results: Feature[] = []
  for (let start = 0; start < 1570; start += 96) {
    const contains = (p: { distance: number }) => p.distance >= start && p.distance < start + 96
    const turns = arrows.filter(contains),
      lights = roadLights.filter(contains),
      signs = directionsSites.filter(contains)
    const origin = lights[0] ?? turns[0] ?? signs[0]
    if (!origin) continue
    const { x, y, z } = origin
    results.push({
      name: "Kennon signs " + start,
      minDetail: 1,
      x,
      y,
      z,
      angle: 0,
      radius: 91,
      draw: (g, detail) => {
        if (!detail) return
        for (const p of turns)
          at(g, p.x - x, p.y - y, p.z - z, p.angle - turn - p.side * 0.52, (f) => {
            column(f, 0, -0.42, 0, 3, 0.091, charcoal)
            f.box(0, 1.23, 0, 1.83, 1.83, 0.14, cream, metal)
            f.panel(0, 1.34, -0.099, 1.61, 1.61, 0xa02b20)
            for (const k of [-1, 1]) {
              f.face(
                [
                  [-p.side * 0.63, 2.14, -0.12],
                  [p.side * 0.15, 2.14 + k * 0.71, -0.12],
                  [p.side * 0.6, 2.14 + k * 0.71, -0.12],
                  [-p.side * 0.15, 2.14, -0.12],
                ],
                [0, 0, -1],
                cream,
              )
            }
          })
        for (const p of signs)
          at(g, p.x - x, p.y - y, p.z - z, p.angle - turn, (f) => {
            column(f, 0, -1, 0, 6.08, 0.14, iron)
            signboard(f, p.name, 0, 3.12, -0.17, 6.63, 2.13)
            f.box(0, 5.23, -0.22, 6.92, 0.14, 0.38, cream)
            if (detail === 2) board(new Frame(f.g, 2), "SOUTHBOUND", 0, 3.12, 0.014, 6.58, 2.12)
          })
        for (const p of lights)
          at(g, p.x - x, p.y - y, p.z - z, p.angle, (f) => {
            const end = p.side * 4.32
            column(f, 0, -0.41, 0, 1.32, 0.33, stone)
            f.g.tube([0, 0.79, 0], [0, 8.68, 0], 0.167, 0.09, iron, 7)
            f.beam([0, 8.36, 0], [0, 9.11, end], 0.114, iron)
            f.beam([0, 7.31, 0], [0, 8.69, end * 0.49], 0.073, iron)
            f.box(0, 8.94, end, 0.87, 0.31, 2.13, iron)
            f.box(0, 8.84, end, 0.69, 0.14, 1.89, cream, light)
            if (detail === 2) for (const h of [1.18, 1.68, 2.18]) column(f, 0, h, 0, 0.25, 0.18, hazard)
          })
      },
    })
  }
  return results
}

export function highwayFeatures() {
  const sites = stops.map((s) =>
    site(
      s,
      (f, d) => {
        switch (s.id) {
          case "lion":
            lion(f, d)
            break
          case "welcome":
          case "gate":
            gateway(f, d, s.id === "gate")
            break
          case "cliff":
            gallery(f, d)
            break
          default:
            stopShelter(f, d, s)
        }
      },
      21,
    ),
  )
  return [...sites, ...edges.map(rails), ...traffic(), site(circle, victory)]
}
