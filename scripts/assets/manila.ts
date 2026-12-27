import assert from "node:assert/strict"
import { Geometry } from "../../client/src/rendering/geometry.js"
import { closeGeometry } from "../../client/src/world/districts/metro/closeups.js"
import { manilaGeometry, manilaTiles, type Tile } from "../../client/src/world/districts/metro/district.js"
import { manilaMaterial } from "../../client/src/world/districts/metro/material.js"
import { boards, signColumns, signRows } from "../../client/src/world/districts/metro/signs.js"
import { train } from "../../client/src/world/districts/metro/transport.js"
import { baySites } from "../../shared/metro/bay.js"
import { manilaLots, type Lot } from "../../shared/metro/blocks.js"
import { branchAt } from "../../shared/metro/chains.js"
import { residence } from "../../shared/metro/residences.js"
import { walkSites } from "../../shared/metro/sidewalks.js"
import { sizes, streetProps } from "../../shared/metro/street.js"
import { spans, stations } from "../../shared/metro/transit.js"
import { checkMesh, checkPaint } from "./mesh.js"

// The alpha channel is a surface selector here. Interpolating two different
// finishes would sample unrelated materials, including sign-atlas slots.
function painted(g: Geometry) {
  const finish = (i: number) => Math.round(g.colors[4 * g.indices[i] + 3])
  for (let i = 0; i < g.indices.length; i += 3) {
    const a = finish(i)
    if (a !== finish(i + 1) || a !== finish(i + 2))
      assert.fail("Mixed Metro Manila surface finishes in triangle " + i / 3)
  }
  return g
}

// A tile can contain dozens of different builders. Select a deterministic
// cover of the catalogue instead of testing just a handful of coordinates.
// New roof shapes, shop types, transit lines and furniture join automatically.
function features(t: Tile) {
  const keys = new Set<string>()
  for (const b of t.lots) {
    if (b.use === "condo") keys.add("terrace " + residence(b).amenity.kind)
    else keys.add("tower " + b.form)
    keys.add("use " + b.use)
    const branch = branchAt(b)
    if (branch) keys.add(branch.brand + " " + branch.variant)
    if (b.open) keys.add("shop " + b.shop)
    if (b.landmark) keys.add("landmark " + b.name)
  }
  for (const p of t.shore) keys.add("waterfront " + p.kind)
  for (const w of t.sidewalks) {
    const shape = w.a.height !== w.b.height ? "cut" : w.a.skew || w.b.skew ? "curve" : "level"
    keys.add("sidewalk " + shape)
  }
  for (const p of t.props) keys.add("prop " + p.kind)
  for (const s of t.decks) keys.add("deck " + s.kind)
  for (const p of t.stops) keys.add("station " + p.name)
  for (const s of t.signs) keys.add(s.gateway ? "gateway" : "express gate")
  for (const wall of t.walls) keys.add(wall.covered ? "tunnel" : "quay")
  for (const [a] of t.cables) keys.add("wire " + a.kind)
  if (t.guards.length) keys.add("railings")
  if (t.supports.length) keys.add("viaduct")
  if (t.lights.length) keys.add("traffic")
  return [...keys]
}

// Fine trim is drawn per building near the player. Exercise the ground
// floor, a slice above street level, and the crown independently. Choosing
// the widest example exposes the largest runs of balconies and glazing.
function auditCloseups() {
  const cases = new Map<string, Lot>()
  for (const b of manilaLots) {
    const branch = branchAt(b)
    const key = b.landmark
      ? b.name
      : branch
        ? branch.brand + " " + branch.variant
        : b.use === "condo"
          ? "condo " + residence(b).amenity.kind + " " + residence(b).side
          : b.use === "tower" || b.use === "office"
            ? b.form
            : b.use + " " + (b.open ? b.shop : "closed")
    const prior = cases.get(key)
    if (!prior || b.width + b.depth > prior.width + prior.depth) cases.set(key, b)
  }
  let count = 0
  for (const [key, b] of cases) {
    const bands = new Set([0, 8 * Math.round(b.height / 16), 8 * Math.round(b.height / 8)])
    for (const y of bands) {
      const render = () => painted(closeGeometry(b, y))
      const label = "Metro " + key + " at " + y + " m"
      if (!render().indices.length) {
        assert.ok(b.use !== "condo" && y > 0, label + " has no detail")
        continue
      }
      checkMesh(label, render, b.use === "condo" ? 32000 : 24000, "projection")
      count++
    }
  }
  return count
}
export function auditManila() {
  checkPaint((scene) => [manilaMaterial(scene)])
  assert.equal(new Set(boards.map((b) => b.title)).size, boards.length)
  assert.ok(boards.length > 150 && boards.length <= Math.min(512, signColumns * signRows))
  assert.equal(manilaTiles.flatMap((t) => t.lots).length, manilaLots.length)
  assert.equal(manilaTiles.flatMap((t) => t.props).length, streetProps.length)
  assert.equal(manilaTiles.flatMap((t) => t.decks).length, spans.length)
  assert.equal(manilaTiles.flatMap((t) => t.shore).length, baySites.length)
  assert.equal(manilaTiles.flatMap((t) => t.sidewalks).length, walkSites.length)
  const inventory = manilaTiles
    .map((t) => ({ t, keys: features(t) }))
    .sort((a, b) => b.keys.length - a.keys.length)
  const seen = new Set<string>()
  const selected = new Set<Tile>()
  for (const { t, keys } of inventory) {
    if (!keys.some((k) => !seen.has(k))) continue
    selected.add(t)
    for (const key of keys) seen.add(key)
  }
  for (const name in sizes) assert.ok(seen.has("prop " + name), "Missing Metro Manila prop " + name)
  for (const stop of stations) assert.ok(seen.has("station " + stop.name), "Missing " + stop.name)
  for (const field of ["props", "lots", "decks", "sidewalks", "shore", "supports"] as const) {
    selected.add(manilaTiles.reduce((a, b) => (a[field].length > b[field].length ? a : b)))
  }
  let meshes = 0
  for (const t of selected)
    for (const d of ["skyline", 0, 1, 2] as const) {
      const draw = () => painted(manilaGeometry(t, d))
      if ((d === 0 || d === "skyline") && !draw().indices.length) continue
      const label = "Metro Manila " + t.x + ", " + t.z + " / " + d
      const limit = d === "skyline" ? manilaGeometry(t, 0).indices.length / 3 : [4800, 18000, 62000][d]
      checkMesh(label, draw, limit, "projection")
      meshes++
    }
  checkMesh(
    "Linya Dos",
    () => {
      const g = new Geometry()
      train(g)
      return painted(g)
    },
    4000,
    "projection",
  )
  return { sites: manilaTiles.length, meshes: meshes + 1 + auditCloseups() }
}
