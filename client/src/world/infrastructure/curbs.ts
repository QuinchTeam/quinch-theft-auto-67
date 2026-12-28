import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { curbProfile, curbSites } from "../../../../shared/curbs.js"
import { curbHeight, type WalkSite } from "../../../../shared/sidewalks.js"
import { concrete, Frame } from "../../rendering/frame.js"
import { Geometry, type XYZ } from "../../rendering/geometry.js"
import { districtDetail, lodRanges } from "../../rendering/lod.js"

const slabs = [0xbeb9aa, 0xc4bcac, 0xc9c1b4, 0xbeb8ac]
const clay = [0xce9a79, 0xc99a7b, 0xc89170, 0xd6a17b]

// A recessed drain with a cast rim and separate iron bars. Sample the
// supporting slab or road surface so the rim follows sloping streets.
export function drawDrain(f: Frame, up: XYZ, surface: (u: number, v: number, lift: number) => XYZ) {
  const grate = (along: number, size: number, depth: number, tint: number, lift: number) => {
    const l = along - size / 2, r = along + size / 2, v = depth / 2
    f.face([surface(l, -v, lift), surface(r, -v, lift), surface(r, v, lift), surface(l, v, lift)], up, tint)
  }
  grate(0, 0.96, 0.46, 0x6f6961, 0.017)
  grate(0, 0.87, 0.37, 0x2c2e31, 0.021)
  for (let i = -3; i <= 3; i++) grate(i * 0.12, 0.044, 0.36, 0x787675, 0.024)
}

export function drawCurb(g: Geometry, p: WalkSite, detail: boolean) {
  const { cos, sin, length, seed } = p
  const { a, b, levels: [start, end, backEnd, backStart] } = curbProfile(p)
  const f = new Frame(g)
  function corner(t: number, v: number, lift = 0): XYZ {
    const skew = a.skew + t * (b.skew - a.skew)
    const u = (t - 0.5) * length + skew * v
    const front = start + (end - start) * t
    const y = front + v * ((1 - t) * (backStart - start) / a.width + t * (backEnd - end) / b.width)
    return [p.x + u * cos - v * sin, y + lift, p.z + u * sin + v * cos]
  }
  const A = corner(0, 0), B = corner(1, 0)
  const C = corner(1, b.width), D = corner(0, a.width)
  const along = (start - end) / length
  const across = (start - backStart) / a.width - a.skew * along
  const scale = 1 / Math.hypot(along, 1, across)
  const up: XYZ = [(cos * along - sin * across) * scale, scale, (sin * along + cos * across) * scale]
  const palette = p.route.style === "session" ? clay : slabs
  f.face([A, B, C, D], up, palette[seed % palette.length], concrete)
  const sink = ([x, y, z]: XYZ): XYZ => [x, y - 0.39, z]
  f.face([sink(A), sink(B), B, A], [sin, 0, -cos], 0x736f68, concrete)
  f.face([sink(C), sink(D), D, C], [-sin, 0, cos], 0x807970, concrete)
  const width = Math.min(a.width, b.width)
  if (width < 0.22) return
  function band(v: number, w: number, tint: number, lift: number) {
    f.face([corner(0, v, lift), corner(1, v, lift), corner(1, v + w, lift), corner(0, v + w, lift)], up, tint)
  }
  const ramp = Math.min(a.height, b.height) < curbHeight - 0.001
  band(0, 0.21, ramp ? 0xc8b198 : 0xe1d7be, 0.009)
  if (!detail || length < 0.08) return
  band(0.18, 0.027, 0x655f57, 0.014)
  const joint = Math.min(0.2, 0.031 / length)
  f.face([corner(0, 0, 0.017), corner(joint, 0, 0.017),
    corner(joint, a.width + joint * (b.width - a.width), 0.017), corner(0, a.width, 0.017)], up, 0x796f62)
  if (ramp && width > 0.95) {
    band(0.31, 0.54, 0xc08936, 0.016)
    for (let i = 0; i < 4; i++) band(0.36 + 0.13 * i, 0.049, 0xf3c958, 0.023)
  }
  // Drain every 20 m along the route. The slab colour seed can repeat
  // on successive slabs of a straight street.
  if (!ramp && width > 0.8 && length > 1.4 && Math.abs(Math.abs(p.chainage) % 20 - 10) < length / 2) {
    drawDrain(f, up, (u, v, lift) => corner(0.5 + u / length, 0.47 + v, lift))
  }
}

// The street fills an entire city, but only a few neighbouring blocks
// need individual kerbstones. Keep all of each block in one draw call.
export function createCurbs(material: Material, software: boolean) {
  const size = 52, range = lodRanges("bgcDense", software)
  type Block = { x: number; z: number; sites: WalkSite[]; level: number; mesh?: Mesh }
  const blocks = new Map<number, Block>()
  for (const site of curbSites) {
    const i = Math.floor(site.x / size), j = Math.floor(site.z / size)
    const id = i + 128 * j
    let block = blocks.get(id)
    if (!block) {
      block = { x: (i + 0.5) * size, z: (j + 0.5) * size, sites: [], level: 0 }
      blocks.set(id, block)
    }
    block.sites.push(site)
  }
  let lastX = Infinity, lastZ = Infinity
  return (x: number, z: number) => {
    if (Math.abs(lastX - x) + Math.abs(lastZ - z) < 6) return
    lastX = x
    lastZ = z
    for (const b of blocks.values()) {
      const distance = Math.hypot(b.x - x, b.z - z) - size * 0.72
      const level = districtDetail(range, distance, b.level)
      if (level === b.level) continue
      b.level = level
      b.mesh?.dispose()
      b.mesh = undefined
      if (!level) continue
      const g = new Geometry()
      for (const p of b.sites) drawCurb(g, p, level === 2)
      b.mesh = g.mesh("raised sidewalks", material)
      b.mesh.freezeWorldMatrix()
    }
  }
}
