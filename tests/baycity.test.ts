import assert from "node:assert/strict"
import { test } from "node:test"
import { WorldState, Car, Player } from "../server/state.js"
import { restorePosition } from "../server/store.js"
import { Fleet, populate, roadClear, exitPoint } from "../server/driving.js"
import { chassisY, driveStep, freeRoll, insideCar, seatCount } from "../shared/driving.js"
import { inland, SWIM_LIMIT, swimBoundary, swimClearance } from "../shared/geography.js"
import { canStep, insideWorld } from "../shared/world.js"
import { Geometry } from "../client/src/rendering/geometry.js"
import { islandMap } from "../client/src/ui/map/minimap.js"
import { boulevardExhibits } from "../client/src/world/moa/boulevard.js"
import { atMall, globe, levelY, plaza } from "../shared/moa/site.js"
import { avenues, mallBays } from "../shared/moa/boulevard.js"
import { flights } from "../shared/moa/layout.js"
import { footing } from "../shared/surfaces.js"
import { randomSequence } from "../shared/random.js"
import { citySand } from "../shared/waterfront/dunes.js"
import { elevation } from "../shared/terrain.js"
import { afloat } from "../shared/baguio/water.js"

test("Seaside Boulevard paint stays on its roads, roundabout and parking bays at every detail", () => {
  const roads = boulevardExhibits.find((e) => e.name === "Seaside Boulevard")!
  for (const detail of [0, 1, 2] as const) {
    const g = new Geometry()
    roads.draw(g, detail)
    let crossings = 0
    for (let i = 0; i < g.positions.length; i += 3) {
      const u = g.positions[i],
        v = g.positions[i + 2]
      const c = i / 3 * 4
      if (g.colors[c] * 255 === 0x70 && g.colors[c + 1] * 255 === 0x80 && g.colors[c + 2] * 255 === 0x8b)
        crossings += 1 / 4
      const { x, z } = atMall(u, v)
      if (Math.hypot(x - globe.x, z - globe.z) <= 45) continue
      if (mallBays.some((b) => Math.abs(x - b.x) <= 2.41 && Math.abs(z - b.z) <= 5.31)) continue
      // Each side of the asphalt has a 39 cm concrete kerb.
      assert.ok(
        avenues.some((a) => Math.abs(u - a.u) <= a.w / 2 + 0.4 && Math.abs(v - a.v) <= a.d / 2 + 0.4),
        "Off-road vertex at " + [x, z] + " at detail " + detail,
      )
    }
    assert.equal(crossings, 18, "14 avenue crossings and one on each of four garage approaches")
  }
})

test("the dashed chart line bounds the enlarged swim on every bearing, including the new headland", () => {
  assert.ok(SWIM_LIMIT >= 150)
  let last = swimBoundary(0)
  for (let j = 0; j <= 4096; j++) {
    const a = (j * Math.PI) / 2048
    const p = swimBoundary(a)
    assert.ok(Math.hypot(last.x - p.x, last.z - p.z) < 26)
    last = p
    assert.ok(Math.abs(swimClearance(p.x, p.z)) < 0.001)
    if (a <= 1.62 || a >= Math.PI) assert.ok(Math.abs(inland(p.x, p.z) + SWIM_LIMIT) < 0.001)
    assert.ok(Math.abs(p.x - islandMap.x) < islandMap.radius - 105)
    assert.ok(Math.abs(p.z - islandMap.z) < islandMap.radius - 105)
    assert.ok(insideWorld(p.x - 0.01 * Math.sin(a), p.z - 0.01 * Math.cos(a)))
    assert.ok(!insideWorld(p.x + 0.01 * Math.sin(a), p.z + 0.01 * Math.cos(a)))
    assert.ok(elevation(p.x, p.z) < -1)
  }
})

test("the bay pier carries walkers above swimmers and both keep their level on rejoin", () => {
  for (let v = -219; v <= 219; v++) {
    const { x, z } = atMall(404, v)
    assert.ok(canStep(x, z, plaza))
    assert.equal(footing(x, z, undefined, plaza), plaza)
  }
  const { x, z } = atMall(477, 0)
  const ground = elevation(x, z),
    wet = afloat(x, z, ground)
  assert.ok(wet < 0 && ground < wet)
  for (let i = -21; i <= 21; i++) {
    assert.ok(canStep(x, z + i, wet))
    assert.ok(footing(x, z + i, undefined, wet) < 0)
  }
  for (const floorY of [wet, plaza]) {
    const saved = restorePosition({ x, z, floorY })
    assert.equal(saved?.x, x)
    assert.equal(saved?.z, z)
    const y = footing(x, z, undefined, saved?.floorY ?? ground)
    assert.equal(afloat(x, z, y), floorY)
  }
})

test("shell sand and the grey northern beach fade through dune grass", () => {
  for (const x of [-1250, -775, -260, 463, 1018, 1550, 1706]) {
    let dry = 0,
      blend = 0
    for (let z = 1710; z < 2040; z++) {
      const d = inland(x, z)
      if (d < 0) continue
      const c = citySand(x, z, d)
      if (c >= 0.9) dry++
      if (c > 0.09 && c < 0.9) blend++
    }
    assert.ok(dry >= 16 && blend >= 10, [x, dry, blend].join(", "))
  }
})

test("the old shore and real-precision swim saves resume in playable space", () => {
  for (const floorY of [Math.fround(7.9994926), null]) {
    const old = { x: 1692, z: 1196.5, floorY }
    const p = restorePosition(old)
    assert.ok(p)
    assert.ok(Math.hypot(p.x - old.x, p.z - old.z) <= 2)
    assert.ok(canStep(p.x, p.z, footing(p.x, p.z, undefined, p.floorY ?? undefined)))
  }
  const formerLimit = { x: -1864.72216796875, z: -598.9352416992188, floorY: -15 }
  assert.deepEqual(restorePosition(formerLimit), formerLimit)
  const edge = swimBoundary(-1.89)
  const limit = { x: Math.fround(edge.x), z: Math.fround(edge.z), floorY: -15 }
  assert.ok(!insideWorld(limit.x, limit.z))
  const p = restorePosition(limit)
  assert.ok(p && insideWorld(p.x, p.z) && Math.hypot(p.x - limit.x, p.z - limit.z) < 0.011)
  assert.ok(!restorePosition({ ...limit, x: limit.x - 1 }))
})

test("each sloped escalator in all four buildings supports a continuous return journey", () => {
  for (const f of flights.filter((f) => !f.drive)) {
    for (const dir of [1, -1]) {
      const low = levelY(f.floor),
        high = levelY(f.floor + 1)
      let feet = dir > 0 ? low : high
      for (let j = -5; j <= f.w * 5 + 5; j++) {
        const k = dir > 0 ? j / 5 : f.w - j / 5
        const { x, z } = atMall(f.u + (k - f.w / 2) * f.direction, f.v)
        const step = "flight " + [f.u, f.v, f.floor, dir, k].join(",")
        assert.ok(canStep(x, z, feet), step + " blocked")
        feet = footing(x, z, undefined, feet)
        assert.ok(
          Math.abs(feet - (low + (high - low) * Math.min(1, Math.max(0, k / f.w)))) < 0.001,
          step + " at " + feet,
        )
      }
    }
  }
})

test("drive from both entrances through every ramp and back, with a return aisle on every deck", () => {
  const w = new WorldState()
  const c = new Car()
  function drive(a: number, b: number, u: number, v: number) {
    const yaw = Math.atan2(u - a, v - b),
      steps = Math.ceil(Math.hypot(u - a, v - b) * 2)
    for (let i = 0; i <= steps; i++) {
      const p = atMall(a + ((u - a) * i) / steps, b + ((v - b) * i) / steps)
      const y = chassisY(p.x, p.z, c.y)
      const id = "at " + [p.x, p.z, y].join(", ")
      assert.ok(Math.abs(y - c.y) < 0.15, id + " after " + c.y)
      assert.ok(roadClear({ ...p, yaw }, w, c), id + " blocked")
      c.y = y
    }
  }
  for (const s of [-1, 1]) {
    c.y = plaza
    drive(-75, s * 330, -75, s * 239)
    // Start at street level, descend into B1 via the loop, then go up to the solar roof.
    drive(-75, s * 239, -75, s * 253)
    drive(-75, s * 253, 75, s * 253)
    drive(75, s * 253, 75, s * 239)
    drive(75, s * 239, -75, s * 239)
    assert.ok(Math.abs(c.y - levelY(0)) < 0.001)
    for (let floor = 1; floor <= 7; floor++) {
      drive(-75, s * 239, 75, s * 239)
      assert.ok(Math.abs(c.y - levelY(floor)) < 0.001)
      if (floor === 7) break
      drive(75, s * 239, 75, s * 253)
      drive(75, s * 253, -75, s * 253)
      drive(-75, s * 253, -75, s * 239)
    }
    for (let floor = 6; floor >= 1; floor--) {
      drive(75, s * 239, -75, s * 239)
      assert.ok(Math.abs(c.y - levelY(floor)) < 0.001)
      if (floor === 1) break
      drive(-75, s * 239, -75, s * 253)
      drive(-75, s * 253, 75, s * 253)
      drive(75, s * 253, 75, s * 239)
    }
    drive(-75, s * 239, -75, s * 330)
  }
})

test("boarding bays at the mall, both garages and the rides have usable doors", () => {
  const w = new WorldState()
  populate(w, randomSequence(773))
  for (const bay of mallBays) {
    const c = Array.from(w.cars.values()).find((c) => Math.hypot(c.x - bay.x, c.z - bay.z) < 0.01)
    assert.ok(c, JSON.stringify(bay))
    assert.ok(exitPoint(c, w))
  }
})

test("a full GT coasts on concrete and lets all four players out on the same parking deck", () => {
  for (const side of [-1, 1]) {
    for (let floor = 0; floor <= 7; floor++) {
      const world = new WorldState()
      const fleet = new Fleet(world)
      const { x, z } = atMall(0, side * 253)
      const y = levelY(floor)
      const c = new Car({
        x,
        y,
        z,
        yaw: Math.PI / 2,
        speed: 0,
        steer: 0,
        driver: "",
        paint: 0,
        braking: false,
        exiting: false,
      })
      world.cars.set("GT", c)
      for (let i = 0; i < 4; i++) {
        const p = new Player({
          name: "Rider " + i,
          x: x + (i < 2 ? 1 : -1),
          z: z + (i % 2 ? 2 : -2),
          stance: "stand",
          sprint: false,
          yaw: 0,
          pitch: 0,
          jump: 0,
          lift: 0,
          climbing: false,
          weapon: 0,
          aiming: false,
        })
        p.lift = y - elevation(p.x, p.z)
        world.players.set(p.name, p)
        assert.ok(fleet.enter(p.name, p))
      }
      assert.equal(seatCount(c), 4)
      c.speed = 6
      const expected = c.clone()
      driveStep(expected, freeRoll, 0.02, 0, true)
      fleet.step(0.02)
      assert.ok(Math.abs(c.speed - expected.speed) < 1e-5, "concrete should have road grip on floor " + floor)
      for (const [id, p] of world.players) fleet.input(id, p, { action: "ride" })
      for (let i = 0; i < 20; i++) fleet.step(0.05)
      assert.equal(seatCount(c), 0)
      const crew = [...world.players.values()]
      for (const p of crew) {
        assert.equal(p.car, "")
        assert.ok(!insideCar(p, c))
        assert.ok(Math.abs(elevation(p.x, p.z) + p.lift - y) < 0.001)
        assert.ok(canStep(p.x, p.z, y))
        for (const q of crew) if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 0.75)
      }
    }
  }
})
