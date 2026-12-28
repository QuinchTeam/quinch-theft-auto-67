import { worldPoint } from "../../../../../shared/plots.js"
import { powerLines, type TransmissionTower } from "../../../../../shared/province/utilities.js"
import { Frame, concrete, metal } from "../../../rendering/frame.js"
import { Geometry, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import type { ProvinceSite } from "./sites.js"

const steel = 0x68767a, zinc = 0x919b99, iron = 0x3b484e
const arms = [
  { y: 19.4, reach: 4.58 },
  { y: 22.95, reach: 5.67 },
  { y: 26.5, reach: 4.22 },
]
const insulator = 1.34, peak = 29.56
const sections = [
  [0, 2.54], [3.9, 2.22], [7.9, 1.76], [11.8, 1.36], [15.5, 1.04],
  [19.4, 0.72], [22.95, 0.61], [26.5, 0.51], [peak, 0.082],
]

function pylon(tower: TransmissionTower, detail: Detail) {
  const g = new Geometry(), f = new Frame(g)
  const bar = (a: XYZ, b: XYZ, r: number, color = steel) =>
    g.tube(a, b, r, r, color, detail === 2 ? 5 : 3, metal, metal)
  for (const { u, v, ground } of tower.feet) {
    const foot = ground - tower.y - 0.56
    f.box(u, foot, v, 1.02, -foot, 1.02, 0x9e9a89, concrete)
    if (!detail) continue
    f.box(u, -0.17, v, 1.065, 0.17, 1.065, 0xbcb8a7, concrete)
    f.box(u, -0.02, v, 0.69, 0.085, 0.69, iron, metal)
    if (detail === 2) {
      f.box(u, foot, v, 1.035, 0.73, 1.035, 0x676946, concrete)
      for (const dx of [-0.23, 0.23])
        for (const dz of [-0.23, 0.23])
          bar([u + dx, 0.05, v + dz], [u + dx, 0.17, v + dz], 0.049, zinc)
    }
  }

  // Open braced bays narrow independently of the crossarms. Adjacent
  // faces share each main leg, so no coincident steel flickers in motion.
  const rings = detail ? sections : sections.filter((_, i) => i % 2 === 0 || i === 5 || i === 7)
  for (let i = 1; i < rings.length; i++) {
    const [y, r] = rings[i - 1], [top, radius] = rings[i]
    for (const u of [-1, 1]) for (const v of [-1, 1]) {
      const a: XYZ = [u * r, y, v * r], b: XYZ = [-v * r, y, u * r]
      const c: XYZ = [u * radius, top, v * radius], d: XYZ = [-v * radius, top, u * radius]
      bar(a, c, (y < 8 ? 0.123 : 0.091) + (detail ? 0 : 0.043), steel)
      bar(a, d, detail ? 0.047 : 0.081, iron)
      if (detail) bar(b, c, 0.047, zinc)
      if (detail || i !== 1) bar(c, d, detail ? 0.066 : 0.1)
      if (detail === 2 && y < 15.5) {
        const middle: XYZ = [(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2]
        bar(middle, [(a[0] + d[0]) / 2, (y + top) / 2, (a[2] + d[2]) / 2], 0.032, zinc)
        f.box(c[0], top - 0.133, c[2], 0.25, 0.27, 0.25, iron, metal)
      }
    }
  }
  for (const { y, reach } of arms) for (const sign of [-1, 1]) {
    const tip: XYZ = [0, y, sign * reach]
    for (const side of [-1, 1]) {
      const x = side * (y < 20 ? 0.72 : y < 24 ? 0.61 : 0.51)
      bar([x, y, Math.abs(x) * sign], tip, detail ? 0.078 : 0.12)
      bar([x * 0.82, y + 1.49, Math.abs(x) * sign], tip, detail ? 0.056 : 0.09, zinc)
      if (detail === 2) {
        bar([x * 0.71, y, 0.43 * sign * reach], [x * 0.25, y + 0.51, 0.7 * sign * reach], 0.045, iron)
        bar([x * 0.3, y, 0.72 * sign * reach], [x * 0.58, y + 0.94, 0.43 * sign * reach], 0.04, zinc)
      }
    }
    const bottom = y - insulator
    bar(tip, [0, bottom, sign * reach], detail ? 0.054 : 0.126, iron)
    if (detail) {
      const n = detail === 2 ? 8 : 4
      for (let i = 0; i < n; i++) {
        const h = bottom + 0.14 + (i * 1.06) / n
        g.tube([0, h, sign * reach], [0, h + 0.087, sign * reach], 0.158, 0.083,
          i % 2 ? 0x56928c : 0x376361, detail === 2 ? 7 : 4, metal, metal)
      }
      f.box(0, bottom - 0.075, sign * reach, 0.37, 0.15, 0.13, iron, metal)
    }
  }
  return g
}

// Each conductor terminates at the same hanging clamp on both towers.
// The top wire is bonded directly to the peaks and carries less sag.
function span(a: TransmissionTower, b: TransmissionTower): ProvinceSite {
  const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, y = (a.y + b.y) / 2 + 22
  const run = Math.hypot(b.x - a.x, b.z - a.z)
  return {
    name: "Ambuklaw conductors",
    x, y, z,
    radius: run / 2 + 8,
    model(detail) {
      const g = new Geometry()
      const n = [5, 10, 18][detail]
      function wire(h: number, side: number) {
        const p = worldPoint(a, 0, side), q = worldPoint(b, 0, side)
        const sag = run * (side ? 0.024 : 0.016)
        const radius = [0.069, 0.048, 0.033][detail]
        const point = (t: number): XYZ => [
          p.x + t * (q.x - p.x) - x,
          a.y + h + t * (b.y - a.y) - 4 * sag * t * (1 - t) - y,
          p.z + t * (q.z - p.z) - z,
        ]
        for (let i = 0; i < n; i++)
          g.tube(point(i / n), point((i + 1) / n), radius, radius, 0x384047, 3, metal, metal)
      }
      for (const arm of arms) for (const sign of [-1, 1]) wire(arm.y - insulator, sign * arm.reach)
      wire(peak, 0)
      return g
    },
  }
}

export const transmission: ProvinceSite[] = []
for (const line of powerLines) {
  for (const [i, tower] of line.entries()) {
    transmission.push({
      ...tower, name: "Ambuklaw transmission tower", radius: peak + 1,
      model: (detail) => pylon(tower, detail),
    })
    if (i) transmission.push(span(line[i - 1], tower))
  }
}
