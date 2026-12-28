import { lanes, scenicRoutes, type Lane, type Route } from "./baguio/roads.js"
import { properties } from "./baguio/grade.js"
import { venues } from "./bgc/blocks.js"
import { campDrive, metroLanes, skyline } from "./bgc/roads.js"
import { worldPoint } from "./plots.js"
import { pavementHeight, surveyWalks, type Heights, type WalkSite } from "./sidewalks.js"
import { hasSidewalk, roads, type Road } from "./streets.js"
import { elevation } from "./terrain.js"

// A Pantalan survey can reserve just one side of a street. Its positive
// offset points right while a sidewalk's positive direction faces left.
const village = new Map<Route, Road>()
export const villageLanes = roads.map((s): Lane & Road => {
  const route: Route = {
    name: s.name,
    width: s.width,
    walk: s.sidewalk && !s.pedestrian ? 1.36 : 0,
    style: s.type === "avenue" ? "avenue" : "lane",
    points: [{ x: s.x, z: s.z }, { x: s.x + s.dx, z: s.z + s.dz }],
  }
  village.set(route, s)
  return { ...s, route, length: Math.sqrt(s.length2), start: 0, index: 0 }
})

const doors = [
  ...properties.filter((p) => p.open).map((p) => ({ ...worldPoint(p, 0, -p.depth / 2 - 1.8), radius: 1.6 })),
  ...venues.map((b) => ({ ...b.entrance, radius: 2.1 })),
  ...skyline.sites.map((p) => ({ ...worldPoint(p, p.garage, -p.drive), radius: 5.1 })),
]
const unpaved = new Set<Route>([campDrive, ...scenicRoutes])
const walks = surveyWalks([...lanes, ...metroLanes, ...villageLanes], doors, 3.2, (l, direction) => {
  const road = village.get(l.route)
  return road ? hasSidewalk(road, -direction) : !unpaved.has(l.route)
})
export const curbSites = walks.sites

// Narrow the walk where a building foundation cuts steeply into a hill.
// A stretched slab would otherwise bridge the cut or climb its retaining
// wall. Do this only as a player, wheel or streamed mesh reaches the site.
type Profile = Pick<WalkSite, "a" | "b"> & { levels: Heights }
const grades = new WeakMap<WalkSite, Profile>()
export function curbProfile(p: WalkSite): Profile {
  const cached = grades.get(p)
  if (cached) return cached
  function side(end: number) {
    const corner = end < 0 ? p.a : p.b
    function level(v: number) {
      const u = end * p.length / 2 + corner.skew * v
      const x = p.x + p.cos * u - p.sin * v
      const z = p.z + p.sin * u + p.cos * v
      return elevation(x, z) + corner.height
    }
    const front = level(0)
    let width = corner.width
    let back = level(width)
    while (width > 0.22 && Math.abs(back - front) > width * 0.18 + 0.025) {
      width = Math.max(0.22, 0.7 * width)
      back = level(width)
    }
    if (width <= 0.22) back = Math.max(front - 0.066, Math.min(front + 0.066, back))
    return { corner: width === corner.width ? corner : { ...corner, width }, front, back }
  }
  const a = side(-1), b = side(1)
  const profile: Profile = { a: a.corner, b: b.corner, levels: [a.front, b.front, b.back, a.back] }
  grades.set(p, profile)
  return profile
}

export function curbSupport(x: number, z: number, feet = Infinity) {
  const h = pavementHeight(x, z, walks.near(x, z), curbProfile)
  return h <= feet + 0.39 ? h : -Infinity
}
