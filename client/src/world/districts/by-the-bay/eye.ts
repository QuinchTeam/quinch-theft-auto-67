import {
  cabinCount,
  cabinPose,
  eyeHub,
  eyeRadius,
  moaEye,
  parkDeck,
  wheelAngle,
} from "../../../../../shared/by-the-bay/rides.js"
import { Frame, concrete, light, plaster } from "../../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { at } from "../../props/fixtures.js"
import {
  bar,
  bulb,
  candy,
  gold,
  ivory,
  navy,
  ocean,
  plaque,
  sky,
  steel,
  turquoise,
  white,
  type Part,
  type Show,
} from "./kit.js"

const hub = eyeHub - parkDeck
const step = TAU / cabinCount
const rim = (i: number, radius: number, x: number): XYZ => [
  x,
  -radius * Math.cos(i * step),
  -radius * Math.sin(i * step),
]

// Past the animated wheel's range a single painted hoop fits in one draw.
// Its broken coloured rim stands in for the much smaller cabin lights.
export function skylineEye(): Part {
  const g = new Geometry()
  const f = new Frame(g)
  function point(i: number, radius: number): XYZ {
    const [x, y, z] = rim(i, radius, 0)
    return [x, y + hub, z]
  }
  for (let i = 0; i < cabinCount; i++) {
    const r = eyeRadius
    f.face([point(i, r-1), point(i+1, r-1), point(i+1, r+1), point(i, r+1)],
      [-1,0,0], i%2 ? ivory : candy[i/2 % candy.length], light)
    if (i%4 === 0) bar(f, [0,hub,0], point(i,r-1), .52, steel, 3)
  }
  for (const s of [-1, 1]) {
    bar(f, [s*5,0,-14], [s*4,hub,0], 1.1, white, 3)
    bar(f, [s*5,0,14], [s*4,hub,0], 1.1, white, 3)
  }
  bar(f, [-5,hub,0], [5,hub,0], 3.1, gold, 7, light)
  return { name: "MOA Eye • skyline", g }
}

function supports(detail: Detail) {
  const g = new Geometry(),
    f = new Frame(g)
  for (const s of [-1, 1]) {
    for (const end of [-1, 1]) {
      const foot: XYZ = [6.5 * s, 0.56, end * 14.44]
      const top: XYZ = [3.8 * s, hub, 0]
      f.box(foot[0], 0, foot[2], 3.27, 1.08, 3.38, steel, concrete)
      g.tube(foot, top, 0.877, 0.59, white, detail ? 9 : 5)
      if (!detail) continue
      bar(f, [s * 7.21, 1.1, end * 14.48], [4.42 * s, hub, 0], 0.15, turquoise)
      for (let j = 1; j < 9; j++) {
        const k = j / 9
        const a: XYZ = [s * (6.5 - k * 2.7), 0.56 + k * (hub - 0.56), end * 14.44 * (1 - k)]
        const b: XYZ = [a[0] - s * 0.032, a[1] + 0.32, a[2] - end * 0.15]
        bar(f, a, b, 0.93 - k * 0.28, j % 2 ? ocean : sky, 9)
      }
    }
    bar(f, [s * 5.31, 14, -8.02], [s * 5.31, 14, 8.02], 0.31, white)
    bar(f, [s * 5.31, 14, 0], [s * 3.8, hub, 0], 0.29, ocean)
    if (detail) at(g, s * 5.71, 14.12, 0, (s * Math.PI) / 2, (frame) => plaque(frame, "MOA EYE", 0, 0, 9.9))
  }
  bar(f, [-5.4, hub, 0], [5.4, hub, 0], 1.38, navy, 14)
  for (const s of [-1, 1]) {
    bar(f, [s * 4.8, hub, 0], [s * 5.43, hub, 0], 3.12, ocean, 24)
    // Sunburst over the stationary axle caps.
    for (let i = 0; i < 18; i++) {
      const a = (i * TAU) / 18
      const edge = (r: number): XYZ => [s * 5.48, hub + r * Math.sin(a), r * Math.cos(a)]
      bar(f, edge(0.73), edge(i % 2 ? 2.27 : 2.92), 0.125, i % 2 ? gold : ivory, 4, light)
    }
    f.oval([s * 5.54, hub, 0], [0.26, 1.12, 1.12], gold, 12, light)
  }
  if (detail) {
    f.box(0, 0, 0, 10.1, 0.71, 7.6, navy, concrete)
    f.box(0, 0.71, 0, 10.15, 0.065, 7.67, ivory, plaster)
    for (let j = 0; j < 4; j++) f.box(-5.4 - 0.58 * j, 0, 0, 0.64, 0.62 - 0.16 * j, 5.8, ocean, concrete)
    for (const s of [-1, 1]) {
      bar(f, [s * 1.8, 0.79, -3.66], [s * 1.8, 0.79, 3.66], 0.043, gold)
      for (const end of [-1, 1]) {
        const z = end * 3.57
        bar(f, [1.85 * s, 1.75, z], [4.91 * s, 1.75, z], 0.059, turquoise)
        for (const dx of [1.85, 3.38, 4.91]) bar(f, [s * dx, 0.77, z], [s * dx, 1.75, z], 0.045, white)
      }
    }
  }
  return g
}

function wheel(d: Detail) {
  const g = new Geometry(),
    f = new Frame(g)
  for (let i = 0; i < cabinCount; i++) {
    const tint = candy[i % candy.length]
    for (const s of [-1, 1]) {
      const x = s * 1.96
      const p = rim(i, eyeRadius, x)
      const q = rim(i + 1, eyeRadius, x)
      bar(f, p, q, d ? 0.186 : 0.252, white, d ? 6 : 3)
      bar(f, rim(i, 1.08, s * 2.6), p, i % 3 ? 0.075 : 0.144, i % 3 ? steel : ivory, d ? 5 : 3)
      if (d) {
        const a = rim(i + 0.5, 25.8, x)
        bar(f, a, p, 0.098, i % 2 ? turquoise : sky)
        bar(f, a, q, 0.098, i % 2 ? turquoise : sky)
        bar(f, a, rim(i - 0.5, 25.8, x), 0.126, white)
        bar(f, rim(i, 16.62, x), rim(i + 1, 16.62, x), 0.072, turquoise)
        bulb(f, [x * 1.1, p[1], p[2]], 0.25, gold)
      }
      if (d === 2) {
        bar(f, rim(i, 4.4, x), rim(i + 1, eyeRadius, x), 0.024, white, 3)
        bar(f, rim(i, 6.3, x), rim(i + 1, 6.3, x), 0.097, gold, 4, light)
        for (let j = 1; j < 6; j++)
          bulb(f, rim(i + j / 6, eyeRadius + 0.08, x * 1.07), 0.119, j % 2 ? tint : ivory)
      }
    }
    bar(f, rim(i, eyeRadius, -2.06), rim(i, eyeRadius, 2.06), 0.113, navy)
    if (!d) f.oval(rim(i, eyeRadius, 0), [1.52, 1.28, 1.28], tint, 5)
  }
  return g
}

function gondola(tint: number, d: Detail) {
  const g = new Geometry(),
    f = new Frame(g)
  f.box(0, -0.23, 0, 2.29, 0.236, 2.75, navy, plaster)
  f.box(0, 2.006, 0, 2.53, 0.182, 2.96, tint, plaster)
  for (const s of [-1, 1]) {
    f.box(0, 0, s * 1.34, 2.29, 0.591, 0.09, tint, plaster)
    f.box(s * 1.11, 0, 0, 0.105, 0.591, 2.62, tint, plaster)
    for (const side of [-1, 1]) {
      f.box(s * 1.11, 0.55, side * 1.34, 0.088, 1.49, 0.085, ivory, plaster)
      bar(f, [s * 0.82, 2.17, side * 0.98], [0, 2.54, side * 0.98], 0.063, steel)
    }
    if (d === 2) {
      f.box(0, 0.494, s * 1.396, 2.27, 0.07, 0.044, ivory, light)
      f.box(s * 1.17, 0.494, 0, 0.043, 0.07, 2.69, ivory, light)
      f.box(0, 1.835, s * 1.365, 2.25, 0.052, 0.08, gold, plaster)
      f.box(s * 1.13, 0.847, 0, 0.064, 0.056, 2.74, steel, plaster)
      f.box(s * 0.53, 0.01, -0.09, 0.926, 0.37, 0.66, ocean, plaster)
      f.box(s * 0.53, 0.37, -0.444, 0.926, 0.52, 0.12, sky, plaster)
      f.box(s * 0.51, 0.58, -1.34, 0.059, 1.45, 0.068, navy, plaster)
      for (const end of [-1, 1]) bulb(f, [s * 1.154, 2.05, end * 1.467], 0.09, ivory)
    }
  }
  return g
}

export const ferrisWheel: Show = {
  ...moaEye,
  radius: 33,
  draw(d) {
    const parts: Part[] = [
      { name: "MOA Eye • towers", g: supports(d) },
      {
        name: "MOA Eye • wheel",
        g: wheel(d),
        animate(mesh, time) {
          mesh.position.y = eyeHub
          mesh.rotation.x = -wheelAngle(time)
        },
      },
    ]
    if (d) {
      const cabins = candy.map((tint) => gondola(tint, d))
      for (let i = 0; i < cabinCount; i++) {
        parts.push({
          name: "MOA Eye • cabin " + (i + 1),
          g: cabins[i % cabins.length],
          animate(mesh, time) {
            const p = cabinPose(time, i)
            mesh.position.set(p.x, p.y, p.z)
            mesh.rotation.y = p.yaw
          },
        })
      }
    }
    return parts
  },
}
