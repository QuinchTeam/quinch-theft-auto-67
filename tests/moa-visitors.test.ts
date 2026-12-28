import assert from "node:assert/strict"
import { test } from "node:test"
import { mallVisitors } from "../client/src/world/districts/moa/visitors.js"
import { levelY, mallX, mallZ } from "../shared/moa/site.js"
import { intersectsStructure, upperSupport } from "../shared/passages.js"

test("visitors stay on supported decks and clear of counters, columns, atria and escalators", () => {
  const guests = mallVisitors()
  assert.ok(guests.length <= 76)
  assert.equal(new Set(guests.map((p) => p.look)).size, guests.length)
  for (const floor of [1, 2, 3, 4]) assert.ok(guests.some((p) => p.floor === levelY(floor)))
  const checked = new Set<string>()
  for (const { floor, path, speed, position } of guests) {
    // Each circuit has a fixed lane. One complete sweep covers every
    // staggered starting point, including both routes of a walking pair.
    const key = [floor, path.x, path.z, path.radius].join("/")
    if (checked.has(key)) continue
    checked.add(key)
    const length = 2 * Math.PI * path.radius
    const ice = Math.abs(floor - levelY(3) - 0.052) < 0.001
    for (let step = 0; step <= length; step += 0.43) {
      const { x, z, yaw } = position(step / (speed || 1))
      assert.ok(Number.isFinite(yaw))
      assert.ok(Math.hypot(x - path.x, z - path.z) <= path.radius + 0.001)
      assert.ok(Math.abs(upperSupport(x, z, floor) - floor) < 0.06, "Unsupported at " + [x, floor, z])
      assert.ok(
        !intersectsStructure(x, z, floor + 0.09, floor + 1.88, 0.45),
        "Obstructed at " + [x, floor, z],
      )
      if (ice) {
        assert.ok(Math.abs(x - mallX - 85) < 14.5)
        assert.ok(Math.abs(z - mallZ) < 25.5)
      }
    }
  }
})

test("visitors stay separated and skaters glide around both ends of the rink", () => {
  const guests = mallVisitors()
  const skaters = guests.filter((p) => p.floor > levelY(3) && p.floor < levelY(3) + 0.1)
  assert.ok(skaters.length >= 3)
  for (const skater of skaters) {
    const poses = Array.from({ length: 65 }, (_, t) => skater.position(t))
    assert.ok(poses.some(({ z }) => z < mallZ - 17))
    assert.ok(poses.some(({ z }) => z > mallZ + 17))
  }
  for (let t = 0; t < 360; t += 1.73) {
    const points = guests.map((p) => p.position(t))
    for (let i = 0; i < guests.length; i++)
      for (let j = 0; j < i; j++) {
        if (guests[i].floor !== guests[j].floor) continue
        const a = points[i],
          b = points[j]
        assert.ok((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 0.72 ** 2)
      }
  }
})
