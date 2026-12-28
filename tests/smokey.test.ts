import assert from "node:assert/strict"
import { test } from "node:test"
import { prompt } from "../client/src/input/interaction.js"
import { patches } from "../client/src/world/districts/smokey-mountain/district.js"
import { roadClear } from "../server/driving.js"
import { feet } from "../server/movement.js"
import { Simulation } from "../server/simulation.js"
import { Player, WorldState } from "../server/state.js"
import { climbTarget } from "../shared/climbing.js"
import { overlaps, worldPoint } from "../shared/plots.js"
import { yards } from "../shared/smokey/grade.js"
import {
  fenceRadius,
  gateWidth,
  haulLength,
  haulRoad,
  lookout,
  nearestCut,
  onRoad,
  slopePoint,
  slopeRadius,
  summit,
  summitDistance,
  summitGate,
  summitScope,
} from "../shared/smokey/route.js"
import {
  barriers,
  fenceHeight,
  fires,
  lookDeck,
  mounds,
  sealedRim,
  treesOnTip,
  yardParts,
} from "../shared/smokey/sites.js"
import { liftAt } from "../shared/surfaces.js"
import { elevation, trees } from "../shared/terrain.js"
import { canResume, canStand, canStep, type Point } from "../shared/world.js"

function hike(start: Point, saved?: number) {
  const p = new Player({
    name: "Hiker",
    x: start.x,
    z: start.z,
    stance: "stand",
    sprint: false,
    jump: 0,
    lift: liftAt(start.x, start.z, saved),
    climbing: false,
    weapon: 0,
    aiming: false,
    yaw: 0,
    pitch: 0,
  })
  const sim = new Simulation(new Map([["hiker", p]]), () => {})
  function tick(action: string, data = {}) {
    sim.input("hiker", { action, ...data })
    sim.step(50)
  }
  function walk(to: Point) {
    for (let n = 0; n < 300; n++) {
      const dx = to.x - p.x,
        dz = to.z - p.z,
        d = Math.hypot(dx, dz)
      if (d < 0.22) return
      tick("move", { x: dx / d, z: dz / d })
    }
    assert.fail("Path obstructed at " + [p.x, p.z] + " going to " + [to.x, to.z])
  }
  function climb(direction: number) {
    tick("climb", { yaw: direction > 0 ? 0 : Math.PI })
    assert.ok(p.climbing, "F must find the ladder")
    for (let i = 0; i < 320 && p.climbing; i++) tick("move", { x: 0, z: direction })
    assert.ok(!p.climbing && !p.jump, "Climber must land safely")
  }
  return { p, walk, climb, tick }
}

test("Smokey keeps its summit and merges into irregular foothills along the fence", () => {
  assert.equal(elevation(summit.x, summit.z), 316)
  const samples = 720
  let areaRatio = 0,
    shortest = Infinity,
    longest = 0
  for (let i = 0; i < samples; i++) {
    const angle = (2 * Math.PI * i) / samples
    const p = slopePoint(fenceRadius, angle)
    const r = summitDistance(p.x, p.z)
    shortest = Math.min(shortest, r)
    longest = Math.max(longest, r)
    areaRatio += (r / fenceRadius) ** 2 / samples
    assert.ok(Math.abs(slopeRadius(p.x, p.z) - fenceRadius) < 1e-6)
    const inside = slopePoint(fenceRadius - 0.01, angle)
    const outside = slopePoint(fenceRadius + 0.01, angle)
    const step = elevation(inside.x, inside.z) - elevation(outside.x, outside.z)
    assert.ok(Math.abs(step) < 0.03, "Shelf at the fence near " + JSON.stringify(p))
  }
  assert.ok(areaRatio > 1.65)
  assert.ok(longest - shortest > 120)
})

test("The KEEP OUT barrier has one traversable gap and no handholds, including at its seams", () => {
  const samples = 3600
  let entries = 0,
    open = 0,
    previous = canStand(summitGate)
  const empty = new WorldState()
  for (let i = 1; i <= samples; i++) {
    const a = (2 * Math.PI * i) / samples
    const { x, z } = slopePoint(fenceRadius, a)
    const pass = canStand({ x, z })
    if (pass) {
      assert.ok(Math.abs(x - summitGate.x) < gateWidth * 0.5 && z < summit.z)
      if (!previous) entries++
      open++
    } else {
      assert.ok(sealedRim(x, z, fenceHeight - 0.1) || Math.abs(x - summitGate.x) < gateWidth * 0.5)
    }
    previous = pass
  }
  assert.equal(entries, 1)
  const opening = (open * 2 * Math.PI * fenceRadius) / samples
  assert.ok(opening > 10 && opening < gateWidth)
  for (const b of barriers) {
    for (const s of [-1, 1]) {
      const p = worldPoint(b, 0, 0.92 * s)
      const y = elevation(p.x, p.z)
      assert.equal(climbTarget(p.x, p.z, y, -b.angle), undefined)
      assert.equal(climbTarget(p.x, p.z, y + 1.7, -b.angle, true), undefined)
    }
    assert.equal(canStand(b), false)
    assert.equal(roadClear({ ...b, yaw: -b.angle }, empty), false)
  }
})

test("The entire haul road clears walkers and the swept vehicle hull uphill and downhill", () => {
  const empty = new WorldState()
  assert.ok(haulLength > 1600)
  for (let d = -24; d < haulLength; d += 1.25) {
    const p = onRoad(d)
    if (d < 0) p.z += d
    assert.ok(canStand(p))
    assert.ok(canStep(p.x, p.z, elevation(p.x, p.z)))
    if (d >= 0) {
      assert.ok(nearestCut(p.x, p.z).distance < 0.001)
      assert.ok(Math.abs(elevation(p.x, p.z) - p.y) < 0.12)
    }
    for (const side of [-1, 1]) {
      const edge = onRoad(d, side * 3.4)
      assert.ok(canStand(edge), "Shoulder at " + d)
      const car = onRoad(d, side * 1.74)
      if (d < 0) car.z += d
      assert.ok(roadClear({ ...car, yaw: (side * Math.PI) / 2 - car.angle }, empty), "Chassis at " + d)
    }
  }
})

test("A running jump at an intact panel cannot slip through or grab it", () => {
  for (let i = 5; i < barriers.length; i += 23) {
    const panel = barriers[i],
      start = worldPoint(panel, 0, -3.2)
    assert.ok(canStand(start))
    const runner = hike(start)
    const step = { x: -panel.sin, z: panel.cos, sprint: true }
    for (let tick = 0; tick < 32; tick++) {
      runner.tick("move", step)
      if (tick === 3) runner.tick("jump")
      if (tick === 5) runner.tick("climb", { yaw: -panel.angle })
      assert.ok(!runner.p.climbing)
      assert.ok(slopeRadius(runner.p.x, runner.p.z) > fenceRadius)
    }
  }
})

test("A player can hike through the breach, climb 44 m, resume on the deck, descend and return", () => {
  const start = { x: summitGate.x, z: summitGate.z - 20 }
  const up = hike(start)
  for (const p of haulRoad) up.walk(p)
  up.walk(summit)
  assert.equal(feet(up.p), summit.height)
  up.climb(1)
  assert.equal(feet(up.p), lookout.height)
  up.walk(lookout)
  assert.ok(canResume(up.p))
  const down = hike(up.p, feet(up.p))
  assert.equal(feet(down.p), lookout.height)
  assert.equal(down.p.lift, 44)
  down.walk(worldPoint(lookDeck, 0, -4.56))
  down.climb(-1)
  assert.equal(feet(down.p), summit.height)
  for (const p of [...haulRoad].reverse()) down.walk(p)
  down.walk(start)
  assert.ok(canStand(down.p) && canResume(down.p))
})

test("The restored lookout edge can be approached and climbed down on each face", () => {
  assert.ok(canStep(summitScope.x, summitScope.z, lookout.height))
  assert.ok(!canStep(lookout.x + 2.91, lookout.z - 4.86, lookout.height))
  for (let i = 0; i < 4; i++) {
    const landing = worldPoint(
      lookDeck,
      3.4 * Math.sin((i * Math.PI) / 2),
      -3.4 * Math.cos((i * Math.PI) / 2),
    )
    assert.ok(climbTarget(landing.x, landing.z, lookout.height, 0)?.hang)
    const x = lookout.x + 4.56 * Math.sin(i * Math.PI * 0.5),
      z = lookout.z - 4.56 * Math.cos(i * Math.PI * 0.5)
    assert.equal(climbTarget(x, z, lookout.height, 0)?.hang, true)
    assert.ok(canStep(x, z, lookout.height))
    assert.equal(elevation(x, z) + liftAt(x, z, lookout.height), lookout.height)
  }
  assert.equal(climbTarget(lookout.x, lookout.z, lookout.height, 0), undefined)
})

test("The telescope is reachable on the deck and does not consume the ladder action below", () => {
  const viewer = hike(lookout, lookout.height)
  const state = new WorldState()
  viewer.walk({ x: summitScope.x - 0.35, z: summitScope.z - 0.56 })
  assert.equal(feet(viewer.p), lookout.height)
  assert.equal(prompt(viewer.p, state)?.key, "lens")
  assert.equal(prompt(hike(summit).p, state), undefined)
})

test("Yards follow the graded terraces and the open camp shelters have safe floor saves", () => {
  assert.equal(new Set(yards.map((p) => p.kind)).size, 14)
  for (const yard of yards) {
    for (const x of [-0.5, 0, 0.5])
      for (const z of [-0.5, 0, 0.5]) {
        const p = worldPoint(yard, x * yard.width, z * yard.depth)
        assert.ok(Math.abs(elevation(p.x, p.z) - yard.y) < 0.01, yard.name)
      }
  }
  for (const [index, p] of yardParts.entries()) {
    for (const q of yardParts.slice(0, index))
      assert.ok(!overlaps(p, q, 0.1), p.site.name + " " + p.kind + " / " + q.kind)
    if (p.kind !== "hut") continue
    const floor = worldPoint(p, 0.32, -0.48)
    assert.ok(canStand(floor) && canResume(floor))
    assert.equal(liftAt(floor.x, floor.z, p.site.y), 0)
    assert.ok(!canStand(worldPoint(p, 0, p.depth * 0.48)))
    assert.ok(!canStand(worldPoint(p, -1.3, 1.3)))
    const scout = hike(worldPoint(p, 0.32, -p.depth / 2 - 0.53))
    scout.walk(floor)
  }
})

test("The snowfield and last 17 metres remain level, quiet and free of scattered debris", () => {
  for (let a = 0; a < 360; a += 5)
    for (let r = 0; r <= 17; r++) {
      const x = summit.x + Math.sin(a) * r,
        z = summit.z + Math.cos(a) * r
      assert.ok(Math.abs(elevation(x, z) - summit.height) < 0.001)
    }
  assert.ok(mounds.length >= 500 && mounds.some((h) => h.y > 225))
  assert.ok(
    treesOnTip.some((t) => t.leaf) &&
      treesOnTip.some((t) => t.fallen) &&
      treesOnTip.some((t) => !t.leaf && !t.fallen),
  )
  assert.ok(fires.length > 12)
  assert.ok([...mounds, ...treesOnTip, ...fires].every((p) => summitDistance(p.x, p.z) > 25))
  assert.ok(trees.every(([x, z]) => slopeRadius(x, z) > fenceRadius))
})

test("Mountain models and sign faces stay finite as the detail level changes", () => {
  const names = new Set<string>()
  for (const patch of patches) {
    if (names.has(patch.name)) continue
    names.add(patch.name)
    for (const detail of [0, 1, 2] as const) {
      const model = patch.model(detail)
      for (const g of [model.g, model.labels]) {
        assert.equal(g.normals.length, g.positions.length, patch.name)
        assert.equal(g.colors.length / 4, g.positions.length / 3, patch.name)
        assert.ok(g.positions.every(Number.isFinite) && g.normals.every(Number.isFinite), patch.name)
        assert.ok(
          g.indices.every((i) => i >= 0 && i < g.positions.length / 3),
          patch.name,
        )
      }
    }
  }
  for (const site of yards) assert.ok(names.has(site.name))
})
