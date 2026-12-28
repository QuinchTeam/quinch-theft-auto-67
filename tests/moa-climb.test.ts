import assert from "node:assert/strict"
import { test } from "node:test"
import { feet, move } from "../server/movement.js"
import { Player } from "../server/state.js"
import { Simulation } from "../server/simulation.js"
import { climbTarget } from "../shared/climbing.js"
import { atMall, canopyY, levelY, plaza, wallAt } from "../shared/moa/site.js"
import { headroom, intersectsStructure } from "../shared/passages.js"
import { footing, liftAt } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { canResume, canStep } from "../shared/world.js"

const east = Math.PI / 2,
  west = -east
const sky = levelY(4),
  roof = levelY(7)

function walker(u: number, v: number, floor = plaza) {
  const { x, z } = atMall(u, v)
  assert.ok(canStep(x, z, floor) && Math.abs(footing(x, z, undefined, floor) - floor) < 0.001)
  const p = new Player({
    x,
    z,
    lift: liftAt(x, z, floor),
    jump: 0,
    name: "Visitor",
    stance: "stand",
    sprint: false,
    aiming: false,
    climbing: false,
    yaw: 0,
    pitch: 0,
    weapon: 0,
  })
  const sim = new Simulation(new Map([["a", p]]), () => {})
  function supported(y: number) {
    assert.ok(Math.abs(feet(p) - y) < 0.005, [p.x, p.z, feet(p), y].join(" / "))
    assert.ok(canStep(p.x, p.z, y))
    const x = Math.fround(p.x),
      z = Math.fround(p.z),
      floorY = Math.fround(feet(p))
    assert.ok(canResume({ x, z, floorY }))
    assert.ok(Math.abs(elevation(x, z) + liftAt(x, z, floorY) - floorY) < 0.005)
  }
  function climb(yaw: number, up = true) {
    const route = [u, v, floor, up].join(" / ")
    sim.input("a", { action: "climb", yaw })
    assert.ok(p.climbing, route)
    for (let i = 0; i < 360 && p.climbing; i++) {
      sim.input("a", { action: "move", x: 0, z: up ? 1 : -1 })
      sim.step(50)
      assert.ok(!intersectsStructure(p.x, p.z, feet(p) + 0.001, feet(p) + headroom, 0.23), route)
    }
    assert.ok(!p.climbing && !p.jump, route)
    supported(feet(p))
  }
  function walk(u: number, v: number) {
    const end = atMall(u, v)
    const dx = end.x - p.x,
      dz = end.z - p.z
    const d = Math.hypot(dx, dz)
    const n = Math.ceil(d / 0.2)
    for (let i = 0; i < n; i++) {
      const y = feet(p)
      move(p, { x: dx / d, z: dz / d }, (d * 200) / n, "stand", false, y)
      const level = footing(p.x, p.z, undefined, y)
      assert.ok(Math.abs(level - y) <= 0.39)
      p.lift = level - elevation(p.x, p.z)
    }
    assert.ok(Math.hypot(p.x - end.x, p.z - end.z) < 0.01, [p.x, p.z, u, v].join(" / "))
  }
  return { p, supported, climb, walk }
}

function roundTrip(u: number, v: number, yaw: number, to: number, from = plaza) {
  const w = walker(u, v, from)
  w.climb(yaw)
  w.supported(to)
  w.climb(yaw + Math.PI, false)
  w.supported(from)
}

test("F climbs the Main Mall, Entertainment Mall and linking bridges without catching the glass from inside", () => {
  for (const s of [-1, 1]) {
    roundTrip(132.83, 35 * s, west, sky)
    roundTrip(155.17, 45 * s, east, sky)
    roundTrip(276.83, 85 * s, west, sky)
    roundTrip(217, 248.83 * s, s < 0 ? 0 : Math.PI, sky)
    roundTrip(135, 79.36 * s, s < 0 ? 0 : Math.PI, sky)
    roundTrip(153, 60.53 * s, s < 0 ? Math.PI : 0, sky)
    for (const [u, v, yaw] of [
      [131.2, 35 * s, east],
      [-132.83, 191 * s, east],
      [20, 122.8 * s, 0],
    ]) {
      const inside = atMall(u, v)
      assert.equal(climbTarget(inside.x, inside.z, plaza, yaw), undefined)
    }
  }
})

test("both parking buildings have continuous street-to-solar-deck climbs and landings above the anchor stores", () => {
  for (const s of [-1, 1]) {
    const v = (z: number) => z * s
    roundTrip(132.83, v(191), west, sky)
    roundTrip(132.83, v(199), west, roof)
    roundTrip(132.83, v(225), west, roof)
    roundTrip(132.83, v(260), west, roof)
    roundTrip(-132.83, v(260), east, roof)
    roundTrip(35, v(271), s < 0 ? 0 : Math.PI, roof)
    roundTrip(35, v(153), s < 0 ? Math.PI : 0, roof, sky)
    roundTrip(-132.83, v(191), east, sky, canopyY)
    roundTrip(-132.83, v(225), east, roof, canopyY)
  }
})

test("walk across the glass porte-cochère, up the curved fascia and on to the main roof, then back down", () => {
  for (const s of [-1, 1]) {
    for (const v of [106, 192, 228]) roundTrip(-156.09, v * s, east, canopyY)
    const w = walker(-156.09, 53 * s)
    w.climb(east)
    w.supported(canopyY)
    w.walk(-154.72, -40 * s)
    w.walk(-154.72, 42 * s)
    w.walk(wallAt(42) - 0.62, 42 * s)
    w.climb(east)
    w.walk(-130, 42 * s)
    w.supported(sky)
    w.walk(wallAt(42) + 1.08, 42 * s)
    w.climb(west, false)
    w.supported(canopyY)
    w.walk(-154.72, 42 * s)
    w.walk(-154.72, 53 * s)
    w.climb(west, false)
    w.supported(plaza)
    const traffic = atMall(-153, 53 * s)
    assert.ok(!intersectsStructure(traffic.x, traffic.z, plaza + 0.1, plaza + 5.5, 0.24))
  }
})

test("the garage stairs connect the street, B1 and every upper parking floor on foot", () => {
  for (const s of [-1, 1]) {
    const w = walker(75, 279 * s)
    w.walk(75, 258 * s)
    w.walk(83, 258 * s)
    w.walk(83, 252 * s)
    w.walk(111, 252 * s)
    w.supported(levelY(0))
    for (let floor = 1; floor <= 7; floor++) {
      w.walk(83, 252 * s)
      w.supported(levelY(floor))
      if (floor < 7) {
        w.walk(83, 258 * s)
        w.walk(111, 258 * s)
        w.walk(111, 252 * s)
      }
    }
  }
})
