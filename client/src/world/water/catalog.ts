import {
  basins,
  dyePools,
  springBed,
  springRockHeight,
  springRocks,
  steppingStones,
  upperBowls,
  type Basin,
  type BasinId,
} from "../../../../shared/basins.js"
import { baleteLimbs, baleteOrigin, rootRadii } from "../../../../shared/balete.js"
import { lake, lakeBed } from "../../../../shared/baguio/lake.js"
import { skyline } from "../../../../shared/bgc/roads.js"
import { grandPool } from "../../../../shared/bgc/condo.js"
import { LAND_RADIUS, SEA_EAST } from "../../../../shared/geography.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { districtDetail, lodRanges, type Detail } from "../../rendering/lod.js"
import { pixelsPerMetre } from "../../rendering/pixels.js"

export type Jet = {
  from: XYZ
  to: XYZ
  rise: number
  radius: number
  show?: number
}

type SiteId = BasinId | "lake" | "dyers" | "grandPool" | `skyline-${number}`
export type WaterSite = {
  id: SiteId
  pools: Basin[]
  jets: Jet[]
  profile: "baguio" | "pantalan" | "bgc"
}

function jets(id: BasinId) {
  const p = basins[id]
  const result: Jet[] = []
  const radial = (a: number, r: number, y = p.level, tangent = 0): XYZ => [
    p.x + r * Math.cos(a) + tangent * Math.sin(a),
    y,
    p.z + r * Math.sin(a) - tangent * Math.cos(a),
  ]
  // An arc starts at a nozzle and ends at the surface of its receiving pool.
  // The same endpoints seed the ripple field and the spray above each impact.
  function arc(from: XYZ, to: XYZ, rise: number, radius: number, show?: number) {
    result.push({ from, to, rise, radius, show })
  }
  if (id === "roses") {
    const [middle, top] = upperBowls.roses
    for (let i = 0; i < 16; i++) {
      const a = (TAU * i) / 16
      arc(radial(a, 8.63), radial(a, 4.88), i % 2 ? 1.57 : 2.22, 0.094)
      arc(radial(a, 3.31, middle.level), radial(a, 3.74), 0.64, 0.115)
      if (i % 2) arc(radial(a, 1.22, top.level), radial(a, 5.89), 3.37, 0.098)
      if (i % 4 === 0) arc(radial(a, 0.06, top.level), radial(a, 1.05, top.level), 4.48, 0.105)
    }
  } else if (id === "plaza") {
    const [upper] = upperBowls.plaza
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8
      arc(radial(a, 1.328, upper.level), radial(a, 2.118), 0.46, 0.058)
      if (i % 2) arc(radial(a, 0.05, upper.level), radial(a, 0.72, upper.level), 0.81, 0.048)
    }
  } else if (id === "wright") {
    for (const x of [-29, -17, 0, 17, 29])
      for (let i = 0; i < 6; i++) {
        const a = (TAU * i) / 6
        const from = radial(a, 0.12),
          to = radial(a, x ? 1.05 : 1.48)
        from[0] += x
        to[0] += x
        arc(from, to, (x ? 1.72 : 3.18) * (i % 2 ? 1 : 0.73), 0.062)
      }
  } else if (id === "highStreet") {
    for (let i = 0; i < 14; i++) {
      const a = (TAU * i) / 14
      arc(radial(a, 5.12), radial(a, 1.61, p.level, 0.64), 1, 0.058, i)
      arc(radial(a, 1.61), radial(a, 2.79), 0.73, 0.043, i)
    }
  }
  return result
}

const profiles = {
  amihan: "pantalan",
  habagat: "pantalan",
  roses: "baguio",
  wright: "baguio",
  spring: "pantalan",
  plaza: "pantalan",
  highStreet: "bgc",
} as const satisfies Record<BasinId, WaterSite["profile"]>

export const waterSites: WaterSite[] = [
  {
    id: "lake",
    profile: "baguio",
    jets: [],
    pools: [{ ...lake, bed: lakeBed(lake.x, lake.z), shape: "rectangle" }],
  },
  ...Object.entries(basins).map(([key, pool]) => {
    const id = key as BasinId
    const raised = id === "roses" || id === "plaza" ? upperBowls[id] : []
    return { id, profile: profiles[id], pools: [pool, ...raised], jets: jets(id) }
  }),
  { id: "dyers", profile: "pantalan", jets: [], pools: dyePools },
  { id: "grandPool", profile: "bgc", pools: [grandPool], jets: [] },
  ...skyline.pools.map((pool): WaterSite => ({ id: pool.id, profile: "bgc", pools: [pool], jets: [] })),
]

export function waterDetail(site: WaterSite, software: boolean) {
  const { x, z, level, rx, rz } = site.pools[0]
  const ranges = lodRanges(site.profile, software)
  return (px: number, py: number, pz: number, previous: number) => {
    const distance = Math.hypot(x - px, z - pz)
    if (site.profile === "pantalan" && distance >= 330) return -1
    if (site.id === "highStreet" && Math.hypot(distance, level - py) >= 165) return -1
    if (site.id.startsWith("skyline-") && distance >= 420) return -1
    if (site.id !== "lake" && site.profile === "baguio" && distance > (py > 166 ? 3000 : 1110)) return -1
    return districtDetail(ranges, distance - Math.hypot(rx, rz), previous)
  }
}

// By this distance the water and sky resolve to the same horizon colour.
export const seaHorizon = 3550

export function openSea() {
  const outer = new Geometry()
  // Carry the same four quads past the haze even from the eastern shelf.
  for (const r of [LAND_RADIUS, SEA_EAST + seaHorizon + 250])
    for (const [x, z] of [
      [-r, -r],
      [r === LAND_RADIUS ? SEA_EAST : r, -r],
      [r === LAND_RADIUS ? SEA_EAST : r, r],
      [-r, r],
    ])
      outer.point(x, 0, z, 0, 0, 1, 0, -15)
  for (let i = 0; i < 4; i++) outer.quad(i, (i + 1) % 4, ((i + 1) % 4) + 4, i + 4)
  return outer
}

// Bake the waterline of the exposed stones into the same rim field as the
// shoreline. Submerged stones tint the shallows, but do not make foam.
const springEdges = [...springRocks, ...steppingStones]
  .filter((s) => Math.abs(s.y - basins.spring.level) < s.ry)
  .map((s) => ({ ...s, reach: Math.sqrt(1 - ((s.y - basins.spring.level) / s.ry) ** 2) }))

function springEdge(x: number, z: number, edge: number) {
  for (const s of springEdges) {
    const u = x - s.x,
      v = z - s.z
    if (Math.abs(u) > s.rx + 0.8 || Math.abs(v) > s.rz + 0.8) continue
    const d = Math.hypot(u / s.rx, v / s.rz)
    edge = Math.min(edge, (d - s.reach) * Math.min(s.rx, s.rz))
  }
  // The large roots arch above the spring. Only the section that crosses
  // the surface leaves a rim of foam, so the water below stays continuous.
  for (const { root, base } of baleteLimbs) {
    const u = x - baleteOrigin.x - root[0]
    const v = basins.spring.level - baleteOrigin.y - root[1]
    const w = z - baleteOrigin.z - root[2]
    const dx = base[0] - root[0],
      dy = base[1] - root[1],
      dz = base[2] - root[2]
    const t = Math.max(0, Math.min(1, (u * dx + v * dy + w * dz) / (dx * dx + dy * dy + dz * dz)))
    const radius = rootRadii[0] + t * (rootRadii[1] - rootRadii[0])
    edge = Math.min(edge, Math.hypot(u - t * dx, v - t * dy, w - t * dz) - radius)
  }
  return edge
}

// Red is the inland shelter factor, alpha is the bed relative to the waterline.
// The upper green nibble identifies a local finish and the lower nibble counts
// texels from its rim. Blue is the distance from the nearest falling stream.
export function waterGeometry(site: WaterSite, detail: Detail) {
  const g = new Geometry()
  for (const [index, pool] of site.pools.entries()) {
    const { rx, rz, level } = pool
    const natural = site.id === "lake"
    const finish = site.id === "spring" ? 2 : site.id === "dyers" ? 3 + index : 1
    const hits = site.jets.filter(({ to }) => to[1] === level)
    function point(dx: number, dz: number, edge: number) {
      const x = pool.x + dx,
        z = pool.z + dz
      if (natural) return g.point(x, level, z, 0xff0000, 0, 1, 0, lakeBed(x, z) - level)
      let bed = pool.bed
      if (site.id === "spring") {
        bed = Math.max(springBed(x, z), springRockHeight(x, z))
        edge = springEdge(x, z, edge)
      }
      // The horizontal normal channels carry the radial direction from a
      // nozzle's impact. This keeps small rings circular on a coarse grid.
      let fall = 1.6 ** 2,
        nx = 0,
        nz = 0
      for (const { to } of hits) {
        const u = x - to[0],
          v = z - to[2]
        const distance = u * u + v * v
        if (distance < fall) {
          nx = u
          nz = v
          fall = distance
        }
      }
      const rim = Math.min(15, Math.round(Math.max(0, edge) * pixelsPerMetre))
      const packed = 0xff0000 + ((finish * 16 + rim) << 8) + Math.round((Math.sqrt(fall) * 255) / 1.6)
      return g.point(x, level, z, packed, nx, 1, nz, bed - level)
    }
    if (pool.shape === "rectangle") {
      // A separate grid keeps the raised water plane out of lower terrain tiles.
      const width = rx + (natural ? 6 : 0),
        depth = rz + (natural ? 6 : 0)
      const step = natural ? [8, 4, 2][detail] : [2, 0.8, 0.32][detail]
      const nx = Math.ceil((2 * width) / step),
        nz = Math.ceil((2 * depth) / step)
      for (let j = 0; j <= nz; j++)
        for (let i = 0; i <= nx; i++) {
          const x = (i * 2 * width) / nx - width,
            z = (j * 2 * depth) / nz - depth
          const k = point(x, z, Math.min(width - Math.abs(x), depth - Math.abs(z)))
          if (i && j) g.quad(k, k - 1, k - nx - 2, k - nx - 1)
        }
    } else {
      const r = Math.max(rx, rz)
      const sides = Math.max(16, Math.ceil(r * [3, 6, 14][detail]))
      const rows = Math.max(2, Math.ceil(r / [1.6, 0.63, 0.23][detail]))
      const first = point(0, 0, Math.min(rx, rz))
      for (let j = 1; j <= rows; j++) {
        const t = j / rows
        const start = first + 1 + (j - 1) * sides
        for (let i = 0; i < sides; i++) {
          const a = (TAU * i) / sides
          const k = point(rx * t * Math.cos(a), rz * t * Math.sin(a), (1 - t) * Math.min(rx, rz))
          const next = start + ((i + 1) % sides)
          if (j === 1) g.indices.push(first, k, next)
          else g.quad(k - sides, next - sides, next, k)
        }
      }
    }
  }
  return g
}
