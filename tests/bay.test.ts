import { strict as assert } from "node:assert"
import { test } from "node:test"
import { manilaAddress, manilaDestinations, manilaDoors } from "../client/src/ui/map/manila-map.js"
import { routeFor } from "../client/src/ui/map/route-guide.js"
import { cityTurf } from "../client/src/world/vegetation/grass/lawns.js"
import { roadClear } from "../server/driving.js"
import { WorldState } from "../server/state.js"
import { chassisY } from "../shared/driving.js"
import { inland, SWIM_LIMIT } from "../shared/geography.js"
import { baySites, baySolids } from "../shared/metro/bay.js"
import { manilaLots, manilaTrees } from "../shared/metro/blocks.js"
import { branches } from "../shared/metro/chains.js"
import { streetHeight } from "../shared/metro/estero.js"
import { gardens } from "../shared/metro/gardens.js"
import { residenceName, stairEntry } from "../shared/metro/residences.js"
import {
  avenueX,
  fishRoad,
  inRoadReservation,
  manilaAvenues,
  manilaCenter,
  manilaLanes,
  manilaRoads,
  manilaStreets,
  streetZ,
} from "../shared/metro/roads.js"
import { streetProps } from "../shared/metro/street.js"
import { bayShore, streetCoordinates, surveyPoint } from "../shared/metro/survey.js"
import { segments } from "../shared/paths.js"
import { overlaps, worldPoint } from "../shared/plots.js"
import { footing } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { canStep, type Point } from "../shared/world.js"

test("curved arterial streets retain reversible junctions, building setbacks and off-axis frontages", () => {
  const span = (values: number[]) => Math.max(...values) - Math.min(...values)
  const curved = manilaAvenues
    .filter((r) => span(r.points.map((p) => p.x)) > 40)
    .concat(manilaStreets.filter((r) => span(r.points.map((p) => p.z)) > 40))
  assert.ok(curved.length >= 6)
  for (const x of avenueX)
    for (const z of streetZ) {
      const old = streetCoordinates(surveyPoint(x, z))
      assert.ok(Math.hypot(old.x - x, old.z - z) < 0.001)
    }
  assert.ok(
    manilaLots.filter((b) => Math.min(Math.abs(b.sin), Math.abs(b.cos)) > 0.05).length >
      manilaLots.length / 4,
  )
  for (const b of manilaLots) assert.ok(!inRoadReservation(b), b.name)
})

test("Manila lawns share the surveyed garden boundaries and keep roots out of every street and footpath", () => {
  assert.ok(manilaTrees.length > 160)
  for (const g of gardens) {
    let lawn = 0
    for (let x = g.west; x < g.east; x += 4)
      for (let z = g.south; z < g.north; z += 4) if (cityTurf(x, z) === "lawn") lawn++
    assert.ok(lawn > 4, g.name)
    for (const trail of g.trails) for (const p of trail) assert.notEqual(cityTurf(p.x, p.z), "lawn", g.name)
  }
  for (const l of manilaLanes)
    assert.notEqual(cityTurf(l.x + l.dx * 0.5, l.z + l.dz * 0.5), "lawn", l.route.name)
})

const world = new WorldState()
function sweep(path: Point[], driving = false) {
  let y = streetHeight
  for (const s of segments([path])) {
    const steps = Math.ceil(Math.sqrt(s.length2) * 1.5)
    for (let i = 0; i <= steps; i++) {
      const x = s.x + (s.dx * i) / steps,
        z = s.z + (s.dz * i) / steps
      const next = footing(x, z, undefined, y)
      assert.ok(Math.abs(next - streetHeight) < 0.1 && canStep(x, z, next), "Walking at " + [x, next, z])
      if (driving) {
        const car = { x, z, yaw: Math.atan2(s.dx, s.dz) }
        assert.ok(
          Math.abs(chassisY(x, z, y) - streetHeight) < 0.1 && roadClear(car, world, undefined, y),
          "Driving at " + [x, y, z],
        )
      }
      y = next
    }
  }
}

test("all three cargo quays, the fishing loop and waterfront routes are drivable", () => {
  sweep(
    [
      { x: -1638, z: 1362 },
      { x: -1760, z: 1362 },
    ],
    true,
  )
  for (const r of manilaRoads.filter((r) => r.name === "Muelle Uno" || r.name === "Muelle Dos"))
    sweep([...r.points, { x: -1744, z: r.points.at(-1)!.z }], true)
  sweep(fishRoad.points, true)
  for (const name of ["Pier 06", "Kalakal Fish Port", "Manila Bay", "Luntian Park"]) {
    const route = routeFor(name, manilaCenter)!
    sweep(route, true)
    const p = manilaDestinations.get(name)!
    assert.equal(manilaAddress(p.x, p.z, streetHeight)?.neighborhood, name)
    if (name === "Pier 06") assert.equal(route.at(-1)?.x, p.x)
  }
})

test("guide routes from either side quay follow the bends to Pier 06 before joining Dagat", () => {
  const pier = manilaDestinations.get("Pier 06")!
  for (const arm of ["Muelle Uno", "Muelle Dos"]) {
    const { points } = manilaRoads.find((r) => r.name === arm)!
    const junction = points[0]
    const start = { x: -1727, z: points.at(-1)!.z }
    const city = routeFor("Metro Manila", start)!
    assert.deepEqual(city[0], start)
    assert.ok(city.some((p) => p.x === junction.x && p.z === junction.z))
    sweep(city, true)
    const local = routeFor("Pier 06", start)!
    assert.deepEqual(local[0], start)
    assert.ok(
      local.every((p) => p.x <= junction.x),
      "unnecessary detour to Dagat",
    )
    assert.deepEqual(local.at(-1), { x: pier.x, z: pier.z })
    sweep(local, true)
  }
})

test("the Baywalk follows the tide line and leads across the ferry berth and market without dropped steps", () => {
  const path = Array.from({ length: 349 }, (_, i) => {
    const x = i - 1258
    const shore = bayShore(x)
    assert.ok(Math.abs(inland(x, shore)) < 0.02)
    return { x, z: shore - 3.75 }
  })
  sweep(path)
  sweep([
    { x: -956, z: 1790 },
    { x: -956, z: 1810 },
  ])
  const market = baySites.find((s) => s.kind === "market")!
  sweep([worldPoint(market, -38, -4.6), worldPoint(market, 38, -4.6)])
  assert.ok(elevation(-956, 1810) < 0)
  for (const s of baySites.filter((p) => ["quay", "walk", "landing", "market"].includes(p.kind))) {
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const p = worldPoint(s, (i * s.width) / 2, (j * s.depth) / 2)
        assert.ok(inland(p.x, p.z) > -SWIM_LIMIT, s.kind + " beyond playable shore")
      }
  }
  for (const p of streetProps.filter((p) => p.x < -1638 || p.z > 1740))
    assert.ok(!baySolids.some((b) => b.bottom < p.y + p.height && b.y > p.y && overlaps(p, b, 0.05)), p.kind)
})

test("the guide identifies each chain and sends residents to distinct staircases", () => {
  for (const brand of ["7-Eleven", "Jollibee"]) {
    const choices = branches.filter((b) => b.brand === brand)
    assert.ok(choices.some((b) => manilaDestinations.has(b.name)))
    for (const b of choices) assert.equal(manilaAddress(b.lot.x, b.lot.z, b.lot.y)?.neighborhood, b.name)
  }
  const doors = manilaDoors.filter((d) => d.specialty === "Condo stairs")
  assert.equal(new Set(doors.map((d) => d.name)).size, 2)
  for (const d of doors) {
    const b = manilaLots.find((b) => b.use === "condo" && stairEntry(b).x === d.x && stairEntry(b).z === d.z)!
    assert.equal(residenceName(b), d.name)
    assert.equal(manilaAddress(b.x, b.z, b.y + b.height)?.detail, "Roof terrace")
  }
})
