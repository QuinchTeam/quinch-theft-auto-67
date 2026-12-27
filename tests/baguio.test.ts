import assert from "node:assert/strict"
import { test } from "node:test"
import { baguioAddress, destinations, districtMap, guidePick, shopDoors } from "../client/src/ui/map/baguio-map.js"
import { features } from "../client/src/world/districts/baguio/district.js"
import { cameraReach } from "../client/src/camera/collision.js"
import { Geometry } from "../client/src/rendering/geometry.js"
import { advanceMissile, fireMissile } from "../server/combat.js"
import { feet } from "../server/movement.js"
import { Simulation } from "../server/simulation.js"
import { Player } from "../server/state.js"
import { marketRows, overlook, stairTreads, swans, vendors } from "../shared/baguio/city.js"
import { churchLevel, landmarks, properties, ridgeStairs, skyBell, stops } from "../shared/baguio/grade.js"
import { along, cut, highway, kennonLength, lanes, station } from "../shared/baguio/roads.js"
import { furnished } from "../shared/baguio/shops.js"
import { afloat, FLOAT_DEPTH, lake, lakeShore, parkLevel, waterLevel } from "../shared/baguio/water.js"
import { ceiling } from "../shared/passages.js"
import { lotDistance, overlaps, plot, worldPoint } from "../shared/plots.js"
import { deckHeight, footing, liftAt } from "../shared/surfaces.js"
import { elevation, trees } from "../shared/terrain.js"
import { canResume, canStand, canStep } from "../shared/world.js"
import { mangostanX } from "../shared/geography.js"

function visit(x: number, z: number) {
  const p = new Player({
    name: "Hiker",
    x,
    z,
    stance: "stand",
    sprint: false,
    jump: 0,
    lift: liftAt(x, z),
    climbing: false,
    weapon: 0,
    aiming: false,
    yaw: 0,
    pitch: 0,
  })
  const sim = new Simulation(new Map([["h", p]]), () => {})
  return { p, sim }
}

// Exercise the same short steps and gravity ticks used by the real multiplayer room.
function travel(x: number, z: number, toX: number, toZ: number) {
  const { p, sim } = visit(x, z)
  const length = Math.hypot(toX - x, toZ - z)
  const dir = { x: (toX - x) / length, z: (toZ - z) / length }
  for (let i = 0; i < length * 8; i++) {
    sim.input("h", { action: "move", sprint: true, ...dir })
    sim.step(50)
    if (Math.hypot(p.x - toX, p.z - toZ) < 0.48) return p
  }
  assert.fail(`Blocked at ${p.x}, ${p.z} en route to ${toX}, ${toZ}`)
}

test("Kennon Road climbs from the ford to Victory Circle with clear lanes through the rock gallery", () => {
  assert.ok(kennonLength > 1500 && highway.width >= 18 && highway.walk >= 3)
  assert.ok(station(kennonLength).x > 1200)
  assert.ok(stops.some((s) => s.id === "lion") && stops.some((s) => s.id === "gate"))
  for (let d = 0; d < kennonLength; d += 1) {
    for (const offset of [-9, -4, 0, 4, 9]) {
      const p = station(d, offset)
      assert.ok(canStand(p), `Kennon Road at ${d} m, offset ${offset}`)
      assert.ok(Math.abs(elevation(p.x, p.z) - cut(p.x, p.z).level) < 0.2)
    }
  }
  travel(mangostanX, -574, mangostanX, -521)
})

test("the streets connect without blocked centre lines or cliff edges", () => {
  assert.ok(lanes.reduce((n, l) => n + l.length, 0) > 19000)
  for (const lane of lanes) {
    if (!lane.route.walk) continue
    const n = Math.ceil(lane.length)
    let last = elevation(lane.x, lane.z)
    for (let i = 0; i <= n; i++) {
      const p = along(lane, i / n)
      const h = elevation(p.x, p.z)
      const where = lane.route.name + " at " + p.x + ", " + p.z
      assert.ok(canStand(p), where)
      assert.ok(Math.abs(h - last) < 0.43, where)
      last = h
    }
  }
  travel(1220, -324, 1220, 246)
})

test("named plots clear their neighbours, trees and civic landmarks", () => {
  assert.ok(properties.length >= 150)
  assert.equal(new Set(properties.map((b) => b.name)).size, properties.length)
  for (const [i, b] of properties.entries()) {
    assert.equal(elevation(b.x, b.z), b.y, b.name)
    for (const other of [...properties.slice(i + 1), ...Object.values(landmarks)]) {
      assert.ok(!overlaps(b, other, 1), b.name + " meets " + other.name)
    }
    assert.ok(
      trees.every(([x, z]) => lotDistance(b, x, z) > 1),
      b.name,
    )
  }
})

test("the Baguio guide points to reachable destinations and the correct side of each shop", () => {
  assert.equal(shopDoors.length, properties.filter((b) => b.open).length)
  for (const p of destinations.values()) {
    const u = 0.5 + (p.x - districtMap.x) / (2 * districtMap.radius)
    const v = 0.5 - (p.z - districtMap.z) / (2 * districtMap.radius)
    assert.ok(u > 0 && u < 1 && v > 0 && v < 1, p.name)
    assert.equal(guidePick(u, v), p.name)
    assert.ok(canStand(p), p.name)
  }
  for (const door of shopDoors) {
    const b = properties.find((p) => p.name === door.name)!
    const start = worldPoint(b, 0, -b.depth / 2 - 1.8)
    assert.equal(door.x, start.x)
    assert.equal(door.z, start.z)
  }
  assert.equal(guidePick(0, 0), "")
})

test("each shop has a distinct walkable interior, signed entrance, solid walls and a supported roof", () => {
  const open = properties.filter((b) => b.open)
  assert.ok(open.length >= 24)
  const layouts = new Set<string>()
  for (const b of open) {
    assert.equal(baguioAddress(b.x, b.z)?.detail, b.name)
    const fittings = furnished(b)
    layouts.add(JSON.stringify(fittings.map((o) => [o.type, o.x, o.z])))
    for (const [i, a] of fittings.entries()) {
      const p = worldPoint(b, a.x, a.z)
      assert.ok(!canStand(p), b.name + " " + a.type)
      assert.ok(
        Math.abs(a.x) + a.w / 2 <= b.width / 2 - 0.52 && Math.abs(a.z) + a.d / 2 <= b.depth / 2 - 0.52,
        b.name,
      )
      for (const other of fittings.slice(i + 1)) {
        assert.ok(!overlaps(plot(a.x, a.z, a.w, a.d), plot(other.x, other.z, other.w, other.d), 0.55), b.name)
      }
    }
    const start = worldPoint(b, 0, -b.depth / 2 - 4)
    const end = worldPoint(b, 0, b.depth * 0.15)
    travel(start.x, start.z, end.x, end.z)
    const wall = worldPoint(b, b.width / 2 - 0.2, 0)
    assert.ok(!canStand(wall), b.name)
    assert.equal(ceiling(b.x, b.z, b.y), b.y + 4.75)
    assert.equal(footing(b.x, b.z), b.y)
    assert.ok(footing(b.x, b.z, b.y, b.y + b.height + 20) >= b.y + b.height)
    assert.ok(cameraReach(b.x, b.y + 1.6, b.z, 0, 6, 0) < 1)
  }
  assert.equal(layouts.size, open.length)
})

test("the lake has dry banks, wading shelves and a deep centre independent of sea level", () => {
  assert.ok(lake.rx > 90 && lake.rz > 120)
  assert.ok(lake.level > 60)
  assert.equal(waterLevel(0, 0), 0)
  for (let i = 0; i < 64; i++) {
    const { x, z } = lakeShore((i * Math.PI) / 32, 8)
    assert.equal(elevation(x, z), parkLevel)
    assert.ok(elevation(x, z) > waterLevel(x, z))
  }
  const { p, sim } = visit(lake.x, lake.z)
  assert.ok(canResume(p))
  assert.ok(feet(p) < lake.level - 4)
  assert.equal(afloat(p.x, p.z, feet(p)), lake.level - FLOAT_DEPTH)
  sim.input("h", { action: "jump" })
  sim.step(50)
  assert.equal(p.jump, 0)
  const shore = visit(lake.x, -176)
  for (const s of [sim, shore.sim]) {
    s.input("h", { action: "move", x: 0, z: 1 })
    s.step(100)
  }
  // Compare the same acceleration tick on dry paving and in the water.
  const dry = shore.p.z + 176
  assert.ok(dry > 0 && Math.abs((p.z - lake.z) / dry - 0.52) < 0.001)
  assert.ok(cameraReach(p.x, lake.level + 2, p.z, 0, -3, 0) < 0.6)
  p.pitch = -0.21
  const shot = fireMissile("arrow", "a", "h", p, "stand", false)
  assert.ok(shot.origin.y > lake.level)
  let hitY = 0
  const flying = advanceMissile(
    { ...shot, age: 0, struck: new Set() },
    1,
    {
      players: new Map(),
      emit(event) {
        if (event.kind === "impact") hitY = event.at.y
      },
      displace() {},
    },
  )
  assert.ok(!flying && hitY <= lake.level && hitY > lake.level - 0.1)
  travel(884, -176, 884, 102)
})

test("swimmers can board, leave and rejoin on the island pavilion or the landing", () => {
  for (const s of swans) assert.ok(!canStep(s.x, s.z, lake.level))
  const p = travel(902, -19, 902, 8)
  assert.ok(canResume(p))
  assert.equal(feet(p), landmarks.pavilion.y)
  assert.equal(elevation(p.x, p.z) + liftAt(p.x, p.z, feet(p)), feet(p))
  const q = travel(902, 8, 902, 30)
  assert.equal(afloat(q.x, q.z, feet(q)), lake.level - FLOAT_DEPTH)
  travel(859, -130, 859, -186)
  travel(859, -186, 859, -130)
})

test("both stair routes can be climbed and descended without jumping", () => {
  assert.equal(stairTreads.length, 104)
  for (const t of stairTreads) assert.ok(Math.abs(deckHeight(t.x, t.z) - t.y) < 1e-6)
  const nave = travel(1220, -52, 1371, -52)
  assert.equal(feet(nave), churchLevel)
  travel(1371, -52, 1220, -52)
  const { x, z, count, run } = ridgeStairs
  assert.equal(count * z.length, 96)
  for (const start of z)
    for (let i = 0; i < count; i++) {
      const v = start + (i + 0.5) * run
      assert.equal(deckHeight(x, v), footing(x, v))
    }
  const top = travel(x, 378, x, skyBell.z)
  assert.equal(feet(top), skyBell.y)
  travel(x, skyBell.z, x, 378)
})

test("both market aisles, the orchid house, grandstand, playground and overlook are reachable", () => {
  assert.equal(new Set(vendors).size, 16)
  assert.equal(marketRows.length * 2, vendors.length)
  for (const hall of [landmarks.market, landmarks.bazaar]) {
    for (const p of marketRows) assert.ok(!canStand(worldPoint(hall, p.x, p.z)))
  }
  travel(1030, 282, 1193, 282)
  travel(742, -90, 742, 0)
  travel(1080, -42, 1094, -42)
  travel(754, 104, 754, 87)
  const p = travel(1507, 134, 1574, 134)
  assert.equal(feet(p), overlook.y)
  assert.ok(!canStand({ x: overlook.x + overlook.width / 2, z: overlook.z }))
})

test("all city meshes and their signs resolve at every viewing distance", () => {
  for (const site of features) {
    assert.ok([site.x, site.y, site.z, site.angle, site.radius].every(Number.isFinite), site.name)
    for (const detail of [0, 1, 2] as const) {
      const g = new Geometry()
      site.draw(g, detail)
      const n = g.positions.length / 3
      if (detail === 2) assert.ok(n > 0, site.name)
      assert.equal(g.normals.length, n * 3)
      assert.equal(g.colors.length, n * 4)
      assert.equal(g.indices.length % 3, 0)
      assert.ok(
        g.positions.every(Number.isFinite) &&
          g.normals.every(Number.isFinite) &&
          g.colors.every(Number.isFinite),
        site.name,
      )
      assert.ok(
        g.indices.every((i) => Number.isInteger(i) && i >= 0 && i < n),
        site.name,
      )
    }
  }
})
