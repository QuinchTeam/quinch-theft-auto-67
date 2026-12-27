import { lake, lakeBed, lakeShore } from "../../../../../shared/baguio/lake.js"
import { waterLevel } from "../../../../../shared/baguio/water.js"
import { basins, springBed } from "../../../../../shared/basins.js"
import { elevation, POND, pondEdge, randomSequence } from "../../../../../shared/terrain.js"
import { TAU, type PaintedGeometry } from "../../../rendering/geometry.js"
import { finish, type DrawScenery, type Scenery } from "../../terrain/scenery.js"

// The same thirteen shoreline gardens place the reeds in the district and
// the floating rosettes on the water just beyond them.
export const waterGardens = [
  [0.16, 16],
  [0.45, 11],
  [0.826, 21],
  [1.338, 16],
  [1.85, 21],
  [2.45, 17],
  [2.79, 9],
  [3.37, 14],
  [3.76, 13],
  [4.1, 18],
  [5.24, 16],
  [5.67, 14],
  [6.16, 11],
] as const

export function waterLilies() {
  const random = randomSequence(701)
  const pads: Scenery[] = []
  for (let i = 0; i < 2650; i++) {
    const x = POND.x + (random() - 0.5) * POND.rx * 2,
      z = POND.z + (random() - 0.5) * POND.rz * 2
    const shore = pondEdge(x, z)
    if (shore > -0.68 || shore < -5 || pads.some((p) => Math.hypot(p.x - x, p.z - z) < 0.75)) continue
    const y = 0.028 + random() * 0.014
    const angle = random() * TAU,
      radius = 0.27 + random() * 0.3
    pads.push({ kind: random() > 0.38 ? "pad" : "flower", x, y, z, angle, radius, seed: i })
  }
  for (const [i, [angle, n]] of waterGardens.entries()) {
    for (let j = 0; j < n; j += 2) {
      const { x, z } = lakeShore(angle + j * 0.006, -3.67 - 1.35 * Math.sin(j * 2.27))
      const seed = i * 25 + j
      pads.push({
        kind: "flower",
        x,
        y: lake.level + 0.037,
        z,
        angle: (seed * 2.4) % TAU,
        radius: 0.42 + 0.056 * Math.sin(seed * 1.73),
        seed,
      })
    }
  }
  for (let j = 2; j < 38; j += 4) {
    const angle = (j * TAU) / 38
    pads.push({
      kind: "flower",
      x: basins.spring.x + Math.sin(angle) * 6.176,
      y: basins.spring.level + 0.024,
      z: basins.spring.z + Math.cos(angle) * 4.73,
      angle,
      radius: 0.486,
      seed: j % 3 ? j * 3 : j * 3 + 1,
    })
  }
  return pads
}

export const drawLily: DrawScenery = (g, site, detail) => {
  const { x, y, z, radius: r, angle, seed } = site
  // The fractional part of each material tag carries the depth under
  // the centre of the pad, so its leaves and petals share the same swell.
  const level = waterLevel(x, z)
  const depth =
    level -
    (level === lake.level ? lakeBed(x, z) : level === basins.spring.level ? springBed(x, z) : elevation(x, z))
  const water = Math.min(0.45, Math.max(0, depth * 0.1))
  const count = detail === "near" ? 24 : detail === "light" ? 16 : 9
  const rows = detail === "near" ? 3 : detail === "light" ? 2 : 1
  const tint = [0x77b34c, 0x63963e, 0x589a56, 0x88ae49][seed % 4]
  const center = g.point(x, y, z, 0x267c49, 0, 1, 0, finish.pad + water)
  for (let i = 1; i <= rows; i++) {
    const t = i / rows
    for (let j = 0; j <= count; j++) {
      const a = angle + ((TAU - 0.42) * j) / count
      const u = Math.cos(a),
        v = Math.sin(a)
      const d = r * t * (1 + 0.038 * Math.sin(7 * a))
      const rise = t ** 3 * (0.026 + 0.014 * Math.sin(5 * a + seed))
      const k = g.point(
        x + u * d,
        y + rise,
        z + v * d,
        tint,
        -u * t * 0.24,
        1,
        -v * t * 0.24,
        finish.pad + water,
        t * u,
        t * v,
      )
      if (!j) continue
      if (i === 1) g.indices.push(center, k - 1, k)
      else g.quad(k - count - 2, k - count - 1, k, k - 1)
    }
  }
  if (site.kind !== "flower") return
  const layers = detail === "near" ? 3 : detail === "light" ? 2 : 1
  for (let tier = 0; tier < layers; tier++) {
    const petals = 8 - tier
    for (let j = 0; j < petals; j++)
      petal(g, site, angle + (j * TAU) / petals + tier * 0.39, tier, finish.flower + water)
  }
  g.oval([x, y + 0.153, z], [0.063, 0.051, 0.063], 0xffb82f, layers + 3, finish.pollen + water)
}

function petal(g: PaintedGeometry, site: Scenery, a: number, tier: number, tag: number) {
  const { x, y, z, radius, seed } = site
  const c = Math.cos(a),
    s = Math.sin(a)
  const reach = radius * (0.54 - 0.12 * tier)
  const lift = 0.155 + 0.052 * tier + 0.02 * Math.sin(a * 4)
  const tint = tier === 2 ? 0xffe5bb : seed % 3 ? 0xf698bc : 0xffebdc
  const k = g.point(x, y + 0.018, z, 0xff986b, 0, 1, 0, tag, 0, 0)
  for (const side of [-1, 0, 1]) {
    const w = side * radius * (0.138 - 0.023 * tier)
    g.point(
      x + c * reach * 0.54 - s * w,
      y + lift * (side ? 0.51 : 0.33),
      z + s * reach * 0.54 + c * w,
      tint,
      -0.45 * c + 0.58 * s * side,
      1,
      -0.45 * s - 0.58 * c * side,
      tag,
      side,
      0.54,
    )
  }
  g.point(x + c * reach, y + lift, z + s * reach, 0xfff8de, -c, 0.84, -s, tag, 0, 1)
  g.quad(k, k + 1, k + 2, k + 3)
  g.indices.push(k + 1, k + 2, k + 4, k + 2, k + 3, k + 4)
}
