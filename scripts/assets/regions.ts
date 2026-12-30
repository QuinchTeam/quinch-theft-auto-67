import assert from "node:assert/strict"
import type { Detail } from "../../client/src/rendering/lod.js"
import { estateGeometry } from "../../client/src/world/districts/bgc/estates.js"
import { provinceSites } from "../../client/src/world/districts/province/district.js"
import { palawanSites } from "../../client/src/world/districts/palawan/district.js"
import { stationSites } from "../../client/src/world/districts/stations.js"
import type { RegionalSite } from "../../client/src/world/sites.js"
import { tileGeometry, waterfrontTiles } from "../../client/src/world/districts/waterfront/district.js"
import { estates } from "../../shared/bgc/estates.js"
import { checkMesh } from "./mesh.js"

// Per merged draw, including gardens, furniture and signage.
const budgets = {
  Province: { near: 15_000, middle: 4_600, far: 800 },
  Palawan: { near: 18_000, middle: 6_000, far: 1_700 },
  Stations: { near: 1_600, middle: 300, far: 0 },
  Waterfront: { near: 14_000, middle: 8_500, far: 1_600 },
  "Skyline Hills": { near: 20_000, middle: 7_400, far: 1_900 },
}
type Region = keyof typeof budgets
const tiers = ["far", "middle", "near"] as const

export function auditRegionModel(region: Region, site: RegionalSite) {
  const { name, x, y, z, radius, angle = 0, minDetail = 0 } = site
  const label = `${region}/${name} (${x}, ${z})`
  assert.ok([x, y, z, radius, angle].every(Number.isFinite) && radius > 0, label + " has invalid bounds")
  assert.ok([0, 1, 2].includes(minDetail), label + " has invalid minimum detail")
  const counts = { near: 0, middle: 0, far: 0 }
  let previous = Infinity
  for (const detail of [2, 1, 0] as const) {
    // The province streamer skips hidden tiers before calling the builder.
    if (detail < minDetail) break
    const tier = tiers[detail]
    const id = label + " " + tier
    const total = checkMesh(id, () => site.model(detail), budgets[region][tier], "projection")
    assert.ok(total <= previous, `${id} increases from ${previous} to ${total} triangles`)
    previous = counts[tier] = total
  }
  return counts
}

function auditGroup(name: Region, sites: RegionalSite[]) {
  assert.ok(sites.length, name + " has no sites")
  const maxima = { near: 0, middle: 0, far: 0 }
  const culled = { near: 0, middle: 0, far: 0 }
  for (const site of sites) {
    const counts = auditRegionModel(name, site)
    for (const tier of tiers) {
      maxima[tier] = Math.max(maxima[tier], counts[tier])
      if (!counts[tier]) culled[tier]++
    }
  }
  return { name, entries: sites.length, maxima, culled }
}

function waterfrontSite(tile: (typeof waterfrontTiles)[number]): RegionalSite {
  // A tile with only small furnishings or wires has no far silhouette.
  // Reject a missing path or pier even if the streamer tolerates empty meshes.
  const far = tile.paths.length || tile.sites.some((s) => s.reach >= 5 && s.kind !== "wire")
  const model = (d: Detail) => tileGeometry(tile, d)
  if (!far)
    assert.equal(model(0).indices.length, 0, `Waterfront (${tile.x}, ${tile.z}) draws distant clutter`)
  return { name: "Tile", x: tile.x, y: 8, z: tile.z, radius: tile.reach, model, minDetail: far ? 0 : 1 }
}

export function auditRegions() {
  return [
    auditGroup("Province", provinceSites),
    auditGroup("Palawan", palawanSites),
    auditGroup("Stations", stationSites),
    auditGroup("Waterfront", waterfrontTiles.map(waterfrontSite)),
    auditGroup(
      "Skyline Hills",
      estates.map((b) => ({
        ...b.p,
        radius: Math.hypot(b.p.width, b.p.depth) * 0.5,
        model: (d) => estateGeometry(b, d),
      })),
    ),
  ]
}
