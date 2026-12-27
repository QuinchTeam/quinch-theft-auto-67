import assert from "node:assert/strict"
import { test } from "node:test"
import { move } from "../server/movement.js"
import { bank, boulders, buildings, elevation, inland, riverX, trees } from "../shared/terrain.js"
import { villageEntry } from "../shared/geography.js"
import { segments } from "../shared/paths.js"
import { roads, roadside } from "../shared/streets.js"
import { climbTarget } from "../shared/climbing.js"
import { footing } from "../shared/surfaces.js"
import {
  lotDistance,
  nearbyLots,
  overlaps,
  parking,
  roofHeight,
  upperFloor,
  villageClearance,
  walks,
  walkWidth,
  worldPoint,
} from "../shared/village.js"
import { blocked, canStand } from "../shared/world.js"

test("the camp trail reaches the entire road network on both riverbanks", () => {
  const key = (x: number, z: number) => x.toFixed(4) + "," + z.toFixed(4)
  const visited = new Set([key(villageEntry.x, villageEntry.z)])
  const remaining = new Set(roads)
  let count = Infinity
  while (remaining.size < count) {
    count = remaining.size
    for (const s of remaining) {
      const a = key(s.x, s.z),
        b = key(s.x + s.dx, s.z + s.dz)
      if (visited.has(a) || visited.has(b)) {
        visited.add(a).add(b)
        remaining.delete(s)
      }
    }
  }
  assert.equal(remaining.size, 0)
  assert.ok(roads.some((s) => s.width < 2) && roads.some((s) => s.width > 8))
  assert.ok(roads.some((s) => s.sidewalk === 3) && roads.some((s) => !s.sidewalk))
  assert.equal(roads.filter((s) => s.type === "bridge").length, 2)
  for (const s of roads) {
    const margin = s.width / 2 - 0.32
    const length = Math.sqrt(s.length2),
      steps = Math.ceil(length / 0.32)
    for (let i = 0; i <= steps; i++)
      for (const side of [-margin, 0, margin]) {
        const { x, z } = roadside(s, (length * i) / steps, side)
        assert.ok(footing(x, z) > 0 && canStand({ x, z }), `Blocked lane ${s.id} at ${x}, ${z}`)
      }
  }
  for (const [x, z] of trees) assert.ok(villageClearance(x, z) > 1)
  for (const rock of boulders) assert.ok(villageClearance(rock.x, rock.z) > rock.radius)
})

test("rotated walls block movement and arrows can clear the roofs", () => {
  for (const house of buildings) {
    const { x, z, sin, cos } = house
    assert.ok(!canStand(house))
    const height = house.y + roofHeight(house, x, z) - elevation(x, z)
    assert.ok(blocked(x, z, height - 0.1))
    assert.ok(!blocked(x, z, height + 0.1))
    const distance = house.depth / 2 + 0.6
    const front = { x: x + sin * distance, z: z - cos * distance }
    assert.ok(canStand(front), `Obstructed doorway at ${x}, ${z}`)
    for (let i = 0; i < 8; i++) move(front, { x: -sin, z: cos }, 50)
    assert.ok((front.x - x) * sin - (front.z - z) * cos > house.depth / 2)
  }
})

test("full-size houses have a clear paved approach from the lane to each front door", () => {
  assert.ok(buildings.length > 1500)
  for (const [index, house] of buildings.entries()) {
    const path = walks[index],
      door = path[0],
      end = path.at(-1)!
    assert.ok(Math.abs(lotDistance(house, door.x, door.z)) < 0.001)
    assert.ok(Math.abs(elevation(door.x, door.z) - house.y) < 0.3)
    const s = roads[house.road]
    assert.ok(Math.abs((end.x - s.x) * s.dz - (end.z - s.z) * s.dx) < 0.001)
    const start = worldPoint(house, 0, -house.depth / 2 - 0.6)
    assert.ok(climbTarget(start.x, start.z, elevation(start.x, start.z), -house.angle))
    if (house.terrace) {
      const upper = upperFloor(house)
      const { x, z } = worldPoint(house, upper.x, upper.z - upper.depth / 2 - 0.58)
      const top = climbTarget(x, z, footing(x, z), -house.angle)
      assert.ok(top && top.y >= house.y + house.eaves)
    }
    for (const line of segments([path])) {
      const length = Math.sqrt(line.length2)
      assert.ok(length > 0)
      const half = walkWidth / 2 - 0.32
      for (let step = 0.4; step <= length; step += 0.22) {
        for (const side of [-half, 0, half]) {
          const x = line.x + (step * line.dx + side * line.dz) / length
          const z = line.z + (step * line.dz - side * line.dx) / length
          assert.ok(canStand({ x, z }), `Blocked front walk at ${x}, ${z}`)
        }
      }
    }
  }
})

test("coastal homes span the southern shore and join along the river without overlapping", () => {
  let connected = 0
  for (const b of buildings) {
    assert.ok(b.z < -560 && inland(b.x, b.z) > 0 && b.floor >= 3.8)
    if (b.river) assert.ok(bank(b.x, b.z) < 75 && b.storeys <= 3)
    for (const other of nearbyLots(b.x, b.z)) {
      if (b.id >= other.id) continue
      assert.ok(!overlaps(b, other), `overlapping lots ${b.id}, ${other.id}`)
      if (b.river && other.river && overlaps(b, other, 0.01)) connected++
    }
  }
  assert.ok(connected > 80)
  assert.ok(buildings.some((b) => b.stilt))
  for (const side of [-1, 1]) {
    const homes = buildings.filter((b) => (b.x - riverX(b.z)) * side > 0)
    assert.ok(homes.length > 400)
    assert.ok(homes.some((b) => b.z > -620) && homes.some((b) => b.z < -1010))
    for (const storeys of [1, 2, 3, 4, 5]) assert.ok(homes.some((b) => b.storeys === storeys))
    for (const fence of ["wall", "scrap"]) assert.ok(homes.some((b) => b.fence === fence))
  }
})

test("parked jeepneys occupy free frontage and leave their road open", () => {
  assert.ok(parking.length > 0)
  for (const bay of parking) {
    const s = roads[bay.road]
    assert.equal(s.type, "avenue")
    assert.ok(!canStand(bay))
    for (const b of nearbyLots(bay.x, bay.z)) assert.ok(!overlaps(bay, b))
    const curb = worldPoint(bay, 0, bay.depth / 2 + 0.44)
    assert.ok(canStand(curb))
  }
})
