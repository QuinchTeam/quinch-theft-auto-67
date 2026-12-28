import { grid } from "../baguio/roads.js"
import { lotDistance, overlaps, plot, worldPoint, type Rectangle } from "../plots.js"
import { randomSequence } from "../random.js"
import { stations, type Survey, type TerraceRoad } from "./contours.js"

const designs = [
  "Lanai",
  "Clerestory",
  "Butterfly",
  "Atrium",
  "Pavilion",
  "Gallery",
  "Orchard",
  "Limestone",
] as const
export type Design = (typeof designs)[number]
export type Parcel = Rectangle & {
  id: number
  seed: number
  design: Design
  name: string
  street: string
  y: number
  angle: number
  drive: number
  garage: number
  roadEdge: number
  access: Survey
  parkway: boolean
  pool?: {
    id: `skyline-${number}`
    x: number
    z: number
    rx: number
    rz: number
    level: number
    bed: number
    shape: "ellipse"
    u: number
    v: number
  }
}

export function divide(roads: TerraceRoad[], drive: ReturnType<typeof stations>, turning: Survey) {
  const choose = randomSequence(107829)
  const sites: Parcel[] = []
  const remaining: Design[] = []
  const verge = grid<{ x: number; z: number; r: number; y: number }>()
  function buffer(path: ReturnType<typeof stations>, r: number) {
    for (let m = 0; m <= path.length; m += 3) {
      const p = path.at(m)
      verge.add(p.x, p.z, r + 27, r + 27, { ...p, r })
    }
  }
  buffer(drive, 17.5)
  const lines = roads.map((r) => stations(r.points))
  for (const [i, p] of lines.entries()) buffer(p, roads[i].width * 0.5 + roads[i].walk + 1.6)
  verge.add(turning.x, turning.z, 13, 13, { ...turning, r: 13 })

  // Test each candidate against every bend, not just the tangent directly
  // outside the front gate. The long gardens occupy the larger gaps first.
  function fits(area: Rectangle, y: number) {
    const u = (Math.abs(area.cos) * area.width + Math.abs(area.sin) * area.depth) / 2
    const v = (Math.abs(area.sin) * area.width + Math.abs(area.cos) * area.depth) / 2
    if (area.x - u < 919 || area.x + u > 1672 || area.z - v < 513 || area.z + v > 838) return false
    if (sites.some((other) => overlaps(area, other, Math.max(4, Math.abs(y - other.y) * 0.684)))) return false
    for (let x = area.x - u; x <= area.x + u + 6; x += 12)
      for (let z = area.z - v; z <= area.z + v + 6; z += 12)
        for (const p of verge.near(x, z))
          if (lotDistance(area, p.x, p.z) < p.r + Math.max(0, Math.abs(y - p.y) - 5) * 0.559) return false
    return true
  }
  function candidate(index: number, m: number, sign: number, w: number, d: number) {
    const highway = index === -1
    const path = highway ? drive : lines[index]
    const a = path.at(m - 9),
      b = path.at(m + 9)
    const angle = Math.atan2(b.z - a.z, b.x - a.x) + (sign > 0 ? 0 : Math.PI)
    const roadEdge = highway ? 13.6 : roads[index].width / 2 + roads[index].walk
    const setback = d / 2 + roadEdge + (highway ? 7 : 5.6)
    const center = path.at(m)
    const area = plot(center.x - Math.sin(angle) * setback, center.z + Math.cos(angle) * setback, w, d, angle)
    if (!fits(area, center.y)) return
    const id = sites.length
    const seed = Math.floor(choose() * 0xffffff)
    const garage = (seed % 2 === 0 ? 1 : -1) * Math.min(9.1, w * 0.213)
    const access = path.at(m + garage * sign)
    const street = highway ? "Skyline Parkway" : roads[index].name
    const pick = choose()
    const gate = worldPoint(area, garage, -setback)
    if (Math.hypot(gate.x - access.x, gate.z - access.z) > 1.47) return
    if (!remaining.length) remaining.push(...designs)
    const site: Parcel = {
      ...area,
      id,
      seed,
      name: 12 + id * 2 + " " + street,
      street,
      design: remaining.splice(Math.floor(pick * remaining.length), 1)[0],
      angle,
      garage,
      y: access.y + 0.08,
      access,
      parkway: highway,
      drive: setback,
      roadEdge,
    }
    // Plunge pools belong to the deepest rear gardens. The coping is
    // level with the terrace, the water below it steps down to a swim zone.
    if (d >= 37 && w >= 44 && id % 3 !== 2) {
      const r = 3.32 + (seed % 8) * 0.04
      const u = (seed % 5 === 1 ? 1 : -1) * garage * 0.9,
        v = d / 2 - r - 1.66
      site.pool = {
        ...worldPoint(site, u, v),
        id: `skyline-${id}`,
        rx: r,
        rz: r,
        level: site.y + 0.248,
        bed: site.y - 1.2,
        shape: "ellipse",
        u,
        v,
      }
    }
    sites.push(site)
  }
  // Large plots on the outward slopes and a handful of direct drives
  // high on the crest. The lower courts divide into smaller green lots.
  for (const [w, d, step] of [
    [44, 37, 9],
    [38, 33, 5],
    [33, 29, 4],
    [31.4, 27.6, 2.5],
  ]) {
    for (const [i, p] of lines.entries()) {
      for (const s of [-1, 1])
        for (let m = 23 + ((i * 17 + (s + 1) * 7) % 16); m < p.length - 14; m += step) {
          candidate(i, m, s, w + choose() * 6, d + choose() * 3)
        }
    }
    for (const s of [-1, 1])
      for (let m = 72; m < drive.length - 135; m += step) {
        if ([92, 161, 380, 610, 736, 1070, 1185].every((at) => Math.abs(m - at) > 24))
          candidate(-1, m, s, w + choose() * 7, d + choose() * 4)
      }
  }
  const nearby = grid<Parcel>(26)
  for (const site of sites) {
    const r = Math.hypot(site.width, site.depth) * 0.5 + 23
    nearby.add(site.x, site.z, r, r, site)
  }
  return { sites, nearby }
}
