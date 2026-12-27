import assert from "node:assert/strict"
import { Geometry } from "../../client/src/rendering/geometry.js"
import type { Detail } from "../../client/src/rendering/lod.js"
import { houseGeometry } from "../../client/src/world/buildings/pantalan/houses.js"
import { features } from "../../client/src/world/districts/baguio/district.js"
import { metroBlocks } from "../../client/src/world/districts/bgc/district.js"
import { patches } from "../../client/src/world/districts/smokey-mountain/district.js"
import { buildings } from "../../shared/terrain.js"

// Rounded limits per generated site, including any labels. Dense street batches
// have no skyline mesh. Their renderer stops calling build at the far tier.
const limits = {
  Baguio: { near: 70_000, middle: 30_000, far: 3_200 },
  BGC: { near: 32_000, middle: 5_000, far: 1_500 },
  "BGC dense": { near: 56_000, middle: 4_000, far: 0 },
  "Smokey Mountain": { near: 32_000, middle: 12_000, far: 1_800 },
  Pantalan: { near: 9_000, middle: 5_500, far: 4_000 },
}
type Group = keyof typeof limits
const tiers = ["far", "middle", "near"] as const
type Counts = Record<(typeof tiers)[number], number>

function triangles(g: Geometry, label: string) {
  const vertices = g.positions.length / 3
  assert.ok(Number.isInteger(vertices) && g.indices.length % 3 === 0, `${label} has incomplete geometry`)
  assert.equal(g.normals.length, vertices * 3, `${label} needs one normal per vertex`)
  assert.equal(g.colors.length, vertices * 4, `${label} needs RGBA per vertex`)
  for (const values of [g.positions, g.normals, g.colors]) {
    for (const value of values)
      if (!Number.isFinite(value)) throw new Error(`${label} has non-finite geometry`)
  }
  for (const index of g.indices) {
    if (!Number.isInteger(index) || index < 0 || index >= vertices)
      throw new Error(`${label} has invalid index ${index}`)
  }
  return g.indices.length / 3
}

export function auditDistrictModel(
  group: Group,
  name: string,
  build: (detail: Detail) => Geometry[],
  minDetail: Detail = 0,
): Counts {
  assert.ok([0, 1, 2].includes(minDetail), `${group}/${name} has invalid minimum detail`)
  const counts = { near: 0, middle: 0, far: 0 }
  let previous = Infinity
  for (const detail of [2, 1, 0] as const) {
    const tier = tiers[detail]
    const label = `${group}/${name} ${tier}`
    const limit = limits[group][tier]
    const meshes = limit === 0 ? [] : build(detail)
    const total = meshes.reduce((sum, mesh) => sum + triangles(mesh, label), 0)
    if (detail < minDetail) assert.equal(total, 0, `${label} draws below its minimum detail`)
    else if (limit) assert.ok(total > 0, `${label} is empty`)
    assert.ok(total <= limit, `${label} has ${total} triangles, maximum ${limit}`)
    assert.ok(total <= previous, `${label} increases from ${previous} to ${total} triangles`)
    counts[tier] = previous = total
  }
  return counts
}

function auditGroup<T>(
  name: Group,
  sites: T[],
  describe: (site: T) => { name: string; minDetail?: Detail },
  build: (site: T, detail: Detail) => Geometry[],
) {
  assert.ok(sites.length, `${name} has no sites`)
  const maxima = { near: 0, middle: 0, far: 0 }
  const culled = { near: 0, middle: 0, far: 0 }
  for (const site of sites) {
    const model = describe(site)
    const counts = auditDistrictModel(name, model.name, (detail) => build(site, detail), model.minDetail)
    for (const tier of tiers) {
      maxima[tier] = Math.max(maxima[tier], counts[tier])
      if (!counts[tier]) culled[tier]++
    }
  }
  return { name, entries: sites.length, maxima, culled }
}

export function auditDistricts() {
  function block(site: (typeof metroBlocks)[number], detail: Detail) {
    const g = new Geometry()
    site.build(g, detail)
    return [g]
  }
  const named = (site: { name: string; minDetail?: Detail }) => site
  return [
    auditGroup("Baguio", features, named, (site, detail) => {
      const g = new Geometry()
      site.draw(g, detail)
      return [g]
    }),
    auditGroup(
      "BGC",
      metroBlocks.filter((site) => !site.dense),
      named,
      block,
    ),
    auditGroup(
      "BGC dense",
      metroBlocks.filter((site) => site.dense),
      named,
      block,
    ),
    auditGroup("Smokey Mountain", patches, named, (site, detail) => {
      const kit = site.model(detail)
      return [kit.g, kit.labels]
    }),
    auditGroup(
      "Pantalan",
      buildings,
      (site) => ({ name: String(site.id) }),
      (site, detail) => [houseGeometry(site, detail === 2, detail === 0)],
    ),
  ]
}
