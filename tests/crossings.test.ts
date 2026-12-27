import { test } from "node:test"
import assert from "node:assert/strict"
import { Fleet, roadClear } from "../server/driving.js"
import { move } from "../server/movement.js"
import { Car, Player, WorldState } from "../server/state.js"
import { canStep } from "../shared/world.js"
import { chassisY } from "../shared/driving.js"
import { footing, liftAt } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { eastEnd, linkCenter, linkLevel, riverLinks, sideWidth, westEnd } from "../shared/metro/crossings.js"
import { riverHalfWidth, riverX } from "../shared/geography.js"

test("the main river is three times wider and opens into a broad channel between the two cities", () => {
  for (const z of [-280, -82, 72, 289, 500]) {
    const old = 16 + 3 * Math.sin(z * 0.024) + 2 * Math.cos(z * 0.063)
    assert.ok(Math.abs(riverHalfWidth(z) - old * 3) < 1e-6)
  }
  assert.equal(riverLinks.length, 3)
  assert.equal(new Set(riverLinks.map((b) => b.kind)).size, 3)
  assert.ok(eastEnd - westEnd > 490)
  for (const link of riverLinks) {
    const x = riverX(link.z)
    assert.ok(riverHalfWidth(link.z) > 140)
    for (const side of [-1, 1]) assert.ok(elevation(x + side * 130, link.z) < 0)
  }
})

test("both pavements, outside lanes and centreline are continuous at every bridge approach", () => {
  const w = new WorldState()
  for (const b of riverLinks) {
    const edge = sideWidth(b)
    const lane = b.width / 2 - 1.6
    for (let x = westEnd; x <= eastEnd; x += 1) {
      const y = linkLevel(b, x)
      for (const dz of [1 - edge, -lane, 0, lane, edge - 1]) {
        const z = b.z + dz
        assert.ok(Math.abs(footing(x, z, undefined, y) - y) < 0.03, b.name + " deck " + x + "/" + z)
        assert.ok(canStep(x, z, y), b.name + " step " + x + "/" + z)
        if (Math.abs(dz) <= lane)
          assert.ok(roadClear({ x, z, yaw: Math.PI / 2 }, w), b.name + " lane " + x + "/" + z)
      }
    }
    for (const s of [-1, 1]) {
      const z = b.z + s * (edge - 0.14)
      assert.ok(!canStep(linkCenter, z, linkLevel(b, linkCenter)))
    }
  }
})

test("real GT suspension follows every river span both ways at full throttle", () => {
  for (const b of riverLinks) {
    for (const s of [-1, 1]) {
      const world = new WorldState()
      const fleet = new Fleet(world)
      const x = s > 0 ? westEnd : eastEnd
      const z = b.z - s * 2.5
      const yaw = (s * Math.PI) / 2
      const c = new Car({
        x,
        z,
        yaw,
        y: chassisY(x, z),
        driver: "driver",
        speed: 24,
        steer: 0,
        paint: 0,
        braking: false,
        exiting: false,
      })
      const p = new Player({
        x,
        z,
        yaw,
        name: "Driver",
        car: "test",
        lift: 0,
        pitch: 0,
        stance: "stand",
        sprint: false,
        climbing: false,
        weapon: 0,
        aiming: false,
        jump: 0,
      })
      world.players.set("driver", p)
      world.cars.set("test", c)
      for (let i = 0; i < 410 && (c.x - x) * s < eastEnd - westEnd; i++) {
        fleet.input("driver", p, { action: "move", wall: { x: 0, z: 1 } })
        fleet.step(0.05)
        assert.ok(c.speed > 15 && !c.submerged && !c.airborne, b.name + " speed at " + c.x)
        assert.ok(Math.abs(linkLevel(b, c.x) - c.y) < 0.04, b.name + " wheel level at " + c.x)
      }
      assert.ok((c.x - x) * s >= eastEnd - westEnd, b.name + " arrival")
    }
  }
})

test("walkers cross on the sidewalk and swimmers can pass below without snapping up on rejoin", () => {
  for (const b of riverLinks) {
    for (const s of [-1, 1]) {
      const x = s > 0 ? westEnd : eastEnd
      const p = { x, z: b.z + s * (sideWidth(b) - 1.35) }
      let y = 8
      for (let n = 0; n < 620 && (p.x - x) * s < eastEnd - westEnd; n++) {
        y = move(p, { x: s, z: 0 }, 100, "stand", true, y)!
        assert.ok(Math.abs(y - linkLevel(b, p.x)) < 0.04, b.name + " stride at " + p.x)
      }
      assert.ok((p.x - x) * s >= eastEnd - westEnd, b.name + " arrival at " + p.x)
    }
    const p = { x: linkCenter, z: b.z - sideWidth(b) - 4 }
    const ground = elevation(linkCenter, b.z)
    assert.ok(ground < -1.5)
    assert.equal(liftAt(linkCenter, b.z, ground), 0)
    assert.equal(ground + liftAt(linkCenter, b.z), linkLevel(b, linkCenter))
    for (let i = 0; i < 230; i++) move(p, { x: 0, z: 1 }, 100, "stand", false, elevation(p.x, p.z))
    assert.ok(p.z > b.z + sideWidth(b))
  }
})
