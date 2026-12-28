import { ORIGINAL_RADIUS, trailDistance } from "../../../../shared/geography.js"
import { basins, springRocks, steppingStones } from "../../../../shared/basins.js"
import { urbanEdge } from "../../../../shared/baguio/grade.js"
import { metroClearance } from "../../../../shared/bgc/roads.js"
import { villageClearance } from "../../../../shared/village.js"
import { ruralRoad } from "../../../../shared/province/roads.js"
import { farmClearance } from "../../../../shared/province/villages.js"
import { waysideClearance } from "../../../../shared/province/laybys.js"
import { fieldAt } from "../../../../shared/province/crops.js"
import { bank, boulders, elevation, inland } from "../../../../shared/terrain.js"
import { TAU, type PaintedGeometry } from "../../rendering/geometry.js"
import { finish, type DrawScenery, type Scenery } from "../terrain/scenery.js"

const slabs = [...steppingStones, ...springRocks]

// Keep the collision survey and the original sequence of beach placements.
// Geometry variation must never advance the placement generator.
export function scatterRocks(random: () => number): Scenery[] {
  const sites: Scenery[] = boulders.map(({ x, z, radius }, seed) => ({
    kind: "boulder",
    x,
    y: elevation(x, z),
    z,
    radius,
    angle: (seed * 2.4) % TAU,
    seed,
  }))
  for (let i = 0; i < 14300; i++) {
    const x = (2 * random() - 1) * ORIGINAL_RADIUS,
      z = (2 * random() - 1) * ORIGINAL_RADIUS
    const shore = inland(x, z)
    if (
      shore < -3 ||
      urbanEdge(x, z) < 1 ||
      metroClearance(x, z) < 1 ||
      Math.hypot(x, z) < 5 ||
      villageClearance(x, z) < 0.4 ||
      trailDistance(x, z) < 0
    )
      continue
    const radius = (0.08 + random() * 0.26) * (shore < 0.6 || bank(x, z) < 2 ? 2.1 : 1)
    if (
      x < 120 &&
      z < 778 &&
      (ruralRoad(x, z).gap < 1.6 ||
        farmClearance(x, z) < 0.5 ||
        waysideClearance(x, z) < 0.6 ||
        fieldAt(x, z))
    )
      continue
    sites.push({ kind: "pebble", x, y: elevation(x, z), z, radius, angle: (i * 2.4) % TAU, seed: i })
  }
  for (const [seed, stone] of slabs.entries()) {
    const { x, y, z, rx } = stone
    sites.push({ kind: "slab", x, y, z, radius: rx, angle: (seed * 2.4) % TAU, seed })
  }
  return sites
}

// Keep each elliptical crown on the same curve as springRockHeight. The skirt
// extends to the bed so a stone stays solid below the moving water line.
export const drawSlab: DrawScenery = (g, site, detail) => {
  const { x, y, z, angle, seed } = site
  const { rx, ry, rz } = slabs[seed]
  const path = seed < steppingStones.length
  const tint = path ? (seed % 2 ? 0x9b9e84 : 0xb4b497) : seed % 2 ? 0x67785a : 0x77917a
  const sides = detail === "near" ? 16 : detail === "light" ? 10 : 8
  const rows = detail === "near" ? 4 : detail === "light" ? 3 : 2
  const cap = g.point(x, y + ry, z, tint, 0, 1, 0, finish.slab, angle, y + ry - basins.spring.level)
  for (let j = 0; j <= rows; j++) {
    const arc = (Math.PI * (j - 1)) / (2 * rows)
    const radius = j ? Math.cos(arc) : 0.86
    const height = j ? y + ry * Math.sin(arc) : basins.spring.bed
    const first = g.positions.length / 3
    for (let i = 0; i < sides; i++) {
      const dx = Math.cos((TAU * i) / sides) * radius
      const dz = Math.sin((TAU * i) / sides) * radius
      const k = g.point(
        x + dx * rx,
        height,
        z + dz * rz,
        tint,
        dx / rx,
        j ? Math.sin(arc) / ry : -0.15,
        dz / rz,
        finish.slab,
        angle,
        height - basins.spring.level,
      )
      const next = first + ((i + 1) % sides)
      if (j) g.quad(k - sides, next - sides, next, k)
      if (j === rows) g.indices.push(cap, k, next)
    }
  }
}

const minerals = [0x8d8275, 0x737679, 0xa18e76, 0x8b7971, 0x827d78, 0x747978]
// [height, radius, upward normal]. Reuse the wide foot and uneven broken
// shoulder at lower detail so a particular crag keeps its outline.
const ledges = [
  [-0.83, 0.86, -0.19],
  [0.07, 1.02, 0.08],
  [0.29, 0.98, 0.17],
  [0.54, 0.93, 0.26],
  [0.61, 0.86, 0.62],
  [0.79, 0.77, 0.48],
  [0.92, 0.56, 1.39],
  [0.98, 0.34, 2.25],
]
const profile = {
  near: [0, 1, 2, 3, 4, 5, 6, 7],
  light: [0, 1, 3, 5, 6, 7],
  middle: [0, 1, 5, 6],
  far: [0, 1, 5],
}

function crag(
  g: PaintedGeometry,
  x: number,
  y: number,
  z: number,
  r: number,
  height: number,
  angle: number,
  color: number,
  sides: number,
  rows: number[],
  tag: number,
) {
  const leanX = Math.cos(angle) * r * 0.15,
    leanZ = Math.sin(angle) * r * 0.15
  const cap = g.point(x + leanX, y + height, z + leanZ, color, 0, 1, 0, tag, angle, 1)
  let previous = 0
  for (const row of rows) {
    const [h, width, rise] = ledges[row]
    const start = g.positions.length / 3
    for (let i = 0; i < sides; i++) {
      const a = (i * TAU) / sides + angle
      const dx = Math.cos(a),
        dz = Math.sin(a)
      const cut = Math.sin(3 * a + angle) * 0.091 + Math.cos(5 * a + h) * 0.059
      const radial = r * width * (1 + cut + 0.036 * Math.cos(8 * a + angle + h * 5))
      const tilt = 0.12 * Math.sin(a + 0.4 * angle) + 0.047 * Math.cos(4 * a + h + angle)
      const v = h + width * tilt
      g.point(
        x + dx * radial + h * leanX,
        y + v * height,
        z + dz * radial * 0.94 + h * leanZ,
        color,
        dx - cut,
        rise - tilt,
        dz + cut,
        tag,
        angle,
        v,
      )
      if (row) {
        const j = (i + 1) % sides
        g.quad(previous + i, previous + j, start + j, start + i)
      }
    }
    previous = start
  }
  for (let i = 0; i < sides; i++) g.indices.push(cap, previous + i, previous + ((i + 1) % sides))
}

export const drawRock: DrawScenery = (g, site, detail) => {
  const { x, y, z, radius: r, angle, seed } = site
  const volcanic = x < -940 && z < 237 && z > -817
  const color = volcanic
    ? [0x615c58, 0x605756, 0x736862, 0x515252, 0x67645e][seed % 5]
    : minerals[seed % minerals.length]
  if (site.kind === "pebble") {
    const sides = detail === "near" ? 9 : detail === "light" ? 7 : 5
    const rows = detail === "near" ? profile.middle : profile.far
    crag(g, x, y, z, r, r * (0.57 + (seed % 4) * 0.11), angle, color, sides, rows, finish.pebble)
    return
  }
  const sides = { near: 16, light: 12, middle: 8, far: 6 }[detail]
  const height = r * (1.17 + 0.19 * Math.cos(angle * 3))
  crag(g, x, y, z, r, height, angle, color, sides, profile[detail], finish.boulder)
  // Chips and fallen slabs sit on the actual slope, including the downhill side.
  const fragments = { near: 8, light: 4, middle: 1, far: 0 }[detail]
  for (let i = 0; i < fragments; i++) {
    const a = angle + i * 2.38
    const size = r * (i === 0 ? 0.42 : i === 1 ? 0.29 : 0.073 + 0.035 * Math.sin(a))
    const d = r * (i < 2 ? 0.84 : 1.14 + 0.14 * Math.sin(7 * a))
    const u = x + d * Math.cos(a),
      v = z + d * Math.sin(a)
    const close = i < 2 && detail === "near"
    crag(
      g,
      u,
      elevation(u, v),
      v,
      size,
      size * 1.07,
      a,
      minerals[(seed + i + 1) % minerals.length],
      close ? 9 : 5,
      close ? profile.middle : profile.far,
      finish.pebble,
    )
  }
}
