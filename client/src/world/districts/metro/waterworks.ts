import { canalZ, culvert, floodway } from "../../../../../shared/metro/estero.js"
import type { ManilaDeck, Quay } from "../../../../../shared/metro/transit.js"
import { Frame, concrete, light, metal } from "../../../rendering/frame.js"
import type { Detail } from "../../../rendering/lod.js"
import { finish } from "./material.js"
import { label } from "./signs.js"

const iron = 0x443437,
  slate = 0x252837,
  cream = 0xffdfa5,
  orange = 0xff7234
const steel = 0x8a8279,
  brass = 0xb06738,
  green = 0x6effc4

export function sluice(f: Frame, w: number, d: Detail) {
  for (const side of [-1, 1]) {
    const u = side * 5.86
    f.box(u, 3.46, 0, 0.29, 3.05, 0.37, iron, metal)
    f.box(u, 0.1, 1.53, 0.34, 0.28, 0.32, orange, light)
    f.box(u, 3.49, 0, 0.41, 0.26, 0.5, cream, finish.neon)
    f.box(u, 4.66, 0, 0.45, 0.45, 0.58, slate, metal)
    f.box(0, -0.21, side * 1.64, w, 0.23, 0.18, orange, metal)
  }
  f.box(0, 4.73, 0, 11.9, 0.49, 0.53, iron, metal)
  f.box(0, 3.93, 0, 4.37, 1.67, 0.26, slate, metal)
  for (const a of [0, 2]) label(new Frame(f.g, a), "BYPASS", 0, 4.03, -0.15, 4.1, 1.48)
  if (d === 2) for (let i = -18; i <= 18; i++) f.box(0.403 * i, 0.01, 0, 0.12, 0.028, 3.21, steel, metal)
}

// Roof reinforcement, suspended cable trays and effluent conduits. The
// central canal has two open mouths and the flood bypass branches north.
export function drain(f: Frame, p: ManilaDeck, d: Detail) {
  const canal = p.z === canalZ
  const cross = p.z === floodway.z
  const sideWidth = canal ? 13.6 : 5.35
  const w = p.width,
    length = cross || canal ? w : p.depth
  const rail = new Frame(f.g, cross || canal ? 0 : 1)
  for (const s of [-1, 1]) {
    const u = sideWidth * s
    rail.box(0, -1.05, u, length, 0.37, 0.51, iron, metal)
    rail.box(0, -1.13, u, length * 0.42, 0.08, 0.26, s > 0 ? green : cream, light)
    if (d === 2) {
      for (let i = 0; i < 2; i++) {
        const z = u + s * (i ? 1.9 : 0.93),
          y = i ? -1.61 : -1.49
        rail.g.tube(
          rail.at(-length * 0.5, y, z),
          rail.at(length * 0.5, y, z),
          0.36,
          0.36,
          i ? 0x4c555a : 0x8b482b,
          8,
          finish.pipe,
          finish.pipe,
        )
        for (let j = -1; j <= 1; j++) {
          const x = (j * length) / 3
          rail.g.tube(
            rail.at(x - 0.067, y, z),
            rail.at(x + 0.067, y, z),
            0.42,
            0.42,
            i ? slate : brass,
            8,
            metal,
            metal,
          )
          rail.box(x, -1.43, z, 0.12, 0.77, 0.13, steel, metal)
        }
      }
      const x = length * 0.31
      rail.box(x, -1.19, u + s * 0.77, 0.2, 0.49, 4.57, slate, metal)
      rail.box(-x, -1.19, u + s * 0.77, 0.2, 0.49, 4.57, slate, metal)
      rail.g.tube(
        rail.at(x, -1.01, u + 2 * s),
        rail.at(x, -3.6, u + s * 3.39),
        0.149,
        0.149,
        steel,
        6,
        metal,
        metal,
      )
    }
  }
  if (!canal) return
  const end = p.x - w * 0.5 < culvert.west + 0.1 ? -1 : p.x + w * 0.5 > culvert.east - 0.1 ? 1 : 0
  if (!end) return
  const gateway = new Frame(f.g, end === 1 ? 1 : 3, w * 0.5)
  gateway.box(0, -1.75, -0.12, 37.4, 1.72, 0.54, 0x554b48, concrete)
  gateway.box(0, -1.77, -0.394, 36.94, 0.07, 0.11, orange, finish.neon)
  const name = end === 1 ? "ILALIM 02" : "ILALIM 01"
  label(gateway, name, 0, -1.55, -0.41, 7.32, 1.42)
  for (const s of [-1, 1]) {
    gateway.g.tube(
      gateway.at(s * 10, -1.54, -0.24),
      gateway.at(s * 18.28, -4.16, -0.24),
      0.2,
      0.2,
      slate,
      7,
      metal,
      metal,
    )
    gateway.box(s * 13.46, -0.79, -0.39, 1.12, 0.38, 0.36, orange, finish.warning)
    if (d === 2)
      for (let n = 0; n < 8; n++)
        gateway.panel((4.89 + n * 0.78) * s, -1.44, -0.401, 0.41, 1.21, n % 2 ? slate : cream, metal)
  }
}

function grate(f: Frame, x: number) {
  const y = 3.04
  // The mouth is inset behind wire bars and a ring of bolt heads.
  f.g.tube(f.at(x, y, 0.09), f.at(x, y, -0.27), 1.54, 1.49, 0x775849, 14, finish.pipe, finish.pipe)
  f.oval([x, y, -0.277], [1.42, 1.42, 0.026], 0x171923, 14, metal)
  for (let i = -4; i <= 4; i++) {
    const h = Math.sqrt(1.42 ** 2 - (i * 0.31) ** 2)
    f.box(x + i * 0.31, y - h, -0.343, 0.084, h * 2, 0.09, 0x665c55, metal)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    f.box(x + Math.cos(a) * 1.46, y + Math.sin(a) * 1.46 - 0.052, -0.314, 0.11, 0.11, 0.075, steel, metal)
  }
}

function pump(f: Frame, x: number) {
  const y = 2.76
  f.box(x, 1.12, -0.17, 2.63, 3.56, 0.32, 0x38413e, finish.panel)
  f.g.tube(f.at(x, y, -0.31), f.at(x, y, -0.58), 0.32, 0.21, brass, 8, metal, metal)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      b = a + Math.PI / 6
    const u = f.at(x + 0.78 * Math.cos(a), y + 0.78 * Math.sin(a), -0.54)
    const v = f.at(x + 0.78 * Math.cos(b), y + 0.78 * Math.sin(b), -0.54)
    f.g.tube(u, v, 0.067, 0.067, orange, 5, metal, metal)
    if (i % 3 === 0) f.g.tube(f.at(x, y, -0.54), u, 0.04, 0.04, orange, 5, metal, metal)
  }
  f.box(x, 4.11, -0.36, 1.34, 0.13, 0.09, green, light)
}

export function gallery(f: Frame, p: Quay, d: Detail) {
  const w = p.width
  const lamp = p.index % 4 === 1 ? orange : green
  f.box(0, 1.21, -0.071, w, 0.22, 0.15, 0x394633, finish.algae)
  f.box(-w * 0.46, 0.41, -0.17, 0.31, 6.84, 0.36, steel, concrete)
  f.box(0, 6.23, -0.21, w, 0.28, 0.45, 0x6d4438, finish.pipe)
  f.box(0, 5.96, -0.29, w * 0.32, 0.14, 0.39, lamp, finish.neon)
  if (d !== 2) return
  const byExit =
    !p.covered &&
    Math.abs(p.z - canalZ) < 24 &&
    [culvert.west, culvert.east].some((x) => Math.abs(x - p.x) < 39)
  const key = byExit ? "LABAS" : p.covered ? ["BABALA", "BYPASS", "BOMBA", "ESTERO"][p.index % 4] : "ESTERO"
  const x = w * 0.228
  if (w > 10) {
    if (p.index % 4 === 1) grate(f, -x)
    else if (p.index % 4 === 2 && p.covered) pump(f, -x)
    else {
      f.box(-x, 2.42, -0.059, 2.81, 1.61, 0.104, slate, finish.vent)
      for (const s of [-1, 1]) f.box(-x + s * 1.38, 2.45, -0.126, 0.09, 1.56, 0.05, brass, metal)
    }
    for (let j = 0; j < 8; j++)
      f.box(w * 0.42, 1.01 + j * 0.54, -0.067, j % 2 ? 0.27 : 0.56, 0.094, 0.15, cream, metal)
  }
  label(f, key, w > 10 ? x * 0.65 : 0, 3.04, -0.04, 3.3, 1.24)
  for (const s of [-1, 1]) f.box(w * 0.369 * s, 0.78, -0.086, 0.13, 5.43, 0.17, 0x8f6c59, metal)
}
