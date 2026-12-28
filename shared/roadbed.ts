import { grid, highway, lanes, type Lane } from "./baguio/roads.js"
import { campDrive, metroLanes } from "./bgc/roads.js"
import { smooth } from "./geography.js"
import { projection, type Segment } from "./paths.js"
import { farmLanes, spans, type RoadCut } from "./province/roads.js"
import { hasPavedBed, roads } from "./streets.js"

// Keep the same centre lines, lane widths and end caps as the paving survey.
// A short berm carries the pavement above the earth. At junctions the highest
// of the intersecting profiles wins, so a side road cannot cut a transverse
// gutter through the main carriageway.
type Section = { line: Segment; half: number; crown: number; fill: number; run: number; survey?: RoadCut }
const sections = grid<Section>(20)
function reserve(line: Segment, half: number, crown: number, fill: number, run: number, survey?: RoadCut) {
  const { x, z, dx, dz } = line
  const reach = half + run
  sections.add(x + dx / 2, z + dz / 2, Math.abs(dx) / 2 + reach, Math.abs(dz) / 2 + reach, {
    line, half, crown, fill, run, survey,
  })
}
for (const l of farmLanes) {
  const main = l.route.style === "highway"
  reserve(l, l.route.width / 2, main ? 0.094 : 0.069, main ? 0.43 : 0.33, l.route.walk + 0.26, l)
}
function highland(l: Lane) {
  if (!l.route.walk) return
  const half = l.route.width / 2
  reserve(l, half, Math.min(0.063, half * 0.013), l.route === highway ? 0 : 0.056, l.route.walk)
}
for (const l of lanes) highland(l)
for (const l of metroLanes) {
  // The grid and its crossing meshes share one fixed street datum. Taper
  // the elevated approaches back into it before reaching the first block.
  if (Math.min(l.z, l.z + l.dz) > 851) continue
  if (l.route === campDrive) reserve(l, l.route.width / 2, 0.058, 0.26, l.route.walk + 0.15)
  else highland(l)
}
for (const s of roads)
  if (hasPavedBed(s)) reserve(s, s.width / 2, 0.031, 0.037, 1.12)

function approach(x: number, z: number) {
  // Let the abutments meet their decks exactly, leaving the riverbed open.
  for (const b of spans) {
    const dx = x - b.x, dz = z - b.z
    if (Math.abs(dx) > 76 || Math.abs(dz) > 76) continue
    const end = Math.abs(dx * b.cos + dz * b.sin) - b.width / 2
    // Approach ramps already include a 27-metre cubic vertical curve.
    // Keep its tangent intact at traffic speed.
    return smooth(19, 41, end)
  }
  // The Manila entrances have surveyed elevations.
  return 1 - smooth(526, 550, z)
}

export function roadBed(x: number, z: number, base: number) {
  if (base <= 0.4 || z >= 851) return base
  let rise = 0
  for (const section of sections.near(x, z)) {
    const { line, half, fill, crown, run } = section
    const t = projection(line, x, z)
    const d2 = (x - line.x - line.dx * t) ** 2 + (z - line.z - line.dz * t) ** 2
    if (d2 >= (half + run) ** 2) continue
    const d = Math.sqrt(d2)
    const deck = fill + crown * Math.max(0, 1 - d2 / (half * half))
    const weight = 1 - smooth(0, run, d - half)
    let apron = 1 - smooth(813, 851, z)
    const cut = section.survey
    if (cut) {
      // Intersecting cuts sometimes already lift a lane above its survey.
      // Blend out imported fill there instead of stacking two embankments.
      const station = cut.start + t * cut.length
      const distance = Math.min(station, cut.route.length - station)
      apron = approach(x, z) * (0.34 + 0.66 * smooth(13, 36, distance))
    } else if ("route" in line && line.route === campDrive) {
      apron = 1 - smooth(107, 163, x) + smooth(295, 324, x) * 0.35
    }
    rise = Math.max(rise, deck * apron * weight)
  }
  return base + rise * smooth(0.4, 1.9, base)
}
