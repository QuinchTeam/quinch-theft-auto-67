import type { Part } from "../../../../../shared/smokey/sites.js"
import { concrete, glass, light, metal } from "../../../rendering/frame.js"
import { Kit } from "../../props/smokey-mountain/kit.js"
import {
  ash,
  birch,
  brass,
  frost,
  iron,
  lead,
  moss,
  ochre,
  oil,
  ore,
  red,
  rust,
  snow,
  soot,
  tin,
} from "../../palettes/smokey-mountain.js"
import { drum, junk, pallet, scrap } from "../../props/smokey-mountain/salvage.js"

function crusher(g: Kit) {
  g.box(0, -0.34, 0, 7.2, 1.68, 4.9, lead, metal)
  g.box(0, 1.31, 1.92, 6.11, 3.17, 0.69, iron, metal)
  g.box(0, 4.49, 0, 7.2, 0.83, 5.06, ochre, metal)
  g.box(0, 3.32, 0, 5.53, 0.55, 4.64, rust, metal)
  for (const s of [-1, 1]) {
    g.box(s * 3.07, 1.26, 0, 1, 3.37, 4.96, ochre, metal)
    g.pole(s * 1.51, 0.13, 3.67, 2.23, 0.49, ash, metal)
    g.box(s * 1.51, 5.78, 0.13, 1.08, 0.13, 1.06, iron, metal)
    if (!g.detail) continue
    g.pole(s * 3.07, -2.41, 0.38, 4.78, 0.26, iron, metal)
    for (const y of [1.02, 3.68]) g.pole(s * 3.07, -2.41, y, 0.26, 0.31, ash, metal)
    g.box(s * 3.21, 1.57, -2.76, 0.77, 1.33, 0.32, moss, metal)
    g.box(s * 3.21, 2.27, -2.94, 0.48, 0.41, 0.08, oil, glass)
    for (const t of [-1, 1])
      g.oval([s * 3.21 + t * 0.15, 1.95, -2.96], [0.104, 0.104, 0.071], t === 1 ? red : ochre, 5, light)
  }
  if (g.detail) {
    g.stripe(0, 3.33, -2.39, 5.26, 0.46)
    g.stripe(0, 0.72, -2.51, 6.89, 0.51, -1)
    for (let i = 0; i < 9; i++)
      g.join(junk(g.detail, i * 7 + 3, false), i * 0.53 - 2.15, 1.31, i % 2 === 0 ? -1.63 : -0.54, i * 1.76)
  }
}

function tank(g: Kit, p: Part, cold: boolean) {
  const tint = p.seed % 2 ? rust : moss
  g.g.loft(
    [
      [-0.15, 1.64, 1.64],
      [6.94, 1.64, 1.64],
      [7.85, 0.68, 0.68],
      [7.94, 0, 0],
    ],
    tint,
    14,
    metal,
  )
  g.pole(0, 0, 7.37, 1.02, 0.31, oil, metal)
  for (const y of [0.28, 4.5, 6.7]) g.pole(0, 0, y, 0.28, 1.69, iron, metal)
  if (cold)
    g.g.loft(
      [
        [6.82, 1.74, 1.74],
        [7.96, 0.63, 0.63],
        [7.99, 0, 0],
      ],
      snow,
      14,
    )
  if (!g.detail) return
  for (const s of [-1, 1]) g.box(s * 0.42, 0.06, -1.73, 0.071, 7.93, 0.086, brass)
  for (let i = 0; i < 17; i++) g.box(0, 0.54 + i * 0.43, -1.74, 0.87, 0.071, 0.081, ash, metal)
  g.pole(1.07, -1.38, 0.26, 5.62, 0.19, ore, metal)
  g.beam([1.07, 5.82, -1.38], [0.82, 6.02, -0.95], 0.18, ore)
  g.pole(1.07, -1.38, 1.31, 0.23, 0.27, tin, metal)
  g.arch(1.07, 1.42, -1.79, 0.27, 0.27, 0.051, red, 8)
  g.box(1.07, 1.4, -1.68, 0.09, 0.09, 0.51, ash)
}

function bin(g: Kit, p: Part, cold: boolean) {
  const tint = p.seed % 2 ? rust : 0x547067
  g.box(0, -0.11, 0, 5.94, 1.96, 2.83, tint, metal)
  g.box(0, 1.79, 0, 6.06, 0.25, 2.94, iron, metal)
  g.box(0, 2, 0, 5.64, 0.06, 2.56, soot)
  if (!g.detail) return
  for (let i = 0; i < 7; i++) g.box(-2.76 + i * 0.92, 0.09, -1.46, 0.12, 1.76, 0.14, ore, metal)
  g.stripe(0, 0.48, -1.58, 2.38, 0.28)
  for (let i = 0; i < 12; i++)
    g.join(junk(g.detail, p.seed + 9 * i, cold), 0.83 * (i % 6) - 2.14, 1.72, i < 6 ? -0.66 : 0.61, i * 0.71)
}

function block(g: Kit, p: Part, cold: boolean) {
  const glassWaste = p.kind === "glass"
  const rows = glassWaste ? 1 : 2
  const { width: w, depth: d } = p
  g.box(0, -0.14, 0, w, 0.51, d, ash, concrete)
  for (let k = 0; k < rows; k++) {
    const y = 0.33 + k * 1.25
    g.box(0, y, 0, w - 0.14, 1.2, d - 0.16, glassWaste ? 0x557e78 : 0x675852, metal)
    if (g.detail) {
      for (let i = 0; i < 15; i++) {
        const a = i * 0.85 + k * 13.5
        const tint = glassWaste
          ? [0x89c7b6, 0x4e777a, 0x6c9799, 0x5c989b, 0xa2c4c5][i % 5]
          : scrap[(i * 7 + p.seed) % scrap.length]
        const x = Math.sin(a) * w * 0.43
        const v = glassWaste ? 0.6 + 0.74 * Math.sin(a * 0.6) ** 2 : 0.18 + 0.29 * Math.cos(i) ** 2
        g.sheet(
          x,
          y + 0.64 * Math.cos(a * 0.57) ** 2,
          -d * 0.5 - 0.041 - i * 0.002,
          0.47,
          v,
          0.25,
          glassWaste ? 0.26 : 0,
          tint,
          glassWaste ? glass : metal,
        )
        if (glassWaste)
          g.face(
            [
              [x, y + 0.7, 0.16],
              [x + 0.42, y + 0.7, 0.55],
              [x + 0.16, y + 1.94 + Math.sin(i) * 0.43, 0.34],
            ],
            [0, 0.41, -1],
            tint,
            glass,
          )
      }
      for (const x of [-0.37, -0.14, 0.14, 0.37]) g.box(x * w, y, 0, 0.083, 1.29, d + 0.21, ash, metal)
      for (const t of [0.11, 0.83]) g.box(0, y + t, 0, w, 0.092, d + 0.27, lead, metal)
    }
  }
  if (cold) g.box(0, rows * 1.25 + 0.29, 0.13, w, 0.16, d - 0.12, snow, 0)
}

function derrick(g: Kit) {
  g.box(0, -0.19, 0, 5.84, 0.86, 5.44, iron, concrete)
  g.box(0, 0.63, 0, 4.8, 2.98, 4.31, ochre, metal)
  g.box(0, 3.56, 0, 4.18, 0.37, 4.32, lead, metal)
  g.box(1.31, 3.92, -0.94, 1.72, 1.75, 1.78, oil, glass)
  g.box(1.31, 5.64, -0.94, 2.04, 0.28, 2, ochre, metal)
  const a = -2.1,
    b = 1.04
  for (const z of [-0.78, 0.78]) {
    g.beam([a, 3.81, z], [4.77, 11.46, z], 0.18, brass)
    g.beam([b, 3.81, z], [4.77, 11.46, z], 0.18, ochre)
    g.beam([-2.22, 3.94, z], [-1.68, 8.51, z], 0.14, iron)
    g.beam([-1.68, 8.51, z], [4.77, 11.46, z], 0.064, ore)
    if (g.detail) {
      for (let i = 0; i < 6; i++) {
        const h = i / 6,
          t = (i + 1) / 6,
          u = i % 2 === 0 ? a : b,
          v = i % 2 === 0 ? b : a
        g.beam(
          [u + h * (4.77 - u), 3.81 + 7.65 * h, z],
          [v + t * (4.77 - v), 3.81 + 7.65 * t, z],
          0.072,
          rust,
        )
      }
    }
  }
  g.g.tube([4.77, 11.4, -0.86], [4.77, 11.4, 0.86], 0.35, 0.35, iron, 9)
  g.beam([4.77, 11.4, 0], [4.77, 6.85, 0], 0.053, soot)
  g.box(4.77, 6.35, 0, 0.53, 0.53, 0.51, rust, metal)
  if (!g.detail) return
  g.arch(4.77, 6.04, 0, 0.28, 0.35, 0.072, iron, 8)
  g.stripe(0, 1.18, -2.22, 4.37, 0.58)
  g.box(1.31, 4.13, -1.86, 1.45, 1.34, 0.08, tin, glass)
  g.box(1.32, 4.14, -1.97, 0.11, 1.32, 0.13, lead, metal)
  for (let i = 0; i < 7; i++) g.box(-1.63, 0.54 + i * 0.49, -2.29, 0.93, 0.084, 0.22, lead, metal)
}

function pipes(g: Kit, cold: boolean) {
  for (const [y, z] of [
    [0.63, -0.64],
    [0.63, 0.64],
    [1.69, 0],
  ]) {
    g.g.tube([-2.69, y, z], [2.69, y, z], 0.61, 0.61, y === 0.63 ? rust : tin, 10, metal)
    if (cold) g.box(0, y + 0.56, z, 5.28, 0.13, 0.62, snow, 0)
    if (!g.detail) continue
    for (const s of [-1, 1]) {
      g.g.tube([s * 2.22, y, z], [s * 2.41, y, z], 0.66, 0.66, iron, 10, metal)
      g.g.tube([s * 2.66, y, z], [s * 2.67, y, z], 0.61, 0, birch, 10)
      g.g.tube([s * 2.69, y, z], [s * 2.7, y, z], 0.53, 0, soot, 10)
    }
  }
}

function relay(g: Kit, p: Part) {
  const mast = p.kind === "mast",
    w = mast ? 1.32 : 2,
    h = p.top - 0.82
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5,
      k = new Kit(g.detail)
    k.beam([-w, 0.12, -w], [-0.3, h, -0.3], 0.138, lead)
    k.box(-w, -0.22, -w, 0.66, 0.81, 0.66, ash, concrete)
    for (let j = 0; j < 6; j++) {
      const b = w - ((w - 0.3) * j) / 6,
        t = w - ((w - 0.3) * (j + 1)) / 6
      const tint = mast && j % 2 ? red : iron
      k.beam([-b, (j * h) / 6, -b], [t, ((j + 1) * h) / 6, -t], 0.083, tint)
      if (g.detail) k.beam([b, (j * h) / 6, -b], [-t, ((j + 1) * h) / 6, -t], 0.081, tint)
      k.beam([-b, (j * h) / 6, -b], [b, (j * h) / 6, -b], 0.089, lead)
    }
    g.join(k, 0, 0, 0, a)
  }
  g.box(0, h - 0.11, 0, 1.46, 0.42, 1.44, iron, metal)
  g.box(0, h + 0.28, 0, 1.48, 0.11, 1.46, snow, 0)
  g.oval([0, h + 0.57, 0], [0.21, 0.36, 0.21], red, 6, light)
  if (mast) {
    g.pole(0, 0, h - 0.69, 1.53, 0.083, red)
    for (let i = 0; i < 3; i++) {
      g.box(0, h - 1.53 - i * 0.33, 0, 2.9 - 0.71 * i, 0.12, 0.12, snow, metal)
      g.box(0, h - 1.49 - i * 0.33, 0, 0.12, 0.12, 2.9 - 0.71 * i, red, metal)
    }
  } else {
    for (let j = 0; j < 2; j++) {
      g.box(0, h - 0.52 - j * 2.31, 0, 6.71, 0.23, 0.28, lead, metal)
      g.box(0, h - 0.29 - j * 2.31, 0, 6.78, 0.14, 0.32, snow, 0)
      for (const s of [-1, 1]) {
        g.beam([s * 2.95, h - 0.52 - j * 2.31, 0], [s * 0.32, h - 1.46 - j * 2.31, 0], 0.081, iron)
        if (!g.detail) continue
        for (let i = 0; i < 5; i++)
          g.pole(s * 3.16, 0, h - 0.69 - j * 2.31 - i * 0.17, 0.12, 0.19, tin, glass)
      }
    }
    g.beam([-3.12, h - 1.41, 0], [-2.51, 7.67, 0], 0.042, soot)
    g.beam([-2.51, 7.67, 0], [-1.97, 4.13, -1.26], 0.042, soot)
  }
}
function dish(g: Kit) {
  g.box(0, -0.21, 0, 2.89, 0.66, 2.64, iron, concrete)
  g.pole(0, 0.13, 0.43, 2.42, 0.26, lead, metal)
  g.oval([0, 2.54, 0], [0.62, 0.68, 0.62], ash, 7, metal)
  g.g.tube([0, 2.54, 0], [0, 3.23, -0.87], 0.5, 1.71, birch, 16, metal)
  g.g.tube([0, 3.23, -0.87], [0, 2.63, -0.09], 1.71, 0, frost, 16, metal)
  g.beam([0, 2.69, 0], [0, 4.21, -1.92], 0.091, iron)
  g.oval([0, 4.12, -1.79], [0.25, 0.24, 0.27], red, 6)
  if (g.detail) for (const s of [-1, 1]) g.beam([s * 1.61, 3.23, -0.91], [0, 4.21, -1.87], 0.052, ash)
}

export function plant(g: Kit, p: Part, cold: boolean) {
  switch (p.kind) {
    case "press":
      return crusher(g)
    case "silo":
      return tank(g, p, cold)
    case "bin":
      return bin(g, p, cold)
    case "bales":
    case "glass":
      return block(g, p, cold)
    case "crane":
      return derrick(g)
    case "pipe":
      return pipes(g, cold)
    case "mast":
    case "pylon":
      return relay(g, p)
    case "dish":
      return dish(g)
    case "fire":
      return drum(g, ore, false, true)
    case "drum":
      return drum(g, p.seed % 2 ? rust : tin, cold)
    case "stack": {
      if (g.detail) pallet(g, 0, 2.63, 1.99)
      g.box(0, 0.17, 0, 2.46, 1.01, 1.68, moss, metal)
      if (g.detail) {
        for (let i = 0; i < 3; i++)
          g.join(junk(g.detail, p.seed + i * 4, cold), 0.83 * (i - 1), 1, 0.21, i * 1.63)
        for (const s of [-1, 1]) g.box(0.87 * s, 0.19, 0, 0.11, 1.02, 1.73, brass)
      }
    }
  }
}
