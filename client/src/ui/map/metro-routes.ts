import { avenues, highStreet, streets } from "../../../../shared/bgc/roads.js"
import { manilaTrail } from "../../../../shared/geography.js"
import { crossingAt, eastEnd, riverLinks, westEnd } from "../../../../shared/metro/crossings.js"
import {
  avenueX,
  fishRoad,
  manilaCenter,
  manilaClearance,
  manilaRoads,
  streetZ,
  surveyPoint,
} from "../../../../shared/metro/roads.js"
import { skyways, type Skyway } from "../../../../shared/metro/skyways.js"
import { streetCoordinates, surveyedPath } from "../../../../shared/metro/survey.js"
import { pathDistance, segments } from "../../../../shared/paths.js"
import { elevation } from "../../../../shared/terrain.js"
import type { Point } from "../../../../shared/world.js"
import { bridgeStops, manilaAddress, manilaDestinations } from "./manila-map.js"

const targets = new Map<string, Point>([...manilaDestinations, ["Metro Manila", manilaCenter]])
const northGate = manilaTrail.at(-1)!
const trail = segments([manilaTrail])
const backToCamp = manilaTrail.toReversed()
const throughStreets = streets.filter((z) => z !== highStreet)
const nearest = (axes: number[], n: number) =>
  axes.reduce((best, p) => (Math.abs(p - n) < Math.abs(best - n) ? p : best))
const bound = (n: number, axes: number[]) => Math.min(axes.at(-1)!, Math.max(axes[0], n))

// Pin the last safe street beside a venue. Routing along the full avenues
// avoids cutting across irregular alleys, indoor plazas or High Street.
function street(p: Point, xs: number[], zs: number[]) {
  const x = bound(p.x, xs),
    z = bound(p.z, zs)
  const avenue = nearest(xs, x),
    road = nearest(zs, z)
  return Math.abs(avenue - x) < Math.abs(road - z) ? { x: avenue, z } : { x, z: road }
}
function gridPath(start: Point, end: Point, xs: number[], zs: number[]) {
  const a = street(start, xs, zs),
    b = street(end, xs, zs)
  if ((a.x === b.x && xs.includes(a.x)) || (a.z === b.z && zs.includes(a.z))) return [a, b]
  const vertical = xs.includes(a.x)
  if (vertical && zs.includes(b.z)) return [a, { x: a.x, z: b.z }, b]
  if (zs.includes(a.z) && xs.includes(b.x)) return [a, { x: b.x, z: a.z }, b]
  if (vertical) {
    const z = nearest(zs, (a.z + b.z) / 2)
    return [a, { x: a.x, z }, { x: b.x, z }, b]
  }
  const x = nearest(xs, (a.x + b.x) / 2)
  return [a, { x, z: a.z }, { x, z: b.z }, b]
}
export function bgcApproach(start: Point, end: Point) {
  return gridPath(start, end, avenues, throughStreets)
}
// A ramp cuts through its host street at both ends. Keep surface traffic
// on through streets until the final turn onto the selected approach.
const throughX = avenueX.filter((x) => !skyways.some((r) => r.points.every((p) => p.x === x)))
const throughZ = streetZ.filter((z) => !skyways.some((r) => r.points.every((p) => p.z === z)))
function approach(p: Point) {
  // The closest junction can lie underneath the incline. Enter or leave
  // from the outer side, even where the perimeter road sweeps out to sea.
  for (const road of skyways) {
    if (road.fork) continue
    const first = road.points[0],
      last = road.points.at(-1)!
    const start = p.x === first.x && p.z === first.z
    if (start || (p.x === last.x && p.z === last.z))
      return first.x === last.x
        ? { x: p.x, z: start ? throughZ[0] : throughZ.at(-1)! }
        : { x: start ? throughX[0] : throughX.at(-1)!, z: p.z }
  }
  return streetCoordinates(p)
}
const port = manilaRoads.find((r) => r.name === "Muelle del Sur")!.points[0]
const portEntry = streetCoordinates(port)
const portArms = manilaRoads.filter((r) => r.name === "Muelle Uno" || r.name === "Muelle Dos")
function closestVertex(road: Point[], p: Point) {
  const gap = (b: Point) => Math.hypot(p.x - b.x, p.z - b.z)
  return road.indexOf(road.reduce((a, b) => (gap(a) < gap(b) ? a : b)))
}

function frontage(p: Point) {
  // The side quays meet the main pier at a shared T junction. Each road
  // continues straight along its deck after the last bend on dry land.
  if (p.x < port.x) {
    for (const { points } of portArms) {
      const end = points.at(-1)!
      if (p.x <= end.x && Math.abs(p.z - end.z) < 8)
        return { entry: portEntry, spur: [...points, { x: p.x, z: end.z }] }
      if (p.x <= end.x || Math.abs(p.z - port.z) > Math.abs(end.z - port.z) + 8) continue
      const i = closestVertex(points, p)
      const d = Math.hypot(p.x - points[i].x, p.z - points[i].z)
      if (d < 8 && d < Math.abs(p.z - port.z)) return { entry: portEntry, spur: points.slice(0, i + 1) }
    }
    if (Math.abs(p.z - port.z) < 10) return { entry: portEntry, spur: [{ x: p.x, z: port.z }] }
  }
  if (p.x > -1468 && p.x < -1310 && p.z > surveyPoint(p.x, 1822).z + 10) {
    const road = fishRoad.points
    const index = closestVertex(road, p)
    const side = index < road.length / 2 ? road.slice(0, index + 1) : road.slice(index).reverse()
    return { entry: streetCoordinates(side[0]), spur: side.slice(1) }
  }
  return { entry: approach(p), spur: [] }
}
// Plan in the original block coordinates, then follow every bend of the
// surveyed streets. Drawing a chord across the bay would enter the water.
const westGrid = (a: Point, b: Point) => {
  const start = frontage(a),
    end = frontage(b)
  if (start.entry === portEntry && end.entry === portEntry) return [...start.spur.reverse(), ...end.spur]
  const path = surveyedPath(gridPath(start.entry, end.entry, throughX, throughZ))
  return [...start.spur.reverse(), ...path, ...end.spur]
}
const links = riverLinks.map((b) => b.z)
const islandApproach = (point: Point) => [...manilaTrail, ...westGrid(northGate, point).slice(1)]
const fromCamp = new Map<string, Point[]>()
for (const [name, p] of targets) {
  const link = bridgeStops.find((b) => b.name === name)
  const route = islandApproach(link ? { x: westEnd, z: link.z } : p)
  if (link) route.push(link)
  fromCamp.set(name, route)
}

// An elevated player can leave a skyway only at a ramp. Follow a curved
// connector to its main carriageway before giving surface directions.
function toRamp(start: Point, lift: number, target: Point) {
  if (lift < 0.16) return []
  const address = manilaAddress(start.x, start.z, elevation(start.x, start.z) + lift)
  const current = skyways.find((r) => r.name === address?.neighborhood)
  if (!current) return []
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
  const ramp = (road: Skyway, entry: Point) => {
    const ends = [road.points[0], road.points.at(-1)!]
    const score = (p: Point) => distance(entry, p) + distance(p, target)
    return score(ends[0]) < score(ends[1]) ? ends[0] : ends[1]
  }
  if (!current.fork) return [start, ramp(current, start)]
  const curve = current.points
  const closest = curve.indexOf(curve.reduce((a, b) => (distance(start, a) < distance(start, b) ? a : b)))
  const choice = (road: Skyway, path: Point[]) => {
    path.push(ramp(road, path.at(-1)!))
    const length = path.reduce((sum, p, i) => sum + (i ? distance(path[i - 1], p) : 0), 0)
    return { path, cost: length + distance(path.at(-1)!, target) }
  }
  const a = choice(current.fork[0], curve.slice(0, closest + 1).reverse())
  const b = choice(current.fork[1], curve.slice(closest))
  return a.cost < b.cost ? a.path : b.path
}

// The rural highways meet the same surveyed junctions used by the grid
// planner. Stay on the current bridge or skyway until a legal exit.
export function toManilaGate(start: Point & { lift?: number }, gate: Point) {
  const bridge = crossingAt(start.x, start.z)
  if (!bridge && manilaClearance(start.x, start.z) < 15) {
    const ramp = toRamp({ x: start.x, z: start.z }, start.lift ?? 0, gate)
    return [...ramp, ...westGrid(ramp.at(-1) ?? start, gate)]
  }
  const z = bridge?.z ?? links[0]
  const east = bridge ? [{ x: start.x, z }] : bgcApproach(start, { x: eastEnd, z })
  return [...east, ...westGrid({ x: westEnd, z }, gate)]
}

// A chart is cached while the player stays in roughly the same place.
// Regenerate the short in-city itinerary on changing blocks or pins.
let last: { pin: string; x: number; z: number; lift: number; path: Point[] } | undefined
export function crossRiverRoute(
  pin: string,
  me: Point & { lift?: number },
  bgcPin?: Point,
  viaParkway?: Point[],
) {
  const dest = targets.get(pin)
  const nowOn = crossingAt(me.x, me.z)
  const west = manilaClearance(me.x, me.z) < 15
  if (pin === "Camp" && !west && !nowOn && me.x < 80 && me.z > 10 && pathDistance(trail, me.x, me.z) < 22)
    return backToCamp
  if (!dest && ((!west && !nowOn) || (!bgcPin && !viaParkway && pin !== "Camp"))) return
  const lift = me.lift ?? 0
  if (last?.pin === pin && Math.hypot(me.x - last.x, me.z - last.z, (lift - last.lift) * 3) < 10)
    return last.path
  const ramp = west
    ? toRamp({ x: me.x, z: me.z }, lift, dest ?? bgcPin ?? viaParkway?.at(-1) ?? northGate)
    : []
  const origin = ramp.at(-1) ?? me
  const save = (path: Point[]) => {
    // The grid stops at the through street. Continue up the short apron
    // to the selected ramp itself, without changing the cached camp route.
    const turns = [...ramp, ...path]
    if (dest && skyways.some((r) => !r.fork && r.name === pin)) turns.push(dest)
    const route = turns.filter((p, i, a) => !i || p.x !== a[i - 1].x || p.z !== a[i - 1].z)
    last = { pin, x: me.x, z: me.z, lift, path: route }
    return route
  }
  if (pin === "Camp") {
    const path = islandApproach(nowOn ? { x: westEnd, z: nowOn.z } : origin)
    if (nowOn) path.push({ x: me.x, z: nowOn.z })
    return save(path.reverse())
  }
  const toLink = bridgeStops.find((b) => b.name === pin)
  if (nowOn && pin === nowOn.name) return save([{ x: me.x, z: nowOn.z }, toLink!])
  if ((west || nowOn) && dest) {
    const start = nowOn ? { x: westEnd, z: nowOn.z } : origin
    const route = westGrid(start, toLink ? { x: westEnd, z: toLink.z } : dest)
    if (nowOn) route.unshift({ x: me.x, z: nowOn.z })
    if (toLink) route.push(toLink)
    return save(route)
  }
  if (!nowOn && !west && (me.x < 390 || me.z < 800) && !viaParkway) return save(fromCamp.get(pin)!)
  const east = viaParkway?.at(-1) ?? bgcPin ?? me
  const manila = dest ?? origin
  const z = toLink?.z ?? nowOn?.z ?? nearest(links, manila.z)
  const fromEast = bgcApproach(east, { x: eastEnd, z })
  const path = [...(viaParkway ?? []), ...fromEast]
  if (toLink) return save([...path, toLink])
  if (!nowOn) path.push(...westGrid({ x: westEnd, z }, manila))
  else path.push({ x: me.x, z })
  return save(dest ? path : path.reverse())
}
