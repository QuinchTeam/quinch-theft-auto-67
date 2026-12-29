import { elevation } from "../../../../../shared/terrain.js"
import { cliff, flightSpan, gate, jettyDecks, kioskOffset, swimSteps } from "../../../../../shared/palawan/landing.js"
import { ports, type Port } from "../../../../../shared/palawan/ports.js"
import { Frame, concrete, fabric, light, metal, planks, sawali, thatch, woven } from "../../../rendering/frame.js"
import type { Detail } from "../../../rendering/lod.js"
import type { RegionalSite } from "../../sites.js"
import { board, brass, canopy, coral, dark, jade, lantern, local, pearl, rattan, teak, teal } from "./kit.js"

function pavilion(f: Frame, p: Port, s: number, d: Detail) {
  const x = kioskOffset * s, z = -9 * p.side
  const shop = s < 0 ? 0x217d74 : 0xa6412e
  canopy(f, x, 2.8, z, 5.4, 5.04, 1.29, 0xa47643, d)
  for (const a of [-1, 1]) for (const b of [-1, 1])
    f.box(x + a * 1.84, 0, z + b * 1.92, 0.16, 2.86, 0.16, teak)
  f.box(x - s * 1.1, 0, z, 0.8, 1, 3.72, shop, sawali)
  f.box(x - s * 1.1, 0.95, z, 0.91, 0.08, 3.85, rattan)
  f.box(x + s * 1.84, 0, z, 0.13, 2.2, 3.78, rattan, sawali)
  if (!d) return
  const name = p.side > 0 ? (s < 0 ? "KAYAK" : "ISLANDS") : s < 0 ? "BUKO" : "ISDA"
  board(f, name, x, 2.04, z - p.side * 1.99, 0.11, -p.side, shop)
  lantern(f, x, 2.83, z - 0.88, 0.54, 0.18, d)
  for (const a of [-1, 1]) f.box(x + 1.5 * s, 1.17 + a * 0.34, z, 0.72, 0.096, 3.61, teak)
  if (d === 1) return
  for (let i = 0; i < 7; i++) {
    const v = z + (i - 3) * 0.444
    f.box(x + s * 1.49, 0.93, v, 0.47, 0.52, 0.399, i % 3 ? rattan : shop, woven)
    if (s < 0) {
      const u = x - 1.08 * s
      f.oval([u, 1.207, v], [0.194, 0.192, 0.206], i % 2 ? 0x879331 : 0x659140, 6)
      f.oval([u, 1.34, v], [0.145, 0.057, 0.155], pearl, 6)
      f.beam([u, 1.35, v], [u + 0.082, 1.57, v], 0.012, coral)
    } else {
      const u = x - 1.11 * s
      f.oval([u, 1.04, v], [0.384, 0.07, 0.175], rattan, 6, woven)
      f.oval([u, 1.14, v], [0.281, 0.08, 0.124], i % 3 ? 0x95b7b7 : 0xe69271, 6)
      f.oval([u + 0.21, 1.196, v - 0.035], [0.021, 0.021, 0.021], dark, 5)
    }
  }
}

function wharf(p: Port, d: Detail) {
  return local((f) => {
    for (const deck of jettyDecks) {
      if (deck.x !== p.x) continue
      const z = deck.z - p.z
      const crosswalk = deck.width > 6
      const top = crosswalk ? 0.012 : 0
      f.box(0, top - 0.28, z, deck.width, 0.28, deck.depth, crosswalk ? 0xba8657 : 0xb17c4d, planks)
      for (const s of [-1, 1]) {
        const x = s * (deck.width / 2 - 0.27)
        const count = d ? Math.ceil(deck.depth / 3.72) : 1
        f.box(x, -0.58, z, 0.31, 0.34, deck.depth, dark)
        for (let j = 0; j <= count; j++) {
          const v = z + (j / count - 0.5) * (deck.depth - 0.52)
          const bottom = Math.min(-2, elevation(p.x + x, p.z + v) - p.y - 0.43)
          f.box(x, bottom, v, 0.27, 0.41 - bottom, 0.27, teak)
          if (d) {
            f.box(x, 0.35, v, 0.29, 0.09, 0.29, brass, metal)
            if (d === 2) for (const h of [0.16, 0.22]) f.box(x, h, v, 0.31, 0.053, 0.31, pearl, woven)
          }
        }
      }
    }
    for (let i = 1; i <= swimSteps.count; i++) {
      const v = p.side * (3 + swimSteps.run * (i - 0.5))
      f.box(0, -i * swimSteps.rise - 0.16, v, swimSteps.width, 0.16, swimSteps.run, teak, planks)
    }
    const arch = p.side * gate.offset, roof = gate.eaves
    for (const s of [-1, 1]) {
      pavilion(f, p, s, d)
      f.box(4.1 * s, 0, arch, 0.21, roof + 0.03, 0.21, dark)
      if (d) {
        lantern(f, 3.54 * s, roof, arch, 0.7, 0.26, d)
        f.beam([4.1 * s, roof - 1.02, arch], [2.76 * s, roof + 0.02, arch], 0.076, rattan)
        f.box(8.25 * s, 0, p.side * 1.82, 0.14, 4.94, 0.14, pearl, metal)
        f.face([[8.25 * s, 4.81, p.side * 1.82], [9.95 * s, 4.53, p.side * 1.73],
          [8.25 * s, 4.11, p.side * 1.82]], [0, 0, -p.side], s < 0 ? coral : teal, fabric)
      }
      if (d === 2) {
        f.beam([s * 1.55, 0.89, p.side * 2.94], [s * 1.55, -1.18, p.side * 7.39], 0.047, brass)
        for (let j = 0; j <= 4; j++) {
          const v = 2.94 + j * 1.11
          f.box(1.55 * s, -0.53 * j - 0.19, v * p.side, 0.086, 1.09, 0.086, teak)
        }
      }
    }
    canopy(f, 0, roof, arch, 9.43, 2.36, 0.89, 0x956139, d, thatch)
    if (d) {
      board(f, p.side > 0 ? "PANGULASIAN" : "PALAWAN", 0, roof - 0.88, arch - p.side * 0.18, 0.126, -p.side)
      board(f, p.side > 0 ? "PALAWAN GRAND" : p.x === 80 ? "PANTALAN" : "BAGUIO",
        0, roof - 0.88, arch + p.side * 0.18, 0.126, p.side)
      if (p.side < 0) {
        f.box(-2.8, 0.02, 0.74, 2.14, 0.95, 0.51, jade, sawali)
        f.box(-2.8, 0.96, 0.74, 2.32, 0.08, 0.62, rattan)
        board(f, "FERRY", -2.8, 0.36, 1.03, 0.077, 1, teal)
      }
    }
  })
}

function staircase(d: Detail) {
  return local((f) => {
    const { flights, width, count, rise, run, landing } = cliff
    for (let i = 0; i < flights; i++) {
      const y = i * count * rise, z = i * flightSpan
      if (d) {
        const stride = d === 2 ? 1 : 3
        for (let j = 0; j < count; j += stride)
          f.box(0, y + j * rise - 0.28, z + (j + stride * 0.5) * run, width, rise * stride + 0.28,
            run * stride + 0.014, j % 2 ? 0xc6baa2 : 0xccb990, concrete)
      } else {
        const u = width / 2, v = z + count * run, t = y + count * rise
        f.face([[-u, y, z], [u, y, z], [u, t, v], [-u, t, v]], [0, run, -rise], 0xbfac91, concrete)
      }
      if (i + 1 < flights)
        f.box(0, y + count * rise - 0.33, z + count * run + landing / 2, width, 0.33, landing, 0xc4af89, concrete)
      for (const s of [-1, 1]) {
        const x = s * (width / 2 - 0.07)
        f.beam([x, y + 1.08, z], [x, y + count * rise + 1.08, z + count * run], 0.069, teak)
        if (i + 1 < flights) f.box(x, y + count * rise + 1, z + count * run + landing / 2, 0.14, 0.14, landing, teak)
        if (d) for (let n = 0; n <= count; n += 6) {
          f.box(x, y + n * rise - 0.35, z + n * run, 0.14, 1.48, 0.14, dark)
          if (n === 0 || n === count) f.box(x, y + n * rise + 1.13, z + n * run, 0.19, 0.21, 0.19, 0xffc770, light)
        }
      }
    }
    if (d) board(f, "PALAWAN FERRY", 0, 48.17, 53.1, 0.079, 1)
    for (const s of [-1, 1]) f.box(1.33 * s, 44, 53.1, 0.15, 4.7, 0.15, teak)
  })
}

export const pierSites: RegionalSite[] = [
  ...ports.map((port) => ({
    ...port, radius: 29, model: (d: Detail) => wharf(port, d),
  })),
  { name: "Baguio · Sea stairs", x: cliff.x, y: cliff.y, z: cliff.z, radius: 72, model: staircase },
]
