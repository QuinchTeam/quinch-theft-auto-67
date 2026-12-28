import assert from "node:assert/strict"
import { test } from "node:test"
import { adornments } from "../client/src/world/districts/province/adornments.js"
import { checkMesh } from "../scripts/assets/mesh.js"
import { move } from "../server/movement.js"
import {
  adornmentClearance,
  adornmentSolids,
  fieldCorners,
  shadeDeck,
} from "../shared/province/adornments.js"
import { fieldAt } from "../shared/province/crops.js"
import { ruralRoad } from "../shared/province/roads.js"
import { lotDistance, worldPoint } from "../shared/plots.js"
import { footing } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { canStep } from "../shared/world.js"

test("Players walking directly off a dry paddy cannot pass through a scarecrow", () => {
  for (const p of fieldCorners.filter((p) => p.kind === "salakot")) {
    const q = worldPoint(p, 0, -1.38)
    const post = adornmentSolids.find((s) => s.x === p.x && s.z === p.z)
    assert.ok(post)
    // Diagonal approaches may slide around the stake. No sampled position
    // may cut through its contact radius.
    let closest = Infinity
    for (let i = 0; i < 7; i++) {
      move(q, { x: -p.sin, z: p.cos }, 80)
      closest = Math.min(closest, lotDistance(post, q.x, q.z))
    }
    assert.ok(closest >= 0.24 && closest < 0.61, "post " + p.seed + " distance " + closest)
  }
})

test("Farm details stay in separated field corners, off the vehicle lanes and outside the planted rows", () => {
  assert.equal(adornments.length, fieldCorners.length)
  const seen = new Set()
  for (const [i, p] of fieldCorners.entries()) {
    const slot = fieldAt(p.x, p.z)
    assert.ok(slot)
    assert.ok(slot.gap < 16)
    assert.ok(!seen.has(slot.field), p.kind + " shares a paddy")
    seen.add(slot.field)
    assert.ok(ruralRoad(p.x, p.z).gap > 8)
    assert.ok(adornmentClearance(p.x, p.z) < 0)
    for (const other of fieldCorners.slice(i + 1)) assert.ok(Math.hypot(other.x - p.x, other.z - p.z) > 23.99)
  }
})

test("Field shelters have a walkable approach, floor, and standing headroom", () => {
  const sheds = fieldCorners.filter((p) => p.kind === "shelter")
  assert.ok(sheds.length >= 4)
  for (const p of sheds) {
    const start = worldPoint(p, 0, -3.17)
    let feet = elevation(start.x, start.z)
    for (let j = 0; j < 32; j++) {
      const q = worldPoint(p, 0, -3.17 + j * 0.11)
      assert.ok(canStep(q.x, q.z, feet), "shelter " + p.seed + " tread " + j)
      const next = footing(q.x, q.z, undefined, feet)
      assert.ok(Math.abs(next - feet) < 0.39, p.seed + " height change " + Math.abs(next - feet))
      feet = next
    }
    assert.ok(Math.abs(feet - p.y - shadeDeck) < 0.003)
  }
})

test("Scarecrows, sheaves and field shelters each have deterministic local geometry and progressively cheaper silhouettes", () => {
  for (const kind of ["salakot", "rice stack", "shelter"]) {
    const site = adornments.find((p) => p.name.includes(kind))
    assert.ok(site)
    let previous = 3500
    for (const d of [2, 1, 0] as const) {
      previous = checkMesh(site.name + " tier " + d, () => site.model(d), previous - 1, "projection")
    }
  }
})
