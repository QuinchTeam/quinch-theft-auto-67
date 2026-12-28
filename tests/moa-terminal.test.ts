import assert from "node:assert/strict"
import { test } from "node:test"
import { cameraReach } from "../client/src/camera/collision.js"
import { orbitFrame } from "../client/src/camera/orbit.js"
import { Geometry } from "../client/src/rendering/geometry.js"
import { plates } from "../client/src/world/moa/kit.js"
import { terminalExhibits } from "../client/src/world/moa/terminal.js"
import { climbPose, climbStep, type Climb } from "../server/climbing.js"
import { roadClear } from "../server/driving.js"
import { move } from "../server/movement.js"
import { WorldState } from "../server/state.js"
import { climbTarget, hangDepth } from "../shared/climbing.js"
import { chassisY } from "../shared/driving.js"
import { mallTrees } from "../shared/moa/boulevard.js"
import { ends } from "../shared/moa/galleries.js"
import { bounds } from "../shared/moa/plan.js"
import { atMall, mallX, mallZ } from "../shared/moa/site.js"
import {
  inTerminal,
  platformY,
  queueRails,
  roofY,
  shelter,
  terminalBays,
  terminalCenters,
  terminalSolids,
  terminalStops,
  terminalU,
  terminalY,
} from "../shared/moa/terminal.js"
import { intersectsStructure, nearbyStructures } from "../shared/passages.js"
import { overlaps } from "../shared/plots.js"
import { footing } from "../shared/surfaces.js"
import { canResume, canStep } from "../shared/world.js"

test("the terminals replace just the lawn centres and leave both directions of traffic open", () => {
  for (const t of mallTrees) assert.ok(!inTerminal(t.x - mallX, t.z - mallZ))
  const bodies = new Set(terminalSolids)
  for (const s of bodies) {
    const { x, z } = bounds(s)
    assert.ok(Math.abs(s.x - mallX - terminalU) + x <= 44.5)
    assert.ok(Math.abs(Math.abs(s.z - mallZ) - 200) + z <= 5.3)
    assert.ok(s.bottom >= terminalY && s.y <= roofY + 0.001)
    const near = nearbyStructures(s.x, s.z)
    assert.ok(near.includes(s))
    for (const other of near) {
      if (bodies.has(other) || other.y <= s.bottom + 0.001 || other.bottom >= s.y) continue
      assert.ok(!overlaps(s, other, 0.24))
    }
  }
  const world = new WorldState()
  for (const center of terminalCenters)
    for (const side of ends) {
      for (const lane of [13, 16, 19])
        for (let dx = -53; dx <= 53; dx += 0.5) {
          const p = atMall(terminalU + dx, center + side * lane)
          assert.ok(Math.abs(chassisY(p.x, p.z) - terminalY) < 0.001)
          assert.ok(roadClear({ ...p, yaw: (side * Math.PI) / 2 }, world))
        }
    }
})

test("both terminal pins connect to the four crossings and every boarding queue", () => {
  for (const stop of terminalStops) {
    const p = atMall(stop.u, stop.v)
    let y = platformY
    function go(u: number, v: number, height = platformY) {
      const to = atMall(u, v)
      const dx = to.x - p.x,
        dz = to.z - p.z
      const d = Math.hypot(dx, dz),
        n = Math.ceil(d / 0.19)
      for (let i = 0; i < n; i++) {
        move(p, { x: dx / d, z: dz / d }, (200 * d) / n, "stand", false, y)
        const floor = footing(p.x, p.z, undefined, y)
        assert.ok(Math.abs(floor - y) <= 0.2)
        y = floor
      }
      assert.ok(Math.hypot(p.x - to.x, p.z - to.z) < 0.001, "Blocked approaching " + [u, v])
      assert.ok(Math.abs(y - height) < 0.001)
      assert.ok(canResume({ ...p, floorY: y }))
    }
    for (const side of ends) {
      go(stop.u, stop.v + side * 21.91, terminalY)
      go(stop.u, stop.v)
      go(stop.u + side * 53.44, stop.v, terminalY)
      go(stop.u, stop.v)
    }
    const bays = terminalBays.filter((b) => b.centerV === stop.v)
    assert.equal(new Set(bays.map((b) => b.number)).size, 8)
    for (const bay of bays)
      for (const [i, edge] of queueRails.slice(1).entries()) {
        const u = bay.u + (edge + queueRails[i]) * 0.5 * bay.side
        go(u, stop.v)
        go(u, stop.v + bay.side * 5.91, terminalY)
        go(u, stop.v)
      }
  }
})

function finish(c: Climb, direction: number) {
  for (let i = 0; i < 90; i++) {
    const done = climbStep(c, { x: 0, z: direction }, 0.05)
    const p = climbPose(c)
    assert.ok(!intersectsStructure(p.x, p.z, p.y + 0.001, p.y + 1.82, 0.23))
    if (done) return p
  }
  assert.fail("Stuck against a shelter support")
}

test("F reaches each shelter roof from its outer posts and the camera stays below the covered walk", () => {
  for (const center of terminalCenters)
    for (const end of ends) {
      const player = { ...atMall(terminalU + end * 23, center), y: platformY }
      for (const alpha of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const frame = orbitFrame(player, { radius: 6.65, beta: 0.48, alpha }, 0, 1, 16)
        const { x, y, z } = frame.boom
        assert.equal(cameraReach(player.x, frame.pivotY, player.z, x, y, z), 1)
        assert.ok(frame.eye.y < platformY + shelter.low)
      }
      for (const side of ends) {
        const p = atMall(terminalU + end * (shelter.outer + 0.62), center + side * shelter.post)
        assert.ok(canStep(p.x, p.z, platformY))
        const up = climbTarget(p.x, p.z, platformY, (-end * Math.PI) / 2)
        assert.ok(up && !up.hang)
        const top = finish({ grip: up.grip, height: platformY, pull: 0 }, 1)
        assert.ok(Math.abs(top.y - roofY) < 0.001 && canResume({ ...top, floorY: roofY }))
        const down = climbTarget(top.x, top.z, top.y, top.yaw + Math.PI)
        assert.ok(down?.hang)
        const landed = finish({ grip: down.grip, height: down.y - hangDepth, pull: 0 }, -1)
        assert.ok(Math.abs(landed.y - platformY) < 0.001 && canStep(landed.x, landed.z, landed.y))
      }
    }
})

test("both shelters, queues and bay markings fit their lawn and streaming budgets", () => {
  const before = plates.length
  for (const exhibit of terminalExhibits) {
    let previous = 0
    for (const detail of [0, 1, 2] as const) {
      const g = new Geometry()
      exhibit.draw(g, detail)
      const n = g.indices.length / 3
      assert.ok(n > previous && n <= [6500, 14_000, 35_000][detail])
      previous = n
      let r = 0
      for (let j = 0; j < g.positions.length; j += 3) {
        const u = g.positions[j],
          v = g.positions[j + 2]
        assert.ok(inTerminal(u, v))
        r = Math.max(r, Math.hypot(u - exhibit.u, v - exhibit.v))
      }
      assert.ok(r <= exhibit.radius && r > exhibit.radius - 0.1)
      for (let j = 0; j < g.indices.length; j += 3) {
        const finish = g.colors[4 * g.indices[j] + 3]
        assert.equal(finish, g.colors[4 * g.indices[j + 1] + 3])
        assert.equal(finish, g.colors[4 * g.indices[j + 2] + 3])
      }
    }
  }
  assert.ok(plates.length - before <= 40)
})
