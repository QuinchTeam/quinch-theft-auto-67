import assert from "node:assert/strict"
import { test } from "node:test"
import { Geometry } from "../client/src/rendering/geometry.js"
import { drawCurb } from "../client/src/world/infrastructure/curbs.js"
import { paintedLanes } from "../client/src/world/infrastructure/lanes.js"
import { farmPaving } from "../client/src/world/terrain/paving/province.js"
import { session } from "../shared/baguio/roads.js"
import { avenuesNS, campDrive, fifth, parkway, streets } from "../shared/bgc/roads.js"
import { curbProfile, curbSites, curbSupport, villageLanes } from "../shared/curbs.js"
import { chassisY } from "../shared/driving.js"
import { worldPoint } from "../shared/plots.js"
import { highways, roadStation, spans } from "../shared/province/roads.js"
import { roadBed } from "../shared/roadbed.js"
import { curbHeight, pavementHeight } from "../shared/sidewalks.js"
import { hasPavedBed, roads, roadside } from "../shared/streets.js"
import { footing, streetDeck } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"

test("concrete lanes and asphalt highways crown above their sloped verges without city curbs", () => {
  const highway = highways.find((r) => r.name === "Maharlika Highway" && r.points.some((p) => p.z > 490))!
  const lane = highways.find((r) => r.name === "Taal Lake Road")!
  assert.notEqual(farmPaving(highway.width), farmPaving(lane.width))
  for (const r of [highway, lane]) {
    const distance = r.length / 2
    const rise = (side: number) => {
      const p = roadStation(r, distance, side)
      assert.equal(curbSupport(p.x, p.z), -Infinity)
      return roadBed(p.x, p.z, 8) - 8
    }
    const edge = r.width / 2
    for (const s of [-1, 1]) {
      const lip = rise(s * edge)
      assert.ok(rise(0) > lip + 0.035, r.name)
      assert.ok(lip > 0.26, r.name)
      const verge = rise(s * (edge + 0.5 * r.walk))
      assert.ok(verge > 0 && verge < lip, r.name)
      assert.ok(rise(s * (edge + r.walk + 0.6)) < 0.01, r.name)
    }
  }
  assert.ok(!curbSites.some((p) => p.route === campDrive))
  for (const bridge of spans) {
    for (const sign of [-1, 1]) {
      const p = worldPoint(bridge, sign * (bridge.width / 2 + 0.1), 0)
      assert.equal(roadBed(p.x, p.z, bridge.y), bridge.y)
    }
  }
})

test("Pantalan crowns both motor street widths and leaves foot lanes and bridge decks alone", () => {
  for (const name of ["Sampaguita", "Ilang-ilang", "Pasilyo", "Dapithapon", "Tulay na Bato", "Tulay na Kahoy"]) {
    const street = roads.find((s) => s.name === name)!
    const paved = name === "Sampaguita" || name === "Ilang-ilang"
    assert.equal(hasPavedBed(street), paved, name)
    const height = (offset: number) => {
      const { x, z } = roadside(street, Math.sqrt(street.length2) / 2, offset)
      return roadBed(x, z, 8)
    }
    const edge = street.width / 2
    if (paved) {
      assert.ok(height(0) > height(edge) && height(edge) > 8, name)
      assert.equal(height(edge + 1.2), 8, name)
    } else assert.equal(height(0), 8, name)
  }
})

test("curbs, ramps and trimmed hillside walks use the same triangles for rendering and support", () => {
  const village = villageLanes.find((l) => l.route.walk && l.route.name === "Sampaguita")!
  for (const route of [session, avenuesNS[4], village.route]) {
    const p = curbSites.find((s) =>
      s.route === route && s.length > 1 && s.a.height === curbHeight && s.b.height === curbHeight,
    )!
    const x = p.x - p.sin * 0.24, z = p.z + p.cos * 0.24
    const ground = elevation(x, z)
    const height = streetDeck(x, z, ground)
    assert.ok(height > ground + 0.08 && height < ground + 0.23, route.name)
    assert.equal(footing(x, z, ground, ground), height)
    assert.equal(curbSupport(x, z, ground - 0.5), -Infinity)
  }
  const ramp = curbSites.find((p) => p.route === session && p.a.height !== p.b.height)!
  const hill = curbSites.find((p) => p.route.name === "Lake Drive" && curbProfile(p).a.width < p.a.width)!
  for (const p of [ramp, hill]) {
    const g = new Geometry()
    drawCurb(g, p, true)
    assert.ok(g.positions.every(Number.isFinite))
    for (const offset of [0, 3]) {
      const tri = g.indices.slice(offset, offset + 3)
      const [x, y, z] = [0, 1, 2].map((axis) =>
        tri.reduce((sum, i) => sum + g.positions[i * 3 + axis], 0) / 3,
      )
      assert.ok(Math.abs(pavementHeight(x, z, [p], curbProfile) - y) < 1e-6)
    }
  }
})

test("the mall boundary preserves vehicle support along the east curb of 10th Avenue", () => {
  const x = 1669.2
  for (const z of [941, 956, 1170, 1496, 1605, 1705, 1724]) {
    const ground = elevation(x, z)
    const curb = curbSupport(x, z, ground)
    assert.ok(curb > ground + 0.1)
    assert.equal(chassisY(x, z, ground), curb)
    assert.equal(streetDeck(x, z), curb)
  }
})

test("5th Avenue paint stays inside the approach and uses whole lane dashes", () => {
  const junctions = paintedLanes().filter((p) => p.x === fifth && streets.includes(p.z))
  const dashes = new Map<number, number>()
  for (const junction of junctions) {
    const g = new Geometry()
    junction.build(g, 2)
    // The parkway takes over 24 m south of 24th Street.
    if (junction.z === streets[0]) {
      for (let i = 2; i < g.positions.length; i += 3) {
        const z = g.positions[i]
        assert.ok(z >= -24.001)
        if (z < -10) assert.ok(Math.abs(g.positions[i - 2]) < parkway.width / 2)
      }
    }
    // Read the stripe separating the two inner lanes along the whole avenue.
    for (let i = 0; i < g.indices.length; i += 3) {
      const vertices = g.indices.slice(i, i + 3)
      if (!vertices.every((k) => Math.abs(g.positions[k * 3] - 3.35) < 0.09)) continue
      const ends = vertices.map((k) => junction.z + g.positions[k * 3 + 2])
      dashes.set(Math.min(...ends), Math.max(...ends))
    }
  }
  assert.ok(dashes.size > 40)
  let previous = -Infinity
  for (const [start, end] of [...dashes].sort(([a], [b]) => a - b)) {
    assert.ok(start - previous > 3)
    assert.ok(Math.abs(end - start - 4) < 1e-6)
    previous = end
  }
})
