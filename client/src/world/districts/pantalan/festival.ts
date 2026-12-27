import { roads, roadside } from "../../../../../shared/streets.js"
import { elevation } from "../../../../../shared/terrain.js"
import { dyeFrames } from "../../../../../shared/basins.js"
import { places } from "../../../../../shared/places.js"
import { Frame, concrete, fabric, flight, light, parolLamp, plaster, wood } from "../../../rendering/frame.js"
import { cane, dyes, gold, lagoon, scarlet } from "../../palettes/pantalan.js"
import { hoop, kite, paintTin, spool, star } from "../../props/crafts.js"
import { type Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import { charcoal, ivory, timber } from "../../props/household.js"
import { districtSign } from "../../props/signs/atlas.js"
import { sign } from "../../props/signs/panel.js"

const pink = 0xd23e77,
  blue = 0x265ba1

export function parol(g: Geometry) {
  const f = new Frame(g)
  const x = -3,
    y = 6.28,
    z = 5.5
  for (const s of [-1, 1]) {
    f.box(x + s * 2.43, -0.48, z + 0.24, 0.229, 10, 0.247, timber)
    f.beam([x + s * 2.43, 4.232, z + 0.23], [x + s * 3.1, 0.028, z + 1.97], 0.117, cane)
    f.beam([x + s * 2.43, 5.887, z + 0.22], [x - s * 2.43, 0.061, z + 0.22], 0.081, cane)
  }
  for (const r of [2.758, 4.39, 4.777]) hoop(f, x, y, z, r, 0.079, r < 3 ? scarlet : gold, 48)
  for (let i = 0; i < 32; i++) {
    const p = (t: number, r: number, d = 0): XYZ => [
      x + Math.sin((TAU * t) / 32) * r,
      y + Math.cos((TAU * t) / 32) * r,
      z + d,
    ]
    const edge = p(i + 0.5, 4.374),
      a = p(i, 2.74),
      b = p(i + 1, 2.74)
    const c = [pink, scarlet, 0x358989, blue][Math.floor(i / 2) % 4]
    f.face([a, b, edge], [0, 0, -1], c, parolLamp)
    f.face([a, p(i - 0.5, 4.374), edge], [0, 0, -1], i % 2 === 0 ? gold : ivory, parolLamp)
    f.beam(a, edge, 0.055, ivory)
    f.oval(p(i, 4.6, -0.059), [0.168, 0.165, 0.148], i % 2 ? scarlet : ivory, 6, light)
    f.beam(p(i, 4.719), p(i, 4.966), 0.048, cane)
    if (i % 4 === 0) {
      const tip = p(i, 2.731)
      f.face([tip, p(i + 2, 1.3), p(i - 2, 1.3)], [0, 0, -1], scarlet, light)
      f.beam(tip, p(i + 2, 1.3), 0.051, ivory)
      f.beam(tip, p(i - 2, 1.3), 0.051, ivory)
    }
    f.face([p(i, 2.742, 0.075), p(i + 1, 2.742, 0.075), p(i, 0, 0.075)], [0, 0, -1], lagoon, light)
  }
  star(f, x, y, z - 0.273, 2.22, 0xff442b)
  f.box(x, -0.18, z - 0.08, 4.55, 0.55, 0.61, timber)
  for (let j = -4; j <= 4; j++) {
    f.box(x + 0.49 * j, 0.37, z - 0.08, 0.446, 0.44 + 0.16 * Math.abs(j), 0.49, dyes[(j + 4) % 8])
  }
  f.box(x, 1.728, z - 0.35, 2.7, 0.862, 0.128, timber)
  sign(f, districtSign("lantern"), x, 1.771, z - 0.455, 2.51, 0.784)
  f.box(5.74, 0, -1.828, 4.933, 0.147, 1.343, cane)
  for (let i = -1; i <= 1; i++) star(f, 5.74 + i * 1.52, 1.23, -1.86, 0.785, scarlet, true)
  // Follow Bituin to the frame maker. Anchor each arch at the actual grade.
  const p = places.lantern
  let order = 0
  for (const s of roads.filter((s) => s.name === "Bituin")) {
    const length = Math.sqrt(s.length2)
    for (let d = 2.8; d < length - 1.2; d += 6.547) {
      const a = roadside(s, d, -1.294),
        b = roadside(s, d, 1.294)
      const h = elevation(a.x, a.z) - p.y + 4.41
      const line = (t: number): XYZ => [
        a.x + (b.x - a.x) * t - p.x,
        h - Math.sin(t * Math.PI) * 0.456,
        a.z + (b.z - a.z) * t - p.z,
      ]
      for (const q of [a, b])
        f.beam([q.x - p.x, h - 5, q.z - p.z], [q.x - p.x, h + 0.14, q.z - p.z], 0.051, cane)
      for (let j = 0; j < 8; j++) f.beam(line(j / 8), line((j + 1) / 8), 0.017, charcoal)
      const [u, v, w] = line(0.5)
      star(new Frame(g, 3), -w, v - 0.571, u, 0.606, dyes[order++ % 8])
    }
  }
}

export function tanawan(g: Geometry) {
  const f = new Frame(g)
  const x = 4.79,
    z = -4.672
  f.box(x, -0.24, z, 7.75, 0.33, 3.43, 0xc08454, concrete)
  for (let j = 0; j < 11; j++) {
    const u = x + (j - 5) * 0.598
    const a = Math.abs(j - 5)
    f.box(u, 0.08, z, 0.58, 1.04 + 0.148 * a, 0.28, dyes[(j + 5) % 8], concrete)
    f.box(u, 1.03 + 0.148 * a, z, 0.55, 0.09, 0.319, ivory)
  }
  const front = new Frame(g, 2)
  sign(front, districtSign("hill"), -x, 0.224, -z - 0.186, 3.177, 0.747)
  for (let j = -6; j <= 6; j++) {
    const a = (j * TAU) / 26
    const p = (r: number): XYZ => [x + r * Math.sin(a), 1.661 + r * Math.cos(a), z]
    f.beam(p(2.33), p(j % 2 ? 3.1 : 3.54), 0.146, gold)
  }
  hoop(f, x, 1.661, z, 2.39, 0.141, 0xf29c39, 32)
  for (let j = 0; j < 5; j++) {
    paintTin(f, x + 2.12 + j * 0.286, 0.09, z + 0.427 + (j % 2) * 0.323, dyes[j + 2])
    f.beam(
      [x + 2.09 + j * 0.29, 0.34, z + 0.427 + (j % 2) * 0.323],
      [x + 1.946 + j * 0.29, 0.978, z + 0.621 + (j % 2) * 0.323],
      0.021,
      timber,
    )
  }
}

function loom(f: Frame, x: number, z: number) {
  for (const d of [-1, 1]) {
    for (const s of [-1, 1]) f.box(x + s * 1.293, 0, z + d * 0.77, 0.162, 2.123, 0.143, cane)
    f.beam([x - 1.346, 1.07, z + d * 0.77], [x + 1.346, 1.07, z + d * 0.77], 0.113, timber)
    f.beam([x - 1.346, 2.038, z + d * 0.77], [x + 1.346, 2.038, z + d * 0.77], 0.069, cane)
    f.beam([x + d * 1.293, 2.038, z - 0.77], [x + d * 1.293, 2.038, z + 0.77], 0.07, cane)
  }
  for (let j = -16; j <= 16; j++) {
    const u = x + j * 0.069
    f.beam([u, 1.07, z - 0.77], [u, 1.07, z + 0.77], 0.019, j % 3 === 0 ? gold : ivory)
    f.beam([u, 1.071, z], [u, 1.684, z], 0.015, timber)
  }
  f.beam([x - 1.182, 1.669, z], [x + 1.182, 1.669, z], 0.054, cane)
  for (let j = -4; j <= 4; j++) {
    f.panel(x + j * 0.245, 0.131, z - 0.881, 0.246, 0.925, j % 2 === 0 ? pink : gold, fabric)
    f.box(x + j * 0.248, 1.058, z - 0.41, 0.25, 0.021, 0.703, j % 2 === 0 ? pink : gold, plaster)
  }
}

export function tina(g: Geometry) {
  const f = new Frame(g)
  for (const [j, { x, z, side: d, vat: u }] of dyeFrames.entries()) {
    const c = dyes[j]
    g.loft(
      [
        [0.12, 0.81, 0.81, u, z],
        [1.194, 0.891, 0.891, u, z],
        [1.28, 0.94, 0.94, u, z],
        [1.35, 0.92, 0.92, u, z],
        [1.35, 0.857, 0.857, u, z],
        [1.06, 0.8, 0.8, u, z],
        [1, 0.79, 0.79, u, z],
        [1, 0, 0, u, z],
      ],
      0x955739,
      12,
      wood,
    )
    for (const y of [0.36, 0.989])
      g.loft(
        [
          [y, 0.9, 0.9, u, z],
          [y + 0.064, 0.912, 0.912, u, z],
        ],
        charcoal,
        12,
      )
    f.beam([u - d * 0.49, 1, z + 0.54], [u + d * 0.696, 2.179, z + 0.61], 0.041, cane)
    // Keep the loom's posts and hanging cloth clear of the opening.
    const a = x - 4.25,
      b = x + 4.25,
      h = 5.091 + (j % 3) * 0.461
    for (const sq of [a, b]) f.beam([sq, 0, z], [sq, h + 0.267, z], 0.091, timber)
    f.beam([a - 0.35, h, z], [b + 0.35, h, z], 0.071, cane)
    const edge = (t: number, v: number): XYZ => [
      a + (b - a) * t,
      h - Math.sin(t * Math.PI) * 1.383,
      z + v - t * 1.41 + 0.69,
    ]
    for (let i = 0; i < 10; i++) {
      const next = (i + 1) / 10,
        t = i / 10
      f.face(
        [edge(t, -1.053), edge(t, 1.053), edge(next, 1.053), edge(next, -1.053)],
        [0, -1, 0.43],
        c,
        fabric,
      )
      for (const s of [-1, 1]) {
        const ribbon = (t: number, v: number): XYZ => {
          const [px, y, pz] = edge(t, v)
          return [px, y - 0.033, pz]
        }
        f.face(
          [ribbon(t, 0.65 * s), ribbon(t, 0.809 * s), ribbon(next, 0.809 * s), ribbon(next, 0.65 * s)],
          [0, -1, 0.428],
          j % 2 ? ivory : gold,
          fabric,
        )
      }
    }
    const hanging = new Frame(g, d < 0 ? 1 : 3)
    const m = -z * d,
      depth = u * d + 0.891
    hanging.panel(m, 1.377, depth, 1.644, h - 1.36, c, fabric)
    for (let k = 0; k < 5; k++) {
      const y = 1.72 + k * 0.563
      hanging.face(
        [
          [m - 0.477, y, depth - 0.057],
          [m, y - 0.238, depth - 0.057],
          [m + 0.477, y, depth - 0.057],
          [m, y + 0.244, depth - 0.057],
        ],
        [0, 0, -1],
        k % 2 ? ivory : gold,
        fabric,
      )
    }
    if (j === 0) continue
    spool(f, x - d * 2.934, 0, z, 0.377, dyes[(j + 2) % 8])
    spool(f, x - d * 2.437, 0, z + 0.721, 0.286, c)
  }
  loom(f, -6.38, -3.44)
  loom(new Frame(g, 2), -6.837, -5)
  const entrance = new Frame(g, 2)
  entrance.box(2.68, 4.374, -11.71, 4.75, 1.38, 0.151, 0x5f2041)
  sign(entrance, 54, 2.68, 4.427, -11.817, 4.612, 1.26)
}

export function amihan(g: Geometry) {
  const f = new Frame(g)
  // One family has the old reel. The other kites rise from individual stakes.
  const flights = [
    [5, 2, 15, 23, 8, 2.41],
    [0, 4, 11, 16, 1, 1.381],
    [-6, 6, 13, 29, -11, 1.92],
    [-12, 3, 29, 33, 11, 2.167],
    [11, 5, 25, 17, 16, 1.782],
    [-11, -9, 9, 14, -16, 1.24],
    [14, -6, 26, 26, -14, 1.421],
    [-8, 7, 11, 21, 29, 1.357],
    [4, -10, 12, 25, -31, 1.62],
  ]
  for (const [j, [x, z, u, y, v, r]] of flights.entries()) {
    const c = dyes[(j + 5) % 8]
    f.beam([x, -0.26, z], [x + 0.232, 1.692, z], 0.068, timber)
    spool(f, x - 0.32, 0.031, z, 0.354, c)
    const p = (t: number): XYZ => [
      x + 0.18 + t * (u - x - 0.18),
      1.31 + (y - 1.31) * t - 4 * t * (1 - t),
      z + (v - z) * t,
    ]
    const lineStart = g.positions.length / 3
    for (let i = 0; i < 8; i++) f.beam(p(i / 8), p((i + 1) / 8), 0.023, ivory)
    const kiteStart = g.positions.length / 3
    kite(new Frame(g, 3), -v, y, u, r, c)
    // The integer part chooses the kite. The fraction weights its string.
    for (let i = lineStart; i < g.positions.length / 3; i++) {
      const pull = i >= kiteStart ? 1 : Math.max(0, Math.min(1, (g.positions[3 * i + 1] - 1.31) / (y - 1.31)))
      g.colors[4 * i + 3] = flight + j + 0.25 * pull
    }
  }
  const side = new Frame(g, 3)
  side.box(-2.26, 0, 4.942, 4.924, 0.865, 1.212, 0xb8784b)
  for (let i = 0; i < 5; i++) {
    const x = -4.131 + i * 0.946
    spool(side, x, 0.871, 5.029, 0.331, dyes[i])
    kite(side, x, 2.12, 5.479, 0.517, dyes[i + 3], false)
  }
  sign(side, districtSign("kites"), -2.26, 0.124, 4.252, 2.576, 0.694)
}
