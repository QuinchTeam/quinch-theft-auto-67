import assert from "node:assert/strict"
import { test } from "node:test"
import { climbPose, climbStep, type Climb } from "../server/climbing.js"
import { feet } from "../server/movement.js"
import { Simulation } from "../server/simulation.js"
import { Player } from "../server/state.js"
import { hillsideHomes } from "../shared/baguio/homes.js"
import { properties } from "../shared/baguio/grade.js"
import { buildingsBGC, meridian, skyDeck } from "../shared/bgc/blocks.js"
import { stacks } from "../shared/bgc/city.js"
import { cityY } from "../shared/bgc/roads.js"
import { atWall, climbTarget, hangDepth, wall } from "../shared/climbing.js"
import { BEACON, MILL, TOWER } from "../shared/geography.js"
import { manilaLots } from "../shared/metro/blocks.js"
import { stack } from "../shared/metro/interiors.js"
import { intersectsStructure, nearbyStructures } from "../shared/passages.js"
import { plot, worldPoint, type Rectangle } from "../shared/plots.js"
import { farmPlan } from "../shared/province/homes.js"
import { homesteads } from "../shared/province/villages.js"
import { yardParts } from "../shared/smokey/sites.js"
import { footing, liftAt } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { waterfrontSites } from "../shared/waterfront/sites.js"
import { canResume, canStep } from "../shared/world.js"

function finish(c: Climb, z: number) {
  for (let i = 0; i < 2100; i++) {
    const start = c.height + c.pull
    if (climbStep(c, { x: 0, z }, 0.05)) return climbPose(c)
    if (start === c.height + c.pull) return
  }
}

// Probe exposed facades, never spawn on a high roof to prove that it is reachable.
function roundTrip(rect: Rectangle, floor: number, roof: number) {
  for (const fraction of [0, 0.47, -0.47, 0.79, -0.79]) {
    for (let side = 0; side < 4; side++) {
      const face = wall({ rect, level: roof }, side)
      const start = atWall({ face, u: fraction * face.half }, 0.62)
      const y = footing(start.x, start.z, undefined, floor)
      if (Math.abs(y - floor) > 1.5 || !canStep(start.x, start.z, y)) continue
      const grab = climbTarget(start.x, start.z, y, face.yaw)
      if (!grab || grab.hang) continue
      const end = finish({ grip: grab.grip, height: y, pull: 0 }, 1)
      if (!end || end.y < roof - 0.01 || !canStep(end.x, end.z, end.y)) continue
      const x = Math.fround(end.x),
        z = Math.fround(end.z),
        floorY = Math.fround(end.y)
      assert.ok(canResume({ x, z, floorY }))
      assert.ok(Math.abs(elevation(x, z) + liftAt(x, z, floorY) - end.y) < 0.01)
      const hang = climbTarget(end.x, end.z, end.y, end.yaw + Math.PI)
      if (!hang?.hang) continue
      const down = finish({ grip: hang.grip, height: hang.y - hangDepth, pull: 0 }, -1)
      if (down && Math.abs(down.y - floor) < 1.5 && canStep(down.x, down.z, down.y)) return true
    }
  }
  return false
}

test("F and W reach the Sky Deck over the projecting cap and rail, F and S return to the podium", () => {
  const tower = stacks.get(meridian)![0]
  const start = worldPoint(meridian, 0, -tower.d / 2 - 0.62)
  const floor = cityY + tower.start
  const p = new Player({
    ...start,
    name: "Climber",
    lift: liftAt(start.x, start.z, floor),
    jump: 0,
    yaw: -meridian.angle,
    stance: "stand",
    weapon: 0,
    sprint: false,
    aiming: false,
    pitch: 0,
    climbing: false,
  })
  const sim = new Simulation(new Map([["a", p]]), () => {})
  for (const z of [1, -1]) {
    sim.input("a", { action: "climb", yaw: p.yaw + (z < 0 ? Math.PI : 0) })
    assert.ok(p.climbing)
    for (let i = 0; i < 1900 && p.climbing; i++) {
      sim.input("a", { action: "move", x: 0, z })
      sim.step(50)
      assert.ok(!intersectsStructure(p.x, p.z, feet(p) + 0.001, feet(p) + 1.82, 0.23))
    }
    assert.ok(!p.climbing && !p.jump && canStep(p.x, p.z, feet(p)))
    assert.ok(Math.abs(feet(p) - (z > 0 ? skyDeck.y : floor)) < 0.001)
  }
})

test("Metro podiums and condo galleries have exterior grips, including the elevated addresses", () => {
  for (const b of manilaLots) {
    const condo = b.use === "condo"
    const p = worldPoint(b, 0, -b.depth / 2)
    const y = b.y + (condo ? b.height : b.podium)
    assert.ok(
      nearbyStructures(p.x, p.z).some(
        (s) => s.climb && s.climbBase === b.y && s.y === y && Math.abs(s.width - b.width) < 0.01,
      ),
      b.name,
    )
    assert.ok(roundTrip(b, b.y, y), b.name)
  }
  // A sky gate's upper span has no floor directly underneath its middle.
  for (const b of manilaLots) {
    if (b.height <= b.podium || b.use === "condo") continue
    const reaches = stack(b).some((first) => {
      if (first.start > b.podium + 0.01) return false
      const p = worldPoint(b, first.x, first.z)
      const shaft = plot(p.x, p.z, first.w, first.d, b.angle + first.angle)
      return roundTrip(shaft, b.y + first.start, b.y + first.end)
    })
    assert.ok(reaches, b.name)
  }
  for (const form of ["bridge", "gate", "helix", "blade"]) {
    const b = manilaLots.find((b) => b.form === form && b.height > b.podium && b.use !== "condo")!
    const first = stack(b)[0]
    const p = worldPoint(b, first.x, first.z)
    const shaft = plot(p.x, p.z, first.w, first.d, b.angle + first.angle)
    assert.ok(roundTrip(shaft, b.y + first.start, b.y + b.height), form)
  }
})

test("every stepped BGC tower can be climbed, including both legs under each spanning roof", () => {
  for (const b of buildingsBGC) {
    if (b === meridian) continue // The separate sky deck test includes the upper lip and safety rail.
    for (const level of stacks.get(b)!) {
      if (b.form === "portal" && level.start !== b.podium) continue
      const p = worldPoint(b, level.x, level.z)
      const face = plot(p.x, p.z, level.w, level.d, b.angle)
      const top = b.form === "portal" ? b.height : level.end
      assert.ok(roundTrip(face, cityY + level.start, cityY + top), b.name + " at " + top)
    }
  }
})

test("downtown podiums, hillside cabins and provincial roofs support a climb, save and descent", () => {
  for (const b of buildingsBGC) assert.ok(roundTrip(b, cityY, cityY + b.podium), b.name)
  for (const b of properties) assert.ok(roundTrip(b, b.y, b.y + b.height), b.name)
  for (const b of hillsideHomes) assert.ok(roundTrip(b, b.y, b.y + b.h), String(b.x))
  for (const b of homesteads) {
    const a = farmPlan(b)
    const p = worldPoint(b, a.x, (a.front + a.rear) / 2)
    const roof = plot(p.x, p.z, a.w + 1.04, a.d + 1.75, b.angle)
    assert.ok(roundTrip(roof, b.y, b.y + a.floor + a.height), b.kind)
  }
})

test("industrial roofs, board houses, kiosks and round landmarks have return routes", () => {
  for (const b of yardParts) {
    if (["guard", "scale", "ruin", "shell", "tent", "press", "silo", "hut", "stall"].includes(b.kind))
      assert.ok(roundTrip(b, b.site.y, b.site.y + b.top), b.kind)
  }
  for (const b of waterfrontSites) {
    if (["hut", "warehouse", "kiosk", "awning"].includes(b.kind))
      assert.ok(roundTrip(b, b.y, b.y + 3.5), b.kind + " " + b.z)
  }
  for (const [m, r, base, top] of [
    [TOWER, 4.83, 0, 6],
    [MILL, 5.04, 0, 12.16],
    [BEACON, 5.45, 0, 3.9],
    [BEACON, 4.07, 3.9, 23.68],
    [BEACON, 2.95, 23.68, 28.1],
  ] as const)
    assert.ok(roundTrip(plot(m.x, m.z, r * 2, r * 2), m.height + base, m.height + top), m.x + " / " + top)
})
