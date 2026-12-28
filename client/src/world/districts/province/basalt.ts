import { worldPoint } from "../../../../../shared/plots.js"
import { basaltSolids, type Basalt } from "../../../../../shared/province/basalt.js"
import { randomSequence } from "../../../../../shared/random.js"
import { Frame } from "../../../rendering/frame.js"
import { Geometry, PaintedGeometry, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { finish } from "../../terrain/scenery.js"
import { fan, vine } from "../../vegetation/foliage.js"
import { mixColor } from "../../vegetation/trees/branches.js"
import type { ProvinceSite } from "./sites.js"
import { fern } from "./thickets.js"

const rock = [0x515957, 0x747973, 0x616569, 0x646d69, 0x797368, 0x64625c]
const profile = [
  [-1, -0.62],
  [-0.63, -1],
  [0.71, -1],
  [1, -0.56],
  [1, 0.54],
  [0.6, 0.93],
  [0.23, 1],
  [-0.32, 0.97],
  [-0.73, 0.9],
  [-1, 0.43],
]

// Extrude the joint pattern through the same rock, including the bands
// recessed under each shelf. The lip retains its sloped landing at all LODs.
function column(g: PaintedGeometry, b: Basalt, detail: Detail) {
  const random = randomSequence(b.seed)
  const hull = profile.map(([u, v]) => [
    u * (0.94 + random() * 0.096),
    v * (0.946 + random() * 0.083),
    random() - 0.5,
  ])
  const salt = random()
  const tint = rock[b.seed % rock.length]
  const height = b.y - b.foot
  const lean = (random() - 0.5) * 0.35
  function ring(t: number, width: number, advance: number) {
    const warp = Math.sin(t * Math.PI)
    return hull.map(([x, z, j]): XYZ => {
      const u = ((x * (width + j * warp * 0.23) + warp * lean) * b.width) / 2
      const v = (z * (width + j * warp * 0.14) * b.depth) / 2 + advance
      const level = t * (height + u * b.slope) + j * warp * Math.min(2.9, 0.22 * height)
      const p = worldPoint(b, u, v)
      return [p.x, b.foot + level, p.z]
    })
  }
  function emit([x, y, z]: XYZ, tone: number, n: XYZ) {
    return g.point(x, y, z, tone, ...n, finish.boulder, salt, (y - b.foot) / height)
  }
  let base = ring(0, 1.07, 0)
  function layer(t: number, scale: number, advance: number, tone: number) {
    const next = ring(t, scale, advance)
    for (let i = 0; i < next.length; i++) {
      const j = (i + 1) % next.length
      const a = base[i],
        c = next[j],
        d = next[i]
      const nx = c[2] - d[2],
        nz = d[0] - c[0]
      const ny = (nx * (a[0] - d[0]) + nz * (a[2] - d[2])) / Math.max(0.02, d[1] - a[1])
      const n = Math.hypot(nx, ny, nz)
      const normal: XYZ = [nx / n, ny / n, nz / n]
      const col = mixColor(tone, rock[(i + b.seed + 2) % rock.length], 0.43)
      g.quad(emit(a, col, normal), emit(base[j], col, normal), emit(c, col, normal), emit(d, col, normal))
    }
    base = next
  }
  const fracture = 0.23 + random() * 0.28
  const bevel = 1 - Math.min(0.16, (0.28 + random() * 0.94) / height)
  const undercut = random()
  const brow = 0.06 + 0.37 * undercut
  if (detail === 2) {
    const opening = 0.08 + 0.22 * random()
    layer(fracture - 0.02, 1.012, 0.15, mixColor(tint, 0x343a3b, 0.22))
    layer(fracture, 0.946, -opening, 0x2f3334)
    layer(fracture + 0.022, 1.025, 0.02, b.seed % 4 ? 0x938673 : tint)
  }
  if (detail) {
    const recess = bevel - 0.075 - undercut * 0.202
    layer(recess, 0.998 - 0.142 * undercut, -brow, tint)
    layer(recess + 0.052, 0.991, brow * 0.58, 0x343d39)
  }
  layer(bevel, 1.04, brow, tint)
  layer(1, 1, 0, 0x878c72)
  const normal: XYZ = [-b.slope * b.cos, 1, -b.slope * b.sin]
  const center = emit([b.x, b.y, b.z], 0x788163, normal)
  const lip = base.map((p) => emit(p, 0x929577, normal))
  for (let i = 0; i < lip.length; i++) g.indices.push(center, lip[(i + 1) % lip.length], lip[i])
}

function hanging(f: Frame, b: Basalt, site: { x: number; y: number; z: number }, detail: Detail) {
  const random = randomSequence(b.seed + 713)
  const heading = Math.atan2(b.cos, -b.sin)
  const tint = [0x48702d, 0x42783a, 0x609539, 0x38724b][b.seed % 4]
  const u = b.width * (random() - 0.5) * 0.63
  const reach = Math.min((b.y - b.foot) * 0.62, 2.4 + (b.bank === "Taal" ? 5.5 : 8.7) * random())
  function point(u: number, v: number, down: number): XYZ {
    const p = worldPoint(b, u, v)
    return [p.x - site.x, b.y + u * b.slope - down - site.y, p.z - site.z]
  }
  const root = point(u, b.depth * 0.385, 0.045)
  const size = 1.25 + random() * 0.85
  fan(f, root, [size, size * 0.76, size], tint, detail, heading)
  if (b.seed % 4 === 0) {
    if (detail) fern(f, root, b.seed, detail === 2 ? 1 : 0)
    return
  }
  const tip = point(u + random() - 0.5, b.depth * 0.5 + 0.6, reach)
  vine(f, root, tip, 0.84 + random() * 0.46, tint, detail, b.seed % 13 === 1 ? 0xffb250 : undefined)
  if (detail && b.seed % 3 !== 0) {
    const u2 = u * 0.56
    vine(
      f,
      point(u2, b.depth * 0.44, 0.06),
      point(u2 - 0.49, b.depth * 0.5 + 0.76, reach * 0.62),
      0.69,
      0x76943c,
      detail,
    )
  }
  if (detail === 2 && b.seed % 5 === 0) fern(f, point(-u * 0.77, b.depth * 0.34, 0), b.seed, 1)
  if (detail && b.y - b.foot > 16 && b.seed % 3 === 2) {
    const anchor = point(-u * 0.34, b.depth * 0.25, reach * 0.4)
    const tail = point(0.18, b.depth * 0.54 + 0.7, Math.min(reach + 6, (b.y - b.foot) * 0.8))
    vine(f, anchor, tail, 1.06, 0x456530, detail)
  }
}

// Separate batches keep the world-anchored stone texture and the local
// leaf shader on their own coordinate grids. Bound both by the full cliff.
function sites(): ProvinceSite[] {
  const groups: Basalt[][] = []
  for (const b of basaltSolids) {
    const group = groups.find(
      (group) => group.length < 8 && Math.hypot(group[0].x - b.x, group[0].z - b.z) < 17,
    )
    if (group) group.push(b)
    else groups.push([b])
  }
  const result: ProvinceSite[] = []
  for (const blocks of groups) {
    const x = blocks.reduce((v, b) => v + b.x, 0) / blocks.length
    const z = blocks.reduce((v, b) => v + b.z, 0) / blocks.length
    const y = (Math.min(...blocks.map((b) => b.foot)) + Math.max(...blocks.map((b) => b.y))) / 2
    const radius =
      Math.max(...blocks.map((b) => Math.hypot(x - b.x, z - b.z, Math.max(b.y - y, y - b.foot)))) + 8
    const site = { x, y, z, radius }
    result.push(
      {
        ...site,
        name: blocks[0].bank + " · Basalt",
        stone: true,
        model(detail) {
          const g = new PaintedGeometry()
          for (const b of blocks) column(g, b, detail)
          return g
        },
      },
      {
        ...site,
        name: blocks[0].bank + " · Hanging garden",
        model(detail) {
          const f = new Frame(new Geometry())
          for (const b of blocks) hanging(f, b, site, detail)
          return f.g
        },
      },
    )
  }
  return result
}

export const basalt = sites()
