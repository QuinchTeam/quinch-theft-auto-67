import type { Material } from "@babylonjs/core/Materials/material.js"
import { Geometry, TAU, type XYZ } from "../geometry.js"
import { Frame, plaster, light } from "../architecture.js"
import { at, column, disc, ring } from "../baguio/details.js"
import { plazaArt } from "../../../../shared/bgc/city.js"
import { cityY, highStreet } from "../../../../shared/bgc/roads.js"
import { colours } from "./furniture.js"
import { board } from "./signs.js"
import { brass, zinc, ink, marble } from "./towers.js"
import type { BlockModel } from "./district.js"

const sea = 0x32b7bc,
  lemon = 0xffc047,
  terracotta = 0xc9724a,
  jade = 0x288060

function goal(f: Frame) {
  for (const s of [-1, 1]) {
    f.box(s * 6.31, 0, -0.81, 0.23, 2.89, 0.23, marble)
    f.beam([s * 6.31, 2.81, -0.81], [s * 6.31, 0, 0.83], 0.091, zinc)
  }
  f.box(0, 2.72, -0.81, 12.84, 0.24, 0.23, marble)
  for (let i = -14; i <= 14; i++) f.beam([i * 0.44, 2.79, -0.69], [i * 0.44, 0.01, 0.78], 0.029, marble)
  for (let i = 0; i <= 8; i++) f.box(0, 0.08 + 0.33 * i, 0.79 - i * 0.178, 12.73, 0.037, 0.044, marble)
}
function art(f: Frame, index: number, near: boolean) {
  switch (index) {
    case 0:
      column(f, 0, 0, 0, 0.44, 4.82, ink)
      column(f, 0, 0.44, 0, 0.34, 4.63, zinc)
      column(f, 0, 0.78, 0, 2.97, 0.29, brass)
      f.oval([0, 4.4, 0], [1.36, 1.36, 1.36], lemon, 16, light)
      for (let i = 0; i < 8; i++) ring(f, 0, 0.82, 0, 1.28 + i * 0.44, 0.047, brass)
      break
    case 1:
      // A braided steel trunk with a canopy of copper leaves.
      column(f, 0, 0, 0, 0.6, 3.04, marble)
      for (let j = 0; j < 7; j++) {
        let prev: XYZ = [0, 0.54, 0]
        for (let k = 0; k <= 10; k++) {
          const a = (j * TAU) / 7 + k * 0.36,
            r = 0.36 + 3.51 * (k / 10) ** 3
          const p: XYZ = [r * Math.cos(a), 0.8 + 0.69 * k, r * Math.sin(a)]
          f.beam(prev, p, 0.16, k % 2 ? brass : jade)
          prev = p
        }
        f.oval(prev, [1.58, 0.53, 1.29], j % 2 ? 0x82a268 : jade, 7)
      }
      break
    case 2:
      // A twisting victory ribbon above the running oval.
      column(f, 0, 0, 0, 0.93, 3.26, ink)
      for (let j = 0; j < 3; j++) {
        let q: XYZ = [0, 0.61, 0]
        for (let i = 0; i <= 19; i++) {
          const a = i * 0.369 + (j * TAU) / 3
          const next: XYZ = [(1.46 + 0.098 * i) * Math.cos(a), 1 + i * 0.49, 2.4 * Math.sin(a)]
          f.beam(q, next, 0.289, [0xf68439, brass, sea][j])
          q = next
        }
      }
      f.oval([0, 11.35, 0], [1.23, 1.23, 1.23], 0xffc657, 10, light)
      break
    case 3:
      // Terra 28th. A painted number-block installation.
      f.box(0, 0.03, 0, 13.81, 0.4, 11.96, jade)
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 6; j++) {
          const k = i + j * 7
          const h = [1.28, 1.96, 0.72, 2.89, 1.84, 1.11, 3.79][(i + 3 * j) % 7]
          f.box(i * 1.91 - 5.73, 0.4, j * 1.91 - 4.78, 1.87, h, 1.87, colours[k % 8])
          if (near) disc(f, i * 1.91 - 5.73, h + 0.431, j * 1.91 - 4.78, 0.47, marble, plaster, 8)
        }
      break
    case 4:
      f.box(0, 0.12, 0, 14.86, 0.26, 2.89, ink)
      for (let n = -3; n <= 3; n++) {
        const h = 3.26 + 0.61 * Math.cos(n)
        column(f, n * 2.29, 0.31, 0, h, 0.127, zinc)
        if (n < 3) f.beam([n * 2.29, h + 0.21, 0], [n * 2.29 + 2.29, h + 0.21, 0], 0.115, lemon)
        for (let k = 0; k < 3; k++) f.box(n * 2.29, 1.18 + k * 0.59, 0, 1.93, 0.171, 1.49, colours[n + 4])
      }
      break
    case 5:
      column(f, 0, 0, 0, 0.4, 2.48, zinc)
      for (let i = 0; i < 12; i++)
        at(f.g, 0, i * 0.55 + 0.4, 0, i * 0.34, (s) => {
          s.box(0, 0, 0, 4.33, 0.53, 1.74, colours[(i + 1) % 8], plaster)
        })
      break
    case 6:
      column(f, 0, 0, 0, 0.42, 2.49, ink)
      for (let k = 0; k < 5; k++) {
        const h = [2.48, 5.15, 7.5, 6.14, 3.41][k]
        const x = (k - 2) * 1.14
        for (const s of [-1, 1]) {
          const end: XYZ = [x, h, 0.89 * s]
          f.beam([0, 0.26, 0], end, 0.177, brass)
          f.oval(end, [0.57, 0.57, 0.57], s === 1 ? terracotta : sea, 7)
        }
      }
      break
    case 7:
    case 8:
      at(f.g, 0, 0, 0, index === 8 ? Math.PI : 0, goal)
      if (index === 7) {
        f.box(0, 2.96, 0, 5.65, 1.93, 0.19, ink)
        board(f, "Turf", 0, 3.06, -0.108, 5.41, 1.74)
      }
  }
}

export function civicArt(): BlockModel[] {
  return plazaArt.map(([x, z, w, d], i) => ({
    name: ["Orrery", "Arbor", "Ribbon", "Colour blocks", "Track", "Spectrum", "Spindles", "Goal N", "Goal S"][
      i
    ],
    x,
    z,
    y: cityY,
    angle: 0,
    reach: Math.max(w, d),
    dense: true,
    build: (g, d) => art(new Frame(g), i, d === 2),
  }))
}
function planets(m: Material) {
  const bodies = [0xac8f6b, 0xe8bc59, 0x45a7db, 0xda6543, 0xe39f65, 0xfcdd89, 0x83c6ca, 0x34429a]
  const pieces = bodies.map((tint, i) => {
    const g = new Geometry(),
      f = new Frame(g)
    const r = [0.177, 0.243, 0.311, 0.214, 0.61, 0.564, 0.389, 0.37][i]
    const radius = 1.92 + i * 0.537
    for (let j = 0; j < 32; j++) {
      const p = (k: number): XYZ => [
        radius * Math.cos((k * TAU) / 32),
        0.54 * Math.sin((k * TAU) / 16 + i),
        radius * Math.sin((k * TAU) / 32),
      ]
      f.beam(p(j), p(j + 1), 0.024, brass)
    }
    const y = 0.54 * Math.sin(i)
    f.oval([radius, y, 0], [r, r, r], tint, 9)
    if (i === 5 || i === 6) ring(f, radius, y, 0, 0.91, 0.05, i === 5 ? lemon : marble)
    if (i === 2) f.oval([radius + 0.29, y + 0.241, 0], [0.088, 0.088, 0.088], marble, 5)
    const mesh = g.mesh("Discovery Park • orbit", m)
    mesh.position.set(764, cityY + 4.44, 1045)
    return mesh
  })
  return (visible: boolean, t: number, mode: number) => {
    for (const [i, p] of pieces.entries()) {
      p.setEnabled(visible)
      if (!visible) continue
      p.rotation.x = 0.52 * Math.cos(i + 0.752)
      p.rotation.y = i * 2.51 + (t * [0.116, 1.46, -0.77][mode]) / (1 + 0.89 * i)
      p.rotation.z = 0.44 * Math.sin(i * 0.839)
    }
  }
}

function fountain(m: Material) {
  const basin = new Geometry(),
    base = new Frame(basin)
  disc(base, 0, 0.022, 0, 6.76, brass, plaster, 36)
  disc(base, 0, 0.036, 0, 6.44, 0x326572, plaster, 36)
  disc(base, 0, 0.049, 0, 5.71, 0x396e7a, plaster, 36)
  for (const r of [1.61, 3.86, 5.13]) ring(base, 0, 0.063, 0, r, 0.052, 0xa6ecf1, false, 36)
  const floor = basin.mesh("High Street • splash pad", m)
  floor.position.set(1172, cityY, highStreet)
  const jets = Array.from({ length: 14 }, (_, i) => {
    const g = new Geometry(),
      f = new Frame(g)
    for (let j = 0; j < 2; j++) {
      const depth = j === 0 ? 5.12 : 1.61
      const height = j === 0 ? 1 : 0.73
      const p = (k: number): XYZ => [
        j === 0 ? 0.64 * k : 0,
        0.11 + 4 * k * (1 - k) * height,
        depth + (j === 0 ? -3.51 : 1.18) * k,
      ]
      for (let k = 0; k < 10; k++) f.beam(p(k / 10), p((k + 1) / 10), 0.062, k % 2 ? 0x93e7e7 : 0x5dc8e1)
      for (const k of [0.1, 0.27, 0.85, 0.96]) {
        const [x, y, z] = p(k)
        f.oval([x + 0.182, y, z + 0.21], [0.069, 0.041, 0.06], marble, 4, light)
      }
      f.oval([0, 0.09, depth], [0.16, 0.05, 0.16], i % 2 ? 0x81f6dc : 0xeef4e4, 7, light)
    }
    const mesh = g.mesh("High Street • arcing jets", m)
    mesh.position.copyFrom(floor.position)
    mesh.rotation.y = (TAU * i) / 14
    return mesh
  })
  return (visible: boolean, t: number, mode: number) => {
    floor.setEnabled(visible)
    for (const [i, p] of jets.entries()) {
      p.setEnabled(visible)
      if (!visible) continue
      const wave = [
        1.69 + 0.71 * Math.sin(i * 0.898 - t * 1.72),
        1.63 + 3.89 * (0.5 + 0.5 * Math.sin(i * 1.346 + t * 2.83)) ** 2,
        2.39 + 2.09 * Math.cos(i * Math.PI + t * 2.08),
      ][mode]
      p.scaling.y = wave
    }
  }
}
export function cityShows(m: Material) {
  const water = fountain(m),
    orbit = planets(m)
  return (x: number, y: number, z: number, t: number, modes: ReadonlyMap<string, number>) => {
    orbit(Math.hypot(x - 764, z - 1045, y - cityY) < 145, t, modes.get("orrery") ?? 0)
    water(Math.hypot(x - 1172, z - highStreet, y - cityY) < 165, t, modes.get("fountain") ?? 0)
  }
}
