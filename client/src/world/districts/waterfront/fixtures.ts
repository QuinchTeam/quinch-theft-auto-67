import type { WaterfrontSite } from "../../../../../shared/waterfront/sites.js"
import { piles } from "../../../../../shared/waterfront/sites.js"
import { concrete, Frame, light, metal, planks, wood, woven } from "../../../rendering/frame.js"
import type { XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { border } from "../../vegetation/flowers/bed.js"
import { blue, gold, iron, ivory, navy, oak, red, rod, rubber, rust, teal, wheel } from "./kit.js"

export function quay(f: Frame, s: WaterfrontSite, d: Detail) {
  const old = s.x < 200
  const c = old ? 0x846345 : 0xd8b378
  const edge = old ? iron : blue
  const w = s.width,
    h = s.depth / 2
  const bridge = s.kind === "bridge"
  if (bridge) {
    f.box(0, -0.78, 0, w, 0.768, s.depth, 0x71634d, concrete)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) f.box(a * 20, -11, b * 3, 1.1, 10.33, 1.1, 0x675d54, concrete)
  } else {
    f.box(0, -0.51, 0, w, 0.51, s.depth, c, planks)
    for (const { x, z } of piles(s)) {
      f.box(x, -11.8, z, 0.79, 11.32, 0.79, old ? 0x5d523f : 0x938b7f, concrete)
      if (d) {
        f.box(x, -1.62, z, 1.19, 1.13, 1.18, old ? rust : blue, metal)
        f.box(x, -9.75, z, 0.86, 2.87, 0.86, 0x36584a, concrete)
        if (z < 0) f.box(x, -0.85, 0, 1.05, 0.39, s.depth + 0.29, edge, concrete)
      }
    }
  }
  for (const a of [-1, 1]) {
    f.box(0, -0.44, a * (h - 0.18), w, 0.459, 0.38, edge, wood)
    if (!d) continue
    f.box(0, 0.021, a * (h - 0.22), w, 0.016, 0.143, old ? gold : ivory)
    if (bridge) {
      f.box(0, -1.51, a * (h - 0.37), w, 0.93, 0.57, rust, metal)
      for (let i = -5; i <= 5; i++)
        rod(f, [i * 4.52, -1.47, a * (h - 0.07)], [i * 4.52 + 2.32, -0.18, a * (h - 0.07)], 0.128, iron)
    } else {
      for (let x = -w / 2 + 1.4; x < w / 2; x += 4.1) {
        f.box(x, -0.387, a * h, 0.35, 0.398, 0.36, old ? iron : ivory)
        if (d === 2) f.box(x, 0.018, a * (h - 0.32), 0.083, 0.039, 0.095, iron)
      }
    }
  }
}
export function rail(f: Frame, s: WaterfrontSite, d: Detail) {
  const old = s.x < 200
  const w = s.width
  f.box(0, 0.978, 0, w, 0.112, 0.18, old ? 0x755334 : teal)
  const n = Math.ceil(w / 2.44)
  for (let i = 0; i <= n; i++) {
    const x = w * (i / n - 0.5)
    f.box(x, -0.14, 0, 0.099, 1.18, 0.11, old ? iron : ivory)
    if (d === 2) f.box(x, 0.011, 0, 0.25, 0.086, 0.28, old ? rust : blue)
  }
  if (!d) return
  for (const y of [0.37, 0.681]) f.box(0, y, 0, w, 0.057, 0.078, old ? rust : 0xa3bbb9)
  if (s.width > 20 && d === 2)
    for (const sign of [-1, 1]) wheel(f, 0, 0.617, 0.144 * sign, 0.37, 0.087, red, true)
}

export function awning(f: Frame, s: WaterfrontSite, d: Detail) {
  const tone = s.variant % 2 ? teal : blue
  const point = (u: number, v: number): XYZ => [
    u * 5.14,
    3.79 + 0.46 * u * v - 0.31 * (1 - u * u) * (1 - v * v),
    v * 3.14,
  ]
  // A tensioned saddle, anchored on alternating high and low corners.
  const n = d === 2 ? 10 : d === 1 ? 4 : 2
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const t = 2 / n,
        u = i * t - 1,
        v = j * t - 1
      const a = point(u, v),
        b = point(u + t, v),
        c = point(u + t, v + t),
        e = point(u, v + t)
      const border = i === 0 || i === n - 1
      f.face([a, b, c, e], [-0.096 * v, 1, -0.15 * u], border && d ? tone : ivory, woven)
    }
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      const top = point(a, b)
      rod(f, [a * 4.36, -0.12, b * 2.48], top, 0.098, tone)
      if (d) {
        f.box(a * 4.36, -0.1, b * 2.48, 0.39, 0.53, 0.39, navy)
        rod(f, [a * 4.65, 1.81, b * 2.72], point(0.65 * a, b), 0.058, 0xada49a)
        rod(f, [a * 4.65, 1.81, b * 2.72], point(a, 0.61 * b), 0.048, 0xada49a)
      }
    }
    if (d) {
      rod(f, point(-1, a), point(1, a), 0.067, tone)
      rod(f, point(a, -1), point(a, 1), 0.067, tone)
      f.box(0, 3.295, a * 1.72, 2.65, 0.054, 0.091, 0xffdc8c, light)
    }
  }
}

export function furniture(f: Frame, s: WaterfrontSite, d: Detail) {
  if (s.kind === "bench") {
    f.box(0, 0.416, 0, 2.75, 0.121, 0.72, oak, planks)
    f.box(0, 0.642, 0.33, 2.73, 0.292, 0.104, oak, planks)
    for (const a of [-1, 1]) {
      f.box(1.11 * a, -0.11, 0, 0.13, 0.58, 0.65, teal)
      if (d) {
        f.box(1.11 * a, 0.48, 0.31, 0.108, 0.46, 0.11, teal)
        rod(f, [a * 1.11, 0.5, -0.28], [a * 1.11, 0.773, -0.28], 0.043, teal)
        rod(f, [a * 1.11, 0.773, -0.28], [a * 1.11, 0.776, 0.263], 0.043, teal)
      }
    }
    if (d === 2) for (let k = 0; k < 3; k++) f.box(0, 0.536, -0.161 + 0.165 * k, 2.69, 0.023, 0.018, 0x674727)
  }
  if (s.kind === "planter") {
    if (d) border(f, 0, 0, s.width, s.depth, [0xdc5860, 0xe79336, 0xdba6df][s.variant % 3], d === 2)
    else f.oval([0, 0.37, 0], [1.56, 0.53, 0.7], 0x507c47, 5)
  }
  if (s.kind === "lantern") {
    f.box(0, -0.16, 0, 0.19, 5.09, 0.19, blue)
    f.box(0, 4.79, 0, 0.39, 0.18, 2.9, teal)
    if (d) {
      f.box(0, -0.1, 0, 0.42, 0.66, 0.42, navy)
      for (const sign of [-1, 1]) {
        f.box(0, 4.7, sign * 0.88, 0.32, 0.096, 1.02, 0xffdf99, light)
        rod(f, [0, 3.97, 0], [0, 4.79, sign * 0.8], 0.059, teal)
      }
      f.box(0, 4.99, 0, 1.11, 0.08, 2.21, navy)
      if (d === 2) for (let i = -3; i <= 3; i++) f.box(0, 5.038, i * 0.29, 1.017, 0.021, 0.254, 0x405979)
    }
  }
}

export function sport(f: Frame, s: WaterfrontSite, d: Detail) {
  const tint = s.variant % 2 ? teal : red
  f.box(0, -0.015, 0, 7, 0.136, 3.4, 0x747d7e, concrete)
  if (s.kind === "bikes") {
    for (let i = -2; i <= 2; i++) {
      const x = i * 1.32
      const col = [red, blue, gold, teal, 0xd86538][2 + i]
      for (const z of [-0.71, 0.72]) {
        rod(f, [x - 0.36, 0.12, z], [x - 0.36, 0.861, z], 0.051, ivory)
        rod(f, [x - 0.36, 0.861, z], [x + 0.18, 0.861, z], 0.051, ivory)
        rod(f, [x + 0.18, 0.861, z], [x + 0.18, 0.12, z], 0.051, ivory)
      }
      if (!d || i === 1) continue
      const bike = new Frame(f.g, 1)
      for (const u of [-0.67, 0.67]) {
        wheel(bike, u, 0.47, -x, 0.31, 0.04, rubber)
        for (let j = 0; j < 3; j++) {
          const a = j * 1.04
          rod(
            bike,
            [u + 0.31 * Math.cos(a), 0.47 + 0.31 * Math.sin(a), -x],
            [u - 0.31 * Math.cos(a), 0.47 - 0.31 * Math.sin(a), -x],
            0.011,
            iron,
            4,
          )
        }
      }
      for (const [u, v] of [
        [-0.67, 0.47],
        [-0.31, 1],
        [0.45, 1],
      ])
        rod(bike, [u, v, -x], [0, 0.44, -x], 0.033, col)
      rod(bike, [-0.31, 1, -x], [0.45, 1, -x], 0.033, col)
      rod(bike, [-0.67, 0.47, -x], [-0.31, 1, -x], 0.029, col)
      rod(bike, [0.67, 0.47, -x], [0.39, 1.22, -x], 0.029, iron)
      rod(bike, [0.39, 1.22, -x - 0.27], [0.39, 1.22, -x + 0.27], 0.03, iron)
      bike.oval([-0.31, 1.049, -x], [0.16, 0.056, 0.103], navy)
    }
  } else {
    for (const i of [-1, 0, 1]) {
      const h = 1.84 + i * 0.34
      const x = i * 2.21
      for (const a of [-1, 1]) {
        rod(f, [x + 0.93 * a, 0, 0], [x + 0.93 * a, h + 0.058, 0], 0.09, tint)
        if (d) f.box(x + 0.93 * a, 0.12, 0, 0.32, 0.21, 0.32, navy)
      }
      rod(f, [x - 0.93, h, 0], [x + 0.93, h, 0], 0.069, ivory)
      if (d)
        for (const j of [-1, 1]) {
          rod(f, [x + j * 0.45, h, 0], [x + j * 0.45, h - 0.58, 0], 0.019, rubber)
          wheel(f, x + j * 0.45, h - 0.7, 0, 0.113, 0.034, gold)
        }
    }
  }
}
