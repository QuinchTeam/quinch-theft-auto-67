import { strict as assert } from "node:assert"
import { test } from "node:test"
import {
  bridgeStops,
  manilaAddress,
  manilaDestinations,
  manilaDoors,
  manilaSites,
  manilaView,
  pickManila,
} from "../client/src/ui/map/manila-map.js"
import { islandMap, pickIsland } from "../client/src/ui/map/minimap.js"
import { routeFor } from "../client/src/ui/map/route-guide.js"
import { commuters } from "../client/src/world/districts/metro/people.js"
import { roadClear } from "../server/driving.js"
import { WorldState } from "../server/state.js"
import { centre } from "../shared/bgc/roads.js"
import { chassisY } from "../shared/driving.js"
import { manilaTrail } from "../shared/geography.js"
import { linkCenter, linkLevel, riverLinks } from "../shared/metro/crossings.js"
import { canalZ, quayHeight, streetHeight } from "../shared/metro/estero.js"
import { manilaCenter, manilaRoad } from "../shared/metro/roads.js"
import { central, rizal, skyways } from "../shared/metro/skyways.js"
import { upperSquare } from "../shared/metro/transit.js"
import { segments } from "../shared/paths.js"
import { footing } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { canStep, type Point } from "../shared/world.js"

function screen(p: Point, map: typeof islandMap): [number, number] {
  return [0.5 + (p.x - map.x) / (2 * map.radius), 0.5 - (p.z - map.z) / (2 * map.radius)]
}

test("every Manila destination resolves to the right map hit and a usable landing", () => {
  assert.equal(manilaDestinations.size, manilaSites.length + manilaDoors.length)
  for (const [label, p] of manilaDestinations) {
    const [u, v] = screen(p, manilaView)
    // The bridge midpoints lie off the city sheet. Tap their BGC arrows.
    assert.equal(pickManila(Math.min(u, 980 / 1024), v), label)
    const y = footing(p.x, p.z)
    assert.ok(canStep(p.x, p.z, y), label)
    const bridge = riverLinks.find((link) => link.name === label)
    assert.ok(Math.abs(y - (bridge ? linkLevel(bridge, p.x) : streetHeight)) < 0.04, label)
  }
  for (const p of [...bridgeStops, { ...manilaCenter, name: "Metro Manila" }]) {
    assert.equal(pickIsland(...screen(p, islandMap)), p.name)
  }
})

test("the guide distinguishes streets, market decks, stacked expressways and underground water", () => {
  const { x, y, z } = upperSquare
  assert.equal(manilaAddress(x, z, y)?.detail, "Upper walk")
  assert.equal(manilaAddress(x, z, streetHeight)?.detail, "Street level")
  const rx = rizal.points[0].x,
    cz = central.points[0].z
  for (const road of [central, rizal]) {
    const peak = Math.max(...road.points.map((p) => p.y))
    assert.equal(manilaAddress(rx, cz, peak)?.neighborhood, road.name)
  }
  assert.equal(manilaAddress(rx, cz, streetHeight)?.detail, "Rizal Avenue")
  assert.equal(manilaAddress(-1000, canalZ, quayHeight)?.detail, "Sewer")
})

const world = new WorldState()

// Trace the painted centerline with the real car footprint. Crossing an
// overhead road in map space must never teleport the test car onto it.
function drive(pin: string, from: Point & { lift?: number }, height?: number) {
  const route = routeFor(pin, from)
  assert.ok(route?.length, pin)
  let y = height ?? chassisY(route[0].x, route[0].z)
  for (const s of segments([route])) {
    const steps = Math.ceil(Math.sqrt(s.length2) / 2)
    for (let i = 0; i <= steps; i++) {
      const x = s.x + (s.dx * i) / steps,
        z = s.z + (s.dz * i) / steps
      y = chassisY(x, z, y)
      assert.ok(
        roadClear({ x, z, yaw: Math.atan2(s.dx, s.dz) }, world, undefined, y),
        pin + " at " + [x, y, z],
      )
    }
  }
  return route
}

test("island and BGC routes reach Manila without impassable ramps or a mid-bridge U-turn", () => {
  const camp = { x: 0, z: 0 }
  for (const pin of ["Metro Manila", ...bridgeStops.map((b) => b.name), "Estero East sewer stairs"]) {
    drive(pin, camp)
    drive(pin, centre)
  }
  for (const pin of ["BGC", "Camp"]) drive(pin, manilaCenter)
  for (const { z } of riverLinks) {
    const start = { x: linkCenter, z }
    assert.ok(drive("Metro Manila", start).every((p) => p.x <= linkCenter))
    assert.ok(drive("BGC", start).every((p) => p.x >= linkCenter))
  }
  const trail = routeFor("Camp", manilaTrail[Math.floor(manilaTrail.length / 2)])!
  assert.ok(trail.includes(manilaTrail[0]) && trail.includes(manilaTrail.at(-1)!))
})

test("each expressway route continues from the last city street to its exact ramp", () => {
  for (const road of skyways.filter((r) => !r.fork)) {
    const ramp = manilaDestinations.get(road.name)!
    for (const start of [centre, manilaCenter, { x: 0, z: 0 }]) {
      const last = drive(road.name, start).at(-1)!
      assert.ok(last.x === ramp.x && last.z === ramp.z, road.name)
    }
  }
})

test("directions east from Manila cross a bridge before climbing to Baguio or Smokey Mountain", () => {
  for (const pin of ["Baguio", "Smokey Mountain", "Summit tower"]) {
    const route = drive(pin, manilaCenter)
    assert.ok(route[0].x < linkCenter && route.some((p) => p.x === centre.x && p.z === centre.z))
    assert.deepEqual(route.at(-1), routeFor(pin, centre)!.at(-1))
  }
  assert.deepEqual(routeFor("Metro Manila", { x: 547, z: -580 }), routeFor("Metro Manila", { x: 0, z: 0 }))
})

test("directions off every upper road follow a ramp before switching to the grid", () => {
  for (const road of skyways) {
    const { x, y, z } = road.points[Math.floor(road.points.length / 2)]
    for (const pin of ["Camp", "BGC"]) {
      const route = drive(pin, { x, z, lift: y - elevation(x, z) }, y)
      assert.ok(Math.hypot(route[0].x - x, route[0].z - z) < 0.01, road.name)
      assert.ok(
        skyways.some((r) => !r.fork && (route.includes(r.points[0]) || route.includes(r.points.at(-1)!))),
        road.name,
      )
    }
  }
})

test("market, station and street pedestrians stay on their floor and out of traffic", () => {
  const actors = commuters()
  assert.ok(actors.some((p) => p.floor === upperSquare.y))
  assert.ok(actors.some((p) => p.floor === streetHeight))
  for (const person of actors) {
    const level = person.floor
    for (let t = 0; t < 160; t++) {
      const { x, z } = person.position(t)
      assert.ok(Math.hypot(x - person.path.x, z - person.path.z) <= person.path.radius + 0.001)
      assert.ok(Math.abs(footing(x, z, undefined, level) - level) < 0.08, "height at " + [x, level, z])
      assert.ok(canStep(x, z, level), "blocked at " + [x, level, z])
      if (level === streetHeight) assert.ok(manilaRoad(x, z).gap >= 0.25, "road at " + [x, z])
    }
  }
})
