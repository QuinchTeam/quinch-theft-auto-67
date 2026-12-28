import { strict as assert } from "node:assert"
import { test } from "node:test"
import { carabao, farmhouse } from "../client/src/world/districts/province/houses.js"
import { checkMesh } from "../scripts/assets/mesh.js"
import { move } from "../server/movement.js"
import { localPoint, worldPoint } from "../shared/plots.js"
import { farmPlan, planFarmstead, type Farmstead } from "../shared/province/homes.js"
import { homesteads } from "../shared/province/villages.js"
import { footing } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { canStep } from "../shared/world.js"

const styles: Farmstead["kind"][] = ["kubo", "silong", "tindahan", "bodega", "bungalow", "kapilya"]

test("surveyed front steps reach the porches and interiors with clearance on both sides", () => {
  assert.ok(homesteads.length)
  for (const lot of homesteads) {
    const { x, front, rear, floor } = farmPlan(lot)
    const shop = lot.kind === "tindahan"
    const name = lot.kind + " " + lot.seed
    for (const side of [-0.51, 0, 0.51]) {
      let y = lot.y
      for (let z = -lot.depth / 2; z < (shop ? front - 0.66 : rear - 2.44); z += 0.12) {
        const p = worldPoint(lot, x + side, z)
        const next = footing(p.x, p.z, undefined, y)
        if (Math.abs(next - y) > 0.39 || !canStep(p.x, p.z, next))
          assert.fail(name + " blocked at " + [p.x, next, p.z])
        y = next
      }
      assert.ok(Math.abs(y - lot.y - floor) < 0.015, name)
    }
    if (lot.kind === "silong") {
      const p = worldPoint(lot, x, (front + rear) / 2)
      assert.equal(footing(p.x, p.z, undefined, lot.y), lot.y)
      assert.ok(canStep(p.x, p.z, lot.y))
    }
  }
})
test("server movement climbs the raised houses at both short and delayed network ticks", () => {
  for (const lot of homesteads.filter((lot) => lot.kind === "silong" || lot.kind === "kubo")) {
    const { x, front, floor } = farmPlan(lot)
    for (const ms of [30, 60, 95]) {
      const p = worldPoint(lot, x, -lot.depth / 2)
      const dir = { x: -lot.sin, z: lot.cos }
      let y = lot.y
      for (let i = 0; i < 90 && localPoint(lot, p.x, p.z).z < front + 0.82; i++) {
        const feet = move(
          p,
          dir,
          ms,
          "stand",
          false,
          Math.abs(y - elevation(p.x, p.z)) < 0.002 ? undefined : y,
        )
        y = footing(p.x, p.z, undefined, feet)
      }
      assert.ok(localPoint(lot, p.x, p.z).z > front + 0.76, lot.kind + " entry at " + ms)
      assert.ok(Math.abs(y - lot.y - floor) < 0.01)
    }
  }
})
test("seeded houses fit their reserved parcels at every detail level", () => {
  for (const style of styles)
    for (const seed of [0, 1, 13, 237]) {
      const b = planFarmstead(24, 36, 0.76, 7, seed, style)
      assert.ok(b.width <= 18 && b.depth <= 16)
      let previous = 12000
      for (const d of [2, 1, 0] as const) {
        const limit = Math.min([280, 2600, 12000][d], previous)
        previous = checkMesh(style + " " + seed + " / " + d, () => farmhouse(b, d), limit, "projection")
        const { positions } = farmhouse(b, d)
        let roof = 0
        for (let i = 0; i < positions.length; i += 3) {
          const x = positions[i],
            y = positions[i + 1],
            z = positions[i + 2]
          if (Math.abs(x) > b.width / 2 + 2 || Math.abs(z) > b.depth / 2 + 2)
            assert.fail(style + " overhang " + [x, y, z])
          roof = Math.max(roof, y)
        }
        assert.ok(Math.abs(roof - b.roof) < 0.12, style + " roof")
      }
    }
})
test("grazing buffalo retain a grounded silhouette in each mesh", () => {
  for (const d of [2, 1, 0] as const) {
    checkMesh("carabao " + d, () => carabao(1, d), [200, 2200, 5000][d], "projection")
    const { positions } = carabao(5, d)
    const feet = new Set<string>()
    for (let i = 0; i < positions.length; i += 3) {
      if (positions[i + 1] < 0.04 && Math.abs(positions[i + 2]) < 1)
        feet.add(Math.sign(positions[i]) + "," + Math.sign(positions[i + 2]))
    }
    assert.equal(feet.size, 4)
  }
})
