import { test } from "node:test"
import assert from "node:assert/strict"
import {
  mallDestinations,
  mallDoors,
  mallEntry,
  mallIndex,
  mallLevel,
  mallSites,
  mallView,
  pickMall,
} from "../client/src/ui/map/mall-directory.js"
import { mallPathfinder } from "../client/src/ui/map/mall-route.js"
import { islandMap, pickIsland } from "../client/src/ui/map/minimap.js"
import { routeFor } from "../client/src/ui/map/route-guide.js"
import { rideStations } from "../shared/by-the-bay/layout.js"
import { shops, shopCeiling } from "../shared/moa/retail.js"
import { atMall, levelY } from "../shared/moa/site.js"
import { footing } from "../shared/surfaces.js"
import { canStep } from "../shared/world.js"
import { cameraReach } from "../client/src/camera/collision.js"

test("island and store pins agree with all floor plans and ride stations", () => {
  assert.equal(mallDoors.length, shops.length)
  assert.equal(mallDestinations.size, mallSites.length + shops.length)
  const indexed = mallIndex.flatMap((g) => g.stops.map((s) => s.name))
  assert.equal(indexed.length, mallDestinations.size)
  assert.deepEqual(new Set(indexed), new Set(mallDestinations.keys()))
  assert.equal(
    pickIsland(
      0.5 + (mallEntry.x - islandMap.x) / (2 * islandMap.radius),
      0.5 - (mallEntry.z - islandMap.z) / (2 * islandMap.radius),
    ),
    mallEntry.name,
  )
  for (const station of rideStations) {
    const { x, z, name } = station
    assert.deepEqual(mallDestinations.get(name), { x, z, name, floor: 1 })
    assert.equal(routeFor(name, { x: 0, z: -3 })?.at(-1), mallEntry)
  }
  for (const { shop, name, floor } of mallDoors) {
    const { x, z } = atMall(shop.u, shop.v),
      y = levelY(floor)
    assert.equal(mallLevel(y), floor)
    assert.equal(
      pickMall(
        0.5 + (x - mallView.x) / (2 * mallView.radius),
        0.5 - (z - mallView.z) / (2 * mallView.radius),
        floor,
      ),
      name,
    )
    const camera = cameraReach(x, y + 1.6, z, 0, 6, 0)
    assert.ok(camera > 0.48 && 1.6 + 6 * camera < shopCeiling(floor), name + " camera passes the ceiling")
    for (let i = -shop.d / 2 - 2; i <= shop.d / 2 - 3.5; i += 0.21) {
      const dx = x - Math.sin(shop.angle) * i,
        dz = z + Math.cos(shop.angle) * i
      assert.ok(canStep(dx, dz, y), name + " needs a clear door and centre aisle")
    }
  }
})

test("follow every directory route from the Globe entrance on the actual collision surfaces", () => {
  const find = mallPathfinder()
  const walked = new Set<string>()
  for (const [name, to] of mallDestinations) {
    const path = find(mallEntry, 1, to)
    assert.ok(path.length > 1, name + " missing walking route")
    assert.deepEqual(path.at(-1), to)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      const key = [a.x, a.z, a.floor, b.x, b.z, b.floor].join()
      if (walked.has(key)) continue
      walked.add(key)
      const n = Math.max(1, Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) * 3))
      let feet = levelY(a.floor)
      for (let j = 0; j <= n; j++) {
        const x = a.x + ((b.x - a.x) * j) / n,
          z = a.z + ((b.z - a.z) * j) / n
        if (!canStep(x, z, feet)) assert.fail(name + " blocked at " + [x, z, feet].join(","))
        const next = footing(x, z, undefined, feet)
        if (Math.abs(next - feet) > 0.39) assert.fail(name + " crosses a drop at " + [x, z, feet].join(","))
        feet = next
      }
      assert.ok(Math.abs(feet - levelY(b.floor)) < 0.39, name + " misses landing " + key)
    }
  }
})
