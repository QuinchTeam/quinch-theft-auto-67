import assert from "node:assert/strict"
import { test } from "node:test"
import { dives, palawanAddress, palawanSites, palawanView, pickPalawan } from "../client/src/ui/map/palawan-map.js"
import { islands, onPalawan } from "../shared/palawan/coast.js"
import { elevation, inland } from "../shared/terrain.js"
import { canResume, canStand, canStep, insideWorld } from "../shared/world.js"

test("the Palawan chart selects accessible destinations from both mainland piers to the outer islands", () => {
  const names = new Set<string>()
  for (const p of [...palawanSites, ...dives]) {
    const u = 0.5 + (p.x - palawanView.x) / (2 * palawanView.radius)
    const v = 0.5 - (p.z - palawanView.z) / (2 * palawanView.radius)
    assert.ok(u > 0 && u < 1 && v > 0 && v < 1, p.name)
    assert.equal(pickPalawan(u, v), p.name)
    assert.ok(!names.has(p.name), p.name)
    names.add(p.name)
    assert.ok(canResume(p), p.name)
    assert.ok(palawanAddress(p.x, p.z), p.name)
  }
  assert.equal(pickPalawan(0, 0), "")
})

test("each gem marker leads to open water deep enough to enter the passage", () => {
  assert.equal(dives.length, 3)
  for (const { x, z, name } of dives) {
    assert.ok(elevation(x, z) < -7.5, name)
    assert.ok(canStep(x, z, -7.36), name)
    assert.equal(palawanAddress(x, z, 6)?.neighborhood, name)
    assert.equal(palawanAddress(x, z, 6)?.detail, "Underwater passage")
  }
})

test("each island has dry walkable land and a low beach inside the sailing boundary", () => {
  for (const island of islands) {
    const p = island.land[0]
    let shore = 0, dry = 0
    for (let i = -p.rx; i <= p.rx; i += 5) {
      for (let j = -p.rz; j <= p.rz; j += 5) {
        if ((i / p.rx) ** 2 + (j / p.rz) ** 2 > 1) continue
        const x = p.x + i * p.cos - j * p.sin
        const z = p.z + i * p.sin + j * p.cos
        if (!onPalawan(x, z)) continue
        assert.ok(insideWorld(x, z), island.name)
        const h = elevation(x, z)
        if (h <= 0 || !canStand({ x, z })) continue
        if (inland(x, z) < 12 && h < 2.5) shore++
        dry++
      }
    }
    assert.ok(dry > 20, island.name + " needs accessible land")
    assert.ok(shore > 4, island.name + " needs a strand")
  }
})
