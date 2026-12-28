import { strict as assert } from "node:assert"
import { test } from "node:test"
import { fishing } from "../client/src/world/districts/province/fishing.js"
import { checkMesh } from "../scripts/assets/mesh.js"
import { move, push } from "../server/movement.js"
import { Player } from "../server/state.js"
import { afloat, waterLevel } from "../shared/baguio/water.js"
import { inland, trailDistance } from "../shared/geography.js"
import { nearbyStructures } from "../shared/passages.js"
import { localPoint, overlaps, worldPoint } from "../shared/plots.js"
import { fishingSites, fishingSolids } from "../shared/province/fishing.js"
import { sandWidth } from "../shared/province/relief.js"
import { ruralRoad } from "../shared/province/roads.js"
import { taal, watercourse } from "../shared/province/water.js"
import { elevation, nearby } from "../shared/terrain.js"
import { canStep } from "../shared/world.js"

test("the fishing stations stay on dry western sand or in the main Taal basin", () => {
  assert.equal(fishingSites.filter((s) => s.kind === "banca" && !s.beached).length, 3)
  assert.ok(fishingSites.filter((s) => s.kind === "rack").length >= 3)
  for (const s of fishingSites) {
    const other = nearbyStructures(s.x, s.z).filter((q) => !fishingSolids.includes(q))
    assert.ok(!other.some((q) => overlaps(s, q, 0.85)))
    assert.ok(!fishingSites.some((q) => q !== s && overlaps(s, q)))
    for (const u of [-0.5, -0.25, 0, 0.25, 0.5])
      for (const v of [-0.5, 0, 0.5]) {
        const { x, z } = worldPoint(s, s.width * u, s.depth * v)
        const y = elevation(x, z)
        assert.ok(ruralRoad(x, z).gap > 15 && trailDistance(x, z) > 7)
        if (!s.beached) {
          assert.equal(watercourse(x, z)?.kind, "Taal")
          assert.equal(waterLevel(x, z), taal.level)
          assert.equal(s.y, taal.level)
          assert.ok(y < taal.level - 3)
        } else {
          const near = nearby(x, z)
          assert.ok(near.trees.every(([a, b]) => Math.hypot(x - a, z - b) > 3))
          assert.ok(near.boulders.every((b) => Math.hypot(x - b.x, z - b.z) > b.radius + 1))
          assert.ok(y > 0 && inland(x, z) < sandWidth(x, z))
          assert.ok(y <= s.y + 0.06 && s.y - y < 0.94)
        }
      }
  }
})

test("nets, boats and racks have collision and a swimmer can pass through the channel", () => {
  function clear(x: number, z: number) {
    return canStep(x, z, afloat(x, z, elevation(x, z)))
  }
  for (const s of fishingSites) {
    if (s.kind !== "pen") {
      assert.ok(!clear(s.x, s.z))
      continue
    }
    for (const u of [-1.8, 1.8, -10.8, 10.8]) {
      const p = worldPoint(s, u, 2.4)
      assert.ok(!clear(p.x, p.z))
    }
    for (const u of [-1, 0, 1])
      for (let v = -15; v <= 15; v += 0.2) {
        const p = worldPoint(s, u, v)
        assert.ok(clear(p.x, p.z), "pen channel " + [p.x, p.z])
      }
  }
})

test("swimming and knockback hit floating nets and outriggers even with zero lift", () => {
  const pen = fishingSites.find((s) => s.kind === "pen")!
  const boat = fishingSites.find((s) => s.kind === "banca" && !s.beached && s.variant === 2)!
  for (const s of [pen, boat]) {
    const start = s === pen ? worldPoint(s, 0, 3) : worldPoint(s, 0, -4)
    const dir = s === pen ? { x: s.cos, z: s.sin } : { x: -s.sin, z: s.cos }
    for (const action of ["swim", "push"]) {
      const p = new Player({
        ...start,
        name: "swimmer",
        yaw: 0,
        stance: "stand",
        sprint: false,
        jump: 0,
        lift: 0,
        climbing: false,
        weapon: 0,
        aiming: false,
        pitch: 0,
      })
      if (action === "push") push(p, dir.x * 4, dir.z * 4)
      else {
        for (let tick = 0; tick < 16; tick++) move(p, dir, 100)
      }
      const at = localPoint(s, p.x, p.z)
      const distance = s === pen ? at.x : at.z + 4
      assert.ok(distance > 1 && distance < 1.8, s.kind + " " + action + " moved " + distance)
    }
  }
  const swimmer = worldPoint(pen, 0, -9)
  for (let tick = 0; tick < 76; tick++) move(swimmer, { x: -pen.sin, z: pen.cos }, 100)
  assert.ok(localPoint(pen, swimmer.x, swimmer.z).z > 9, "open centre channel")
})

test("fishing gear has deterministic painted meshes and cheaper distant tiers", () => {
  assert.equal(fishing.length, fishingSites.length)
  for (const s of fishing) {
    let previous = 6001
    for (const d of [2, 1, 0] as const) {
      previous = checkMesh(
        s.name + " " + d,
        () => s.model(d),
        Math.min(previous - 1, [300, 2800, 6000][d]),
        "projection",
      )
    }
  }
})
