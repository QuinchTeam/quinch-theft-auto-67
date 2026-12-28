import assert from "node:assert/strict"
import { test } from "node:test"
import { Fleet, roadClear } from "../server/driving.js"
import { move } from "../server/movement.js"
import { Car, Player, WorldState } from "../server/state.js"
import { afloat } from "../shared/baguio/water.js"
import { chassisY, topSpeed } from "../shared/driving.js"
import { localPoint, overlaps, worldPoint, type Rectangle } from "../shared/plots.js"
import { rampRun } from "../shared/province/laybys.js"
import {
  bridges,
  barriers,
  lines,
  lookouts,
  milestones,
  shelters,
  signs,
} from "../shared/province/wayside.js"
import { channel } from "../shared/province/water.js"
import { homesteads } from "../shared/province/villages.js"
import { footing } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { canStand, canStep } from "../shared/world.js"

test("both directions of both provincial river crossings stay grounded at full speed", () => {
  const delta = [0.039, 0.056, 0.031, 0.1, 0.047, 0.071]
  for (const b of bridges)
    for (const sign of [-1, 1])
      for (const offset of [-4.25, 0, 4.25]) {
        const world = new WorldState()
        const p = worldPoint(b, -sign * (b.width / 2 + 16), offset)
        const yaw = (sign * Math.PI) / 2 - b.angle
        const car = new Car({
          ...p,
          y: chassisY(p.x, p.z),
          yaw,
          speed: topSpeed,
          steer: 0,
          driver: "driver",
          braking: false,
          paint: 0,
          exiting: false,
        })
        const driver = new Player({
          ...p,
          name: "driver",
          yaw,
          car: "gt",
          stance: "stand",
          sprint: false,
          jump: 0,
          lift: 0,
          climbing: false,
          weapon: 0,
          aiming: false,
          pitch: 0,
        })
        world.cars.set("gt", car)
        world.players.set("driver", driver)
        const fleet = new Fleet(world)
        const across = () => sign * localPoint(b, car.x, car.z).x > b.width / 2 + 4
        for (let i = 0; i < 64 && !across(); i++) {
          fleet.input("driver", driver, { action: "move", wall: { x: 0, z: 1 } })
          fleet.step(delta[i % delta.length])
          assert.ok(!car.airborne && !car.submerged && car.speed > 0, b.name)
          assert.ok(roadClear(car, world, car), b.name)
        }
        assert.ok(across(), b.name)
      }
})

function walk(b: Rectangle, u: number, v: number, du: number, dv: number, distance: number) {
  const p = worldPoint(b, u, v)
  let y = elevation(p.x, p.z)
  for (let i = 0; i < distance * 2; i++) {
    assert.ok(canStep(p.x, p.z, y))
    move(p, { x: du * b.cos - dv * b.sin, z: dv * b.cos + du * b.sin }, 100, "stand", false, y)
    const next = footing(p.x, p.z, undefined, y)
    assert.ok(Math.abs(next - y) <= 0.39)
    y = next
  }
  return { ...localPoint(b, p.x, p.z), y }
}

test("the shoulders carry pedestrians above two continuous swimmable channels", () => {
  for (const b of bridges) {
    for (const s of [-1, 1]) {
      const p = walk(b, -s * (b.width / 2 + 4), s * (b.depth / 2 - 1.05), s, 0, b.width + 7)
      assert.ok(s * p.x > b.width / 2 + 1)
    }
    const stream = b.arch ? "Tinago" : "Pansol"
    const station = b.arch ? b.x : -b.z
    for (let d = -60; d <= 60; d += 0.5) {
      const p = channel(stream, station + d)
      const bed = elevation(p.x, p.z)
      assert.ok(p.level - bed > 1, stream + " channel dry at " + (station + d))
      assert.ok(canStand(p) && canStep(p.x, p.z, afloat(p.x, p.z, bed)))
    }
  }
})

test("vista ramps are reachable from the shoulder, with railings at the drop", () => {
  assert.ok(lookouts.length >= 8)
  for (const b of lookouts) {
    for (const side of [-1.45, -0.74, 0, 0.74, 1.45]) {
      const p = walk(b, side, -b.depth / 2 - rampRun - 1, 0, 1, 14)
      assert.ok(p.z > 2.6, b.name)
      assert.ok(Math.abs(p.y - b.y) < 0.01, b.name)
    }
    const edge = worldPoint(b, 0, b.depth / 2 - 0.1)
    assert.ok(!canStep(edge.x, edge.z, b.y))
  }
})

test("bus platforms stay level and roadside fixtures leave driveways open", () => {
  for (const b of shelters) {
    const a = worldPoint(b, 0, -b.depth / 2 - 0.1)
    assert.ok(Math.abs(elevation(a.x, a.z) - b.y) < 0.23, b.road.name)
    assert.ok(canStep(b.x, b.z, b.y), b.road.name)
  }
  for (const b of [...shelters, ...lookouts, ...barriers, ...lines.flat(), ...milestones, ...signs]) {
    for (const lot of homesteads) {
      assert.ok(!overlaps(b, lot) && !overlaps(b, lot.drive), lot.title)
    }
  }
})
