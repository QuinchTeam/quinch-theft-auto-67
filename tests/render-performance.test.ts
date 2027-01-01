import assert from "node:assert/strict"
import { test, type TestContext } from "node:test"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { Scene } from "@babylonjs/core/scene.js"
import { createTraveler } from "../client/src/characters/traveler.js"
import { createEffects } from "../client/src/effects/combat.js"
import { createShards, shardLimit } from "../client/src/effects/shards.js"
import { effectInRange, travelerInRange } from "../client/src/effects/visibility.js"
import { Geometry, silhouetteBatches, uploadMesh } from "../client/src/rendering/geometry.js"
import { prepareCities, type CityBlock, type CityRequest } from "../client/src/world/districts/city-stream.js"
import { SNIPER_RANGE } from "../shared/runes.js"

function setup(t: TestContext) {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  return { scene, material: new Material("test", scene) }
}

const eye = { x: 0, y: 1, z: 0 }

test("a silhouette tile uploads at most once per change and restores its original indices", (t) => {
  const { material } = setup(t)
  const batches = silhouetteBatches()
  const g = new Geometry()
  for (let i = 0; i < 6; i++) g.point(i % 2, 0, i >> 1, 0xffffff, 0, 1, 0)
  g.indices.push(0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5)
  const tile = uploadMesh("tile", material, g.buffers())
  const updates = t.mock.method(tile, "updateIndices")
  const [first, second] = batches.add(tile, [6, 6])
  assert.equal(tile.isEnabled(), false)
  second(true)
  batches.flush()
  assert.deepEqual(Array.from(tile.getIndices()!), g.indices.slice(6))
  const buffer = tile.geometry!.getIndexBuffer()
  first(true)
  second(false)
  batches.flush()
  assert.equal(updates.mock.callCount(), 2)
  assert.deepEqual(Array.from(tile.getIndices()!), g.indices.slice(0, 6))
  first(true)
  batches.flush()
  assert.equal(updates.mock.callCount(), 2)
  second(true)
  batches.flush()
  assert.equal(tile.geometry!.getIndexBuffer(), buffer)
  assert.deepEqual(Array.from(tile.getIndices()!), g.indices)
  assert.equal(tile.subMeshes[0].indexCount, g.indices.length)
})

test("travelers remain visible across the full sniper range and don't churn at the boundary", () => {
  assert.ok(travelerInRange(eye, { x: 0, z: SNIPER_RANGE }, false))
  const edge = { x: SNIPER_RANGE + 60, z: 0 }
  assert.equal(travelerInRange(eye, edge, false), false)
  assert.ok(travelerInRange(eye, edge, true))
  assert.equal(travelerInRange(eye, { x: 450, z: 0 }, true), false)
})

test("remote effects keep projectiles entering view, including rooftop grenades", () => {
  const origin = { x: 390, y: 180, z: 0 }
  const launch = { owner: "remote", id: "shot", origin }
  const velocity = { x: -165, y: 0, z: 0 }
  assert.ok(effectInRange(eye, { ...launch, kind: "bullet", velocity }))
  assert.ok(effectInRange(eye, { ...launch, kind: "bomb", velocity: { ...velocity, x: -30 }, charged: false }))
  assert.ok(effectInRange(eye, { ...launch, kind: "beam", end: { ...eye, x: -390 } }))
  assert.equal(effectInRange(eye, { ...launch, kind: "beam", end: { ...origin, y: 0 } }), false)
  assert.equal(effectInRange(eye, { ...launch, kind: "bullet", velocity: { ...velocity, x: 165 } }), false)
  assert.equal(effectInRange(eye, { kind: "impact", id: "shot", at: origin, hit: true }), false)
})

test("the rig shares rigid buffers but keeps bows, skeletons, visibility and lifetimes independent", (t) => {
  const { material, scene } = setup(t)
  const actor = () => createTraveler(material, false)
  const first = actor(), second = actor()
  const jacket = (avatar: typeof first) => avatar.root.getChildMeshes().find((m) => m.name === "streetwear") as Mesh
  const steel = first.blade.geometry!
  assert.equal(second.blade.geometry, steel)
  assert.notEqual(first.stave.geometry, second.stave.geometry)
  assert.equal(jacket(first).geometry, jacket(second).geometry)
  assert.notEqual(jacket(first).skeleton, jacket(second).skeleton)
  first.blade.isVisible = !second.blade.isVisible
  assert.notEqual(first.blade.isVisible, second.blade.isVisible)
  first.root.dispose()
  assert.ok(!steel.isDisposed() && second.blade.getTotalVertices() > 0)
  second.root.dispose()
  assert.ok(steel.isDisposed())
  assert.equal(scene.skeletons.length, 0)
  const third = actor()
  assert.notEqual(third.blade.geometry, steel)
  assert.ok(jacket(third).getTotalVertices() > 0)
})

test("simultaneous sparks use a single bounded instance buffer and expire oldest first", (t) => {
  const { scene } = setup(t)
  const sparks = createShards(scene)
  const count = () => (scene.getMeshByName("shards") as Mesh | null)?.thinInstanceCount
  sparks.burst(eye, 0xffffff, 1, shardLimit - 4, false, 1)
  sparks.burst(eye, 0xffffff, 1, 12, true, 1.2)
  sparks.update(1.2)
  assert.equal(scene.meshes.length, 1)
  assert.equal(count(), shardLimit)
  sparks.update(1.45)
  assert.equal(count(), 12)
  sparks.update(1.7)
  assert.equal(scene.meshes.length, 0)
  sparks.burst(eye, 0xffffff, 1, 7, false, 2)
  sparks.update(2)
  assert.equal(count(), 7)
})

test("consecutive lightning casts preserve independent birth times and retire separately", (t) => {
  const { scene, material } = setup(t)
  const fx = createEffects(material)
  for (const time of [1, 1.125]) {
    fx.play({
      kind: "beam", style: "lightning", id: String(time), owner: "a",
      origin: eye, end: { ...eye, z: 35 },
    }, undefined, time)
  }
  const births = () => scene.meshes.filter((m) => m.name === "lightning")
    .map((mesh) => -mesh.getVerticesData("color")![3] - 2)
  assert.deepEqual(births(), [1, 1.125])
  fx.update(1.3)
  assert.deepEqual(births(), [1.125])
  fx.update(1.4)
  assert.deepEqual(births(), [])
})

test("a volley shares like trails and releases their buffers after the last shot", (t) => {
  const { scene, material } = setup(t)
  const fx = createEffects(material)
  const arrow = { kind: "arrow", charged: true, origin: eye, owner: "a", velocity: { x: 0, y: 0, z: 52 } } as const
  fx.play({ ...arrow, id: "a" }, undefined, 1)
  fx.play({ ...arrow, id: "b" }, undefined, 1.05)
  fx.play({ ...arrow, id: "c", blue: true }, undefined, 1.05)
  fx.update(1.08)
  const [first, second, frost] = scene.meshes.filter((m) => m.name === "arrow trail") as Mesh[]
  const buffers = first.geometry!
  assert.equal(second.geometry, buffers)
  assert.notEqual(frost.geometry, buffers)
  assert.notEqual(first.scaling.z, second.scaling.z)
  fx.play({ kind: "impact", id: "a", hit: true, at: eye, age: 0.1 }, undefined, 1.1)
  fx.update(1.12)
  assert.ok(first.isDisposed() && !buffers.isDisposed())
  fx.update(4)
  assert.ok(buffers.isDisposed())
  assert.equal(scene.meshes.length, 0)
})

test("decorative beam strokes stay between the muzzle and the hit, including at point blank", (t) => {
  const { scene, material } = setup(t)
  const fx = createEffects(material)
  for (const style of [undefined, "sniper", "storm", "lightning", "sky"] as const) {
    for (const z of [0, 10, 150]) {
      const end = { ...eye, z }
      fx.play({ kind: "beam", id: String(z), owner: "a", origin: eye, style, end }, undefined, 1)
      const beam = scene.meshes.at(-1)!
      const vertices = beam.getVerticesData("position")!
      assert.ok(vertices.every((v, i) => Number.isFinite(v) && (i % 3 !== 2 || (v >= 0 && v <= 1))))
    }
  }
  fx.update(2)
  assert.equal(scene.meshes.length, 0)
})

test("culling a traveler immediately retires a continuous strike and its pending accent", (t) => {
  const { scene, material } = setup(t)
  const actor = createTraveler(material, false)
  const fx = createEffects(material)
  fx.play({ kind: "whirl", variant: 0, id: "a", yaw: 0 }, actor, 1)
  assert.ok(scene.getMeshByName("whirl arc"))
  actor.root.dispose()
  fx.update(1.1)
  fx.update(2)
  assert.equal(scene.meshes.length, 0)
})

function workers() {
  const sent: CityRequest[] = []
  const controller = new AbortController()
  let stopped = false
  const worker = {
    postMessage: (job: CityRequest) => sent.push(job),
    terminate: () => { stopped = true },
  } as unknown as Worker
  const stream = prepareCities(controller.signal, { x: 50, z: 850 }, () => worker)!
  const line: CityBlock[] = Array.from({ length: 8 }, (_, index) => ({ index, distance: index * 40, target: 2 }))
  const reply = (data: unknown) => worker.onmessage!(new MessageEvent("message", { data }))
  return { controller, stream, line, reply, sent, stopped: () => stopped }
}

test("city workers bound lookahead, ignore obsolete detail, and transfer intact mesh buffers", (t) => {
  const { material } = setup(t)
  const { stream, controller, reply, line, sent, stopped } = workers()
  assert.ok(stream("metro", line, false), "synchronous while loading")
  reply("ready")
  assert.ok(stream("metro", line, true), "ground under a teleport is immediate")
  assert.deepEqual(sent.map((j) => j.index), [1, 2, 3])
  assert.equal(stream("metro", line, false), false)
  assert.equal(sent.length, 4)
  const old = line[0].job!
  line[0].job = undefined
  line[0].target = 1
  assert.equal(stream("metro", line, false), false)
  assert.equal(sent.length, 4)
  const g = new Geometry()
  g.tube([0, 0, 0], [0, 1, 0], 1, 1, 0xffffff, 5)
  const raw = g.buffers()
  const buffers = structuredClone(raw, { transfer: Object.values(raw).map((x) => x.buffer) })
  reply({ id: sent[3].id, buffers })
  assert.equal(old.buffers, buffers)
  assert.equal(stream("metro", line, false), false)
  assert.equal(sent[4].detail, 1)
  reply({ id: sent[4].id, buffers })
  assert.ok(stream("metro", line, false))
  const mesh = uploadMesh("test", material, buffers)
  assert.equal(mesh.getTotalVertices(), g.positions.length / 3)
  assert.deepEqual(Array.from(mesh.getIndices()!), g.indices)
  controller.abort()
  assert.ok(stopped())
})

test("worker denial and a stalled queue both recover synchronously", (t) => {
  const { stream, line, reply, stopped } = workers()
  const fallback = prepareCities(new AbortController().signal, undefined, () => { throw Error("denied") })
  assert.ok(fallback!("bgc", line, false))
  let now = 80
  t.mock.method(performance, "now", () => now)
  reply("ready")
  assert.equal(stream("bgc", line, false), false)
  now += 2050
  assert.ok(stream("bgc", line, false))
  assert.ok(stopped())
})
