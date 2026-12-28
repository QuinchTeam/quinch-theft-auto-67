import { pier, lookout, posts, shoreBays } from "../../../../shared/moa/baywalk.js"
import { ends } from "../../../../shared/moa/galleries.js"
import { plaza } from "../../../../shared/moa/site.js"
import { Frame, light, metal, planks, wood } from "../../rendering/frame.js"
import { type XYZ, TAU } from "../../rendering/geometry.js"
import { flat } from "./boulevard.js"
import { aqua, ink, pearl, bright, gold, rod, glowStrip, type Exhibit, type Detail } from "./kit.js"

function lamp(f: Frame, u: number, v: number, h: number, detail: Detail) {
  const y = plaza + h
  f.box(u, y - 0.14, v, 0.68, 0.14, 0.68, gold, metal)
  f.box(u, y, v, 0.53, 0.74, 0.53, 0xffebad, light)
  f.box(u, y + 0.74, v, 0.8, 0.13, 0.8, ink, metal)
  if (detail)
    for (const x of ends)
      for (const z of ends) f.box(u + x * 0.27, y, v + z * 0.27, 0.054, 0.76, 0.054, ink, metal)
}
function seat(f: Frame, u: number, v: number, detail: Detail) {
  f.box(u, plaza + 0.42, v, 0.91, 0.13, 4.24, 0xae613c, wood)
  f.box(u - 0.39, plaza + 0.6, v, 0.12, 0.34, 4.24, 0xe5b57b, wood)
  for (const s of ends) {
    f.box(u, plaza, v + s * 1.75, 0.72, 0.48, 0.19, ink, metal)
    if (detail) f.box(u, plaza + 0.55, v + s * 1.8, 0.73, 0.23, 0.092, ink, metal)
  }
  if (detail === 2)
    for (const z of [-0.25, 0, 0.25]) f.box(u + z, plaza + 0.55, v, 0.034, 0.012, 4.24, 0x623f2b, wood)
}

const deck: Exhibit = {
  name: "Bay Lookout",
  u: 447,
  v: 0,
  y: plaza,
  radius: 44,
  zone: "outside",
  draw(g, detail) {
    const f = new Frame(g)
    for (const a of [pier, lookout]) {
      flat(f, a.u, plaza + 0.024, 0, a.w, a.d, 0xb37654, planks)
      for (const s of ends) {
        const z = s * (a.d / 2 - 0.08)
        f.box(a.u, plaza - 0.51, z, a.w, 0.63, 0.43, ink, metal)
        f.box(a.u, plaza + 1.19, z, a.w, 0.11, 0.21, pearl, metal)
        if (detail)
          for (let x = 0.4; x < a.w; x += 2.5) {
            f.box(a.u - a.w / 2 + x, plaza, z, 0.09, 1.23, 0.15, ink, metal)
          }
      }
    }
    for (const { u, v } of posts) {
      f.box(u, plaza - 1.1, v, 1.55, 0.86, 1.55, ink, metal)
      if (detail) f.box(u, 0.23, v, 1.06, 0.24, 1.06, 0x467572, metal)
    }
    for (const s of ends) {
      for (const x of [466, 482]) lamp(f, x, 13.84 * s, 4.48, detail)
      seat(f, 467, s * 9.12, detail)
      for (const u of [413, 428, 443, 458]) {
        lamp(f, u, 4.8 * s, 3.65, detail)
        if (!detail || u === 458) continue
        const cable = (i: number): XYZ => [u + i, plaza + 3.53 - 1.12 * Math.sin((Math.PI * i) / 15), s * 4.8]
        for (let j = 0; j < 15; j++) {
          const p = cable(j)
          rod(g, p, cable(j + 1), 0.029, ink)
          if (j > 0)
            f.box(p[0], p[1] - 0.21, p[2], 0.143, 0.196, 0.143, [0xffad59, pearl, aqua][j % 3], light)
        }
      }
      f.box(463.08, plaza + 1.19, s * 10.5, 0.21, 0.11, 11, pearl, metal)
    }
    f.box(484.92, plaza + 1.19, 0, 0.21, 0.11, 32, pearl, metal)
    // Compass rose inlay, with the longest ray pointing north.
    for (let i = 0; i < 32; i++) {
      const t = (i * TAU) / 32
      const edge = (a: number, r: number): XYZ => [474 + r * Math.sin(a), plaza + 0.044, r * Math.cos(a)]
      const a = edge(t, 6.45),
        b = edge(t + TAU / 32, 6.45)
      glowStrip(g, a, b, 0.047, gold)
      const compass = (i: number) =>
        i % 2 ? 1.34 : i === 0 ? 6 : i % 8 === 0 ? 5.27 : i % 4 === 0 ? 3.69 : 2.31
      f.face(
        [[474, plaza + 0.045, 0], edge(t, compass(i)), edge(t + TAU / 32, compass(i + 1))],
        [0, 1, 0],
        i % 2 ? pearl : ink,
        metal,
      )
    }
  },
}
export const baywalkExhibits: Exhibit[] = [
  deck,
  ...shoreBays.map((v, i): Exhibit => ({
    name: "Baywalk " + i,
    u: 404,
    v,
    y: plaza,
    radius: 25,
    zone: "outside",
    draw(g, detail) {
      const f = new Frame(g)
      f.box(407.7, plaza + 0.68, v, 0.62, 0.16, 37.3, 0xe9dbac, metal)
      for (const s of ends) {
        seat(f, 401.14, v + 7 * s, detail)
        lamp(f, 407.7, v + 18 * s, 4.35, detail)
        flat(f, 404.7 + s * 1.6, plaza + 0.029, v, 0.105, 42, ink)
      }
      for (let j = -8; j <= 8; j++) flat(f, 404.7, plaza + 0.035, v + 2.62 * j, 0.14, 1.3, bright)
      if (detail)
        for (let j = -18; j < 19; j += 2) f.box(407.43, plaza + 0.23, v + j, 0.072, 0.13, 0.31, aqua, light)
    },
  })),
]
