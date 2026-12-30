import assert from "node:assert/strict"
import { test } from "node:test"
import { gridIndex, terrainTiles } from "../client/src/world/terrain/grid.js"
import { move } from "../server/movement.js"
import {
  ARCH,
  BEACON,
  FORDS,
  LAND_RADIUS,
  SEA_EAST,
  MILL,
  SUMMIT,
  SWIM_LIMIT,
  WORLD_SIZE,
  TOWER,
  inland,
  monuments,
  riverHalfWidth,
  riverX,
  trailDistance,
  trails,
  trailWidth,
} from "../shared/geography.js"
import { segments } from "../shared/paths.js"
import { boulders, elevation, nearby, trees } from "../shared/terrain.js"
import { blocked, canStand } from "../shared/world.js"

test("the new bay spans 4.21 by 3.14 km with room for the offshore swim", () => {
  let east = 0,
    west = 0,
    north = 0,
    south = 0
  for (let i = 0; i < 3600; i++) {
    const a = (2 * Math.PI * i) / 3600,
      dx = Math.sin(a),
      dz = Math.cos(a)
    const radius = inland(dx, dz) + 1
    assert.ok(radius + SWIM_LIMIT < WORLD_SIZE)
    assert.ok(Math.max(Math.abs(dx), Math.abs(dz))*radius < LAND_RADIUS)
    west = Math.min(west, dx * radius)
    east = Math.max(east, dx * radius)
    north = Math.max(north, dz * radius)
    south = Math.min(south, dz * radius)
  }
  assert.ok(Math.abs(east - west - 4214) < 1)
  // The coves of Manila Bay cut back the former northernmost headland.
  assert.ok(Math.abs(north - south - 3136) < 1)
})

test("over 8 km of marked trails stay clear and shallow enough to walk on either side", () => {
  let length = 0
  const margin = trailWidth / 2 - 0.32
  for (const s of segments(trails)) {
    const distance = Math.sqrt(s.length2)
    length += distance
    const steps = Math.ceil(distance / 0.5)
    for (let i = 0; i <= steps; i++) {
      const u = s.x + (s.dx * i) / steps,
        v = s.z + (s.dz * i) / steps
      assert.ok(trailDistance(u, v) < 0)
      for (const side of [-margin, 0, margin]) {
        const x = u + (side * s.dz) / distance,
          z = v - (side * s.dx) / distance
        assert.ok(canStand({ x, z }) && elevation(x, z) > -0.45, `Blocked path at ${x}, ${z}`)
      }
    }
  }
  assert.ok(length > 8000)
})

test("both fords cross the full river on foot, with deep swimming water on either side", () => {
  for (const z of FORDS) {
    const center = riverX(z)
    assert.ok(elevation(center, z) < 0)
    assert.ok(elevation(riverX(z - 26), z - 26) < -1.5)
    assert.ok(elevation(riverX(z + 26), z + 26) < -1.5)
    const bank = riverHalfWidth(z) + 6
    const walker = { x: center - bank, z }
    for (let i = 0; i < 360 && walker.x < center + bank; i++) {
      assert.ok(elevation(walker.x, z) > -0.45)
      move(walker, { x: 1, z: 0 }, 100)
    }
    assert.ok(walker.x >= center + bank)
  }
})

test("landmarks sit on level sites, block shots and leave their passages open", () => {
  for (const site of [MILL, BEACON, ARCH, TOWER, SUMMIT]) assert.equal(elevation(site.x, site.z), site.height)
  for (const m of monuments) {
    assert.ok(!canStand(m))
    assert.ok(blocked(m.x, m.z, m.top - 0.5))
    assert.ok(!blocked(m.x, m.z, m.top + 2))
  }
  assert.ok(canStand(SUMMIT) && canStand(ARCH))
  assert.ok(blocked(ARCH.x, ARCH.z, 20))
  assert.ok(!blocked(ARCH.x, ARCH.z, 12))
  for (let d = 0; d <= 8; d += 0.25) assert.ok(canStand({ x: TOWER.x, z: TOWER.z - d }))
})

test("the collision grid includes trunks and rocks across cell boundaries", () => {
  for (const tree of trees) {
    const [x, z] = tree
    assert.ok(nearby(x + 0.79, z - 0.79).trees.includes(tree))
    assert.ok(blocked(x - 0.79, z))
  }
  for (const rock of boulders) {
    const { x, z, radius } = rock
    assert.ok(nearby(x - radius, z + radius).boulders.includes(rock))
    assert.ok(blocked(x, z - radius))
  }
})

test("terrain tiles cover the island once and share the same edge vertices at every level", () => {
  for (const [x, z] of [
    [-2, -3],
    [0, 0],
    [79, 80],
    [534, 477],
    [-1100, 154],
    [550, -1032],
    [956, 1320],
    [1630, 1760],
    [-1544, 1822],
    [-732, 1320],
    [2740, 1540],
  ]) {
    const tiles = terrainTiles(x, z)
    assert.equal(
      tiles.reduce((area, t) => area + t.size ** 2, 0),
      (LAND_RADIUS + SEA_EAST) * (LAND_RADIUS * 2),
    )
    // 8 by 8 coarse tiles, with at most nine subdivisions at each of five levels.
    // One extra east column covers the new deep-water fishing grounds.
    assert.ok(tiles.length <= ((LAND_RADIUS + SEA_EAST) / 640) * (2 * LAND_RADIUS / 640) + 9 * 3 * 5)
    assert.ok(
      tiles.some((t) => t.size === 20 && x >= t.x && x < t.x + t.size && z >= t.z && z < t.z + t.size),
    )
    for (const n of [28, 48]) {
      const edges = new Map<string, number>()
      for (const t of tiles) {
        function edgeIndex(i: number, j: number) {
          const k = gridIndex(i, j, n, t.stitch)
          return [t.x * n + t.size * (k % (n + 1)), t.z * n + t.size * Math.floor(k / (n + 1))]
        }
        function count(a: number[], b: number[]) {
          if (a[0] === b[0] && a[1] === b[1]) return
          if (a[0] === b[0] && (a[0] === -LAND_RADIUS * n || a[0] === SEA_EAST * n)) return
          if (a[1] === b[1] && Math.abs(a[1]) === LAND_RADIUS * n) return
          const key = a.join(",") + "/" + b.join(",")
          edges.set(key, (edges.get(key) ?? 0) + 1)
        }
        for (let j = 0; j < n; j++)
          for (const i of [0, n]) {
            count(edgeIndex(i, j), edgeIndex(i, j + 1))
            count(edgeIndex(j, i), edgeIndex(j + 1, i))
          }
      }
      for (const [edge, hits] of edges) assert.equal(hits, 2, `Mismatched terrain edge ${edge}`)
    }
  }
})
