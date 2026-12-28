import assert from "node:assert/strict"
import { test } from "node:test"
import { cameraReach } from "../client/src/camera/collision.js"
import { orbitFrame } from "../client/src/camera/orbit.js"
import { Geometry } from "../client/src/rendering/geometry.js"
import { arcadeExhibits } from "../client/src/world/moa/arcade.js"
import { plates } from "../client/src/world/moa/kit.js"
import { roadClear } from "../server/driving.js"
import { move } from "../server/movement.js"
import { WorldState } from "../server/state.js"
import { arcadeBays, arcadeSolids, arcadeStalls } from "../shared/moa/arcade.js"
import { ends, mainDoors } from "../shared/moa/galleries.js"
import { bounds } from "../shared/moa/plan.js"
import { atMall, levelY, mallX, mallZ } from "../shared/moa/site.js"
import { nearbyStructures } from "../shared/passages.js"
import { overlaps } from "../shared/plots.js"
import { footing } from "../shared/surfaces.js"
import { canResume, canStep } from "../shared/world.js"

test("arcade furnishings stay clear of existing walls, doors and the full width of both bridge lanes", () => {
  const fixtures = new Set(arcadeSolids)
  for (const s of fixtures) {
    const { x, z } = bounds(s),
      u = s.x - mallX,
      v = Math.abs(s.z - mallZ)
    assert.ok(Math.abs(u) + x < 132 && v - z > 122 && v + z < 154)
    assert.ok(Math.abs(v - 138) - z >= 8)
    assert.ok(!s.climb && s.bottom >= levelY(1) && s.y < levelY(4))
    for (const [door, width] of mainDoors) assert.ok(Math.abs(u - door) - x > width / 2)
    const near = nearbyStructures(s.x, s.z)
    assert.ok(near.includes(s))
    for (const other of near) {
      if (fixtures.has(other) || other.y <= s.bottom + 0.001 || other.bottom >= s.y) continue
      assert.ok(!overlaps(s, other, 0.24), "Blocked at " + [u, v, s.bottom])
    }
  }
  const world = new WorldState()
  for (const side of ends) {
    for (let u = -130; u <= 130; u += 1) {
      for (const v of [-7.8, -4, 0, 4, 7.8]) {
        const p = atMall(u, side * (138 + v))
        if (Math.abs(v) <= 4) assert.ok(roadClear({ ...p, yaw: Math.PI / 2 }, world))
        for (const floor of [1, 2, 3]) assert.ok(canStep(p.x, p.z, levelY(floor)))
      }
    }
  }
})

test("every arcade pin leads to a walk-up counter with room to return to the promenade", () => {
  assert.equal(new Set(arcadeStalls.map((s) => s.name)).size, arcadeStalls.length)
  assert.equal(
    arcadeStalls.length,
    arcadeBays.reduce((n, bay) => n + bay.kiosks.length, 0),
  )
  for (const { u, v, name, floor } of arcadeStalls) {
    const lane = Math.sign(v) * 138,
      p = atMall(u, lane),
      y = levelY(floor)
    for (const goal of [v, lane]) {
      const distance = goal + mallZ - p.z
      const count = Math.ceil(Math.abs(distance) / 0.18)
      for (let i = 0; i < count; i++)
        move(p, { x: 0, z: Math.sign(distance) }, (200 * Math.abs(distance)) / count, "stand", false, y)
      assert.ok(Math.abs(p.z - mallZ - goal) < 0.001, name)
      assert.ok(Math.abs(footing(p.x, p.z, undefined, y) - y) < 0.001, name)
      assert.ok(canResume({ ...p, floorY: y }), name)
      if (goal === v) assert.ok(!canStep(p.x, p.z + 1.9 * Math.sign(v - lane), y), name)
    }
  }
  for (const bay of arcadeBays)
    for (const k of bay.kiosks) {
      const player = { ...atMall(k.u, k.v), y: levelY(bay.floor) }
      assert.ok(canStep(player.x, player.z, player.y))
      for (const alpha of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const frame = orbitFrame(player, { radius: 6.65, alpha, beta: 1.1 }, 0, 1, 16)
        const { x, y, z } = frame.boom
        assert.equal(cameraReach(player.x, frame.pivotY, player.z, x, y, z), 1, k.stock)
      }
    }
})

test("the arcade models fit their streaming bounds and preserve a single finish on each triangle", () => {
  const before = plates.length
  for (const e of arcadeExhibits) {
    let previous = 0
    for (const detail of [0, 1, 2] as const) {
      const g = new Geometry()
      e.draw(g, detail)
      const n = g.indices.length / 3
      assert.ok(n <= [0, 14_000, 35_000][detail] && (!detail || n > previous), e.name)
      previous = n
      for (let i = 0; i < g.indices.length; i += 3) {
        const finish = g.colors[g.indices[i] * 4 + 3]
        assert.equal(finish, g.colors[g.indices[i + 1] * 4 + 3])
        assert.equal(finish, g.colors[g.indices[i + 2] * 4 + 3])
      }
      let r = 0
      for (let i = 0; i < g.positions.length; i += 3) {
        const u = g.positions[i],
          h = g.positions[i + 1] - e.y,
          v = g.positions[i + 2]
        assert.ok(h >= -0.001 && h < 7.62)
        assert.ok(Math.abs(v - e.v) >= 8 && Math.abs(v - e.v) < 16)
        r = Math.max(r, Math.hypot(u - e.u, v - e.v))
      }
      if (detail) assert.ok(Math.abs(e.radius - r) < 0.05, e.name)
    }
  }
  assert.ok(plates.length - before <= 50)
})
