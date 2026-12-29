import { citySolids } from "../../../../../shared/baguio/city.js"
import { urbanEdge } from "../../../../../shared/baguio/grade.js"
import { homeClearance } from "../../../../../shared/baguio/homes.js"
import { lake, lakeEdge } from "../../../../../shared/baguio/lake.js"
import { grid, lanes, type Lane } from "../../../../../shared/baguio/roads.js"
import { basins } from "../../../../../shared/basins.js"
import { metroSolids } from "../../../../../shared/bgc/city.js"
import { estatePaving } from "../../../../../shared/bgc/estates.js"
import { ruralRoad } from "../../../../../shared/province/roads.js"
import { farmClearance } from "../../../../../shared/province/villages.js"
import { waysideClearance } from "../../../../../shared/province/laybys.js"
import { metroClearance, metroLanes, promenade } from "../../../../../shared/bgc/roads.js"
import { crossingAt } from "../../../../../shared/metro/crossings.js"
import { waterfrontTurf } from "../../../../../shared/waterfront/survey.js"
import { estateEdge } from "../../../../../shared/moa/site.js"
import { manilaWaterEdge } from "../../../../../shared/metro/estero.js"
import { planted } from "../../../../../shared/metro/gardens.js"
import { manilaClearance } from "../../../../../shared/metro/roads.js"
import { grove, nearbyStructures } from "../../../../../shared/passages.js"
import { projection } from "../../../../../shared/paths.js"
import { islandClearance, islandRegion, strandWidth } from "../../../../../shared/palawan/survey.js"
import { inland } from "../../../../../shared/geography.js"
import { landingStep } from "../../../../../shared/palawan/landing.js"
import { places } from "../../../../../shared/places.js"
import { localPoint, lotDistance, plot, worldPoint, type Rectangle } from "../../../../../shared/plots.js"
import { streetDistance } from "../../../../../shared/village.js"
import {
  baguioLots,
  baguioMarkings,
  baguioParks,
  bonifacioLots,
  bonifacioParks,
  plazaSeats,
  type Plot,
  type Turf,
} from "../../terrain/paving/plots.js"

// Trees and boulders need to clear the entire city. A grass root only needs
// to clear its own kerb, path or foundation. Index the same ordered vector
// shapes the ground painter uses, without reading pixels back from a canvas.
type Surface = Plot | Lane | Rectangle
const layers = grid<Surface>()
const margin = 0.36
function add(p: Rectangle & { outline?: number }) {
  const a = Math.abs(p.cos),
    b = Math.abs(p.sin)
  const pad = margin + (p.outline ?? 0) / 2
  layers.add(p.x, p.z, (p.width * a + p.depth * b) / 2 + pad, (p.width * b + p.depth * a) / 2 + pad, p)
}
function shoulder(lane: Lane) {
  return lane.route.width / 2 + lane.route.walk + 0.7 + margin
}
for (const p of [...baguioLots, ...bonifacioLots]) add(p)
for (const l of [...lanes, ...metroLanes]) {
  // The promenade is paved as a sequence of gardens below.
  if (l.route === promenade) continue
  const d = shoulder(l)
  layers.add(l.x + l.dx / 2, l.z + l.dz / 2, Math.abs(l.dx) / 2 + d, Math.abs(l.dz) / 2 + d, l)
}
for (const p of [...baguioParks, ...baguioMarkings, ...bonifacioParks]) add(p)
for (const p of [...citySolids, ...metroSolids]) if (p.bottom === -Infinity) add(p)

function inside(p: Plot, x: number, z: number) {
  // Inset turf around the track, but leave no seams between mowing stripes.
  const inset = p.turf ? (p.edge ? -margin : 0) : margin + (p.outline ?? 0) / 2
  const q = localPoint(p, x, z)
  const w = p.width / 2 + inset,
    d = p.depth / 2 + inset
  if (p.edge === "ellipse") {
    if ((q.x / w) ** 2 + (q.z / d) ** 2 > 1) return false
    return !p.outline || (q.x / (w - 2 * inset)) ** 2 + (q.z / (d - 2 * inset)) ** 2 >= 1
  }
  const u = Math.abs(q.x) - w,
    v = Math.abs(q.z) - d
  if (u > 0 || v > 0) return false
  if (p.outline) return Math.max(u, v) >= -2 * inset
  if (!p.edge || u <= -p.edge || v <= -p.edge) return true
  return (u + p.edge) ** 2 + (v + p.edge) ** 2 <= p.edge ** 2
}

// Pantalan reserves these entire public gardens to keep homes out. Restore
// their lawns around the actual footpaths, tubs, bandstand and spring.
const publicGardens = [places.plaza, places.spring, places.garden]
const seats = plazaSeats.map(([side, x, z, planted]) => {
  const angle = (side * Math.PI) / 2
  const p = worldPoint(
    { ...places.plaza, cos: Math.cos(angle), sin: Math.sin(angle) },
    x,
    z + (planted ? 0.53 : 0),
  )
  return plot(p.x, p.z, planted ? 4.9 : 3.1, planted ? 2.14 : 1.02, angle)
})

function pantalanTurf(x: number, z: number): Turf | false | undefined {
  const site = publicGardens.find((p) => Math.abs(z - p.z) <= p.depth / 2 && Math.abs(x - p.x) <= p.width / 2)
  if (!site) return
  if (streetDistance(x, z) < 1.65) return false
  const clearance = site === places.garden ? 0.86 : margin
  for (const body of nearbyStructures(x, z))
    if (body.bottom === -Infinity && lotDistance(body, x, z) < clearance) return false
  if (site === places.plaza) {
    if (Math.hypot(x - site.x, z - site.z) < 8.6 + margin) return false
    if (seats.some((p) => lotDistance(p, x, z) < margin)) return false
    for (const [u, v] of grove.plaza)
      if (Math.hypot(x - site.x - u, z - site.z - v) < 1.78 + margin) return false
  } else if (site === places.spring) {
    const b = basins.spring
    if (((x - b.x) / (b.rx + 1)) ** 2 + ((z - b.z) / (b.rz + 1)) ** 2 < 1) return false
  }
  return "lawn"
}

export function cityTurf(x: number, z: number): Turf | false | undefined {
  const site = grassSite(x, z)
  if (typeof site === "object") return site.gap < 2.3 ? false : undefined
  return site
}

// Undefined returns to the wild meadow's existing shore, trail and crop rules.
// Only wild ground cover can grow on an earth shoulder. Keep the pavement,
// house drives, bus stops, lookouts and bridge decks clear.
export function grassSite(x: number, z: number): Turf | false | { gap: number } | undefined {
  if (islandRegion(x, z))
    return !islandClearance(x, z) || inland(x, z) < 6 + strandWidth ? false : undefined
  if (landingStep(x, z) > -Infinity) return false
  if(x>1660 && estateEdge(x,z) < 1) return false
  if (x < 130 && z < 780) {
    const { gap } = ruralRoad(x, z)
    if (gap < 0.12 || farmClearance(x, z) < 0.6 || waysideClearance(x, z) < 0.2) return false
    if (gap < 7) return metroClearance(x, z) > 0 && manilaClearance(x, z) > 0 ? { gap } : false
  }
  if (x > 165 && z < 800 && homeClearance(x, z) < 4.5) return false
  if (estatePaving(x, z)) return false
  if (z < -576 && x < 720) return pantalanTurf(x, z)
  // The bridges run on top of the BGC lawn mask. Clear their full width,
  // including the two pedestrian strips and the longest wind-bent tip.
  if (crossingAt(x, z, 0.61) || manilaWaterEdge(x, z) <= 0.61) return false
  const turf = waterfrontTurf(x, z)
  if (turf === false) return false
  if (turf || manilaClearance(x, z) <= 0.61) {
    if (!turf && !planted(x, z)) return false
    return nearbyStructures(x, z).some((s) => s.bottom < 8.3 && s.y > 7.9 && lotDistance(s, x, z) < margin)
      ? false
      : "lawn"
  }
  if (x < 173 || z > 1810) return
  if (Math.abs(x - lake.x) < lake.rx + 1 && Math.abs(z - lake.z) < lake.rz + 1 && lakeEdge(x, z) < 0.5)
    return false
  const plots = layers.near(x, z)
  for (let i = plots.length - 1; i >= 0; i--) {
    const p = plots[i]
    if ("route" in p) {
      const t = projection(p, x, z)
      if ((x - p.x - t * p.dx) ** 2 + (z - p.z - t * p.dz) ** 2 <= shoulder(p) ** 2) return false
    } else if ("edge" in p) {
      if (inside(p, x, z)) return p.turf ?? false
    } else if (lotDistance(p, x, z) < margin) return false
  }
  if (urbanEdge(x, z) < 1.7 || metroClearance(x, z) < 1.7) return "lawn"
}
