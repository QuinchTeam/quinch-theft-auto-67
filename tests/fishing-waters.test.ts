import assert from "node:assert/strict"
import { test } from "node:test"
import { lake, waterLevel } from "../shared/baguio/water.js"
import { basins } from "../shared/basins.js"
import { fishById, fishSpecies, fishingWaters, type FishingWater } from "../shared/fish.js"
import { castTarget, fishingWater, rollFish } from "../shared/fishing.js"
import { FORDS, inland, LAND_RADIUS, POND, riverHalfWidth, riverX, SEA_EAST, swimBoundary } from "../shared/geography.js"
import { palawanMoorings } from "../shared/palawan/ports.js"
import { channel, crater, hotSpring, taal } from "../shared/province/water.js"
import { elevation } from "../shared/terrain.js"
import { insideWorld, type Point } from "../shared/world.js"

const coast = 1 + inland(0, 1)
const samples: Record<FishingWater, Point> = {
  pond: POND,
  burnham: lake,
  taal: { x: taal.x + 110, z: taal.z },
  streams: channel("Tinago", -535),
  river: { x: riverX(0), z: 0 },
  reef: palawanMoorings[2],
  shore: { x: 0, z: coast + 8 },
  sea: { x: 0, z: coast + 120 },
  ocean: { x: 0, z: coast + 335 },
}

test("thirty unique fish have distinct market entries and five different legendary meals", () => {
  assert.equal(fishSpecies.length, 30)
  assert.equal(new Set(fishSpecies.map((fish) => fish.name)).size, 30)
  assert.deepEqual(["normal", "rare", "legendary"].map((r) => fishSpecies.filter((f) => f.rarity === r).length), [15, 10, 5])
  assert.deepEqual(fishSpecies.flatMap((f) => f.buff ?? []).sort(), ["guard", "leap", "regen", "speed", "strength"])
  for (const f of fishSpecies) {
    assert.equal(fishById(f.id), f)
    assert.equal(!!f.buff, f.rarity === "legendary")
    assert.ok(f.price > 0 && Number.isSafeInteger(f.price) && f.heal > 0 && f.heal % 2 === 0)
    assert.ok(f.description && f.habitat && /^#[\da-f]{6}$/i.test(f.color))
  }
  assert.equal(fishById("constructor"), undefined)
})

test("each species can bite in its journal habitat, with the same rarity odds at every cast", () => {
  const all = new Set<string>()
  for (const [key, { x, z }] of Object.entries(samples)) {
    const water = fishingWater(x, z)
    assert.ok(water)
    assert.equal(water, key)
    const table = fishSpecies.filter((fish) => fish.habitat === fishingWaters[water])
    const draws = { normal: 0, rare: 0, legendary: 0 }
    for (let i = 0; i < 100; i++) {
      for (const choice of [0, 0.999]) {
        let first = true
        const fish = rollFish(x, z, () => {
          if (!first) return choice
          first = false
          return i / 100
        })
        assert.ok(fish && table.includes(fish), key)
        all.add(fish.id)
        draws[fish.rarity]++
      }
    }
    const legendary = table.some((f) => f.rarity === "legendary") ? 6 : 0
    assert.deepEqual(draws, { normal: 150, rare: 50 - legendary, legendary })
  }
  assert.equal(all.size, 30)
  const other = channel("Pansol", 755)
  assert.equal(fishingWater(other.x, other.z), "streams")
})

test("the line reaches from banks and boat seats, but skips dry land, fords, pools and chart edges", () => {
  for (const [x, z, yaw, habitat] of [
    [POND.x + 101, POND.z, -Math.PI / 2, "pond"],
    [lake.x - 96, lake.z, Math.PI / 2, "burnham"],
    [riverX(0) - riverHalfWidth(0) - 1, 0, Math.PI / 2, "river"],
    [0, coast - 1, 0, "shore"],
  ] as const) {
    const spot = castTarget(x, elevation(x, z), z, yaw)
    assert.ok(spot)
    assert.equal(fishingWater(spot.x, spot.z), habitat)
    assert.equal(spot.y, waterLevel(spot.x, spot.z))
    assert.equal(castTarget(x, elevation(x, z) + 10, z, yaw), undefined)
  }
  const { x, z } = samples.ocean
  assert.ok(insideWorld(x, z))
  assert.equal(castTarget(x, -0.22, z, 0)?.z, z + 12)
  const edge = swimBoundary(0)
  assert.equal(castTarget(0, 0, edge.z - 1, 0), undefined)
  assert.equal(castTarget(0, 0, edge.z - 8, 0)?.z, edge.z)
  assert.equal(castTarget(0, 24, 3, Math.PI / 2), undefined)
  for (const site of [basins.amihan, basins.spring, hotSpring, crater, { x: riverX(FORDS[0]), z: FORDS[0] }]) {
    assert.equal(rollFish(site.x, site.z, Math.random), undefined)
  }
})

test("the rendered wave grid includes every navigable point outside the old sea limit", () => {
  let beyondOldGrid = false
  for (let i = 0; i < 4096; i++) {
    const { x, z } = swimBoundary(i * Math.PI / 2048)
    if (x > LAND_RADIUS) beyondOldGrid = true
    assert.ok(x < SEA_EAST && x > -LAND_RADIUS && Math.abs(z) < LAND_RADIUS)
  }
  assert.ok(beyondOldGrid)
})
