import assert from "node:assert/strict"
import { test } from "node:test"
import { WorldState, Player } from "../server/state.js"
import { Simulation } from "../server/simulation.js"
import { feet, move } from "../server/movement.js"
import { elevation, inland } from "../shared/terrain.js"
import { canStand, canStep, canResume, type Point } from "../shared/world.js"
import { liftAt } from "../shared/surfaces.js"
import { overlaps, worldPoint } from "../shared/plots.js"
import {
  buildingsBGC,
  meridian,
  portal,
  rooftopPortal,
  skyDeck,
  telescope,
  lift,
  venues,
} from "../shared/bgc/blocks.js"
import { atDistance, cityY, descentLanes, highStreet, parkwayLength, fifth } from "../shared/bgc/roads.js"
import { attractions, liftSide, nearbyAttraction, plans } from "../shared/bgc/interiors.js"
import { streetItems } from "../shared/bgc/streetscape.js"
import { metroBlocks } from "../client/src/world/districts/bgc/district.js"
import { cameraReach } from "../client/src/camera/collision.js"
import { flightPlans } from "../client/src/world/districts/bgc/parade.js"
import { Geometry } from "../client/src/rendering/geometry.js"
import { metroView, metroSites, metroDoors, pickMetro, metroAddress } from "../client/src/ui/map/bgc-map.js"
import { islandMap, pickIsland } from "../client/src/ui/map/minimap.js"
import { mountainStops } from "../client/src/ui/map/smokey-map.js"
import { promenaders } from "../client/src/world/districts/bgc/people.js"
import { fullPage, stampFor } from "../shared/bgc/interiors.js"
import { skyStage, paradeDuration } from "../shared/bgc/blocks.js"

function room() {
  const world = new WorldState()
  const sim = new Simulation(world.players, () => {}, undefined, world)
  function add(id: string, q: Point, y = cityY) {
    const p = new Player({
      name: id,
      x: q.x,
      z: q.z,
      yaw: 0,
      pitch: 0,
      jump: 0,
      stance: "stand",
      climbing: false,
      lift: y - elevation(q.x, q.z),
      weapon: 0,
      aiming: false,
      sprint: false,
    })
    world.players.set(id, p)
    return p
  }
  function tick(n: number) {
    for (let i = 0; i < n; i++) sim.step(50)
  }
  return { world, add, tick, sim, use: (id: string) => sim.input(id, { action: "use" }) }
}

test("Skyline Parkway descends from Ridge Road to a dry, level coastal grid", () => {
  const start = atDistance(descentLanes, 0)
  let previous = elevation(start.x, start.z)
  assert.ok(previous > 100)
  assert.ok(parkwayLength > 1200)
  for (let s = 1; s <= parkwayLength; s++) {
    const p = atDistance(descentLanes, s)
    const y = elevation(p.x, p.z)
    assert.ok(y <= previous + 0.08 && previous - y < 0.28, "grade changed at " + s)
    previous = y
  }
  assert.equal(previous, cityY)
  for (let x = 440; x <= 1660; x += 10)
    for (let z = 870; z <= 1770; z += 10) {
      assert.ok(inland(x, z) > 12)
      assert.equal(elevation(x, z), cityY)
    }
  for (const p of buildingsBGC) {
    assert.ok(Math.abs(p.z - islandMap.z) < islandMap.radius)
    assert.ok(Math.abs(p.x - islandMap.x) < islandMap.radius)
  }
})

test("Distinct lots, street furniture and walk-in routes keep High Street open", () => {
  assert.equal(new Set(buildingsBGC.map((b) => b.name)).size, buildingsBGC.length)
  assert.ok(buildingsBGC.length >= 75 && venues.length === 9)
  assert.equal(Math.max(...buildingsBGC.map((b) => b.height)), meridian.height)
  assert.ok(new Set(buildingsBGC.map((b) => b.form)).size >= 12)
  for (const [i, a] of buildingsBGC.entries()) {
    for (const b of buildingsBGC.slice(i + 1)) assert.ok(!overlaps(a, b, 2), a.name + " / " + b.name)
    for (const f of streetItems) assert.ok(!overlaps(a, f, 0.11), a.name + " / " + f.kind)
    if (!a.open) assert.equal(canStep(a.x, a.z, cityY), false, a.name)
  }
  for (const [i, a] of streetItems.entries())
    for (let j = 0; j < i; j++) {
      const b = streetItems[j]
      if (Math.abs(a.x - b.x) > 13 || Math.abs(a.z - b.z) > 13) continue
      assert.ok(!overlaps(a, b, 0.16), a.kind + " / " + b.kind + " at " + a.x + "," + a.z)
    }
  for (let x = 701; x <= 1659; x += 0.5) assert.ok(canStep(x, highStreet, cityY), "promenade at " + x)
  for (const b of venues) {
    assert.ok(canStand(b.entrance), b.name)
    assert.ok(canStep(b.entrance.x, b.entrance.z, cityY))
    const door = worldPoint(b, 0, -b.depth / 2)
    const window = worldPoint(b, 7, -b.depth / 2)
    assert.equal(canStep(door.x, door.z, cityY), true)
    assert.equal(canStep(window.x, window.z, cityY), false)
    const exhibit = plans.get(b)!.find((p) => p.kind === "exhibit")
    if (!exhibit) continue
    const player = { ...b.entrance }
    for (let i = 0; i < 58; i++) move(player, { x: -b.sin, z: b.cos }, 50)
    assert.equal(nearbyAttraction(player.x, player.z, cityY)?.key, b.open, b.name)
    const q = worldPoint(b, exhibit.x, exhibit.z)
    assert.equal(canStep(q.x, q.z, cityY), false)
  }
})

test("Every installation has a reachable control and synchronized exhibits cycle once per press", () => {
  const { world, add, tick, use } = room()
  const p = add("local", portal)
  for (const target of attractions) {
    const { x, y, z, key } = target
    let found = false
    for (const [dx, dz] of [
      [-2, 0],
      [0, -2],
      [0, -4],
      [-4, 0],
      [4, 0],
      [0, 4],
    ]) {
      if (!canStep(x + dx, z + dz, y) || nearbyAttraction(x + dx, z + dz, y)?.key !== key) continue
      found = true
      p.x = x + dx
      p.z = z + dz
      p.lift = y - cityY
      use("local")
      use("local")
      const personal = key === "lens" || key === "window" || key === "parade"
      if (target.building) assert.ok(p.stamps & stampFor(key))
      assert.equal(world.installations.get(key), personal ? undefined : 1, key)
      tick(9)
      if (!personal) {
        use("local")
        tick(9)
        assert.equal(world.installations.get(key), 2)
        use("local")
        tick(9)
        assert.equal(world.installations.get(key), 0)
      }
      break
    }
    assert.ok(found, key)
  }
  assert.equal(p.stamps, fullPage)
  p.x = fifth
  p.z = highStreet
  p.lift = 0
  assert.equal(nearbyAttraction(p.x, p.z, cityY), undefined)
})

test("The camera retracts before passing through any of the animated indoor displays", () => {
  for (const item of attractions) {
    if (!item.building) continue
    const p = worldPoint(
      item.building,
      0,
      plans.get(item.building)!.find((f) => f.kind === "exhibit")!.z - 5.75,
    )
    const t = cameraReach(p.x, cityY + 1.45, p.z, item.x - p.x, 1.79, item.z - p.z)
    assert.ok(t > 0 && t < 0.65, item.label)
  }
})

test("Sky Parade can only start on the roof and cannot be interrupted by a second visitor", () => {
  const acts = flightPlans()
  assert.equal(acts.length, 6)
  for (const plan of acts) {
    assert.equal(plan.length, 288)
    assert.ok(plan.every((p) => Number.isFinite(p.x + p.y + p.z)))
  }
  const { world, add, use, tick } = room()
  const point = { x: skyStage.x, z: skyStage.z - 3 }
  const a = add("host", point)
  const b = add("guest", point, skyDeck.y)
  use("host")
  tick(10)
  assert.equal(world.paradeTime, 0)
  a.lift = lift.rise
  use("host")
  tick(100)
  assert.ok(world.paradeTime >= 5)
  use("guest")
  tick(5)
  assert.ok(world.paradeTime > 5)
  tick(paradeDuration * 20)
  assert.equal(world.paradeTime, 0)
  assert.equal(b.stamps, 0)
})
test("Foot traffic stays on open paths, with a shopkeeper in each venue", () => {
  const people = promenaders()
  assert.equal(people.filter((p) => p.venue).length, venues.length)
  for (const p of people) {
    for (let t = 0; t < 140; t += 1.65) {
      const q = p.position(t)
      assert.ok(canStep(q.x, q.z, cityY), "blocked pedestrian at " + JSON.stringify(q))
      if (!p.speed) break
    }
  }
})

test("A shared elevator takes riders to a walkable rooftop and back, with no mid-shaft exits", () => {
  const { world, sim, add, use, tick } = room()
  const door = { x: lift.x, z: lift.landZ }
  const a = add("a", meridian.entrance)
  for (let i = 0; i < 57; i++) move(a, { x: 0, z: 1 }, 50)
  for (let i = 0; i < 68; i++) move(a, { x: 1, z: 0 }, 50)
  assert.equal(liftSide(a.x, a.z, feet(a)), "lobby")
  const b = add("b", door)
  use("a")
  tick(4)
  use("b")
  assert.ok(a.ridingLift && b.ridingLift && a.x !== b.x)
  tick(185)
  assert.ok(world.liftMoving && world.liftDoors === 0)
  assert.ok(a.lift > 90 && a.lift < 200 && b.lift === a.lift)
  sim.input("b", { action: "jump" })
  sim.input("a", { action: "move", x: 1, z: 1 })
  use("a")
  tick(18)
  assert.equal(a.x, lift.x)
  assert.equal(b.jump, 0)
  assert.ok(a.ridingLift)
  tick(205)
  assert.equal(a.ridingLift, false)
  assert.equal(feet(a), skyDeck.y)
  assert.ok(canStep(a.x, a.z, feet(a)) && canResume(a))
  assert.equal(liftAt(a.x, a.z, feet(a)), lift.rise)
  assert.equal(liftSide(a.x, a.z, feet(a)), "roof")
  assert.equal(liftSide(b.x, b.z, feet(b)), "roof")
  assert.equal(canStep(meridian.x + 29.7, meridian.z, skyDeck.y), false)
  for (const feature of [telescope, rooftopPortal]) {
    assert.equal(canStep(feature.x, feature.z, skyDeck.y), false)
    assert.ok(canStep(feature.x, feature.z + 2, skyDeck.y))
  }
  use("a")
  tick(424)
  assert.equal(feet(a), lift.base)
  assert.equal(liftSide(a.x, a.z, feet(a)), "lobby")
  assert.equal(feet(b), skyDeck.y)
})

test("Calling a remote elevator waits for the car and cancels when the player walks off", () => {
  const { add, use, tick } = room()
  const a = add("a", { x: lift.x, z: lift.landZ }, skyDeck.y)
  const b = add("b", { x: lift.x + 1.2, z: lift.landZ }, skyDeck.y)
  use("a")
  use("b")
  tick(14)
  assert.ok(a.liftCall && !a.ridingLift)
  b.z += 9
  tick(385)
  assert.ok(a.ridingLift && !a.liftCall)
  assert.ok(!b.ridingLift && !b.liftCall)
  tick(444)
  assert.equal(feet(a), cityY)
  assert.equal(feet(b), skyDeck.y)
})

test("District pins point to the right doors, street corners and mountain access road", () => {
  for (const p of [...metroSites, ...metroDoors]) {
    const u = 0.5 + (p.x - metroView.x) / (2 * metroView.radius)
    const v = 0.5 - (p.z - metroView.z) / (2 * metroView.radius)
    assert.equal(pickMetro(u, v), p.name)
    assert.ok(canStep(p.x, p.z, cityY), p.name)
  }
  for (const p of mountainStops) assert.ok(canStand(p), p.name)
  const u = 0.5 + (fifth - islandMap.x) / (2 * islandMap.radius)
  const v = 0.5 - (highStreet - islandMap.z) / (2 * islandMap.radius)
  assert.equal(pickIsland(u, v), "BGC")
  assert.equal(metroAddress(fifth, highStreet, 0)?.detail, "28th Street · 5th Avenue")
})

test("Every Bonifacio block, sign, interior and road tile builds finite indexed geometry", () => {
  const g = new Geometry()
  for (const b of metroBlocks) {
    for (const d of b.dense ? ([1, 2] as const) : ([0, 1, 2] as const)) {
      b.build(g, d)
      const n = g.positions.length / 3
      assert.ok(g.positions.every(Number.isFinite) && g.normals.every(Number.isFinite), b.name)
      assert.ok(g.colors.length === n * 4 && g.indices.every((i) => i >= 0 && i < n), b.name)
      g.positions.length = g.normals.length = g.indices.length = g.colors.length = 0
    }
  }
})
