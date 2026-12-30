import assert from "node:assert/strict"
import { basins, dyePools, upperBowls } from "../../shared/basins.js"
import { skyline } from "../../shared/bgc/roads.js"
import { grandPool } from "../../shared/bgc/condo.js"
import { waterLevel } from "../../shared/baguio/water.js"
import { inland, POND, riverX } from "../../shared/geography.js"
import { tinago, hotSpring, crater, taal, falls } from "../../shared/province/water.js"
import { linkCenter, riverLinks } from "../../shared/metro/crossings.js"
import { canalZ, culvert, floodway } from "../../shared/metro/estero.js"
import { lodRanges } from "../../client/src/rendering/lod.js"
import { reflectedShore } from "../../client/src/world/districts/baguio/reflection.js"
import { terrainGeometry, terrainResolution } from "../../client/src/world/terrain/grid.js"
import { dyes } from "../../client/src/world/palettes/pantalan.js"
import {
  openSea,
  waterDetail,
  waterGeometry,
  waterSites,
  type WaterSite,
} from "../../client/src/world/water/catalog.js"
import { jetGeometry, jetMaterial, jetPoint } from "../../client/src/world/water/jets.js"
import { waterMaterial } from "../../client/src/world/water/ocean.js"
import { splashGeometry } from "../../client/src/world/water/splashes.js"
import { checkMesh, checkPaint } from "./mesh.js"

type Tiers = [far: number, middle: number, near: number]
type Budget = { surface: Tiers; jets?: Tiers }

// Maximum triangles per site. A new playable basin must declare its budget,
// any streams and its profile before it can enter a production build.
const budgets: Record<WaterSite["id"], Budget> = {
  amihan: { surface: [150, 850, 5_300] },
  habagat: { surface: [150, 850, 5_300] },
  lake: { surface: [1_600, 6_400, 25_600] },
  roses: { surface: [500, 2_200, 13_000], jets: [1_200, 3_300, 7_200] },
  wright: { surface: [400, 2_600, 15_000], jets: [800, 2_300, 5_000] },
  spring: { surface: [320, 1_500, 9_000] },
  plaza: { surface: [110, 250, 1_200], jets: [320, 900, 2_000] },
  highStreet: { surface: [200, 900, 5_500], jets: [750, 2_100, 4_600] },
  dyers: { surface: [400, 400, 1_000] },
  grandPool: { surface: [140, 850, 5_100] },
}
for (const pool of skyline.pools) budgets[pool.id] = { surface: [110, 300, 1800] }

function checkSwitches(site: WaterSite) {
  const { x, z, rx, rz, level } = site.pools[0]
  const radius = Math.hypot(rx, rz)
  for (const software of [false, true]) {
    const detail = waterDetail(site, software)
    const ranges = lodRanges(site.profile, software)
    for (const active of [false, true]) {
      const near = x + radius + ranges.near + (active ? ranges.retain.near : 0)
      const middle = x + radius + ranges.middle + (active ? ranges.retain.middle : 0)
      assert.equal(detail(near - 0.01, level, z, active ? 2 : 1), 2, site.id + " near tier")
      assert.equal(detail(near + 0.01, level, z, active ? 2 : 1), 1, site.id + " middle tier")
      if (site.id === "highStreet") {
        assert.equal(detail(x + 165, level, z, 1), -1, "Splash pad outlived its pavement")
      } else {
        assert.equal(detail(middle - 0.01, level, z, active ? 1 : 0), 1, site.id + " middle tier")
        assert.equal(detail(middle + 0.01, level, z, active ? 1 : 0), 0, site.id + " far tier")
      }
    }
  }
}

export function auditWaterSite(site: WaterSite) {
  const { id, pools, jets } = site
  const budget = budgets[id]
  assert.ok(budget, id + " needs a water budget")
  assert.ok(pools.length > 0, id + " needs a pool")
  assert.equal(jets.length > 0, !!budget.jets, id + " has the wrong jet policy")
  for (const pool of pools) {
    const { x, z, rx, rz, level, bed } = pool
    assert.ok([x, z, rx, rz, level, bed].every(Number.isFinite), id + " has non-finite bounds")
    assert.ok(rx > 0 && rz > 0 && bed < level, id + " needs positive area and depth")
    assert.ok(pool.shape === "rectangle" || pool.shape === "ellipse", id + " has an unknown footprint")
    assert.equal(waterLevel(x, z, bed), level, id + " disagrees with gameplay waterline")
  }
  for (const jet of jets) {
    const [x, y, z] = jet.to
    const pool = pools.find((p) => p.level === y)
    assert.ok(pool, id + " stream does not land at the waterline")
    const u = Math.abs(x - pool.x) / pool.rx,
      v = Math.abs(z - pool.z) / pool.rz
    assert.ok((pool.shape === "rectangle" ? Math.max(u, v) : Math.hypot(u, v)) <= 1, id + " escaped its pool")
    assert.ok(jet.rise > 0 && jet.rise * 40 <= 255 && jet.radius > 0, id + " has invalid jet dimensions")
    assert.ok(jetPoint(jet, 0.5).every(Number.isFinite), id + " has a non-finite trajectory")
  }
  checkSwitches(site)
  let surfaces = Infinity,
    streams = Infinity
  for (const detail of [2, 1, 0] as const) {
    const label = "water/" + id + " tier " + detail
    surfaces = checkMesh(
      label,
      () => waterGeometry(site, detail),
      Math.min(surfaces, budget.surface[detail]),
      "projection",
    )
    if (budget.jets)
      streams = checkMesh(
        label + " jets",
        () => jetGeometry(site, detail),
        Math.min(streams, budget.jets[detail]),
        "projection",
      )
  }
  return jets.length ? 6 : 3
}

export function auditWater() {
  checkPaint((scene) => [waterMaterial(scene), jetMaterial(scene)])
  const byId = new Map(waterSites.map((s) => [s.id, s]))
  assert.equal(byId.size, waterSites.length, "Duplicate water site")
  assert.deepEqual([...byId.keys()].sort(), Object.keys(budgets).sort(), "Missing water site")
  for (const [id, pool] of Object.entries(basins)) {
    const bowls = id === "roses" || id === "plaza" ? upperBowls[id] : []
    assert.deepEqual(byId.get(id as WaterSite["id"])?.pools, [pool, ...bowls], "Unregistered pool at " + id)
  }
  assert.deepEqual(byId.get("dyers")?.pools, dyePools, "Unregistered dye pool")
  assert.deepEqual(byId.get("grandPool")?.pools, [grandPool], "Missing Bonifacio Grand pool")
  for (const pool of skyline.pools)
    assert.deepEqual(byId.get(pool.id)?.pools, [pool], "Missing hillside pool " + pool.id)
  assert.equal(dyePools.length, dyes.length, "Missing dyed surface")
  let meshes = waterSites.reduce((total, site) => total + auditWaterSite(site), 0)
  checkMesh("open sea", openSea, 8, "projection")
  checkMesh("Burnham Lake reflection", () => {
    const build = reflectedShore()
    let step = build.next()
    while (!step.done) step = build.next()
    return step.value
  }, 26_000, "projection")
  meshes += 2
  const tiles = [
    ["coast", 0, inland(0, 1) + 1],
    ["pond", POND.x, POND.z],
    ["ford", riverX(125), 125],
    ["estuary", riverX(-890), -890],
    ["Manila channel", linkCenter, riverLinks[1].z],
    ["open estero", -350, canalZ],
    ["covered estero", (culvert.west + culvert.east) / 2, canalZ],
    ["flood bypass", (floodway.west + floodway.east) / 2, floodway.z],
    ["Taal lake", taal.x + 91, taal.z],
    ["Volcano Island", crater.x, crater.z],
    ["Tinago spring", tinago.x, tinago.z],
    ["Pansol spring", hotSpring.x, hotSpring.z],
    ...falls.map(({ stream, lip, top }) => [stream + " drop " + lip, top.x, top.z] as const),
  ] as const
  for (const software of [false, true]) {
    const n = terrainResolution(software)
    for (const [name, x, z] of tiles) {
      const tile = { x: Math.floor(x / 40) * 40, z: Math.floor(z / 40) * 40, size: 40, stitch: 0 }
      checkMesh(name, () => terrainGeometry(tile, n).water, 2 * n * n, "projection")
      meshes++
    }
    checkMesh("splash particles", () => splashGeometry(software), software ? 360 : 800, "projection")
    meshes++
  }
  return { sites: byId.size + tiles.length + 1, meshes }
}
