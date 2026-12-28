import { smooth } from "../geography.js"
import { localPoint, lotDistance } from "../plots.js"
import { contours, hillside, ribbons, type Survey } from "./contours.js"
import { divide } from "./parcels.js"

export function surveySkyline(descent: Survey[]) {
  const { roads, drive, turning } = contours(descent)
  const pavement = ribbons(roads)
  const { sites, nearby } = divide(roads, drive, turning)
  const terrain = hillside(roads, descent, sites)
  const pools = sites.flatMap((s) => (s.pool ? [s.pool] : []))
  const region = (x: number, z: number) =>
    x > 900 && x < 1690 && (z > 481 || (x > 1250 && x < 1565 && z > 410)) && z < 851
  function entrance(x: number, z: number) {
    for (const p of nearby.near(x, z)) {
      const q = localPoint(p, x, z)
      if (Math.abs(q.x - p.garage) < 7.6 && q.z <= -p.depth / 2 + 1 && q.z >= -p.drive - 2) return p
    }
  }
  function exit(x: number, z: number) {
    const lane = pavement(x, z)
    return lane.distance < 11.65 || !!entrance(x, z)?.parkway
  }
  function clearance(x: number, z: number) {
    if (!region(x, z)) return Infinity
    const road = pavement(x, z)
    let d = Math.min(road.distance - 9, Math.hypot(x - turning.x, z - turning.z) - 13)
    for (const site of nearby.near(x, z)) {
      const q = localPoint(site, x, z)
      d = Math.min(d, Math.max(Math.abs(q.x) - site.width / 2, Math.abs(q.z) - site.depth / 2) - 1)
      if (q.z < -site.depth / 2 && q.z > -site.drive) d = Math.min(d, Math.abs(q.x - site.garage) - 5.9)
    }
    return d
  }
  function grade(x: number, z: number, base: number, highway: { distance: number; y: number }) {
    if (!region(x, z)) return base
    let h = terrain(x, z, base)
    const lane = pavement(x, z)
    const width = 8 + 7 * smooth(493, 518, z)
    const settlement = smooth(505, 513, z)
    const w = smooth(488, 495, z)
    if (highway.distance < 25) h += (highway.y - h) * (1 - smooth(width, 25, highway.distance)) * w
    if (lane.road) h += (lane.y - h) * (1 - smooth(0, 6.4, lane.edge))
    let weight = 0,
      total = 0,
      pad = Infinity
    for (const site of nearby.near(x, z)) {
      const distance = lotDistance(site, x, z)
      if (distance > 5.7) continue
      if (site.pool && distance < 0) {
        const pool = site.pool
        const r2 = (pool.x - x) ** 2 + (pool.z - z) ** 2
        if (r2 < pool.rx * pool.rx)
          return pool.bed + (site.y - pool.bed) * smooth(pool.rx * 0.47, pool.rx - 0.43, Math.sqrt(r2))
      }
      pad = Math.min(pad, distance)
      const influence = (1 - smooth(0.24, 5.7, distance)) * settlement
      const pressure = influence / Math.max(0.000001, 1 - influence)
      weight += pressure
      total += (site.y - h) * pressure
    }
    h += total / (1 + weight)
    const bank = smooth(0.2, 3.05, pad)
    if (lane.road) h += (lane.y - h) * (1 - smooth(0.12, 2.85, lane.edge)) * bank
    h += (turning.y - h) * (1 - smooth(10.45, 15, Math.hypot(x - turning.x, z - turning.z)))
    const blendOut = lane.edge < 3 ? 30 : 17 + 13 * (1 - smooth(3, 12, lane.edge))
    if (highway.distance < blendOut)
      h += (highway.y - h) * (1 - smooth(width, blendOut, highway.distance)) * w * bank
    const p = entrance(x, z)
    if (p) {
      const q = localPoint(p, x, z)
      const depth = p.drive + q.z
      const road = p.parkway ? highway.y : lane.y
      const blend = smooth(p.roadEdge, p.drive - p.depth / 2 - 0.31, depth)
      const y = road + (p.y - road) * blend
      const wing = 1 - smooth(4.71, 7.6, Math.abs(q.x - p.garage))
      h += (y - h) * wing * smooth(p.roadEdge - 0.86, p.roadEdge + 1.48, depth)
    }
    // Orchid Lane meets the last avenue. Return its outside verge to the
    // original coastal grade before reaching the eastern windbreak.
    const verge = 8 + (base - 8) * smooth(1666, 1670, x)
    return h + (verge - h) * smooth(838, 850, z)
  }
  function address(x: number, z: number) {
    if (!region(x, z)) return
    const p = nearby.near(x, z).find((site) => lotDistance(site, x, z) < 5)
    const road = pavement(x, z)
    if (!p && !road.road) return
    return {
      city: "Skyline Hills",
      neighborhood: p?.street ?? road.road!.name,
      detail: p ? p.name : "Skyline Parkway",
    }
  }
  return { roads, sites, pools, turning, nearby, exit, grade, clearance, address, pavement }
}
