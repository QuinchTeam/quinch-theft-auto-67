import assert from "node:assert/strict"
import { test } from "node:test"
import { feet } from "../server/movement.js"
import { Simulation } from "../server/simulation.js"
import { Player } from "../server/state.js"
import { manilaLots, type Lot } from "../shared/metro/blocks.js"
import { residence, residenceFloor, stairEntry, slab } from "../shared/metro/residences.js"
import { worldPoint } from "../shared/plots.js"
import { liftAt, footing } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { branches, branchAt } from "../shared/metro/chains.js"
import { furnish } from "../shared/metro/interiors.js"
import { canStep, canResume } from "../shared/world.js"
import { ceiling, headroom } from "../shared/passages.js"

const condos = manilaLots.filter((b) => b.use === "condo")

test("both flights, the crossing and the full gallery are usable on every Manila condo floor", () => {
  assert.ok(condos.length > 100)
  for (const b of condos) {
    const plan = residence(b)
    const { up, down, start, turn, end, front, galleryDepth, levels, side } = plan
    const inspect = (u: number, v: number, h: number) => {
      const { x, z } = worldPoint(b, u, v)
      const y = b.y + h
      if (
        !canStep(x, z, y) ||
        Math.abs(footing(x, z, undefined, y) - y) > 0.009 ||
        ceiling(x, z, y) < y + headroom
      )
        assert.fail(`Condo ${b.id} blocked at ${x}, ${z}, height ${y}`)
    }
    const landing = front + galleryDepth / 2
    inspect(up, landing, 0)
    assert.ok(plan.hall.open && furnish(plan.hall).length > 1)
    for (let v = front - 0.9; v < plan.galleryDepth / 2; v += 0.26) inspect(0, v, 0)
    const lintel = worldPoint(b, 0, start + 0.07)
    assert.ok(Math.abs(ceiling(lintel.x, lintel.z, b.y) - b.y - 2.7) < 0.01)
    for (let i = 1; i < levels.length; i++) {
      const low = levels[i - 1],
        top = levels[i],
        half = (top + low) / 2
      for (const t of [0.09, 0.61, 0.93]) {
        const v = start + (turn - start) * t
        inspect(up, v, low + (half - low) * t)
        inspect(down, v, top + (half - top) * t)
      }
      inspect(plan.well, (turn + end) / 2, half)
      inspect(down, landing, top)
      inspect(0, landing, top)
      inspect(-side * (b.width / 2 - 0.56), landing, top)
      const label = i === levels.length - 1 ? "Roof terrace" : "Floor " + (i + 1)
      assert.equal(residenceFloor(b, b.y + top), label)
      const edge = worldPoint(b, 0, front + 0.129)
      assert.equal(canStep(edge.x, edge.z, b.y + top), false, "Missing railing at " + b.id)
      if (i + 1 < levels.length) {
        const at = worldPoint(b, 0, landing)
        assert.ok(Math.abs(ceiling(at.x, at.z, b.y + top) - b.y - levels[i + 1] + slab) < 0.01)
      }
    }
    for (const fixture of plan.fixtures) {
      const q = worldPoint(b, fixture.x, fixture.z)
      assert.equal(canStep(q.x, q.z, b.y + b.height), false, "Unprotected roof fixture at " + b.id)
    }
  }
})

function visit(b: Lot) {
  const { up, down, front, levels, turn, end, galleryDepth, side, wings } = residence(b)
  const gallery = front + galleryDepth / 2
  const cross = (turn + end) / 2
  const path = [{ ...stairEntry(b), y: b.y }]
  for (let i = 1; i < levels.length; i++) {
    const base = b.y + levels[i - 1]
    const h = b.y + levels[i]
    const half = (h + base) / 2
    path.push(
      { ...worldPoint(b, up, cross), y: half },
      { ...worldPoint(b, down, cross), y: half },
      { ...worldPoint(b, down, gallery), y: h },
      { ...worldPoint(b, -side * (b.width / 2 - 1.1), gallery), y: h },
    )
    if (i < levels.length - 1) path.push({ ...worldPoint(b, up, gallery), y: h })
  }
  const top = wings.at(-1)!
  path.push(
    { ...worldPoint(b, top.x, gallery), y: b.y + b.height },
    { ...worldPoint(b, top.x, top.z), y: b.y + b.height },
  )
  return path
}

function traverse(b: Lot, reverse: boolean, fast: boolean) {
  const path = visit(b)
  if (reverse) path.reverse()
  const { x, z, y } = path[0]
  const player = new Player({
    name: "Visitor",
    x,
    z,
    lift: y - elevation(x, z),
    jump: 0,
    stance: "stand",
    sprint: false,
    climbing: false,
    weapon: 0,
    aiming: false,
    yaw: 0,
    pitch: 0,
  })
  const sim = new Simulation(new Map([["visitor", player]]), () => {})
  let steps = 0
  const id = `Condo ${b.id} ${reverse ? "descent" : "ascent"}`
  for (const goal of path.slice(1)) {
    for (let i = 0; i < 300; i++) {
      const dx = goal.x - player.x,
        dz = goal.z - player.z
      const distance = Math.hypot(dx, dz)
      if (distance < 0.39) break
      const sprint = fast && distance > 0.96
      sim.input("visitor", { action: "move", x: dx / distance, z: dz / distance, sprint })
      const last = feet(player)
      sim.step(steps++ % 3 === 0 ? 100 : 51)
      assert.ok(
        !player.jump && Math.abs(feet(player) - last) < 0.74,
        id + " lost support at " + player.x + ", " + player.z,
      )
    }
    assert.ok(
      Math.hypot(player.x - goal.x, player.z - goal.z) < 0.39,
      id + " stopped before " + goal.x + ", " + goal.z,
    )
    assert.ok(Math.abs(feet(player) - goal.y) < 0.108, id + " wrong landing height " + goal.y)
    assert.ok(canResume(player))
    assert.ok(Math.abs(liftAt(player.x, player.z, feet(player)) - player.lift) < 0.01)
  }
}

test("movement ticks carry a traveler up and back down both handed staircases, including the tallest condo", () => {
  for (const side of [1, -1]) {
    const candidates = condos.filter((b) => residence(b).side === side)
    const b = candidates.reduce((a, b) => (a.height > b.height ? a : b))
    traverse(b, false, side === 1)
    traverse(b, true, side !== 1)
  }
})

test("Manila chain shops have three frontages per brand, physical fixtures and a clear central aisle", () => {
  for (const name of ["7-Eleven", "Jollibee"]) {
    const sites = branches.filter((s) => s.brand === name)
    assert.ok(sites.length >= 6)
    assert.deepEqual(new Set(sites.map((s) => s.variant)), new Set([0, 1, 2]))
    for (const site of sites) {
      const b = site.lot
      assert.equal(branchAt(b), site)
      const entry = worldPoint(b, 0, -b.depth / 2 + 0.05)
      assert.ok(Math.abs(ceiling(entry.x, entry.z, b.y) - b.y - 2.65) < 0.01)
      const items = furnish(b)
      assert.ok(items.some((o) => o.type === "counter"))
      assert.ok(items.some((o) => o.type === (name === "7-Eleven" ? "shelf" : "table")))
      for (const [i, item] of items.entries()) {
        const p = worldPoint(b, item.x, item.z)
        assert.equal(canStep(p.x, p.z, b.y), false, "Missing fixture at " + site.name)
        assert.ok(item.width > 0 && item.depth > 0)
        assert.ok(Math.abs(item.x) + item.width / 2 <= b.width / 2 - 0.32)
        assert.ok(Math.abs(item.z) + item.depth / 2 <= b.depth / 2 - 0.32)
        for (const other of items.slice(0, i))
          assert.ok(
            Math.abs(item.x - other.x) >= (item.width + other.width) / 2 ||
              Math.abs(item.z - other.z) >= (item.depth + other.depth) / 2,
            "Overlapping " + item.type + " and " + other.type + " at " + site.name,
          )
      }
      for (let z = -b.depth / 2 - 0.86; z < b.depth / 2 - 0.7; z += 0.27) {
        const p = worldPoint(b, 0, z)
        assert.ok(canStep(p.x, p.z, b.y), site.name)
      }
    }
  }
})
