import { randomSequence } from "../../../../shared/random.js"
import { onRoad } from "../../../../shared/smokey/route.js"
import { banksOfScrap, feedLines, railRuns, warnings } from "../../../../shared/smokey/shoulder.js"
import { elevation } from "../../../../shared/terrain.js"
import { concrete, light, metal, wood } from "../../rendering/frame.js"
import type { XYZ } from "../../rendering/geometry.js"
import { Kit, type Patch } from "../props/smokey-mountain/kit.js"
import {
  ash,
  birch,
  frost,
  iron,
  lead,
  ochre,
  ore,
  red,
  rust,
  snow,
  soot,
  tin,
} from "../palettes/smokey-mountain.js"
import type { Detail } from "../../rendering/lod.js"
import { junk, scrap } from "../props/smokey-mountain/salvage.js"

type Origin = { x: number; z: number; y: number }
function bank(run: (typeof banksOfScrap)[number], base: Origin, detail: Detail) {
  const { side, sections } = run
  const random = randomSequence(91 + run.from),
    g = new Kit(detail)
  const cold = base.y > 208
  const lower = [0x423f3e, 0x554740, 0x3e3734, 0x6a5448, 0x423834, 0x4d4440, 0x58443b]
  // A warped, layered ridge of compressed rubble following the actual camber
  // of the bend. The outer edge sinks into the bank and the inner face sheds
  // broken sheets, paper and small loose objects toward the tyre tracks.
  const ribs: XYZ[][] = []
  for (const { metres, h } of sections) {
    const rib: XYZ[] = []
    for (const [offset, rise] of [
      [4.05, -0.36],
      [4.64, 0.19],
      [5.33, 0.62],
      [6.14, 1],
      [7.36, 0.77],
      [8.51, -0.55],
    ]) {
      const p = onRoad(metres, side * (offset + (random() - 0.5) * 0.32))
      const y = Math.max(p.y - 0.17, elevation(p.x, p.z)) + h * rise
      rib.push([p.x - base.x, y - base.y, p.z - base.z])
    }
    ribs.push(rib)
  }
  for (let i = 1; i < ribs.length; i++) {
    const a = ribs[i - 1],
      b = ribs[i]
    const u = sections[i - 1],
      v = sections[i],
      p = onRoad(u.metres)
    const nx = -Math.sin(p.angle) * side,
      nz = Math.cos(p.angle) * side
    for (let j = 0; j < 5; j++) {
      const fill = cold && j >= 2 ? frost : lower[Math.floor(random() * lower.length)]
      const tint = cold && j >= 2 ? snow : j % 2 === 0 ? fill : scrap[Math.floor(random() * scrap.length)]
      const n: XYZ = [nx, Math.max(0.31, j * 0.52), nz]
      g.face([a[j], a[j + 1], b[j]], n, fill, concrete)
      g.face([a[j + 1], b[j + 1], b[j]], n, tint, concrete)
    }
    if (!detail) continue
    function between(row: number, k: number, t: number) {
      const here = a[row][k] * (1 - t) + b[row][k] * t
      const next = a[row + 1][k] * (1 - t) + b[row + 1][k] * t
      return (here + next) * 0.5
    }
    const count = detail === 2 ? 6 : 3
    for (let j = 0; j < count; j++) {
      const row = 1 + (j % 3),
        t = (j >= 3 ? 0.74 : 0.21) + random() * 0.23
      const x = between(row, 0, t),
        z = between(row, 2, t),
        y = between(row, 1, t) - 0.14
      const id = Math.floor(random() * 144)
      const slope = 0.24 + random() * 0.5
      g.spill(junk(detail, id, cold), x, y, z, p.angle + Math.PI * (random() - 0.5), -nx * slope, -nz * slope)
    }
    if (detail === 2) {
      for (let j = 0; j < 7; j++) {
        const t = random(),
          row = j % 2
        const x = between(row, 0, t),
          z = between(row, 2, t),
          y = between(row, 1, t)
        const tint = scrap[Math.floor(random() * scrap.length)]
        const size = 0.11 + random() * 0.3
        g.oval([x, y + 0.081, z], [size, size * 0.71, size], tint, 4)
      }
      if ((i + run.from) % 3 === 0) {
        const [x, y, z] = a[3]
        g.beam([x, y - 0.48, z], [x + 0.49, y + 1.67, z - 0.62], 0.051, rust)
        g.beam([x, y - 0.27, z], [x - 0.31, y + 1.19, z + 0.43], 0.067, iron)
        g.sheet(x, y - 0.2, z, 0.71, 1.29, 0.42, -0.37, i % 2 === 1 ? tin : rust)
      }
    }
    // Corrugated scraps spilling off the top are visible in silhouette.
    if (i % 3 === 1) {
      const [x, y, z] = b[3]
      g.oval([x, y + 0.18, z], [0.91, 0.52, 0.84], cold ? snow : iron, 5)
    }
    if (cold && i % 2 === 0) {
      for (let j = 0; j < 3; j++) {
        const [x, y, z] = a[2]
        g.g.tube(
          [x + j * 0.166, y + 0.3, z],
          [x + j * 0.166, y - random() * 0.51, z + 0.12],
          0.083,
          0.006,
          snow,
          4,
        )
      }
    }
    if (v.h > 2 && i % 2 === 0) {
      const [x, y, z] = b[2]
      g.g.tube([x, y - 0.27, z], [x + 0.76, y + 0.37, z + 0.53], 0.16, 0.16, ore, 6, metal)
    }
  }
  return g
}

function rail(line: (typeof railRuns)[number], base: Origin, detail: Detail) {
  const g = new Kit(detail),
    cold = base.y > 208
  for (let i = 0; i < line.length; i++) {
    const p = line[i],
      x = p.x - base.x,
      y = p.y - base.y,
      z = p.z - base.z
    g.box(x, y - 0.93, z, 0.24, 2.21, 0.22, iron, metal)
    g.box(x, y + 1.22, z, 0.27, 0.24, 0.25, i % 3 === 0 ? red : ochre, light)
    if (cold) {
      g.pole(x, z, y + 1.31, 1.74, 0.061, red)
      g.box(x, y + 2.79, z, 0.16, 0.31, 0.16, snow)
    }
    if (!i) continue
    const prev = line[i - 1],
      u = prev.x - base.x,
      v = prev.y - base.y,
      w = prev.z - base.z
    const broken = i % 5 === 2 && !cold
    const height = broken ? 0.29 : 0.99
    g.face(
      [
        [u, v + 0.62, w],
        [x, y + height - 0.33, z],
        [x, y + height, z],
        [u, v + 0.99, w],
      ],
      [Math.sin(p.angle), 0, -Math.cos(p.angle)],
      i % 2 === 0 ? ash : 0x786252,
      metal,
    )
    if (detail) {
      g.beam([u, v + 0.99, w], [x, y + height, z], 0.071, cold ? snow : rust)
      g.beam([u, v + 0.62, w], [x, y + height - 0.33, z], 0.062, lead)
      if (broken) g.beam([x, y + 0.61, z], [x - 0.34, y + 1.27, z + 0.5], 0.053, ore)
    }
  }
  return g
}

function cable(line: (typeof feedLines)[number], base: Origin, detail: Detail) {
  const g = new Kit(detail)
  function joint(i: number, n: number): XYZ {
    const p = line[i],
      shift = n * 0.88 + (p.derelict ? 1.94 : 0)
    return [
      p.x - base.x + Math.sin(p.angle) * shift,
      p.y - base.y + (p.derelict ? 5.26 : 7.81),
      p.z - base.z - Math.cos(p.angle) * shift,
    ]
  }
  for (const [i, p] of line.entries()) {
    const a: XYZ = [p.x - base.x, p.y - base.y - 0.94, p.z - base.z]
    const top = joint(i, 0)
    g.g.tube(a, top, 0.202, 0.132, ore, 6, wood)
    g.beam(joint(i, -1.39), joint(i, 1.39), 0.112, iron)
    if (detail) {
      g.pole(a[0], a[2], a[1] + 0.47, 1.49, 0.22, ash, concrete)
      g.pole(a[0], a[2], a[1] + 1.91, 0.23, 0.228, ochre)
      if (!p.derelict) {
        g.box(a[0], a[1] + 5.44, a[2], 0.71, 1.22, 0.72, lead, metal)
        g.box(a[0], a[1] + 6.6, a[2], 0.78, 0.08, 0.78, iron, metal)
      }
    }
    for (const side of [-1, 0, 1]) {
      if (!detail && side === 0) continue
      const u = joint(i, side)
      if (detail) g.pole(u[0], u[2], u[1], 0.34, 0.14, birch)
      if (i === 0) continue
      const v = joint(i - 1, side)
      let prev: XYZ = [v[0], v[1] + 0.26, v[2]]
      const n = detail ? 7 : 3
      for (let j = 1; j <= n; j++) {
        const t = j / n,
          drop = Math.sin(t * Math.PI) * (1.21 + (1 + side) * 0.35)
        const next: XYZ = [
          v[0] + (u[0] - v[0]) * t,
          v[1] + (u[1] - v[1]) * t + 0.26 - drop,
          v[2] + (u[2] - v[2]) * t,
        ]
        g.beam(prev, next, 0.036, soot)
        prev = next
      }
    }
  }
  return g
}

export function roadsidePatches(): Patch[] {
  const patches: Patch[] = []
  for (const r of banksOfScrap) {
    const centre = onRoad((r.from + r.to) / 2, r.side * 6)
    patches.push({
      ...centre,
      angle: 0,
      radius: (r.to - r.from) * 0.5 + 4,
      name: "Compacted scrap",
      model: (d) => bank(r, centre, d),
    })
  }
  for (const line of railRuns) {
    const centre = line[Math.floor(line.length / 2)]
    patches.push({
      ...centre,
      angle: 0,
      radius: 21,
      name: "Runaway rail",
      model: (d) => rail(line, centre, d),
    })
  }
  for (const line of feedLines) {
    const centre = line[Math.floor(line.length / 2)]
    patches.push({
      ...centre,
      angle: 0,
      radius: 78,
      name: "Power lines",
      model: (d) => cable(line, centre, d),
    })
  }
  for (const p of warnings) {
    patches.push({
      ...p,
      angle: p.angle - Math.PI / 2,
      radius: 2,
      name: "Warning",
      model(detail) {
        const g = new Kit(detail)
        g.box(0, -0.89, 0, 0.19, 4.69, 0.24, iron, metal)
        g.box(0, -0.39, 0, 0.54, 0.89, 0.51, ash, concrete)
        g.sign(p.text, 0, 2.14, -0.23, 2.86, 1.34)
        if (detail) {
          g.stripe(0, 1.79, -0.16, 2.72, 0.32, p.side)
          g.pole(0, 0, 0.53, 0.16, 0.15, ochre)
          if (p.y > 209) g.box(0, 3.58, -0.23, 2.98, 0.14, 0.28, snow)
        }
        return g
      },
    })
  }
  return patches
}
