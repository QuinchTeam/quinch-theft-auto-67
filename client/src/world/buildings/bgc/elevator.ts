import type { Material } from "@babylonjs/core/Materials/material.js"
import { Geometry, TAU } from "../../../rendering/geometry.js"
import { Frame, light, plaster, planks } from "../../../rendering/frame.js"
import { at, column, disc, ring } from "../../props/fixtures.js"
import { shrub } from "../../vegetation/foliage.js"
import { lift, meridian, skyDeck, telescope } from "../../../../../shared/bgc/blocks.js"
import { roofBoxes } from "../../../../../shared/bgc/city.js"
import { board } from "../../props/signs/bgc.js"
import { brass, marble, ink, zinc } from "../../palettes/bgc.js"

const gold = 0xffcf82,
  teal = 0x7af0dd,
  indigo = 0x162f46,
  metal = 34

// The south-facing glass shaft runs outside the tower. Both doors face
// north, toward the carpet in the lobby and the roof garden above.
export function landing(g: Geometry, roof: boolean) {
  const f = new Frame(g)
  for (const side of [-1, 1]) {
    f.box(side * 3, 0, 3, 1.93, 4.66, 0.44, indigo, plaster)
    f.box(side * 2.06, 0.08, 3.24, 0.19, 4.18, 0.2, brass, metal)
    for (let j = 0; j < 5; j++) f.box(side * (2.47 + j * 0.3), 0, 3.24, 0.042, 4.55, 0.12, zinc, metal)
    f.box(side * 2.77, 0.98, 3.42, 0.65, 0.91, 0.16, ink, plaster)
    for (const h of [1.22, 1.58])
      f.oval([side * 2.77, h, 3.528], [0.115, 0.115, 0.04], h > 1.4 === roof ? brass : teal, 10, light)
    f.box(side * 2.77, 1.925, 3.331, 0.64, 0.068, 0.31, teal, light)
  }
  f.box(0, 3.46, 3, 8, 1.25, 0.65, indigo, plaster)
  f.box(0, 3.42, 3.33, 4.22, 0.07, 0.06, gold, light)
  f.box(0, 0, 3.27, 4, 0.08, 0.32, brass, metal)
  f.box(0, 0.05, 4.89, 5.14, 0.05, 2.91, indigo, plaster)
  const rev = new Frame(g, 2)
  board(rev, roof ? "Exit" : "Lift", 0, 3.53, -3.363, 4.9, 1.09)
  if (!roof) {
    f.box(0, 4.7, 3, 7.82, 3.24, 0.61, ink, plaster)
    board(rev, "Meridian One", 0, 5.05, -3.33, 6.3, 2.1)
  } else {
    f.box(0, 4.55, 2.9, 9.34, 0.28, 2.3, brass, metal)
    f.box(0, 4.83, 2.9, 9.55, 0.2, 2.42, ink, plaster)
    board(f, "Roof", 0, 3.6, -3.38, 5.2, 1.1)
  }
}

function skyGarden(g: Geometry) {
  const f = new Frame(g)
  // Radiating inlay and compass points align with the island's north.
  f.box(0, 0.005, 0, 59.93, 0.05, 49.92, 0xcac6b9, planks)
  disc(f, 0, 0.081, 0, 9.5, ink, plaster, 64)
  disc(f, 0, 0.095, 0, 9.25, 0x344e5b, plaster, 64)
  for (const r of [1.6, 6.2, 9.03]) ring(f, 0, 0.101, 0, r, 0.065, brass, false, 56)
  for (let i = 0; i < 32; i++) {
    at(g, 0, 0.113, 0, (i * TAU) / 32, (t) => {
      const l = i % 8 === 0 ? 7.95 : i % 4 === 0 ? 5.8 : 3.57
      if (i % 2 === 0)
        for (const s of [-1, 1])
          t.face(
            [
              [0, 0, 0],
              [s * (i % 4 ? 0.41 : 0.94), 0, 1.45],
              [0, 0, l],
            ],
            [0, 1, 0],
            s === -1 ? 0xffe8b3 : brass,
          )
      t.box(0, 0, 8.59, i % 4 ? 0.06 : 0.16, 0.05, i % 4 ? 0.31 : 0.7, gold, light)
    })
  }
  // The parapet and fixtures use the same widths and corners as collision.
  for (const [i, [x, z, w, d, h]] of roofBoxes.entries()) {
    if (i < 4) {
      const ns = d > w
      const span = ns ? d : w
      at(g, x, 0.03, z, ns ? Math.PI / 2 : 0, (r) => {
        for (const y of [0.03, 0.49, 0.86, 1.29])
          r.box(0, y, 0, span, y < 0.1 ? 0.19 : 0.07, 0.19, ink, metal)
        r.box(0, h - 0.11, 0, span, 0.11, 0.3, brass, metal)
        const count = Math.floor(span / 3.3)
        for (let n = 0; n <= count; n++)
          r.box(span * (n / count - 0.5), 0.1, 0, 0.16, h - 0.1, 0.19, zinc, metal)
        r.box(0, 0.19, 0, span, 0.04, 0.22, gold, light)
      })
    } else if (w === 9) {
      f.box(x, 0.15, z, w - 0.6, 0.45, 0.86, ink, plaster)
      f.box(x, 0.65, z + 0.4, w, 0.54, 0.32, 0x865536)
      for (let j = -2; j <= 2; j++) f.box(x, 0.56, z + j * 0.24, w, 0.14, 0.22, 0xbb804e)
    } else if (w > 2) {
      f.box(x, 0.1, z, w - 0.29, 0.71, d - 0.29, indigo, plaster)
      f.box(x, 0.81, z, w, 0.15, d, marble, plaster)
      f.box(x, 0.96, z, w - 0.3, 0.05, d - 0.27, 0x354a3a)
      const count = Math.ceil(w)
      for (let n = 0; n < count; n++) {
        const u = x + w * ((n + 0.5) / count - 0.5)
        shrub(
          f,
          [u, 1.42, z],
          [0.81, 0.54, 0.48 * d],
          n % 2 ? 0x316d55 : 0x638846,
          2,
          n % 2 ? 0xff8470 : 0xffce64,
        )
      }
    }
  }
  // Brass binoculars on a rotating pedestal.
  at(g, telescope.x - meridian.x, 0.08, telescope.z - meridian.z, 0.23, (s) => {
    column(s, 0, 0, 0, 0.15, 0.61, ink)
    column(s, 0, 0.14, 0, 1.37, 0.17, zinc)
    column(s, 0, 1.25, 0, 0.26, 0.244, brass)
    for (const a of [-1, 1]) {
      const x = a * 0.21
      s.beam([x, 1.5, 0.44], [x, 1.71, -0.44], 0.22, ink)
      s.beam([x, 1.55, 0.22], [x, 1.7, -0.5], 0.236, brass)
      s.beam([x, 1.7, -0.5], [x, 1.71, -0.53], 0.208, 0x3da2b2)
      s.beam([x, 1.5, 0.43], [x, 1.49, 0.61], 0.13, zinc)
    }
  })
  // The open north edge faces the sky parade.
  at(g, 0, 0, 20, 0, (r) => {
    r.box(0, 0.09, 0, 4.25, 1.24, 1.12, indigo, metal)
    r.box(0, 1.31, 0, 4.4, 0.09, 1.16, brass, metal)
    r.box(0, 0.18, -0.57, 4.25, 0.06, 0.057, teal, light)
    board(r, "Parade", 0, 0.29, -0.595, 4.03, 0.95)
    for (let i = -4; i <= 4; i++) {
      column(r, i * 0.413, 1.39, 0, 0.113, 0.148, ink)
      column(r, i * 0.413, 1.49, 0, 0.045, 0.118, i === 0 ? 0xff746d : i % 2 ? gold : teal, light)
    }
  })
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) f.box(s * 2.83, 0.092, 11 + i * 2, 0.169, 0.02, 1.37, teal, light)
  at(g, 17, 0, -26.5, 0, (r) => landing(r.g, true))
}

function cabin(m: Material) {
  const g = new Geometry(),
    f = new Frame(g)
  f.box(0, -0.34, 0, 7.44, 0.43, 6.13, zinc, metal)
  f.box(0, 0.082, 0, 7.29, 0.037, 6.06, 0xbaa587, planks)
  f.box(0, 4.05, 0, 7.53, 0.36, 6.08, ink, plaster)
  f.box(0, 3.98, 0, 6, 0.12, 4.8, 0xffe7b2, light)
  for (const s of [-1, 1]) {
    f.box(s * 3.63, 0.04, 0, 0.17, 4.2, 6.1, indigo, plaster)
    f.box(s * 3.51, 0.1, -2.97, 0.25, 4.15, 0.21, brass, metal)
    f.box(s * 3.38, 0.1, -2.97, 0.058, 4.15, 0.1, gold, light)
    f.box(s * 3.52, 1.04, 0, 0.23, 0.13, 6.12, brass, metal)
    f.box(s * 2.81, 0.02, 2.65, 1.75, 4, 0.21, zinc, metal)
    f.box(s * 2.35, 0.09, -2.97, 0.051, 3.92, 0.074, zinc, metal)
    for (const y of [-0.14, 4.17]) f.box(0, y, s * 3.08, 7.41, 0.168, 0.09, teal, light)
  }
  f.box(0, 0.103, -2.93, 7.3, 0.28, 0.2, ink, metal)
  f.box(0, 0.91, -2.83, 7.28, 0.064, 0.083, brass, plaster)
  f.box(0, 3.59, 2.65, 7.39, 0.51, 0.4, ink, plaster)
  board(f, "Lift", 0, 3.31, 2.43, 3.1, 0.68)
  return g.mesh("Meridian • moving glass elevator", m)
}

export function createLift(m: Material) {
  const out = new Geometry()
  skyGarden(out)
  const garden = out.mesh("Roof garden", m)
  garden.position.set(meridian.x, skyDeck.y, meridian.z)
  garden.freezeWorldMatrix()
  const car = cabin(m)
  const gates = [0, lift.rise].flatMap((h) =>
    [-1, 1].map((side) => {
      const g = new Geometry()
      const f = new Frame(g)
      f.box(0, 0.062, 0, 2, 3.53, 0.2, zinc, metal)
      f.box(0, 0.28, 0.12, 1.78, 2.97, 0.065, indigo, plaster)
      for (const a of [-1, 1]) f.box(a * 0.83, 0.28, 0.161, 0.067, 2.96, 0.065, brass, metal)
      f.box(0, 1.96, 0.17, 1.53, 0.076, 0.041, gold, light)
      const mesh = g.mesh("Meridian • landing doors", m)
      mesh.position.set(lift.x + side, lift.base + h, lift.doorZ - 0.17)
      return { h, side, mesh }
    }),
  )
  return (x: number, z: number, y: number, rise: number, doors: number) => {
    const d = Math.hypot(x - lift.x, z - lift.z)
    garden.setEnabled(d < 510 || y > 172)
    car.setEnabled(d < 435)
    car.position.set(lift.x, lift.base + rise, lift.z)
    for (const { mesh, h, side } of gates) {
      mesh.setEnabled(d < 270)
      mesh.position.x = lift.x + side * (1 + (Math.abs(h - rise) < 0.32 ? doors * 2.05 : 0))
    }
  }
}
