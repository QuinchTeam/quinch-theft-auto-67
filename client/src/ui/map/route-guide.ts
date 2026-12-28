import {
  eastRidge,
  highway,
  magsaysay,
  rotunda,
  session,
  westRidge,
} from "../../../../shared/baguio/roads.js"
import { campDrive, centre, fifth, parkway, streets } from "../../../../shared/bgc/roads.js"
import { gateTrail, northTrail, tipAccess } from "../../../../shared/geography.js"
import { haulRoad } from "../../../../shared/smokey/route.js"
import type { Point } from "../../../../shared/world.js"
import { metroDestinations } from "./bgc-map.js"
import { mountainStops } from "./smokey-map.js"
import { crossRiverRoute } from "./metro-routes.js"
import { beachPark, provinceRoute } from "./province-map.js"
import { globe } from "../../../../shared/moa/site.js"
import { mallDestinations, mallEntry } from "./mall-directory.js"

// Two signed itineraries from Camp. Keep the route on the road even when a
// pin is inside a building or on the pedestrian part of High Street.
const around = (rotunda.points.length - 1) / 4
const victory = [...rotunda.points.slice(3 * around), ...rotunda.points.slice(1, around + 1)]
const kennon = [...campDrive.points, ...highway.points, ...victory]
const ridge = [...session.points.toReversed(), ...eastRidge.points]
const skyline = [...ridge, ...parkway.points]
const north = [...kennon, ...skyline]
const foothills = [...northTrail, ...gateTrail.slice(1)]
const sessionStop = { x: session.points[0].x, z: -52 }
const routes = new Map<string, Point[]>([
  ["Camp Drive", campDrive.points],
  ["South ford", campDrive.points],
  ["Baguio", [...kennon, sessionStop]],
  ["Ridge Road", [...kennon, ...ridge]],
])
const cityTurns = new Map<string, Point[]>([
  ["BGC", [centre]],
  ["Skyline Parkway", []],
  [beachPark.name, [{ x: fifth, z: streets.at(-1)! }, beachPark]],
])
for (const [name, p] of metroDestinations) {
  if (cityTurns.has(name)) continue
  const onFifth = Math.abs(p.x - fifth) < 45 || Math.abs(p.z - centre.z) < 30
  const z = onFifth
    ? p.z
    : streets
        .filter((z) => z !== centre.z)
        .reduce((best, z) => (Math.abs(z - p.z) < Math.abs(best - p.z) ? z : best))
  const turns: Point[] = [{ x: fifth, z }]
  if (!onFifth) turns.push({ x: p.x, z })
  cityTurns.set(name, turns)
}
// The west turn on Magsaysay leads to the same gate as the north ford.
// Precompute the three approaches so switching a map pin needs no path search.
const service = [
  ...magsaysay.points.slice(1, 5),
  westRidge.points[1],
  ...tipAccess.toReversed().slice(1),
  ...gateTrail.slice(1),
]
const fromFifth = [...eastRidge.points, ...parkway.points.slice(1), centre].reverse()
const fromSession = [sessionStop, session.points[0]]
const byParkway = new Map<string, Point[]>(),
  byMarket = new Map<string, Point[]>()
for (const stop of mountainStops) {
  let end = 0
  const distance = (p: Point) => (stop.x - p.x) ** 2 + (stop.z - p.z) ** 2
  for (const [i, p] of haulRoad.entries()) {
    if (distance(p) < distance(haulRoad[end])) end = i
  }
  const ascent = haulRoad.slice(1, end + 1)
  routes.set(stop.name, [...foothills, ...ascent])
  byParkway.set(stop.name, [...fromFifth, ...service.slice(1), ...ascent])
  byMarket.set(stop.name, [...fromSession, ...service, ...ascent])
}
const fromLookout = new Map<string, Point[]>()
const backToRidge = byParkway.get("Summit tower")!.toReversed().slice(0, -1)
for (const [name, turns] of cityTurns) {
  routes.set(name, [...north, ...turns])
  fromLookout.set(name, [...backToRidge, ...turns])
}
fromLookout.set("Baguio", byMarket.get("Summit tower")!.toReversed())
const downhill = [...fromFifth, ...fromSession.toReversed()]
// All approaches are stored in the direction of Fifth Avenue. Reverse
// the complete route once when leaving Manila by the east bank.
const toFifth = new Map<string, Point[]>([["Baguio", downhill.toReversed()]])
for (const [pin, path] of byParkway) toFifth.set(pin, path.toReversed())
const toCamp = routes.get("BGC")!.toReversed()
const fromPeak = routes.get("Summit tower")!.toReversed()
// Keep the same gate, switchbacks and yard stops for the western approach.
// Session Street is the common end of Kennon Road and the Ridge Road leg.
const provinceLinks = {
  service,
  fromFifth: new Map<string, Point[]>([
    ...byParkway,
    ["BGC", [centre]],
    ["Baguio", downhill],
    ["Camp", toCamp],
    ["Camp Drive", toCamp],
    ["South ford", toCamp.slice(0, -campDrive.points.length)],
    ["Ridge Road", [centre, ...parkway.points.toReversed()]],
  ]),
  routes: new Map<string, Point[]>([
    ["Baguio", routes.get("Baguio")!],
    ["Ridge Road", [...fromSession, ...eastRidge.points]],
    ...mountainStops.map(({ name }) => [name, routes.get(name)!] as const),
  ]),
}
const bayRoutes = new WeakMap<Point[], Point[]>()
const rotundaLane = Array.from({length: 17}, (_, i) => ({
  x: globe.x - globe.radius * Math.cos(Math.PI * i / 16),
  z: globe.z - globe.radius * Math.sin(Math.PI * i / 16),
}))

export function routeFor(pin: string, me: Point): Point[] | undefined {
  if (!pin) return
  if (mallDestinations.has(pin)) {
    const approach = routeFor("BGC", me)
    if (!approach) return
    if (!bayRoutes.has(approach)) bayRoutes.set(approach, [...approach, centre, ...rotundaLane, mallEntry])
    return bayRoutes.get(approach)
  }
  const cityPin = pin === "BGC" ? centre : metroDestinations.get(pin)
  const provincial = provinceRoute(pin, me, provinceLinks, cityPin)
  if (provincial) return provincial
  const viaParkway =
    toFifth.get(pin) ??
    (me.z < 800 && me.x > 890 ? skyline : me.z > 340 && me.z < 700 && me.x > 480 ? backToRidge : undefined)
  const crossing = crossRiverRoute(pin, me, cityPin, viaParkway)
  if (crossing) return crossing
  if (pin === "Camp") return me.z > 70 && me.z < 810 && me.x < 760 ? fromPeak : toCamp
  if (me.x > 595 || me.z > 810) {
    const approach = me.z > 410 || (me.z > 342 && me.x >= 1220) ? byParkway : byMarket
    if (approach.has(pin)) return approach.get(pin)
  }
  if (me.z > 340 && me.z < 810 && me.x < 1216 && fromLookout.has(pin)) return fromLookout.get(pin)
  if (pin === "Baguio" && me.z > 400) return downhill
  return routes.get(pin)
}

export function paintRoute(
  ctx: CanvasRenderingContext2D,
  route: Point[],
  px: (x: number) => number,
  py: (z: number) => number,
  full: boolean,
) {
  ctx.save()
  ctx.lineCap = ctx.lineJoin = "round"
  ctx.beginPath()
  ctx.moveTo(px(route[0].x), py(route[0].z))
  for (let i = 1; i < route.length; i++) ctx.lineTo(px(route[i].x), py(route[i].z))
  ctx.lineWidth = full ? 10 : 8
  ctx.strokeStyle = "#063936db"
  ctx.stroke()
  ctx.lineWidth = full ? 6 : 4.6
  ctx.strokeStyle = "#49edcb"
  ctx.stroke()
  ctx.lineWidth = full ? 2.5 : 2
  ctx.strokeStyle = "#f7fff1"
  ctx.setLineDash(full ? [5, 15] : [7, 21])
  ctx.stroke()
  ctx.restore()
}
