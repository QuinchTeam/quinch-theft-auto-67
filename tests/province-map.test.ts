import { strict as assert } from "node:assert"
import { test } from "node:test"
import { islandDestinations, islandMap, pickIsland } from "../client/src/ui/map/minimap.js"
import { beachPark, provinceAddress, provinceStops, skylineHills } from "../client/src/ui/map/province-map.js"
import { routeFor } from "../client/src/ui/map/route-guide.js"
import { mountainStops } from "../client/src/ui/map/smokey-map.js"
import { roadClear } from "../server/driving.js"
import { WorldState } from "../server/state.js"
import { eastRidge, magsaysay } from "../shared/baguio/roads.js"
import { centre, parkway } from "../shared/bgc/roads.js"
import { chassisY } from "../shared/driving.js"
import { BEACON, MILL, POND, TOWER, pansolTrail, tinagoTrail, villageEntry } from "../shared/geography.js"
import { manilaCenter } from "../shared/metro/roads.js"
import { segments } from "../shared/paths.js"
import { viewpoints } from "../shared/province/laybys.js"
import { mayon } from "../shared/province/relief.js"
import { highways, ruralRoad } from "../shared/province/roads.js"
import { crater, hotSpring } from "../shared/province/water.js"
import { summit, summitGate } from "../shared/smokey/route.js"
import { footing } from "../shared/surfaces.js"
import { canStep, type Point } from "../shared/world.js"

const camp = { x: 0, z: 0 }
const baguio = { x: 1220, z: -52 }
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
function pick(p: Point) {
  return pickIsland(
    0.5 + (p.x - islandMap.x) / (2 * islandMap.radius),
    0.5 - (p.z - islandMap.z) / (2 * islandMap.radius),
  )
}

test("island landmarks select the right turnout or trail instead of pinning a lake or crater", () => {
  const landmarks: Record<string, Point> = {
    Mayon: mayon,
    Taal: crater,
    "Tinago Falls": { x: -665, z: 300 },
    Pansol: hotSpring,
    Watchtower: TOWER,
    Lighthouse: BEACON,
    "Lily Pond": POND,
    Windmill: MILL,
    "BGC Beach Park": beachPark,
    "Skyline Hills": skylineHills,
  }
  for (const [name, point] of Object.entries(landmarks)) assert.equal(pick(point), name)
  for (const stop of [...provinceStops, beachPark, skylineHills]) {
    assert.equal(pick(stop), stop.name)
    assert.ok(islandDestinations.some((p) => p.name === stop.name))
    assert.ok(canStep(stop.x, stop.z, footing(stop.x, stop.z)), stop.name)
    for (const origin of [camp, manilaCenter, villageEntry, baguio, centre]) {
      const route = routeFor(stop.name, origin)!
      assert.ok(distance(route.at(-1)!, stop) < 0.01, stop.name)
      assert.equal(routeFor(stop.name, origin), route, "route identity while the map is stationary")
    }
  }
  for (const [name, path] of [
    ["Tinago Falls", tinagoTrail],
    ["Pansol", pansolTrail],
  ] as const) {
    const approach = routeFor(name, camp)!.slice(-path.length)
    assert.equal(approach.length, path.length)
    for (const [i, p] of path.entries())
      assert.ok(distance(approach[i], p) < 0.001, name + " trail point " + i)
  }
})

test("rural routes follow the road survey through all four Manila exits in both directions", () => {
  const gates = highways.flatMap((h) => [h.points[0], h.points.at(-1)!]).filter((p) => p.z > 560)
  assert.equal(gates.length, 4)
  const exits = new Set()
  for (const stop of provinceStops) {
    for (const town of [manilaCenter, { x: -1391, z: 926 }, { x: -60, z: 860 }]) {
      const from = routeFor(stop.name, town)!
      const to = routeFor("Metro Manila", stop)!
      const gate = gates.find((p) => from.some((q) => distance(p, q) < 0.01))
      assert.ok(gate)
      exits.add(gate.x)
      assert.ok(gates.some((p) => to.some((q) => distance(p, q) < 0.01)))
    }
  }
  assert.equal(exits.size, 4)
  for (const goal of ["Mayon", "Taal", "Parola Lookout", "Habagat Cove"]) {
    const route = routeFor(goal, villageEntry)!
    assert.ok(route.length > 90)
    for (const p of route) assert.ok(ruralRoad(p.x, p.z).gap < 3, goal + " leaves road at " + [p.x, p.z])
  }
})

test("western routes stay visible on Skyline Parkway, Ridge Road and Smokey Mountain", () => {
  const mayonStop = provinceStops.find((p) => p.name === "Mayon")!
  for (const [i, p] of parkway.points.entries()) {
    if (p.z > 820 || i % 8) continue
    const route = routeFor(mayonStop.name, p)!
    assert.ok(distance(route[0], p) < 10, "missing Parkway approach at " + [p.x, p.z])
    assert.ok(route.some((q) => distance(q, eastRidge.points.at(-1)!) < 0.01))
    assert.ok(distance(route.at(-1)!, mayonStop) < 0.01)
  }
  const avenue = magsaysay.points[3]
  assert.ok(distance(routeFor("Taal", avenue)![0], avenue) < 0.01)
  const ridge = routeFor("Ridge Road", mayonStop)!
  assert.ok(distance(ridge[0], mayonStop) < 0.01)
  assert.ok(distance(ridge.at(-1)!, eastRidge.points.at(-1)!) < 0.01)
  for (const stop of mountainStops) {
    const ascent = routeFor(stop.name, mayonStop)!
    const descent = routeFor(mayonStop.name, stop)!
    assert.ok(distance(ascent[0], mayonStop) < 0.01 && distance(ascent.at(-1)!, stop) < 14, stop.name)
    assert.ok(distance(descent[0], stop) < 14 && distance(descent.at(-1)!, mayonStop) < 0.01, stop.name)
    assert.ok(
      ascent.some((p) => distance(p, summitGate) < 0.01),
      stop.name,
    )
  }
  const down = routeFor("Lighthouse", summit)!
  assert.ok(down.some((p) => distance(p, summitGate) < 0.01))
})

test("Skyline Hills uses the correct side of the switchbacks from either city", () => {
  const path = parkway.points
  const bend = path.findIndex((p) => distance(p, skylineHills) < 0.01)
  assert.ok(bend > 0 && bend < path.length - 1)
  for (const origin of [camp, baguio, centre, manilaCenter, beachPark]) {
    const route = routeFor(skylineHills.name, origin)!
    const approach =
      origin === camp || origin === baguio ? path.slice(0, bend + 1) : path.slice(bend).reverse()
    // Ridge Road and the parkway share the junction's map coordinates.
    const mapped = route.slice(-approach.length)
    assert.equal(mapped.length, approach.length)
    for (const [i, p] of approach.entries()) assert.ok(distance(mapped[i], p) < 0.001, "wrong turn at " + i)
  }
})

test("leaving Beach Park joins Fifth Avenue before the cross-island roads", () => {
  for (const name of [
    "Mayon",
    "Lighthouse",
    "Ridge Road",
    "Smokey Mountain",
    "Camp",
    "Baguio",
    "BGC",
    "Skyline Hills",
  ]) {
    const route = routeFor(name, beachPark)!
    assert.equal(route[0], beachPark, name)
    assert.ok(route[1].x === centre.x && route[1].z < beachPark.z, name)
    assert.equal(routeFor(name, beachPark), route)
  }
})

test("a GT fits the highlighted highway links and stops short of the turnout ramps", () => {
  const world = new WorldState()
  const targets = [
    "Mayon",
    "Taal",
    "Lighthouse",
    "Windmill",
    "Habagat Cove",
    "Tinago Falls",
    "Pansol",
    "BGC Beach Park",
    "Skyline Hills",
  ]
  const seen = new Set<string>()
  for (const start of [camp, villageEntry, manilaCenter, centre, baguio, parkway.points[60]])
    for (const name of start === villageEntry ? [...targets, "Smokey Mountain", "Ridge Road"] : targets) {
      const route = routeFor(name, start)!
      let y = chassisY(route[0].x, route[0].z)
      for (const s of segments([route])) {
        const key = [s.x, s.z, s.dx, s.dz].join(",")
        const count = Math.max(1, Math.ceil(Math.sqrt(s.length2) / 2))
        const yaw = Math.atan2(s.dx, s.dz)
        if (seen.has(key)) {
          y = chassisY(s.x + s.dx, s.z + s.dz, y)
          continue
        }
        seen.add(key)
        for (let i = 0; i <= count; i++) {
          const x = s.x + (i * s.dx) / count,
            z = s.z + (i * s.dz) / count
          y = chassisY(x, z, y)
          if (!roadClear({ x, z, yaw }, world, undefined, y)) assert.fail(name + " blocked at " + [x, y, z])
        }
      }
    }
})

test("the HUD names roads, view decks and local landmarks", () => {
  for (const view of viewpoints) {
    const label = provinceAddress(view.x, view.z)!
    assert.equal(label.neighborhood, view.name)
    assert.equal(label.detail, view.road.name)
  }
  for (const stop of provinceStops) assert.ok(provinceAddress(stop.x, stop.z), stop.name)
  assert.equal(provinceAddress(-1152, 517)?.neighborhood, "Maharlika Highway")
  assert.equal(provinceAddress(-539, 230)?.neighborhood, "Tinago Bridge")
  assert.equal(provinceAddress(-954, -739)?.neighborhood, "Pansol Bridge")
  assert.equal(provinceAddress(beachPark.x, beachPark.z)?.city, "BGC")
  assert.equal(provinceAddress(0, 0), undefined)
})
