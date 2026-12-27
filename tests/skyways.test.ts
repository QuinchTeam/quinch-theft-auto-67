import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { Geometry } from "../client/src/rendering/geometry.js"
import { createCars } from "../client/src/vehicles/cars.js"
import { finish, manilaMaterial } from "../client/src/world/districts/metro/material.js"
import { junction, junctions } from "../client/src/world/districts/metro/signals.js"
import { Fleet, roadClear } from "../server/driving.js"
import { feet } from "../server/movement.js"
import { Simulation } from "../server/simulation.js"
import { Car, Player, WorldState } from "../server/state.js"
import { boardingCar, chassisY, topSpeed } from "../shared/driving.js"
import { manilaLots } from "../shared/metro/blocks.js"
import { streetHeight } from "../shared/metro/estero.js"
import { inRightOfWay, manilaRoad, manilaRoads, straightJunction } from "../shared/metro/roads.js"
import { crossingAt } from "../shared/metro/crossings.js"
import { curbHeight, sidewalkHeight, walkSites } from "../shared/metro/sidewalks.js"
import { streetProps } from "../shared/metro/street.js"
import { skyways, type RoutePoint } from "../shared/metro/skyways.js"
import { barriers, flyoverHeight, footbridges, gantries, manilaDeck, spans } from "../shared/metro/transit.js"
import { lotDistance, overlaps, worldPoint } from "../shared/plots.js"
import { footing, liftAt } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { canStep } from "../shared/world.js"

function walker({ x, y, z }: RoutePoint) {
  return new Player({
    name: "Traveler",
    x,
    z,
    jump: 0,
    lift: y - elevation(x, z),
    stance: "stand",
    sprint: false,
    climbing: false,
    weapon: 0,
    aiming: false,
    yaw: 0,
    pitch: 0,
  })
}
function gt(p: RoutePoint, yaw: number) {
  return new Car({ ...p, yaw, speed: 0, steer: 0, driver: "", paint: 0, braking: false, exiting: false })
}

test("pedestrians can sprint both ways across each expressway and interchange without dropping through seams", () => {
  for (const road of skyways)
    for (const reverse of [false, true]) {
      const points = reverse ? road.points.slice().reverse() : road.points
      const p = walker(points[0])
      const sim = new Simulation(new Map([["walker", p]]), () => {})
      let target = 1
      let top = feet(p)
      const end = points.at(-1)!
      for (let i = 0; i < 2500; i++) {
        if (Math.hypot(p.x - end.x, p.z - end.z) < 0.69) break
        while (target < points.length - 1 && Math.hypot(points[target].x - p.x, points[target].z - p.z) < 1)
          target++
        const dx = points[target].x - p.x,
          dz = points[target].z - p.z
        const distance = Math.hypot(dx, dz)
        sim.input("walker", { action: "move", x: dx / distance, z: dz / distance, sprint: true })
        sim.step(i % 2 ? 100 : 63)
        top = Math.max(top, feet(p))
        assert.equal(p.jump, 0, road.name + " put a pedestrian into free fall")
        if (i % 31 === 0) {
          const restored = liftAt(p.x, p.z, feet(p))
          assert.ok(Math.abs(restored - p.lift) < 0.01, road.name + " restored on another level")
        }
      }
      assert.ok(Math.hypot(end.x - p.x, end.z - p.z) < 0.7, road.name + " stopped at " + p.x + ", " + p.z)
      assert.ok(Math.abs(feet(p) - end.y) < 0.1, road.name)
      assert.ok(top >= Math.max(...points.map((q) => q.y)) - 0.1, road.name)
    }
})

test("interchange guards cover only exposed edges while leaving curb lanes and merge aprons open", () => {
  const world = new WorldState()
  for (const d of spans) {
    if (d.kind !== "flyover") continue
    const rails = barriers.filter(
      (b) => b.kind === "flyover" && Math.abs(b.x - d.x) < 35 && Math.abs(b.z - d.z) < 35,
    )
    for (const side of [-1, 1]) {
      for (let u = -d.width / 2; u < d.width / 2; u += 0.47) {
        const y = d.y + u * (d.slope ?? 0)
        const w = worldPoint(d, u, side * (d.depth / 2 - 1.05))
        if (!canStep(w.x, w.z, y) || Math.abs(footing(w.x, w.z, undefined, y) - y) > 0.095)
          assert.fail(d.name + " blocked pedestrian shoulder at " + w.x + ", " + w.z)
        const q = worldPoint(d, u, side * (d.depth / 2 - 1.83))
        if (!roadClear({ ...q, yaw: Math.PI / 2 - d.angle }, world, undefined, y))
          assert.fail(d.name + " blocked lane at " + q.x + ", " + q.z)
        if (y < streetHeight + 0.39) continue
        const edge = worldPoint(d, u, side * (d.depth / 2 + 0.12))
        const other = flyoverHeight(edge.x, edge.z, y)
        if (other !== undefined && Math.abs(other - y) < 0.39) continue
        if (!rails.some((b) => Math.abs(b.y - y) < 2.36 && lotDistance(b, edge.x, edge.z) < 0.39))
          assert.fail(d.name + " open guard at " + edge.x + ", " + edge.z)
      }
    }
  }
})

test("interchange crests stay within gravity at top speed, including the shorter inside lane", () => {
  for (const road of skyways.filter((r) => r.fork)) {
    const slabs = spans.filter((s) => s.kind === "flyover" && s.name === road.name)
    const lane = road.width * 0.5 - 1.85
    for (const side of [-lane, 0, lane]) {
      for (let i = 1; i < slabs.length; i++) {
        const a = slabs[i - 1]
        const b = slabs[i]
        const p = worldPoint(a, 0, side)
        const q = worldPoint(b, 0, side)
        // A change of vertical speed v * grade over time distance / v.
        const drop = (a.slope ?? 0) - (b.slope ?? 0)
        const downward = (topSpeed ** 2 * drop) / Math.hypot(q.x - p.x, q.z - p.z)
        assert.ok(downward <= 9.81, road.name + " unloads at " + p.x + ", " + p.z)
      }
    }
  }
})

test("a descending car keeps all wheels on the rendered deck when four metres behind the server", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const render = createCars(manilaMaterial(scene))
    for (const road of skyways) {
      for (const reverse of [false, true]) {
        const route = reverse ? road.points.slice().reverse() : road.points
        for (let j = 1; j < route.length; j++) {
          const a = route[j - 1],
            b = route[j]
          if (b.y >= a.y) continue
          const yaw = Math.atan2(b.x - a.x, b.z - a.z)
          const c = gt(a, yaw)
          const cars = new Map([["gt", c]])
          render(a.x, a.z, cars, 0, 1)
          Object.assign(c, b)
          const { root } = render(b.x, b.z, cars, 0.05, 0.3).get("gt")!
          const h = a.y + (b.y - a.y) * 0.3
          assert.ok(
            Math.abs(root.position.y - h - 0.042) < 0.07,
            road.name + " body left its ramp at " + a.x + ", " + a.z,
          )
          assert.ok(
            Math.abs(root.rotation.x) < 0.37 && Math.abs(root.rotation.z) < 0.11,
            road.name + " tipped over",
          )
        }
      }
    }
  } finally {
    engine.dispose()
  }
})

test("upper-deck parking, stepping out and reboarding preserve the chosen level", () => {
  for (const road of skyways) {
    const a = road.points[Math.floor(road.points.length * 0.5)]
    const b = road.points[Math.floor(road.points.length * 0.5) + 1]
    const yaw = Math.atan2(b.x - a.x, b.z - a.z)
    const c = gt(a, yaw)
    const world = new WorldState()
    const p = walker(a)
    p.car = "gt"
    c.driver = "driver"
    world.players.set("driver", p)
    world.cars.set("gt", c)
    const fleet = new Fleet(world)
    fleet.release("driver", p)
    assert.equal(p.car, "", road.name)
    assert.ok(Math.abs(feet(p) - a.y) < 0.31, road.name + " dropped the passenger")
    assert.equal(boardingCar(world.cars.values(), p), c, road.name)
    const below = walker({ ...a, y: elevation(a.x, a.z) })
    assert.equal(boardingCar([c], below), undefined)
    assert.ok(fleet.enter("driver", p), road.name)
    assert.ok(Math.abs(feet(p) - chassisY(a.x, a.z, a.y)) < 0.02, road.name)
  }
})

test("every viaduct has physical supports down to street level without obstructing the lower streets", () => {
  for (const road of skyways) {
    const portals = gantries.filter((p) => p.stripe === road.color)
    assert.ok(portals.length >= (road.fork ? 2 : 14), road.name)
    const route = [road.points[0], ...portals, road.points.at(-1)!]
    for (let i = 1; i < route.length; i++)
      assert.ok(Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z) < 120, road.name)
    for (const g of portals) {
      const [beam, ...legs] = g.members
      assert.ok(Math.abs(g.y + 1.025 - chassisY(g.x, g.z, g.y + 1.05)) < 0.05, road.name)
      assert.ok(legs.length >= 1)
      for (const leg of legs) {
        assert.equal(leg.y, beam.bottom)
        assert.equal(leg.bottom, -Infinity)
        assert.equal(elevation(leg.x, leg.z), streetHeight)
        assert.ok(!inRightOfWay(leg, 0.25))
        assert.ok(!manilaLots.some((b) => overlaps(b, leg, 0.45)), road.name + " pillar through a shop")
      }
    }
  }
})

test("a car parked across the Araw slope is reachable again from either downhill door", () => {
  const world = new WorldState()
  const road = skyways.find((r) => r.name === "Araw Interchange")!
  const driver = walker(road.points[0])
  const fleet = new Fleet(world)
  world.players.set("driver", driver)
  let trials = 0
  for (const section of spans.filter((s) => s.name === road.name && Math.abs(s.slope ?? 0) > 0.22)) {
    for (const side of [-1, 1])
      for (const lateral of [-1.33, 0, 1.33]) {
        const q = worldPoint(section, 0, lateral)
        const car = gt({ ...q, y: section.y }, -section.angle + (side < 0 ? Math.PI : 0))
        world.cars.set("gt", car)
        car.driver = "driver"
        driver.car = "gt"
        fleet.release("driver", driver)
        assert.equal(driver.car, "")
        assert.ok(Math.abs(feet(driver) - car.y) < 0.66)
        assert.ok(fleet.enter("driver", driver), "stranded after exiting on " + road.name)
        trials++
      }
  }
  assert.ok(trials > 20)
})

test("Mabuhay, Rizal and their underpass keep three distinct, traversable and resumable levels", () => {
  const world = new WorldState()
  for (const y of [streetHeight, 42, 64]) {
    const yaw = y === 64 ? 0 : Math.PI / 2
    for (let i = -60; i <= 60; i++) {
      const x = -598 + (Math.sin(yaw) * i) / 4
      const z = 1320 + (Math.cos(yaw) * i) / 4
      assert.equal(chassisY(x, z, y), y)
      assert.ok(roadClear({ x, z, yaw }, world, undefined, y))
      assert.equal(footing(x, z, undefined, y), y)
      assert.ok(canStep(x, z, y))
      assert.ok(Math.abs(liftAt(x, z, y) + elevation(x, z) - y) < 0.001)
    }
  }
})

test("footbridge stairs meet the landing and let walkers cross either way", () => {
  for (const bridge of footbridges) {
    const { x, z, width } = bridge
    const delta = width / 2 + 3
    for (const s of [-1, 1]) {
      let floor = streetHeight
      const sample = (u: number, v: number) => {
        if (!canStep(x + u, z + v, floor)) assert.fail("stair blocked at " + (x + u) + ", " + (z + v))
        const next = footing(x + u, z + v, undefined, floor)
        if (Math.abs(next - floor) > 0.1) assert.fail("missed stair at " + (x + u) + ", " + (z + v))
        floor = next
      }
      for (let i = 90; i >= 0; i--) sample((i * s) / 4, s * delta)
      assert.ok(Math.abs(floor - streetHeight - 6.1) < 0.01)
      for (let i = delta * 4; i >= -delta * 4; i--) sample(0, (s * i) / 4)
      for (let i = 0; i <= 90; i++) sample((-i * s) / 4, -s * delta)
      assert.equal(floor, streetHeight)
    }
  }
})

test("the raised walks taper around every street and leave all carriageways, turns and bridge ramps clear", () => {
  assert.equal(new Set(walkSites.map((p) => p.route)).size, manilaRoads.length)
  let cuts = 0,
    miters = 0
  for (const p of walkSites) {
    const { a, b, length } = p
    assert.ok(
      length + (b.skew - a.skew) * Math.max(a.width, b.width) > 0,
      p.route.name + " inverted sidewalk",
    )
    if (a.height !== b.height) cuts++
    if (Math.abs(a.skew) > 0.02) miters++
    // Sample the two curb ends and the mitered back edge. Test the edge
    // midpoint as well, since a curved lane can reach between its vertices.
    for (const t of [0, 0.5, 1])
      for (const v of [0, 1]) {
        const u = (t - 0.5) * length + v * ((1 - t) * a.skew * a.width + t * b.skew * b.width)
        const side = v * ((1 - t) * a.width + t * b.width)
        const x = p.x + p.cos * u - p.sin * side,
          z = p.z + p.sin * u + p.cos * side
        const y = sidewalkHeight(x, z)
        if (
          !(y >= streetHeight - 1e-4 && y <= streetHeight + curbHeight + 1e-4) ||
          manilaRoad(x, z).gap < 0 ||
          crossingAt(x, z) ||
          Math.max(elevation(x, z), manilaDeck(x, z)) < streetHeight - 0.001
        )
          assert.fail(p.route.name + " missing, obstructed or suspended curb at " + x + ", " + z)
      }
  }
  assert.ok(cuts > 500 && miters > 500)
})

test("street furniture stands on the paving at curving frontages", () => {
  let onWalk = 0
  for (const p of streetProps) {
    if (p.y <= streetHeight || p.y > streetHeight + curbHeight + 0.001) continue
    for (const u of [-0.49, 0.49])
      for (const v of [-0.49, 0.49]) {
        const { x, z } = worldPoint(p, p.width * u, p.depth * v)
        if (sidewalkHeight(x, z) < p.y - 0.01) assert.fail("floating " + p.kind + " at " + x + ", " + z)
      }
    onWalk++
  }
  assert.ok(onWalk > 1000)
})

test("curved street signals stand on the sidewalk with painted crossings on the road", () => {
  let posts = 0,
    paint = 0
  for (const s of junctions) {
    if (straightJunction(s.i, s.j)) continue
    const mesh = new Geometry()
    junction(mesh, s, 2)
    for (const p of s.posts) {
      assert.equal(p.y, sidewalkHeight(p.x, p.z))
      assert.ok(Math.abs(footing(p.x, p.z) - p.y) < 0.01)
      assert.ok(manilaRoad(p.x, p.z).gap > 0.42)
      posts++
    }
    for (let i = 0; i < mesh.positions.length / 3; i++) {
      if (mesh.colors[i * 4 + 3] !== finish.lane) continue
      const x = mesh.positions[i * 3],
        y = mesh.positions[i * 3 + 1],
        z = mesh.positions[i * 3 + 2]
      assert.ok(manilaRoad(x, z).gap <= 0.03)
      assert.ok(Math.abs(y - Math.max(elevation(x, z), manilaDeck(x, z))) < 0.1)
      paint++
    }
  }
  assert.ok(posts >= 70 && paint > 4000)
})

test("the GT suspension takes Dagat Boulevard's curb in both directions without launching", () => {
  for (const side of [-1, 1]) {
    const z = 1187.14,
      x = -1536.33 - side * 4
    const point = { x, z, y: chassisY(x, z) }
    const c = gt(point, (side * Math.PI) / 2)
    const world = new WorldState(),
      p = walker(point)
    p.car = "gt"
    c.driver = "driver"
    c.speed = 38
    world.cars.set(p.car, c)
    world.players.set(c.driver, p)
    const fleet = new Fleet(world)
    for (let i = 0; i < 8; i++) {
      fleet.input(c.driver, p, { action: "move", wall: { x: 0, z: 1 } })
      fleet.step(0.025)
      assert.ok(!c.airborne && !c.submerged && c.speed > 22)
      assert.equal(c.y, footing(c.x, c.z, undefined, c.y))
    }
    assert.ok(Math.abs(c.y - point.y - side * curbHeight) < 0.001)
  }
})

test("side impacts stop a moving GT and a sprinting player before either can leave the guard rail", () => {
  for (const road of skyways)
    for (const sign of [-1, 1]) {
      const i = Math.floor(road.points.length * 0.5)
      const a = road.points[i - 1],
        middle = road.points[i],
        b = road.points[i + 1]
      const yaw = Math.atan2(b.x - a.x, b.z - a.z) + (sign * Math.PI) / 2
      const c = gt(middle, yaw)
      const p = walker(middle),
        world = new WorldState()
      p.car = "gt"
      c.driver = "driver"
      c.speed = 37
      world.cars.set(p.car, c)
      world.players.set(c.driver, p)
      const fleet = new Fleet(world)
      const pedestrian = walker(middle),
        sim = new Simulation(new Map([["walker", pedestrian]]), () => {})
      for (let j = 0; j < 13; j++) {
        fleet.step(0.05)
        sim.input("walker", { action: "move", x: Math.sin(yaw), z: Math.cos(yaw), sprint: true })
        sim.step(100)
        assert.ok(!c.airborne && Math.abs(c.y - middle.y) < 0.5, road.name)
        assert.ok(!pedestrian.jump && Math.abs(feet(pedestrian) - middle.y) < 0.5, road.name)
      }
      assert.equal(c.speed, 0)
      assert.ok(Math.hypot(pedestrian.x - middle.x, pedestrian.z - middle.z) < road.width * 0.5, road.name)
    }
})
