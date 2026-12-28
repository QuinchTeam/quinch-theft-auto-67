import { lotDistance } from "../../../../../shared/plots.js"
import { riverHalfWidth, riverX, trailDistance } from "../../../../../shared/geography.js"
import { randomSequence } from "../../../../../shared/random.js"
import { yards } from "../../../../../shared/smokey/grade.js"
import {
  haulLength,
  nearestCut,
  onRoad,
  slopePoint,
  slopeRadius,
} from "../../../../../shared/smokey/route.js"
import { mounds } from "../../../../../shared/smokey/sites.js"
import { elevation } from "../../../../../shared/terrain.js"
import { concrete, glass, metal } from "../../../rendering/frame.js"
import { TAU, type XYZ } from "../../../rendering/geometry.js"
import { Kit, type Patch } from "../../props/smokey-mountain/kit.js"
import { frost, iron, ore, rust, snow, soot, tin } from "../../palettes/smokey-mountain.js"
import { junk, scrap } from "../../props/smokey-mountain/salvage.js"
import { driftLines } from "./washout.js"

type Heap = (typeof mounds)[number]
type Clutter = { x: number; z: number; y: number; seed: number; shoulder: boolean }
type Region = {
  x: number
  z: number
  low: number
  high: number
  heaps: Heap[]
  loose: Clutter[]
}
const tailings = [0x5e554f, 0x57493e, 0x635b56, 0x4b4442, 0x514138, 0x594942, 0x473f39]
function heap(g: Kit, h: Heap) {
  const random = randomSequence(h.seed),
    cold = h.y > 204
  const r = h.r,
    y = h.h,
    sides = g.detail ? 8 : 6
  const colour = tailings[h.seed % tailings.length]
  const c = Math.cos(h.angle),
    s = Math.sin(h.angle)
  // Sample the bank under the perimeter. Debris then slumps towards its
  // downhill side instead of standing on tall vertical stilts at road cuts.
  const offsets: number[] = []
  const sample = (u: number, v: number) => elevation(h.x + c * u - s * v, h.z + s * u + c * v) - h.y
  for (let i = 0; i < sides; i++) {
    const a = (i * TAU) / sides
    offsets.push(sample(Math.sin(a) * r, Math.cos(a) * r))
  }
  const dx = (offsets[Math.round(sides / 4)] - offsets[Math.round((sides * 3) / 4)]) / (2 * r)
  const dz = (offsets[0] - offsets[sides / 2]) / (2 * r)
  const grade = Math.hypot(dx, dz)
  const steep = grade > 1.4
  const alongSlope = (a: number) => {
    const rise = dx * Math.sin(a) + dz * Math.cos(a)
    return 1 / Math.sqrt(1 + 0.54 * rise * rise)
  }
  const normal = (a: number, t: number): XYZ => [Math.sin(a) - dx * t, t, Math.cos(a) - dz * t]
  const rings: XYZ[][] = []
  const spans = [
    [1.39, -0.63],
    [1.08, 0.26 * y],
    [0.78, 0.59 * y],
    [0.42, 0.82 * y],
  ]
  for (const [j, [radius, height]] of spans.entries()) {
    const ring: XYZ[] = []
    for (let i = 0; i < sides; i++) {
      const a = (i * TAU) / sides,
        polar = radius * (0.83 + random() * 0.34) * alongSlope(a)
      const u = r * polar * Math.sin(a),
        v = r * polar * Math.cos(a)
      ring.push([u, height + polar * offsets[i] + (j > 0 ? random() * y * 0.13 : 0), v])
    }
    rings.push(ring)
  }
  for (let i = 0; i < sides; i++) {
    const k = (i + 1) % sides,
      a = ((i + 0.5) * TAU) / sides
    for (let j = 0; j < 3; j++) {
      const tint =
        cold && j === 0
          ? frost
          : cold && j === 2 && i % 3 !== 1
            ? snow
            : random() < 0.37
              ? colour
              : scrap[Math.floor(random() * scrap.length)]
      g.face(
        [rings[j][i], rings[j][k], rings[j + 1][k], rings[j + 1][i]],
        normal(a, 0.64 + j * 0.33),
        tint,
        j === 1 && i % 3 === 1 ? metal : concrete,
      )
    }
    g.face([rings[3][i], rings[3][k], [0, y, 0]], normal(a, 2.1), cold ? snow : colour)
  }
  if (!g.detail) return
  const count = Math.ceil((g.detail === 1 ? 1.66 : steep ? 3.3 : 5.1) * r)
  for (let i = 0; i < count; i++) {
    const a = i * 2.405,
      rho = (i % 4) / 4 + 0.11
    const span = r * rho * alongSlope(a)
    const u = span * Math.sin(a),
      v = span * Math.cos(a)
    const top = y * (0.76 - 0.61 * rho ** 1.37) + sample(u, v)
    const id = Math.floor(random() * 144)
    const slope = ((0.77 * y) / r) * rho ** 0.37
    g.spill(
      junk(g.detail, id, cold),
      u,
      top,
      v,
      a + random() * 0.86,
      dx - slope * Math.sin(a),
      dz - slope * Math.cos(a),
    )
  }
  if (h.seed % 5 < 2) {
    const sheet = h.seed % 2 ? rust : tin
    g.sheet(0.15, 0.36, 0.46, r * 0.69, y + 0.75, 0.57, -0.33, sheet)
    g.beam([-0.23, 0.22, 0.52], [0.39, y + 1.21, 0.16], 0.097, iron)
    if (cold) g.g.tube([0.39, y + 1.2, 0.16], [0.31, y + 0.62, 0.19], 0.072, 0.012, frost, 4, glass)
  }
  if (g.detail === 2) {
    for (let i = 0; i < 8; i++) {
      const [x, base, z] = rings[1][i]
      const tint = scrap[Math.floor(random() * scrap.length)]
      const t = 0.23 + random() * 0.49
      g.oval([x, base, z], [t, t * 0.81, t], tint, 4, concrete)
    }
    if (h.seed % 7 === 0)
      for (let i = -1; i < 2; i++)
        g.beam(
          [-0.28, 0.021, 0.17],
          [i * 0.42, y + 0.56 + random() * 1.78, -1.12],
          0.055,
          i === 0 ? rust : ore,
        )
  }
}

function litter(g: Kit, p: Clutter) {
  const cold = p.y > 205,
    random = randomSequence(p.seed)
  const radius = p.shoulder ? 0.42 : 0.94
  const tint = tailings[p.seed % tailings.length]
  const angle = (p.seed % 360) * 0.017453,
    c = Math.cos(angle),
    s = Math.sin(angle)
  const dx = elevation(p.x + c, p.z + s) - p.y,
    dz = elevation(p.x - s, p.z + c) - p.y
  if (Math.hypot(dx, dz) > 1.06) {
    // Compressed fragments embedded in steep slopes, out of the sightline
    // of a low third-person camera behind a player on the road.
    const shards = g.detail === 2 ? 7 : 3
    for (let j = 0; j < shards; j++) {
      const x = 0.96 * (random() - 0.5),
        z = 0.86 * (random() - 0.5),
        size = 0.25 + random() * 0.5
      const tint = cold && j % 2 === 0 ? frost : scrap[Math.floor(random() * scrap.length)]
      const p = (u: number, v: number, h: number): XYZ => [u, dx * u + dz * v + h, v]
      g.face(
        [
          p(x - size, z - 0.37, -0.45),
          p(x + size, z - 0.37, -0.43),
          p(x + 0.3, z + 0.48, 0.29),
          p(x - 0.32, z + 0.31, 0.44),
        ],
        [-dx, 1, -dz],
        tint,
        metal,
      )
    }
    return
  }
  if (!p.shoulder)
    g.g.loft(
      [
        [-0.53, radius, radius],
        [0.05, radius, radius],
        [0.17, 0.4 * radius, 0.64 * radius],
        [0.18, 0, 0],
      ],
      cold ? frost : tint,
      5,
      concrete,
    )
  if (!g.detail) return
  const id = p.shoulder && p.seed % 3 === 0 ? 12 + (p.seed % 8) * 16 : p.seed
  g.spill(junk(g.detail, id, cold), 0, p.shoulder ? -0.042 : 0.046, 0, 0, dx, dz)
  if (g.detail === 2) {
    const n = p.shoulder ? 2 : 4
    for (let i = 0; i < n; i++) {
      const x = Math.sin(2.44 * i) * radius * 0.93,
        z = Math.cos(2.44 * i) * radius * 0.93
      if (!p.shoulder && i % 2 === 0) {
        g.spill(
          junk(g.detail, p.seed + i * 19 + 1, cold),
          x,
          0.04 + Math.min(0, dx * x + dz * z),
          z,
          i + random(),
          dx,
          dz,
        )
      } else {
        const t = scrap[Math.floor(random() * scrap.length)]
        const r = 0.14 + random() * 0.21
        g.oval([x, 0.16, z], [r, r * 0.61, r * 0.71], t, 4)
        g.sheet(x, 0.01, z, 0.21, 0.31, 0.17, 0.32, t, 0)
      }
    }
    if (!p.shoulder && cold && p.seed % 5 === 0)
      g.g.tube([0.21, 0.33, 0.1], [0.35, 0.94, 0.13], 0.17, 0.03, snow, 5, glass)
    if (p.shoulder && p.seed % 6 === 3) g.sheet(-0.26, 0, 0, 0.27, 0.61, 0.18, 0.21, soot, metal)
  }
}

function visibleAtMiddle(p: Clutter) {
  return p.shoulder || p.seed % 3 === 1
}

export function spoil(): Patch[] {
  const cells = new Map<number, Region>()
  function cell(p: { x: number; y: number; z: number }) {
    const a = Math.floor(p.x / 34),
      b = Math.floor(p.z / 34),
      key = a * 256 + b
    if (!cells.has(key))
      cells.set(key, { x: a * 34 + 17, z: b * 34 + 17, low: p.y, high: p.y, heaps: [], loose: [] })
    const part = cells.get(key)!
    part.low = Math.min(p.y, part.low)
    part.high = Math.max(p.y, part.high)
    return part
  }
  for (const m of mounds) cell(m).heaps.push(m)
  const random = randomSequence(583919)
  function drop(x: number, z: number, shoulder: boolean) {
    const r = slopeRadius(x, z)
    if (r < 25 || r > 176 || nearestCut(x, z).distance < (shoulder ? 3.85 : 5.38)) return
    if (yards.some((p) => lotDistance(p, x, z) < 0.67)) return
    const y = elevation(x, z)
    if (y > 246 && random() < 0.48) return
    const p = { x, y, z, seed: Math.floor(2147483647 * random()), shoulder }
    cell(p).loose.push(p)
  }
  // Loose refuse follows the outer tyre ruts. Keep the middle of the road
  // and the last stretch to the summit clear.
  for (let i = 7; i < haulLength - 31; i += 0.82 + random() * 1.57) {
    const side = random() < 0.5 ? 1 : -1
    const p = onRoad(i, side * (3.96 + random() * 1.72))
    drop(p.x, p.z, true)
  }
  for (let j = 0; j < 2900; j++) {
    const a = random() * TAU,
      r = Math.sqrt(random()) * 176
    const p = slopePoint(r, a)
    drop(p.x, p.z, false)
  }
  // Floods comb the foot of the dump into narrow strands with quiet gaps
  // between the outlets. Pin each heap to the bank, even around its bends.
  const debris = randomSequence(501618)
  for (let z = 347; z < 787; z += 3 + debris() * 6) {
    const reach = riverX(z) + riverHalfWidth(z)
    const plume = 0.47 + 0.23 * Math.sin(z * 0.18) + 0.27 * Math.cos(z * 0.057)
    if (plume < 0.26 || trailDistance(reach, z) < 9) continue
    const r = 1 + 2.2 * plume * debris()
    const x = reach + 1 + r + 5 * plume * debris()
    const mound = {
      x,
      z,
      y: elevation(x, z),
      r,
      h: r * (0.48 + debris() * 0.31),
      angle: debris() * TAU,
      seed: Math.floor(2147483647 * debris()),
    }
    cell(mound).heaps.push(mound)
    for (let i = 0; i < 3 + 6 * plume; i++) {
      const v = z + (debris() - 0.5) * 11
      const u = riverX(v) + riverHalfWidth(v) + 0.25 + 16 * debris() ** 2
      const p = {
        x: u,
        z: v,
        y: elevation(u, v),
        seed: Math.floor(2147483647 * debris()),
        shoulder: i % 3 !== 1,
      }
      cell(p).loose.push(p)
    }
  }
  const patches: Patch[] = [...cells.values()].map((c) => {
    const { x, z } = c,
      y = (c.low + c.high) * 0.5
    return {
      x,
      y,
      z,
      name: "Landfill",
      minDetail: c.heaps.length ? 0 : c.loose.some(visibleAtMiddle) ? 1 : 2,
      radius: Math.hypot(24, (c.high - c.low) * 0.4),
      model(detail) {
        const g = new Kit(detail)
        for (const h of c.heaps) {
          const pile = new Kit(detail)
          heap(pile, h)
          g.join(pile, h.x - x, h.y - y, h.z - z, h.angle)
        }
        if (detail)
          for (const p of c.loose) {
            if (detail === 1 && !visibleAtMiddle(p)) continue
            const spill = new Kit(detail)
            litter(spill, p)
            g.join(spill, p.x - x, p.y - y, p.z - z, (p.seed % 360) * 0.017453)
          }
        return g
      },
    }
  })
  return [...patches, ...driftLines()]
}
