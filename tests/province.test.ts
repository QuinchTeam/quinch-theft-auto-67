import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { test } from "node:test"
import { scenerySites } from "../client/src/world/landmarks.js"
import { meadowPatch } from "../client/src/world/vegetation/grass/clumps.js"
import { woodland } from "../client/src/world/vegetation/trees/species.js"
import { createRapids } from "../client/src/world/water/cascades.js"
import { surfaceHeight } from "../client/src/world/water/waves.js"
import { roadClear } from "../server/driving.js"
import { move } from "../server/movement.js"
import { WorldState } from "../server/state.js"
import { along } from "../shared/baguio/roads.js"
import { waterLevel } from "../shared/baguio/water.js"
import { chassisY } from "../shared/driving.js"
import { pansolTrail, tinagoTrail } from "../shared/geography.js"
import { crops, fieldAt, paddies } from "../shared/province/crops.js"
import { mayon, sandWidth } from "../shared/province/relief.js"
import { farmLanes, highways, ruralRoad } from "../shared/province/roads.js"
import {
  channel,
  crater,
  falls,
  hotSpring,
  islandRim,
  streams,
  taal,
  tinago,
  watercourse,
  whitewater,
} from "../shared/province/water.js"
import { bank, boulders, elevation, inland, trees } from "../shared/terrain.js"
import { canStand, canStep, type Point } from "../shared/world.js"

// Reference survey from 0f2c4ba. The reserved strip east of BGC includes
// the beach, tree variants, scales and strandline. Ignore sub-millimetre drift.
function surveyHash(samples: unknown) {
  const records = JSON.stringify(samples, (_, v) => (typeof v === "number" ? Math.round(v * 1e5) : v))
  return createHash("sha256").update(records).digest("hex")
}

test("the east BGC shore retains its original contours, forest and beach placements", () => {
  const east = (p: Point) => p.x >= 1670 && p.z >= 850
  const samples = []
  for (let z = 850; z <= 1940; z += 4) {
    for (let x = 1670; x <= 1900; x += 4) samples.push([inland(x, z), elevation(x, z), bank(x, z)])
  }
  assert.equal(surveyHash(samples), "05e08d9062ecc4ba1cea48958a08611510926f53104a909a64175716a837a138")
  const canopy = woodland.filter(east)
  const beach = scenerySites().filter(east)
  assert.equal(canopy.length, 244)
  assert.equal(beach.length, 361)
  assert.equal(surveyHash(canopy), "5d55951fb1a1aa1749e63b61b1e9339aa154769c716d2af562075111351e894c")
  assert.equal(surveyHash(beach), "7d9abf138b6e944d21c4d3582eacf5cf2f8de239c8b926d571fd894818955aef")
})

test("western capes add land without cutting into the old coast and leave long, level beaches", () => {
  const step = Math.PI / 1800
  let area = 0,
    strand = 0,
    beach = 0
  let previous: Point | undefined
  for (let i = 690; i <= 1530; i++) {
    const angle = -i * step,
      dx = Math.sin(angle),
      dz = Math.cos(angle)
    const oldRadius = inland(dx, dz, true) + 1
    const r = inland(dx, dz) + 1
    assert.ok(r >= oldRadius - 1e-6)
    area += ((r * r - oldRadius * oldRadius) * step) / 2
    const x = r * dx,
      z = r * dz
    const length = previous ? Math.hypot(x - previous.x, z - previous.z) : 0
    previous = { x, z }
    const width = sandWidth(x, z)
    if (width < 16) continue
    strand += length
    // Breaks at the lighthouse, the estuary and the headlands are intentional.
    const height = elevation(x - dx * 10, z - dz * 10)
    if (height >= 0.8 && height < 1.5) beach += length
  }
  assert.ok(area > 800_000)
  assert.ok(strand > 2000)
  assert.ok(beach > 1750)
})

test("both shoulders and centre of every rural road stay clear, walkable and dry", () => {
  const world = new WorldState()
  assert.ok(highways.reduce((sum, route) => sum + route.length, 0) > 13000)
  for (const route of highways) {
    const lanes = farmLanes.filter((l) => l.route === route)
    for (const side of [-0.29, 0, 0.29]) {
      let last: { x: number; y: number; z: number } | undefined
      for (const l of lanes) {
        const count = Math.ceil(l.length / 3)
        for (let i = 0; i < count; i++) {
          const { x, z, angle } = along(l, i / count, side * route.width)
          const y = chassisY(x, z)
          const where = route.name + " at " + [x, y, z]
          assert.ok(roadClear({ x, z, yaw: Math.PI / 2 - angle }, world), where)
          assert.ok(canStand({ x, z }) && canStep(x, z, y), where)
          assert.ok(waterLevel(x, z) < y - 0.13 && inland(x, z) > 24, where)
          assert.ok(Math.abs(y - l.y - (l.rise * i) / count) < 1.4, where)
          if (last) assert.ok(Math.abs(y - last.y) <= 0.36 * Math.hypot(x - last.x, z - last.z), where)
          last = { x, y, z }
        }
      }
    }
  }
})

test("both signed paths reach the water and return using ordinary walking input", () => {
  for (const walk of [tinagoTrail, pansolTrail]) {
    for (const path of [walk, walk.toReversed()]) {
      const player = { ...path[0] }
      for (const goal of path.slice(1)) {
        for (let tick = 0; tick < 500; tick++) {
          const dx = goal.x - player.x,
            dz = goal.z - player.z,
            gap = Math.hypot(dx, dz)
          if (gap < 0.18) break
          move(player, { x: dx / gap, z: dz / gap }, 40)
          assert.ok(
            waterLevel(player.x, player.z) < elevation(player.x, player.z),
            "Unexpected swim at " + JSON.stringify(player),
          )
        }
        assert.ok(
          Math.hypot(goal.x - player.x, goal.z - player.z) < 0.18,
          "Blocked at " + JSON.stringify(player),
        )
      }
    }
  }
})

test("the two volcanoes have distinct rims, elevated lakes and a dry Mayon crater", () => {
  for (const pool of [tinago, hotSpring, crater, { ...taal, x: taal.x + 96 }]) {
    assert.equal(waterLevel(pool.x, pool.z), pool.level)
    assert.ok(elevation(pool.x, pool.z) < pool.level - 1.5)
  }
  const centre = elevation(mayon.x, mayon.z)
  assert.ok(centre > 220 && waterLevel(mayon.x, mayon.z) < centre)
  for (let n = 0; n < 32; n++) {
    const angle = (n * Math.PI) / 16
    const height = (r: number) => elevation(mayon.x + r * Math.sin(angle), mayon.z + r * Math.cos(angle))
    assert.ok(height(mayon.rim) > centre + 16)
    assert.ok(height(100) > height(210) + 27)
  }
})

test("swimmers can walk over Taal's east and south rims and enter its inner lake", () => {
  for (const [u, v] of [
    [1 / 0.82, 0],
    [0, -1],
  ]) {
    const r = 1 - islandRim(crater.x + u, crater.z + v) + 6
    const start = { x: crater.x + u * r, z: crater.z + v * r }
    const p = { ...start }
    assert.equal(waterLevel(p.x, p.z), taal.level)
    assert.ok(elevation(p.x, p.z) < taal.level - 1)
    for (const goal of [crater, start]) {
      let high = 0
      for (let tick = 0; tick < 1000; tick++) {
        const dx = goal.x - p.x,
          dz = goal.z - p.z
        const distance = Math.hypot(dx, dz)
        if (distance < 0.18) break
        move(p, { x: dx / distance, z: dz / distance }, 40)
        high = Math.max(high, elevation(p.x, p.z))
      }
      assert.ok(high > crater.level + 3)
      assert.ok(Math.hypot(p.x - goal.x, p.z - goal.z) < 0.18)
      assert.equal(waterLevel(p.x, p.z), goal === crater ? crater.level : taal.level)
    }
  }
})

test("both rivers descend without a dry gap through every bend, fall and outlet", () => {
  for (const stream of streams) {
    const north = stream === "Tinago"
    let previous = north ? tinago.level : hotSpring.level
    for (let station = north ? -748 : 548; station <= (north ? -394 : 901); station += 0.5) {
      const { x, z, width, level } = channel(stream, station)
      assert.ok(level <= previous)
      previous = level
      for (const side of [-0.67, 0, 0.67]) {
        const u = north ? x : x + width * side,
          v = north ? z + width * side : z
        const course = watercourse(u, v)
        assert.ok(course && course.edge < -1)
        assert.equal(waterLevel(u, v), course.level)
        assert.ok(elevation(u, v) < course.level - 0.13, stream + " dry at " + [u, v])
      }
    }
    assert.equal(previous, 0)
  }
  assert.equal(falls.length, 17)
  for (const { base, drop, top } of falls) {
    const { x, z, level } = base
    assert.ok(top.level - level >= drop - 0.01)
    assert.ok(whitewater(watercourse(x, z)!, x, z) > 0.8)
  }
})

test("spray contacts use the local wave height and leave time for other splashes", () => {
  for (const { base } of falls) {
    const hits: number[][] = []
    const update = createRapids({
      splash(x, y, z, power) {
        hits.push([x, y, z, power])
      },
    })
    update(0, 0, 0, 1)
    assert.equal(hits.length, 0)
    for (const seconds of [2, 2.02, 2.05]) update(base.x, base.level, base.z, seconds)
    assert.equal(hits.length, 1)
    const [x, y, z, power] = hits[0]
    const bed = elevation(x, z)
    assert.equal(y, surfaceHeight(x, z, bed, 2))
    assert.ok(y > bed && power > 0 && power <= 2)
  }
})

test("ordinary trunks and boulders cannot balance on the lip of a waterfall", () => {
  let found = 0
  for (const { x, z, radius } of [...boulders, ...trees.map(([x, z]) => ({ x, z, radius: 2.5 }))]) {
    const river = watercourse(x, z)
    if (!river || river.edge > 40) continue
    found++
    const span = Math.max(1.6, radius)
    const ground = elevation(x, z)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      assert.ok(
        Math.abs(elevation(x + span * Math.sin(a), z + span * Math.cos(a)) - ground) <= span,
        river.kind + " near " + [x, z],
      )
    }
  }
  assert.ok(found > 100)
})

test("each crop yields a repeatable, progressively detailed patch inside its own field", () => {
  assert.ok(paddies.length >= 200)
  for (const crop of Object.keys(crops)) {
    const p = paddies.find(
      (f) => f.crop === crop && fieldAt(f.x, f.z)?.field === f && ruralRoad(f.x, f.z).gap > 18,
    )
    assert.ok(p, crop)
    const { x, z } = p
    let count = 0
    for (const tier of ["middle", "light", "near"] as const) {
      const g = meadowPatch(x, z, tier)
      assert.ok(g.indices.length >= count && g.indices.length > 90, crop + " " + tier)
      assert.ok(g.positions.every(Number.isFinite))
      assert.deepEqual(g, meadowPatch(x, z, tier))
      count = g.indices.length
    }
    assert.ok(count > meadowPatch(x, z, "middle").indices.length, crop)
  }
})
