import { strict as assert } from "node:assert"
import { test } from "node:test"
import { tileGeometry, waterfrontTiles } from "../client/src/world/districts/waterfront/district.js"
import { visitors } from "../client/src/world/districts/waterfront/people.js"
import { cityTurf } from "../client/src/world/vegetation/grass/lawns.js"
import { checkMesh } from "../scripts/assets/mesh.js"
import { roadClear } from "../server/driving.js"
import { WorldState } from "../server/state.js"
import { chassisY } from "../shared/driving.js"
import { inland } from "../shared/geography.js"
import { eastEnd, linkLevel, riverLinks, westEnd } from "../shared/metro/crossings.js"
import { segments } from "../shared/paths.js"
import { worldPoint } from "../shared/plots.js"
import { footing } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import {
  waterfrontDeck,
  waterfrontSites,
  waterfrontSolids,
  waterfrontTrees,
} from "../shared/waterfront/sites.js"
import {
  bankWalkX,
  beachShore,
  sandEdge,
  walks,
  waterfrontClearance,
  waterfrontGrade,
  waterfrontTurf,
} from "../shared/waterfront/survey.js"
import { canStep, type Point } from "../shared/world.js"

function clearPath(points: Point[], half: number) {
  for (const s of segments([points])) {
    const l = Math.sqrt(s.length2),
      n = Math.ceil(l * 2)
    for (let i = 0; i <= n; i++)
      for (const side of [-half, 0, half]) {
        const x = s.x + (s.dx * i) / n - (side * s.dz) / l,
          z = s.z + (s.dz * i) / n + (side * s.dx) / l
        const y = footing(x, z, undefined, 8)
        if (Math.abs(y - 8) > 0.19 || !canStep(x, z, y)) assert.fail("Broken waterfront path at " + [x, y, z])
      }
  }
}
test("walk both riverbanks, the entire beach park and all cross paths and jetties", () => {
  for (const walk of walks) clearPath(walk.points, walk.width * 0.32)
  for (const link of riverLinks)
    for (const side of [-1, 1] as const) {
      const x = bankWalkX(side, link.z)
      clearPath(
        [
          { x, z: link.z - 22 },
          { x, z: link.z + 22 },
        ],
        1.83,
      )
    }
  const piers = waterfrontSites.filter((s) => s.kind === "pier")
  assert.ok(piers.some((s) => s.x < 200) && piers.some((s) => s.x > 200))
  for (const s of piers) {
    clearPath([worldPoint(s, 3 - s.width / 2, 0), worldPoint(s, s.width / 2 - 3, 0)], 1)
    for (let i = 1; i < s.width; i += 1.25) {
      const q = worldPoint(s, i - s.width / 2, 0)
      assert.equal(cityTurf(q.x, q.z), false)
    }
    const p = worldPoint(s, (s.width / 2 - 3) * (s.x < 200 ? 1 : -1), 0)
    assert.equal(waterfrontDeck(p.x, p.z), s.y)
    assert.equal(waterfrontDeck(p.x, p.z, 0), -Infinity)
    assert.ok(elevation(p.x, p.z) < 0)
  }
  assert.ok(elevation(5, 1154) < 0)
  assert.equal(waterfrontDeck(5, 1154, 0), -Infinity)
})
test("all marked lanes on each bridge clear the promenades and keep their surveyed rise", () => {
  const world = new WorldState()
  for (const link of riverLinks)
    for (let lane = 1.825; lane < link.width / 2 - 1.1; lane += 3.65)
      for (const side of [-1, 1]) {
        let y = 8
        for (let x = westEnd; x <= eastEnd; x += 0.72) {
          const z = link.z + side * lane
          y = chassisY(x, z, y)
          assert.ok(Math.abs(y - linkLevel(link, x)) < 0.067, link.name + " height " + [x, y, z])
          assert.ok(
            roadClear({ x, z, yaw: (side * Math.PI) / 2 }, world, undefined, y),
            link.name + " traffic " + [x, y, z],
          )
        }
      }
})
test("white sand runs to the original waterline and stops before the reserved east strip", () => {
  for (let x = 420; x <= 1654; x += 4) {
    const shore = beachShore(x)
    assert.ok(Math.abs(inland(x, shore)) < 0.044)
    assert.ok(shore - sandEdge(x) > 40)
    for (let z = sandEdge(x) + 4; z < shore; z += 2) {
      assert.equal(cityTurf(x, z), false)
      assert.ok(elevation(x, z) >= elevation(x, z + 0.5) - 0.01)
    }
  }
  for (let z = 851; z < 1980; z += 5)
    for (const x of [1690, 1695, 1730, 1790]) {
      assert.equal(waterfrontGrade(x, z, 3.714, inland(x, z)), 3.714)
      assert.equal(waterfrontClearance(x, z), Infinity)
      assert.equal(waterfrontTurf(x, z), undefined)
      assert.equal(waterfrontDeck(x, z), -Infinity)
    }
  for (const s of [...waterfrontSites, ...waterfrontSolids]) {
    assert.ok(s.x + (Math.abs(s.cos) * s.width) / 2 + (Math.abs(s.sin) * s.depth) / 2 < 1690)
    assert.ok(s.z - (Math.abs(s.sin) * s.width) / 2 - (Math.abs(s.cos) * s.depth) / 2 >= 850)
  }
  for (const t of waterfrontTrees) {
    assert.ok(t.x < 1670)
    assert.ok(Math.abs(t.y - elevation(t.x, t.z)) < 0.06)
  }
})
test("working docks keep their floating debris west of the recreational bank", () => {
  const debris = waterfrontSites.filter((s) => s.kind === "debris")
  assert.ok(debris.length >= 24)
  for (const s of debris) assert.ok(s.x < 200 && elevation(s.x, s.z) < -0.2)
  for (const p of visitors())
    for (let t = 0; t < 75; t += 1.25) {
      const { x, z } = p.position(t)
      assert.ok(
        Math.abs(footing(x, z, undefined, p.floor) - p.floor) < 0.14 && canStep(x, z, p.floor),
        "crowd route " + [x, z],
      )
    }
})
test("batched promenade geometry keeps deterministic colours and detail budgets", () => {
  for (const tile of waterfrontTiles) {
    let near = 22000
    for (const d of [2, 1, 0] as const) {
      const build = () => tileGeometry(tile, d)
      if (d === 0 && !build().indices.length) continue
      near = checkMesh(
        "waterfront " + [tile.x, tile.z, d],
        build,
        Math.min(near, [4000, 14400, 22000][d]),
        "projection",
      )
    }
  }
})
