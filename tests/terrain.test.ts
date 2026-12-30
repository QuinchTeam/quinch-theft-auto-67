import assert from "node:assert/strict"
import { test } from "node:test"
import { FLOAT_DEPTH, floatHeight, surfaceHeight } from "../client/src/world/water/waves.js"
import { move } from "../server/movement.js"
import { ARCH, BEACON, MILL, swimBoundary } from "../shared/geography.js"
import { lotDistance, worldPoint } from "../shared/plots.js"
import { deckHeight, decks } from "../shared/surfaces.js"
import {
  bank,
  POND,
  riverX,
  TOWER,
  CAMP_HEIGHT,
  elevation,
  inland,
  SWIM_LIMIT,
  trees,
} from "../shared/terrain.js"
import { canStand, spawns, WALK_SPEED } from "../shared/world.js"

test("the deck index preserves walkable corners and overlap order on rotated boards", () => {
  const offsets = [-0.5, -0.499, 0, 0.499, 0.5]
  for (const deck of decks) {
    for (const u of offsets) {
      for (const v of offsets) {
        const { x, z } = worldPoint(deck, deck.width * u, deck.depth * v)
        const first = decks.find((candidate) => lotDistance(candidate, x, z) <= 0)
        if (first) assert.equal(deckHeight(x, z), first.y, `deck corner at ${x}, ${z}`)
      }
    }
  }
})

test("all arrivals stand level at camp and tree trunks stay above the beach", () => {
  for (const { x, z } of spawns) assert.equal(elevation(x, z), CAMP_HEIGHT)
  for (const { x, z, height } of [TOWER, ARCH, BEACON, MILL]) assert.equal(elevation(x, z), height)
  for (const [x, z] of trees) assert.ok(inland(x, z) > 8 && elevation(x, z) > 0)
  assert.ok(elevation(430, -560) > CAMP_HEIGHT)
  assert.ok(elevation(0, 22) < CAMP_HEIGHT)
})

test("pastures undulate underfoot while exposed mountain slopes have deeper cuts", () => {
  // A planar slope has zero deviation at the midpoint of a two-metre chord,
  // irrespective of its gradient. Measure in both directions across each site.
  function unevenness(cx: number, cz: number) {
    let total = 0
    for (let x = cx - 7; x <= cx + 7; x++) {
      for (let z = cz - 7; z <= cz + 7; z++) {
        const height = elevation(x, z)
        total += Math.abs(height - (elevation(x - 1, z) + elevation(x + 1, z)) / 2)
        total += Math.abs(height - (elevation(x, z - 1) + elevation(x, z + 1)) / 2)
      }
    }
    return total / (15 * 15 * 2)
  }
  for (const [x, z] of [[-80, 128], [89, -61], [-185, 114]]) {
    const variation = unevenness(x, z)
    assert.ok(variation > 0.01 && variation < 0.04, `meadow at ${x}, ${z} has ${variation} m of relief`)
  }
  for (const [x, z] of [[-848, -573], [-851, 333], [631, 549], [-1121, -415]]) {
    assert.ok(unevenness(x, z) > 0.04, `lost hillside detail at ${x}, ${z}`)
  }
})

test("the shoreline follows sea level and the swimming boundary wraps the island", () => {
  for (let i = 0; i < 96; i++) {
    const angle = (i * 2 * Math.PI) / 96
    const dx = Math.sin(angle),
      dz = Math.cos(angle)
    const radius = 1 + inland(dx, dz)
    const point = (offset: number) => ({ x: dx * (radius + offset), z: dz * (radius + offset) })
    const waterline = elevation(radius * dx, radius * dz)
    if (bank(radius * dx, radius * dz) < 0) assert.ok(waterline < 0)
    else assert.ok(Math.abs(waterline) < 1e-6)
    assert.ok(canStand(point(-2)))
    const limit = swimBoundary(angle)
    const outside = Math.hypot(limit.x, limit.z) - radius
    assert.ok(outside >= SWIM_LIMIT - 1e-6)
    if (angle <= 1.62 || angle >= Math.PI) assert.ok(Math.abs(outside - SWIM_LIMIT) < 1e-6)
    assert.ok(canStand(point(outside - 0.1)))
    assert.ok(!canStand(point(outside + 0.1)))
  }
})

test("the river crosses the island, the pond is deep and the tower has an open entrance", () => {
  for (let z = -125; z <= 125; z += 1) assert.ok(elevation(riverX(z), z) < 0)
  assert.ok(elevation(POND.x, POND.z) < -1.5)
  assert.ok(!canStand({ x: TOWER.x + TOWER.radius, z: TOWER.z }))
  assert.ok(canStand({ x: TOWER.x, z: TOWER.z - TOWER.radius }))
})

test("movement slows on slopes and in deep water and allows swimming back to shore", () => {
  const forward = { x: 0, z: 1 }
  const stride = WALK_SPEED / 10
  const hill = { x: 0, z: 10 }
  move(hill, forward, 100)
  assert.ok(hill.z > 10 && hill.z < 10 + stride)
  const shore = inland(0, 1) + 1
  const player = { x: 0, z: shore - 2 }
  const swimSteps = Math.ceil((SWIM_LIMIT + 4) / (stride * 0.3))
  for (let i = 0; i < swimSteps; i++) move(player, forward, 100)
  assert.ok(player.z <= shore + SWIM_LIMIT && player.z > shore + SWIM_LIMIT - stride)
  const limit = player.z
  move(player, { x: 0, z: -1 }, 100)
  assert.ok(limit - player.z > 0 && limit - player.z < stride * 0.6)
  for (let i = 0; i < swimSteps && player.z > shore - 2; i++) move(player, { x: 0, z: -1 }, 100)
  assert.ok(elevation(player.x, player.z) > 0)
})

test("waves damp near the beach and buoyancy gives way to footing on land", () => {
  const deep = surfaceHeight(0, 46, -5, 1)
  const shallow = surfaceHeight(0, 46, 0, 1)
  assert.ok(Math.abs(deep) > Math.abs(shallow))
  assert.notEqual(surfaceHeight(0, 46, -5, 2), deep)
  let y = -5
  for (let frame = 0; frame < 120; frame++) y = floatHeight(-5, deep, y, 1 / 60)
  assert.ok(Math.abs(y - (deep - FLOAT_DEPTH)) < 0.001)
  assert.equal(floatHeight(-0.5, 0, y, 1 / 60), -0.5)
  assert.equal(floatHeight(3, 0, 3.1, 1 / 60), 3)
})
