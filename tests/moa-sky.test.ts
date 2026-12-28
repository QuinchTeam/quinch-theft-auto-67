import assert from "node:assert/strict"
import { test } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Scene } from "@babylonjs/core/scene.js"
import { Encoder } from "@colyseus/schema"
import { Geometry } from "../client/src/rendering/geometry.js"
import { architecture } from "../client/src/rendering/materials/architecture.js"
import { createFootball, footballGeometry } from "../client/src/world/moa/football.js"
import { skyExhibits } from "../client/src/world/moa/sky.js"
import { checkMesh } from "../scripts/assets/mesh.js"
import { Football } from "../server/football.js"
import { Player, WorldState } from "../server/state.js"
import { soffitOf, surfaceOf } from "../shared/baguio/city.js"
import { bounds } from "../shared/moa/plan.js"
import { mallX, mallZ, levelY } from "../shared/moa/site.js"
import { directions, pitch, roofY, skySolids, stadium, stands } from "../shared/moa/sky.js"
import { lotDistance, overlaps, plot } from "../shared/plots.js"
import { elevation } from "../shared/terrain.js"

test("SKY keeps both crossing routes, the four L4 landings and the atrium glass clear", () => {
  const aisles = []
  for (const s of directions) {
    aisles.push(plot(mallX + s * 48, mallZ, 4, 244), plot(mallX, mallZ + s * 70, 264, 7))
    for (const k of directions) aisles.push(plot(mallX + s * 62, mallZ + k * 97, 24 + 8, 6 + 8))
  }
  for (const s of skySolids) {
    const u = s.x - mallX,
      v = s.z - mallZ,
      pad = bounds(s)
    assert.ok(s.bottom >= roofY - 0.001 && s.bottom < s.y, "invalid floor " + [u, v])
    assert.ok(Math.abs(u) + pad.x < 132 && Math.abs(v) + pad.z < 122)
    assert.ok(
      aisles.every((r) => !overlaps(s, r)),
      "route at " + [u, v],
    )
    for (const [cx, cz, rx, rz] of [
      [-106, 0, 23, 13],
      [-136, 0, 16, 16],
      [-59, -32, 10, 24],
      [-59, 32, 10, 24],
    ]) {
      const dx = Math.max(0, Math.abs(cx - u) - pad.x),
        dz = Math.max(0, Math.abs(cz - v) - pad.z)
      assert.ok(Math.hypot(dx / rx, dz / rz) > 1, "skylight at " + [u, v])
    }
  }
})

// Exercise the roof in isolation from the shell's global spatial index. Each
// stride uses the game's step height, headroom and horizontal clearance.
function step(u: number, v: number, prev = roofY) {
  const x = mallX + u,
    z = mallZ + v
  let next = roofY
  for (const s of skySolids) {
    const edge = lotDistance(s, x, z)
    if (edge > 0.24) continue
    const top = surfaceOf(s, x, z)
    assert.ok(top <= prev + 0.39 || soffitOf(s, x, z) >= prev + 1.82, "blocked at " + [u, v, prev])
    if (edge <= 1e-6 && top <= prev + 0.39) next = Math.max(next, top)
  }
  assert.ok(Math.abs(next - prev) <= 0.39, "fall at " + [u, v, prev])
  return next
}

test("the grandstands, amphitheatre stage, sanctuary, hoops and A-frame are traversable", () => {
  assert.deepEqual([pitch.halfLength * 2, pitch.halfWidth * 2], [115, 74])
  assert.equal(stands.length, 4)
  for (const { side, v } of stands) {
    let y = roofY
    for (let i = 0; i <= 62; i++) y = step(side * (38 + i / 10), v, y)
    assert.equal(y, roofY + stadium.rows * stadium.rise)
    for (let i = 62; i >= 0; i--) y = step(side * (38 + i / 10), v, y)
    assert.equal(y, roofY)
  }
  let y = roofY
  for (let i = 210; i >= -210; i--) {
    step(102, i / 10)
    y = step(76, i / 10, y)
    if (!i) assert.ok(Math.abs(y - roofY - 3.41) < 1e-5)
  }
  assert.equal(y, roofY)
  for (let i = 0; i < 337; i++) y = step(-100, -21 - i / 10, y)
  assert.equal(y, roofY + 0.9)
  for (const s of directions)
    for (let i = 4; i <= 24; i++) {
      assert.equal(step(-100, 41 + s * i), roofY)
      assert.equal(step(-100 + s * i, 41), roofY)
    }
  for (const [u, v] of [
    [0, -5],
    [89, -31],
    [-100, 30],
    [-100, -42],
    [0, -97],
    [0, 97],
  ])
    assert.equal(step(u, v), roofY)
})

test("roof sections stay in their streaming bounds and share deterministic descending detail tiers", () => {
  assert.equal(new Set(skyExhibits.map((e) => e.name)).size, skyExhibits.length)
  for (const e of skyExhibits) {
    assert.equal(e.zone, "roof")
    let previous = Infinity
    for (const d of [2, 1, 0] as const) {
      previous = checkMesh(
        e.name,
        () => {
          const g = new Geometry()
          e.draw(g, d)
          for (let i = 0; i < g.positions.length; i += 3) {
            const a = g.positions[i],
              b = g.positions[i + 2]
            assert.ok(Math.hypot(a - e.u, b - e.v) <= e.radius, e.name + " exceeds culling bounds")
            assert.ok(Math.abs(a) < 132 && Math.abs(b) < 122, e.name + " exceeds roof edge")
          }
          return g
        },
        Math.min(previous, [1100, 5000, 15000][d]),
        "projection",
      )
    }
  }
  assert.equal(checkMesh("SKY ball", footballGeometry, 200, "projection"), 180)
})

function room(u = 0, v = 0) {
  const world = new WorldState()
  world.footballU = u
  world.footballV = v
  const game = new Football()
  const tick = () => game.step(world, 0.05)
  function kick(du: number, dv: number, sprint = false, y = roofY) {
    const x = mallX + world.footballU - du * 0.75,
      z = mallZ + world.footballV - dv * 0.75
    const p = new Player({
      name: "guest",
      x,
      z,
      lift: y - elevation(x, z),
      jump: 0,
      sprint,
      climbing: false,
      stance: "stand",
      weapon: 0,
      aiming: false,
      yaw: 0,
      pitch: 0,
    })
    world.players.set("guest", p)
    tick()
    const distance = sprint ? 0.445 : 0.25
    p.x += du * distance
    p.z += dv * distance
    p.lift = y - elevation(p.x, p.z)
    tick()
    world.players.clear()
  }
  return { world, tick, kick }
}

test("only feet on level four can kick the shared ball, which sleeps without sending updates", () => {
  const { world, tick, kick } = room()
  kick(0, 1, true, levelY(3))
  assert.equal(world.footballV, 0)
  tick()
  const encoder = new Encoder(world)
  encoder.discardChanges()
  tick()
  assert.equal(encoder.encode().length, 0)
  kick(0, 1)
  assert.ok(world.footballV > 0 && world.footballLift > 0)
  encoder.discardChanges()
  tick()
  assert.ok(encoder.encode().length > 0)
  for (let i = 0; i < 160; i++) tick()
  assert.ok(world.footballV > 15 && world.footballV < 57.5)
  assert.equal(world.footballLift, 0)
  encoder.discardChanges()
  for (let i = 0; i < 40; i++) tick()
  assert.equal(encoder.encode().length, 0)
})

test("the ball rests in either goal before kickoff and respots promptly on a miss or throw-in", () => {
  for (const s of directions) {
    const { world, tick, kick } = room()
    kick(0, s, true)
    for (let i = 0; i < 100 && Math.abs(world.footballV) < pitch.halfLength; i++) tick()
    assert.ok(s * world.footballV > pitch.halfLength + 1)
    for (let i = 0; i < 20; i++) tick()
    assert.ok(s * world.footballV > pitch.halfLength + 1)
    for (let i = 0; i < 8; i++) tick()
    assert.deepEqual([world.footballU, world.footballV, world.footballLift], [0, 0, 0])
    for (const [u, v, du, dv] of [
      [s * 36.85, 0, s, 0],
      [12, s * 57.35, 0, s],
    ]) {
      const miss = room(u, v)
      miss.kick(du, dv)
      assert.ok(Math.abs(miss.world.footballU) === 37 || Math.abs(miss.world.footballV) === 57.5)
      for (let i = 0; i < 11; i++) miss.tick()
      assert.deepEqual([miss.world.footballU, miss.world.footballV, miss.world.footballLift], [0, 0, 0])
    }
  }
})

test("clients roll the ball between patches, snap to kickoff and hide both meshes outside SKY", () => {
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const show = createFootball(architecture(scene, 1, 1))
    const ball = scene.getMeshByName("Sky football")!
    const shadow = scene.getMeshByName("Sky football shadow")!
    const { world } = room()
    show(mallX, mallZ, world, 0.5)
    assert.equal(ball.position.z, mallZ)
    world.footballV = 1
    world.footballLift = 0.5
    show(mallX, mallZ, world, 0.5)
    assert.equal(ball.position.z, mallZ + 0.5)
    assert.ok(Math.abs(ball.rotationQuaternion!.x) > 0.1)
    assert.ok(shadow.position.z === ball.position.z && shadow.scaling.x < 1)
    world.footballV = world.footballLift = 0
    show(mallX, mallZ, world, 0.5)
    assert.equal(ball.position.z, mallZ)
    show(0, 0, world, 0.5)
    assert.ok(!ball.isEnabled() && !shadow.isEnabled())
  } finally {
    engine.dispose()
  }
})

test("a diagonal shot crossing both lines stops at its first exit", () => {
  const { world, kick } = room(36.96, 57.3)
  kick(Math.SQRT1_2, Math.SQRT1_2, true)
  assert.equal(world.footballU, 37)
  assert.ok(world.footballV < 57.5)
})
