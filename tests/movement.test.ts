import assert from "node:assert/strict"
import { test } from "node:test"
import { move, readDirection } from "../server/movement.js"
import { canStand, nearFire, SPAWN, spawns, trees, WORLD_SIZE } from "../shared/world.js"

test("the spawn is walkable and within reach of the campfire", () => {
  assert.ok(spawns.every(canStand))
  assert.ok(spawns.every(nearFire))
  assert.ok(!nearFire({ x: 0, z: -5 }))
})

test("malformed movement and client-supplied positions cannot change speed", () => {
  for (const value of [null, true, {}, { x: "1", z: 0 }, { x: 2, z: 0 }, { x: 1, z: NaN }]) {
    assert.equal(readDirection(value), undefined)
  }
  const d = readDirection({ x: 1, z: 1 })!
  const player = { ...SPAWN }
  move(player, d, 1000)
  assert.ok(Math.abs(Math.hypot(player.x - SPAWN.x, player.z - SPAWN.z) - 0.5) < 0.00001)
})

test("the outer world boundary, trees and campfire block player movement", () => {
  const player = { x: 0, z: -1.3 }
  move(player, { x: 0, z: 1 }, 50)
  assert.equal(player.z, -1.3)
  assert.ok(!canStand({ x: WORLD_SIZE + 0.01, z: 0 }))
  for (const [x, z] of trees) assert.ok(!canStand({ x, z }))
})
