import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { waterfrontSites, type WaterfrontSite } from "../../../../../shared/waterfront/sites.js"
import { Frame } from "../../../rendering/frame.js"
import { Geometry } from "../../../rendering/geometry.js"
import { districtDetail, lodRanges, type Detail } from "../../../rendering/lod.js"
import { surfaceHeight } from "../../water/waves.js"
import { beachArt, kiosk, parasol, rescue, surf, volleyball } from "./beach.js"
import { boat, davit } from "./craft.js"
import { awning, furniture, quay, rail, sport } from "./fixtures.js"
import { gold, ivory, red, rod } from "./kit.js"
import { paintPath, sections, type Section } from "./paths.js"
import { litter, outfall, salvage, shed, utility } from "./works.js"

const draw: Record<WaterfrontSite["kind"], (f: Frame, s: WaterfrontSite, d: Detail) => void> = {
  landing: quay,
  pier: quay,
  bridge: quay,
  rail,
  awning,
  lantern: furniture,
  bench: furniture,
  planter: furniture,
  bikes: sport,
  fitness: sport,
  hut: shed,
  warehouse: shed,
  fuel: salvage,
  scrap: salvage,
  utility,
  wire: utility,
  debris: litter,
  outfall,
  boat,
  davit,
  net: volleyball,
  letters: beachArt,
  kiosk,
  parasol,
  rescue,
  surf,
  buoy: (f, s, d) => {
    f.oval([0, 0.155, 0], [0.36, 0.386, 0.36], s.variant % 2 ? red : gold, d ? 8 : 4)
    if (d) rod(f, [0, 0.136, 0], [0, 0.228, 0], 0.372, ivory, 8)
  },
}

type Tile = { x: number; z: number; reach: number; sites: WaterfrontSite[]; paths: Section[] }
const grid = new Map<number, Tile>()
function cell(x: number, z: number, r: number): Tile {
  const i = Math.floor(x / 48),
    j = Math.floor(z / 48)
  const id = j * 64 + i
  const t = grid.get(id) ?? { x: 48 * i + 24, z: 48 * j + 24, reach: 0, sites: [], paths: [] }
  if (!grid.has(id)) grid.set(id, t)
  t.reach = Math.max(t.reach, Math.hypot(x - t.x, z - t.z) + r)
  return t
}
const drift = waterfrontSites.filter((s) => s.kind === "debris" || s.kind === "buoy")
for (const s of waterfrontSites)
  if (s.kind !== "debris" && s.kind !== "buoy") cell(s.x, s.z, s.reach).sites.push(s)
for (const s of sections) cell(s.x, s.z, s.length / 2 + s.walk.width / 2).paths.push(s)
export const waterfrontTiles = [...grid.values()]

export function tileGeometry(t: Tile, d: Detail) {
  const g = new Geometry()
  for (const path of t.paths) paintPath(g, path, d)
  for (const s of t.sites) {
    if (!d && (s.reach < 5 || s.kind === "wire")) continue
    const model = new Geometry()
    draw[s.kind](new Frame(model), s, d)
    g.append(model, s.x, s.y, s.z, s.angle)
  }
  return g
}

// Build only visible reaches of the waterfront. A walk, its furnishings
// and all its pilings share a mesh and the city's pixel material.
export function createWaterfront(material: Material, software: boolean) {
  const flotsam = drift.map((s) => ({ s, level: 0 as Detail, mesh: undefined as Mesh | undefined }))
  const ranges = lodRanges("bgcDense", software)
  const tiles = waterfrontTiles.map((t) => ({ t, level: -1, mesh: undefined as Mesh | undefined }))
  let oldX = Infinity,
    oldZ = Infinity,
    oldY = Infinity
  return (x: number, z: number, y: number, time: number) => {
    for (const raft of flotsam) {
      const { s } = raft
      const distance = Math.hypot(x - s.x, z - s.z, y)
      const d = distance < 44 ? 2 : distance < (software ? 85 : 141) ? 1 : 0
      if (d !== raft.level) {
        raft.mesh?.dispose()
        raft.mesh = undefined
        raft.level = d
        if (d) {
          const g = new Geometry()
          draw[s.kind](new Frame(g), s, d)
          raft.mesh = g.mesh("Tidal drift", material)
          raft.mesh.rotation.y = -s.angle
        }
      }
      if (raft.mesh) raft.mesh.position.set(s.x, surfaceHeight(s.x, s.z, -3.31, time), s.z)
    }
    if (Math.abs(oldX - x) + Math.abs(oldZ - z) + Math.abs(oldY - y) < 3) return
    oldX = x
    oldZ = z
    oldY = y
    for (const b of tiles) {
      const { t } = b
      const distance = Math.hypot(x - t.x, z - t.z, y - 8) - t.reach
      const level = distance > (software ? 458 : 760) ? -1 : districtDetail(ranges, distance, b.level)
      if (level === b.level) continue
      b.level = level
      b.mesh?.dispose()
      b.mesh = undefined
      if (level < 0) continue
      const g = tileGeometry(t, level as Detail)
      if (!g.indices.length) continue
      b.mesh = g.mesh("Waterfront / " + t.x + " / " + t.z, material)
      b.mesh.freezeWorldMatrix()
    }
  }
}
