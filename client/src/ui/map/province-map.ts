import { campDrive, centre, fifth, parkway, streets } from "../../../../shared/bgc/roads.js"
import {
  BEACON,
  MILL,
  POND,
  TOWER,
  pansolTrail,
  tinagoTrail,
  trails,
  villageEntry,
} from "../../../../shared/geography.js"
import { crossingAt } from "../../../../shared/metro/crossings.js"
import { manilaClearance } from "../../../../shared/metro/roads.js"
import { pathDistance, segments } from "../../../../shared/paths.js"
import { lotDistance, worldPoint } from "../../../../shared/plots.js"
import { fieldAt, type CropType } from "../../../../shared/province/crops.js"
import { rampRun, viewpoints } from "../../../../shared/province/laybys.js"
import { mayon } from "../../../../shared/province/relief.js"
import { bridgeAt, highways, ruralRoad } from "../../../../shared/province/roads.js"
import { farmClearance, homesteads } from "../../../../shared/province/villages.js"
import { hotSpring, watercourse } from "../../../../shared/province/water.js"
import { beachEast, beachShore, beachWest, paseoZ } from "../../../../shared/waterfront/survey.js"
import { FIRE_RADIUS, type Point } from "../../../../shared/world.js"
import { manilaDestinations } from "./manila-map.js"
import { bgcApproach, crossRiverRoute, toManilaGate } from "./metro-routes.js"

type Stop = Point & { name: string }
type Player = Point & { lift?: number }
type Connections = { routes: Map<string, Point[]>; service: Point[]; fromFifth: Map<string, Point[]> }
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
function nearest(p: Point, nodes: Point[]) {
  let best = nodes[0],
    distance = Infinity
  for (const candidate of nodes) {
    const d = (p.x - candidate.x) ** 2 + (p.z - candidate.z) ** 2
    if (d < distance) {
      best = candidate
      distance = d
    }
  }
  return best
}
const end = (p: Point[]) => p.at(-1)!
export const tinagoFalls = { x: -665, z: 300 }
export const beachPark = { name: "BGC Beach Park", x: fifth, z: paseoZ(fifth) - 12 }
const beachEntry = { x: fifth, z: streets.at(-1)! }
// Stop on the bend beside the guest driveway at 28 Skyline Parkway.
// Northbound drivers and vehicles coming down Fifth use opposite halves.
const hillBend = nearest({ x: 1579, z: 677 }, parkway.points)
export const skylineHills = { name: "Skyline Hills", x: hillBend.x, z: hillBend.z }
const uphill = parkway.points.slice(parkway.points.indexOf(hillBend)).reverse()
const watch = trails[0].slice(0, -1),
  pond = trails[3],
  mill = trails[5],
  parola = trails[4]

// Click the natural feature on the island map. The arrival marker instead
// goes at the trail end or ramp, never inside a crater or a flowing stream.
export const turnoutPins = viewpoints.map((p) => ({
  name: p.name,
  point: p,
  path: "M-12-8H12V-3H4L10 7H5L0-1L-5 7H-10L-4-3H-12Z",
}))
function viewpointName(name: string) {
  return name === "Taal Overlook" ? "Taal" : name === "Mayon View Deck" ? "Mayon" : name
}
// Leave room for a car to stop parallel to the deck without hitting
// the ramp railings, then finish the last few metres on foot.
const turnouts = viewpoints.map((p) => ({
  name: viewpointName(p.name),
  ...worldPoint(p, 0, -p.depth / 2 - rampRun - 3.3),
}))
export const provinceStops: Stop[] = [
  { name: "Watchtower", ...end(watch) },
  { name: "Lily Pond", ...end(pond) },
  { name: "Windmill", ...end(mill) },
  { name: "Lighthouse", ...end(parola) },
  { name: "Tinago Falls", ...end(tinagoTrail) },
  { name: "Pansol", ...end(pansolTrail) },
  ...turnouts,
]
const names = new Set(provinceStops.map((p) => p.name))

const tinagoPath = segments([tinagoTrail]),
  pansolPath = segments([pansolTrail])
const fields: Record<CropType, string> = {
  palay: "Rice paddies",
  seedlings: "Rice nursery",
  cane: "Sugarcane",
  taro: "Gabi fields",
  stubble: "Harvested paddies",
}
const tag = (neighborhood: string, detail = "", city = "Lalawigan") => ({ city, neighborhood, detail })
export function provinceAddress(x: number, z: number) {
  if (z > 1774 && x >= beachWest && x <= beachEast && z < beachShore(x) + 12)
    return tag("Beach Park", z < paseoZ(x) + 8 ? "North promenade" : "White sand beach", "BGC")
  if (x > 92 || z > 744 || z < -962) return
  const near = (p: Point, r: number) => (x - p.x) ** 2 + (z - p.z) ** 2 < r * r
  const bridge = bridgeAt(x, z)
  if (bridge) return tag(bridge.name, ruralRoad(x, z).lane?.route.name)
  for (const p of viewpoints) if (lotDistance(p, x, z) < 9) return tag(p.name, p.road.name)
  if (near(BEACON, 33)) return tag("Lighthouse", "Bantay Road")
  if (near(TOWER, 36)) return tag("Watchtower", "North trail")
  if (near(MILL, 39)) return tag("Windmill", "Mill trail")
  if (near(POND, 103)) return tag("Lily Pond", "West shore")
  if (near(tinagoFalls, 41)) return tag("Tinago Falls", "Lower pool")
  if (near(hotSpring, 39)) return tag("Pansol", "Hot springs")
  if (near(mayon, 114)) return tag("Mayon", "Summit")
  if (near(tinagoFalls, 168) && pathDistance(tinagoPath, x, z) < 7)
    return tag("Tinago Falls", "Orchard trail")
  if (near(hotSpring, 67) && pathDistance(pansolPath, x, z) < 7) return tag("Pansol", "Hot spring trail")
  const water = watercourse(x, z)
  if (water && water.edge < 8) {
    if (water.kind === "Taal" || water.kind === "Crater")
      return tag("Taal", water.kind === "Crater" ? "Crater lake" : "Lake shore")
    return tag(water.kind, "Riverbank")
  }
  const { lane, gap } = ruralRoad(x, z)
  const road = lane?.route.name ?? ""
  if (lane && gap < 5) return tag(road)
  if (farmClearance(x, z) < 2) {
    const lot = homesteads.find((b) => lotDistance(b, x, z) < 2 || lotDistance(b.drive, x, z) < 2)
    if (lot) return tag(lot.title, road)
  }
  const field = fieldAt(x, z)
  if (field) return tag(field.field.fallow ? "Flooded paddies" : fields[field.field.crop], road)
  if (near(mayon, 245)) return tag("Mayon", "Foothills")
}

// Keep the original spline samples as graph vertices. Only identical
// endpoints form junctions. A crossing on the map is not necessarily a turn.
function roadNetwork({ routes, service }: Connections) {
  const nodes = new Map<string, Point>(),
    edges = new Map<Point, Set<Point>>()
  const node = (p: Point) => {
    const key = p.x + "," + p.z
    const known = nodes.get(key)
    if (known) return known
    nodes.set(key, p)
    edges.set(p, new Set())
    return p
  }
  function link(path: Point[]) {
    let a = node(path[0])
    for (let i = 1; i < path.length; i++) {
      // Session Street has long straight blocks. Give the minimap a
      // nearby place to join, including halfway along one of those blocks.
      const p = path[i - 1],
        q = path[i]
      const count = Math.ceil(gap(p, q) / 52)
      for (let j = 1; j <= count; j++) {
        const b = node(
          j === count ? q : { x: p.x + ((q.x - p.x) * j) / count, z: p.z + ((q.z - p.z) * j) / count },
        )
        edges.get(a)!.add(b)
        edges.get(b)!.add(a)
        a = b
      }
    }
  }
  for (const road of highways) link(road.points)
  for (const route of routes.values()) link(route)
  link(parkway.points)
  link(service)
  const orchard = highways.find((r) => r.name === "Camp Orchard Road" && end(r.points).x > 0)!
  link([end(orchard.points), nearest(end(orchard.points), campDrive.points)])
  // Project each spur onto its exact road segment. A turnout may fall
  // between two widely spaced points on the inside of a highway bend.
  function attach(p: Point) {
    const { lane: l, fraction: t } = ruralRoad(p.x, p.z)
    if (!l) throw new Error("No road near " + [p.x, p.z])
    const projection = { x: l.x + t * l.dx, z: l.z + t * l.dz }
    const q = gap(projection, p) < 0.001 ? p : projection
    link([l.route.points[l.index], q, l.route.points[l.index + 1]])
    link([q, p])
  }
  // Each trail has a single last-mile junction. The farm and tower paths
  // continue past that junction into the older island footpath network.
  for (const [path, hint] of [
    [mill, { x: -443, z: -274 }],
    [pond, { x: -162, z: -67 }],
  ] as const) {
    const junction = nearest(hint, path)
    attach(junction)
    link(path.slice(path.indexOf(junction)))
  }
  link(watch)
  attach(nearest({ x: -46, z: 67 }, watch))
  link(trails[2])
  attach(end(trails[2]))
  link([watch[0], trails[2][0]])
  // The two trailheads straddle the campfire. Drive around its north rim.
  const ford = routes.get("Smokey Mountain")![0]
  link([watch[0], { x: watch[0].x, z: FIRE_RADIUS }, { x: ford.x, z: FIRE_RADIUS }, ford])
  for (const path of [tinagoTrail, pansolTrail]) {
    attach(path[0])
    link(path)
  }
  attach(end(parola))
  for (const p of turnouts) attach(p)
  const gates = highways
    .flatMap((r) => [r.points[0], end(r.points)])
    .filter((p) => manilaClearance(p.x, p.z) <= 0)
  const samples = [...nodes.values()]
  const destinations = new Map<string, Point>([
    ...provinceStops.map((p) => [p.name, node(p)] as const),
    ["Camp", node(trails[2][0])],
    ["Pantalan", node(villageEntry)],
    [skylineHills.name, node(hillBend)],
    ...Array.from(routes, ([name, route]) => [name, node(end(route))] as const),
    ["South ford", node(end(campDrive.points))],
    ["Camp Drive", node(campDrive.points[0])],
  ])

  // One shortest-path tree per selected destination. Rejoining the same
  // route after a missed turn only needs the next-hop chain from here.
  type Turn = { next: Point; cost: number }
  const trees = new Map<Point, Map<Point, Turn>>()
  function path(start: Point, goal: Point) {
    const turns = trees.get(goal) ?? new Map<Point, Turn>()
    if (!turns.size) {
      const open = new Set([goal])
      turns.set(goal, { next: goal, cost: 0 })
      while (open.size) {
        let p = open.values().next().value!
        for (const q of open) if (turns.get(q)!.cost < turns.get(p)!.cost) p = q
        open.delete(p)
        for (const q of edges.get(p)!) {
          const cost = turns.get(p)!.cost + gap(p, q)
          if (cost >= (turns.get(q)?.cost ?? Infinity)) continue
          turns.set(q, { next: p, cost })
          open.add(q)
        }
      }
      trees.set(goal, turns)
    }
    const route = [start]
    while (end(route) !== goal) route.push(turns.get(end(route))!.next)
    return route
  }
  function fromRoad(p: Point) {
    return nearest(p, samples)
  }
  return { path, fromRoad, gates, destinations }
}

function length(route: Point[]) {
  return route.reduce((total, p, i) => total + (i ? gap(route[i - 1], p) : 0), 0)
}
let network: ReturnType<typeof roadNetwork> | undefined
let last: { pin: string; me: Player; path: Point[] } | undefined
export function provinceRoute(pin: string, me: Player, links: Connections, bgc?: Point) {
  const beach = pin === beachPark.name
  const hills = pin === skylineHills.name
  const bridge = crossingAt(me.x, me.z)
  const east = me.x > 390 && me.z > 820 && !bridge
  const city = east || !!bridge || manilaClearance(me.x, me.z) < 15
  const rural =
    !city && me.x < 82 && me.z < 725 && (me.x < -65 || me.z < -538 || ruralRoad(me.x, me.z).gap < 6)
  const countryStop = names.has(pin) || pin === "Pantalan" || hills
  const west = manilaDestinations.has(pin) || pin === "Metro Manila"
  const south = east && me.z > centre.z && links.fromFifth.get(pin)
  const outbound =
    west || bgc || beach || links.routes.has(pin) || ["Camp", "Camp Drive", "South ford"].includes(pin)
  if (!countryStop && !(beach && city) && !(rural && outbound) && !south) return
  if (last?.pin === pin && gap(last.me, me) < 10 && Math.abs((last.me.lift ?? 0) - (me.lift ?? 0)) < 2)
    return last.path
  function save(path: Point[]) {
    if (beach) path.push(beachPark)
    else if (me.z > beachEntry.z && gap(path[0], beachEntry) < 0.01) path.unshift(beachPark)
    path = path.filter((p, i) => !i || gap(p, path[i - 1]) > 0.001)
    last = { pin, me: { x: me.x, z: me.z, lift: me.lift }, path }
    return path
  }
  // The older southbound routes begin downtown. Connect the beach
  // and northern blocks to the same Fifth Avenue intersection first.
  if (south) return save([...bgcApproach(me, centre), ...south.slice(1)])
  if ((beach || hills) && city) {
    const entry = hills ? uphill[0] : beachEntry
    const route = east ? bgcApproach(me, entry) : crossRiverRoute(pin, me, entry)!
    return save(hills ? [...route, ...uphill] : [...route])
  }
  const { path, fromRoad, gates, destinations } = (network ??= roadNetwork(links))
  const target = destinations.get(pin)
  if (!city && target) return save(path(fromRoad(me), target))
  // Compare complete journeys through all four exits. Near the coast the
  // closest gate on the map can be the long way round the caldera.
  const stop = target ?? fromRoad(me)
  const choices = gates.map((gate) => {
    const ruralLeg = path(stop, gate)
    if (target) return [...toManilaGate(me, gate), ...ruralLeg.reverse()]
    const grid = crossRiverRoute(pin, gate, beach ? beachEntry : bgc)!
    return [...ruralLeg, ...grid]
  })
  return save(choices.reduce((a, b) => (length(a) < length(b) ? a : b)))
}
