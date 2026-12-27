import type { Part } from "../../../../../shared/smokey/sites.js"
import { concrete, fabric, glass, light, masonry, metal, planks, wood } from "../../../rendering/frame.js"
import { Kit } from "../../props/smokey-mountain/kit.js"
import {
  ash,
  birch,
  cloth,
  ember,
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
import { junk, pallet } from "../../props/smokey-mountain/salvage.js"

function office(g: Kit, p: Part) {
  const large = p.kind === "scale",
    w = p.width,
    d = p.depth,
    front = -d / 2
  const h = p.top - 0.51,
    tint = large ? moss : 0x866956
  g.box(0, -0.34, 0, w, 0.73, d, ash, concrete)
  g.box(0, 0.32, 0, w - 0.04, h - 0.34, d - 0.04, tint, metal)
  g.box(0, h, 0, w + 0.46, 0.26, d + 0.76, lead, metal)
  g.box(0, h + 0.22, 0, w + 0.48, 0.15, d + 0.79, rust, metal)
  if (!g.detail) return
  g.box(0, 1.29, front - 0.03, w - 0.16, 1.66, 0.25, soot, metal)
  g.box(0, 1.19, front - 0.12, w + 0.07, 0.16, 0.51, ash, concrete)
  const bays = large ? 6 : 4
  for (let i = 0; i < bays; i++) {
    const x = ((i + 0.5 - bays / 2) * (w - 0.2)) / bays
    if (i === 0) {
      g.box(x, 0.32, front - 0.23, 1.34, 2.72, 0.14, ore, planks)
      g.box(x, 1.91, front - 0.31, 0.93, 0.83, 0.09, lead, glass)
      g.box(x + 0.4, 1.46, front - 0.37, 0.19, 0.052, 0.06, birch)
    } else if (i !== 2)
      g.box(x, 1.41, front - 0.19, (w - 0.54) / bays, 1.41, 0.09, i % 2 === 0 ? lead : 0x4b6974, glass)
    else {
      g.face(
        [
          [x - 0.61, 1.41, front - 0.23],
          [x - 0.61, 2.82, front - 0.23],
          [x - 0.11, 2.15, front - 0.23],
          [x - 0.22, 1.41, front - 0.23],
        ],
        [0, 0, -1],
        tin,
        glass,
      )
      g.slab([x - 0.67, 1.91, front - 0.29], [x + 0.77, 2.34, front - 0.29], 0.26, ore, wood)
      g.slab([x - 0.61, 2.67, front - 0.31], [x + 0.74, 1.56, front - 0.31], 0.21, birch, wood)
    }
    g.box(x + (w / bays) * 0.46, 1.32, front - 0.28, 0.088, 1.63, 0.15, ash, metal)
  }
  for (const s of [-1, 1]) {
    const x = (s * w) / 2
    g.box(x, 1.49, 0, 0.09, 1.26, 3.25, lead, glass)
    for (let j = -2; j <= 2; j++) g.box(x + 0.063 * s, 1.39, j * 0.74, 0.14, 1.5, 0.08, iron, metal)
    g.box(x, 0.15, front, 0.31, h, 0.31, iron, metal)
    g.box(x - 0.55 * s, h - 0.23, front - 0.74, 0.66, 0.2, 0.36, ochre, light)
    g.beam([x - 0.55 * s, h - 0.09, front - 0.76], [x - 0.55 * s, h - 0.09, front], 0.071, soot)
  }
  g.stripe(1.25, 0.52, front - 0.143, w - 3.12, 0.43)
  g.box(0, 3.07, front - 0.15, w + 0.41, 0.17, 1.48, iron, metal)
  if (g.detail === 2) {
    g.pole(1.4, 0.18, h, 2.23, 0.067, iron)
    for (let k = 0; k < 4; k++) g.box(1.4, h + 2 - k * 0.31, 0.18, 1.2 - 0.12 * k, 0.051, 0.053, iron)
    g.box(-1.22, h + 0.3, 0.4, 1.82, 0.64, 1.4, ash, metal)
    for (let j = 0; j < 6; j++) g.box(-1.22, h + 0.35 + 0.088 * j, -0.309, 1.37, 0.041, 0.027, iron)
    g.sheet(1.26, 0.18, front - 0.05, 0.61, 1.04, 0.43, 0, 0x553627, 0)
  }
}

function brokenRow(g: Kit, p: Part, cold: boolean) {
  const tall = p.kind === "ruin",
    w = p.width,
    d = p.depth,
    f = d * 0.5,
    h = p.top
  const siding = tall ? 0x907565 : 0x967653
  g.box(0, -0.45, 0, w, 1.09, d, ash, concrete)
  g.box(-0.27, 0.54, 0.11, w - 0.68, 0.41, d - 0.56, iron, concrete)
  // Staggered missing brickwork, with the roof truss twisted into the void.
  for (let j = 0; j < 7; j++) {
    const x = (w * (j - 3)) / 7
    const front = j === 0 || j === 6 ? h * 0.83 : 0.55 + 0.37 * ((j * 3 + p.seed) % 4)
    const rear = h * (0.71 + 0.25 * Math.sin(1.5 + j * 0.88))
    g.box(x, 0.47, -f + 0.19, w / 7 + 0.01, front - 0.31, 0.39, siding, masonry)
    g.box(x, 0.47, f - 0.18, w / 7 + 0.01, rear - 0.29, 0.37, siding, masonry)
    if (!g.detail) continue
    if (cold) {
      g.box(x, front + 0.12, -f + 0.19, w / 7, 0.13, 0.48, snow, 0)
      g.box(x, rear + 0.12, f - 0.18, w / 7, 0.14, 0.46, snow, 0)
    } else if (j % 2 === 0) {
      g.box(x + 0.17, front + 0.16, -f + 0.14, (w / 7) * 0.56, 0.24, 0.37, ore, masonry)
    }
    const y = 0.61 + ((j + 2) % 3) * 0.44
    g.g.loft(
      [
        [0.51, 0.9, 1.14, x, 0],
        [y + 0.91, 0.73, 0.98, x - 0.14, 0.14],
        [y + 1.34, 0, 0, x + 0.21, 0.09],
      ],
      j % 2 ? iron : ore,
      5,
      concrete,
    )
    g.join(junk(g.detail, p.seed + j, cold), x, 0.82, -0.83 - (j % 2) * 0.32, j * 0.83)
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.17)
    g.box(x, 0.31, 0, 0.34, h * 0.42, d, siding, masonry)
    g.box(x, 0.22, f - 0.19, 0.36, h - 0.37, 0.34, 0x443934, wood)
    g.beam([x, h - 0.42, f - 0.16], [-0.18, h - 1.06, 0.18], 0.159, ore)
    g.beam([x, h * 0.59, -f + 0.19], [x - 0.48 * s, h - 0.38, f], 0.14, soot)
    if (g.detail) g.beam([x - 0.53 * s, 0.82, -f + 0.39], [x + 0.15 * s, h * 0.74, -f + 0.39], 0.087, soot)
  }
  g.face(
    [
      [-w * 0.52, h - 0.23, f],
      [w * 0.49, h - 0.38, f],
      [w * 0.43, h - 1.04, 0.34],
      [-w * 0.38, h - 1.76, 0.11],
    ],
    [0, 1, -0.5],
    cold ? frost : rust,
    metal,
  )
  if (!g.detail) return
  for (let j = 0; j < 4; j++) {
    const x = w * (j / 4 - 0.38)
    g.slab(
      [x, 0.79, -f - 0.05],
      [x + 0.43, h * (0.39 + j * 0.079), -f + 0.91],
      0.19,
      j % 2 === 0 ? iron : ore,
      planks,
    )
  }
  g.slab([-w * 0.51, h * 0.78, -f], [w * 0.13, 1.02, -f - 0.49], 0.29, soot, planks)
  g.sheet(0.28, 0.29, -f - 0.37, 1.58, 1.41, 0.55, 0.51, cold ? tin : rust)
  if (tall) {
    g.box(-w * 0.32, 1.01, 0.82, 1.14, h - 0.78, 0.95, ore, masonry)
    g.box(-w * 0.32, h - 0.12, 0.82, 1.26, 0.26, 1.07, ash, concrete)
    g.box(-w * 0.32, h + 0.13, 0.82, 0.76, 0.03, 0.66, soot)
    // A remaining window frame, its glazing reduced to one shard.
    for (const x of [1.48, 3.07]) g.box(x, 1.21, -f, 0.13, 2.11, 0.2, ore, wood)
    for (const y of [1.23, 3.21]) g.box(2.28, y, -f, 1.72, 0.14, 0.21, ore, wood)
    g.face(
      [
        [1.55, 1.35, -f],
        [1.55, 3.19, -f],
        [2.15, 3.19, -f],
        [1.83, 1.91, -f],
      ],
      [0, 0, -1],
      tin,
      glass,
    )
    g.slab([1.44, 1.37, -f - 0.14], [3, 2.1, -f - 0.14], 0.18, birch, planks)
  }
}

function lantern(g: Kit, x: number, y: number, z: number) {
  g.beam([x, y + 0.36, z], [x, y + 0.72, z], 0.022, soot)
  for (const t of [y, y + 0.38]) g.box(x, t, z, 0.35, 0.071, 0.32, iron, metal)
  g.box(x, y + 0.06, z, 0.285, 0.32, 0.29, 0xffc477, light)
}
function residence(g: Kit, p: Part, cold: boolean) {
  const w = p.width,
    d = p.depth,
    f = d / 2
  const tint = cold ? 0x54758a : p.seed % 2 === 0 ? 0x566f65 : 0xa2724b
  g.box(0, -0.33, 0, w, 0.41, d, ore, planks)
  g.box(0, 0.03, f - 0.13, w, 3.47, 0.26, tint, planks)
  for (const s of [-1, 1]) {
    g.box(s * (w / 2 - 0.13), 0.01, 0, 0.26, 3.49, d, tint, metal)
    g.box(s * (w / 2 - 0.15), 0, -f + 0.15, 0.33, 3.93, 0.28, ore, wood)
    g.beam([s * (w / 2 - 0.18), 2.31, -f], [s * (w / 2 - 1.62), 3.62, -f], 0.095, birch)
    g.box(s * (w / 2 - 0.23), 0.73, -f, 0.32, 0.86, 0.16, ash, planks)
  }
  g.box(0, 3.51, 0, w + 0.64, 0.38, d + 0.47, iron, metal)
  g.box(-0.94, 3.87, -0.31, w - 1.82, 0.17, d + 0.16, rust, metal)
  g.box(2.65, 3.88, -0.62, 2.76, 0.22, d - 0.11, tin, metal)
  g.box(0, 3.38, -f - 0.55, w + 0.29, 0.19, 1.27, tint, metal)
  if (cold) g.box(0, 4.03, 0, w + 0.65, 0.31, d + 0.5, snow, 0)
  if (!g.detail) return
  // An open entrance, raised cot, tin stove and mended quilt.
  g.box(-1.3, 0.06, 1.3, 3.1, 0.41, 1.55, ore, planks)
  g.box(-1.3, 0.43, 1.3, 3.06, 0.25, 1.53, birch, fabric)
  g.box(-1.95, 0.67, 1.3, 1.83, 0.091, 1.57, red, fabric)
  g.box(-0.31, 0.66, 1.3, 0.68, 0.18, 1.18, cold ? snow : 0xd8b996, fabric)
  for (let i = 0; i < 3; i++) g.box(-2.44 + i * 0.44, 0.759, 1.3, 0.083, 0.027, 1.59, ochre, fabric)
  g.box(-1.37, 1.39, f - 0.28, 3.12, 1.42, 0.14, iron, metal)
  g.box(-1.37, 1.53, f - 0.37, 2.89, 1.14, 0.1, tin, glass)
  g.box(-1.37, 1.43, f - 0.45, 0.091, 1.34, 0.06, ore)
  g.box(-1.37, 2.08, f - 0.45, 3.02, 0.091, 0.06, ore)
  g.box(2.66, 0.16, 1.98, 0.91, 1.08, 0.8, iron, metal)
  g.box(2.66, 0.31, 1.565, 0.61, 0.61, 0.09, soot, metal)
  g.box(2.66, 0.36, 1.5, 0.46, 0.36, 0.08, ember, light)
  g.pole(2.67, 2.11, 1.24, 3.59, 0.16, oil, metal)
  g.box(2.67, 4.85, 2.11, 0.67, 0.087, 0.66, ore, metal)
  g.box(0, 3.23, -f - 1.16, w + 0.37, 0.21, 0.09, tint, fabric)
  for (let i = 0; i < 8; i++)
    g.sheet(
      -w * 0.43 + (i * w) / 8,
      2.96,
      -f - 1.17,
      w / 8 - 0.02,
      0.31,
      0,
      0,
      i % 2 === 0 ? cloth : birch,
      fabric,
    )
  lantern(g, 2, 2.72, -f - 0.88)
  lantern(g, -2.13, 2.73, -f - 0.83)
  if (g.detail === 2) {
    g.box(0.52, 0.084, -1.03, 2.35, 0.026, 1.64, 0x6f4946, fabric)
    for (let i = 0; i < 7; i++) g.box(0.52, 0.12, -1.68 + i * 0.21, 2.28, 0.018, 0.052, moss, fabric)
    g.box(3.37, 2.19, 0.14, 0.35, 0.11, 2.75, birch, planks)
    for (let i = 0; i < 4; i++) g.join(junk(2, 12 + 16 * i, cold), 3.36, 2.3, i * 0.32 - 0.23)
    g.beam([-2.76, 3.11, -2.69], [0.41, 2.67, -2.25], 0.02, soot)
    g.beam([0.41, 2.67, -2.25], [2.78, 3.12, -2.69], 0.02, soot)
    for (let j = 0; j < 3; j++)
      g.sheet(
        -2.26 + j * 0.67,
        2.37 - j * 0.08,
        -2.61 + j * 0.09,
        0.47,
        0.67,
        0.08,
        0,
        [tin, cloth, ochre][j],
        fabric,
      )
    if (cold)
      for (let i = 0; i < 12; i++) {
        const x = w * (i / 12 - 0.46)
        g.g.tube(
          [x, 4.24, -f - 0.28],
          [x, 3.63 - 0.31 * Math.sin(i * 1.5), -f - 0.36],
          0.094,
          0.01,
          frost,
          5,
          glass,
        )
      }
  }
}
function stall(g: Kit, p: Part) {
  const w = p.width,
    d = p.depth
  g.box(0, -0.21, d / 2 - 0.11, w, 3.32, 0.22, ore, planks)
  g.box(0, 0.03, -0.6, w - 0.6, 1.07, 1.1, moss, planks)
  g.box(0, 1.08, -0.6, w - 0.45, 0.18, 1.17, birch, wood)
  g.box(0, 3.02, 0, w + 0.32, 0.29, d + 0.48, tin, metal)
  for (const s of [-1, 1]) g.box(s * (w / 2 - 0.15), -0.11, -d / 2 + 0.15, 0.21, 3.29, 0.21, iron, metal)
  if (!g.detail) return
  for (let k = -4; k <= 4; k++)
    g.sheet(k * 0.74, 2.64, -d / 2 - 0.24, 0.742, 0.48, 0, 0, k % 2 === 0 ? cloth : birch, fabric)
  for (let i = 0; i < 3; i++) g.box(0, 0.8 + i * 0.76, 1.19, w - 0.4, 0.09, 0.86, ore, planks)
  for (let k = 0; k < 4; k++) g.join(junk(g.detail, k * 16 + 12, false), -2.31 + k * 0.34, 1.26, -0.46)
  g.join(junk(g.detail, 5, false), 1.72, 1.26, -0.45, -0.2)
  lantern(g, 0.17, 2.31, -0.68)
  if (g.detail === 2) {
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 5; k++)
        g.join(junk(g.detail, k * 16 + (i === 0 ? 8 : 12), false), k * 1.07 - 2.17, 0.89 + i * 0.76, 1.22)
    for (let k = 0; k < 4; k++)
      g.pole(0.4 + k * 0.24, -0.6, 1.26, 0.27, 0.097, k % 2 === 0 ? rust : ash, metal)
  }
}

function canvas(g: Kit, p: Part, cold: boolean) {
  const w = p.width,
    d = p.depth,
    h = p.top
  g.box(0, -0.28, 0, w, 0.52, d, ore, planks)
  for (const s of [-1, 1]) {
    g.face(
      [
        [(s * w) / 2, 0.21, -d / 2],
        [0, h, -d / 2],
        [0, h, d / 2],
        [(s * w) / 2, 0.21, d / 2],
      ],
      [s, 1, 0],
      cold ? ochre : lead,
      fabric,
    )
    g.face(
      [
        [-w / 2, 0.21, (s * d) / 2],
        [w / 2, 0.21, (s * d) / 2],
        [0, h, (s * d) / 2],
      ],
      [0, 0, s],
      cold ? 0xb45c37 : 0x7e6848,
      fabric,
    )
    if (!g.detail) continue
    g.beam([(s * w) / 2, 0.21, -d / 2 - 0.07], [0, h, -d / 2 - 0.07], 0.074, birch)
    g.face(
      [
        [0, 2.38, -d / 2 - 0.05],
        [0, 0.24, -d / 2 - 0.06],
        [s * 1.14, 0.24, -d / 2 - 0.06],
      ],
      [0, 0, -1],
      soot,
      fabric,
    )
    g.face(
      [
        [0, 2.38, -d / 2 - 0.07],
        [s * 0.59, 0.24, -d / 2 - 0.51],
        [s * 1.78, 0.24, -d / 2 - 0.18],
      ],
      [0, 0, -1],
      cold ? ochre : moss,
      fabric,
    )
    if (cold)
      g.face(
        [
          [0, h + 0.072, -d / 2],
          [s * 1.23, h - 1.15, -d / 2],
          [s * 1.1, h - 1.04, d / 2],
          [0, h + 0.072, d / 2],
        ],
        [s, 1, 0],
        snow,
      )
  }
  if (g.detail) {
    g.pole(1.8, -d * 0.41, 0, 2.27, 0.066, iron)
    lantern(g, 1.82, 1.49, -d * 0.41)
    pallet(g, 0.08, w - 0.22, d - 0.13)
  }
}

export function shelter(g: Kit, p: Part, cold: boolean) {
  switch (p.kind) {
    case "guard":
    case "scale":
      return office(g, p)
    case "ruin":
    case "shell":
      return brokenRow(g, p, cold)
    case "hut":
      return residence(g, p, cold)
    case "tent":
      return canvas(g, p, cold)
    case "stall":
      return stall(g, p)
  }
}
