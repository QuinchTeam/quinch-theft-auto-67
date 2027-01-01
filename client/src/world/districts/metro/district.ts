import type { Scene } from "@babylonjs/core/scene.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Solid } from "../../../../../shared/baguio/city.js"
import { manilaLots, type Lot } from "../../../../../shared/metro/blocks.js"
import { cables, streetProps, type Prop } from "../../../../../shared/metro/street.js"
import {
  barriers,
  columns,
  lineZ,
  retainingWalls,
  roadSigns,
  spans,
  stations,
  type Barrier,
  type ManilaDeck,
  type Quay,
  type RoadSign,
} from "../../../../../shared/metro/transit.js"
import { Geometry, uploadMesh } from "../../../rendering/geometry.js"
import type { CityBlock, CityStream } from "../city-stream.js"
import { baySites, drawBaySite, type BaySite } from "./bay.js"
import { closeGeometry, closeups } from "./closeups.js"
import { districtDetail, lodRanges, type Detail } from "../../../rendering/lod.js"
import { manilaMaterial, signs } from "./material.js"
import { walkSites, drawWalkSite, type WalkSite } from "./sidewalks.js"
import { junction, junctions, type Junction } from "./signals.js"
import { droop, prop } from "./streetscape.js"
import { tower } from "./towers.js"
import {
  concretePier,
  overhead,
  parapet,
  place,
  platform,
  quay,
  station,
  train,
  trainAt,
} from "./transport.js"

export type Tile = {
  x: number
  z: number
  reach: number
  tall: boolean
  roof: number
  lots: Lot[]
  shore: BaySite[]
  sidewalks: WalkSite[]
  props: Prop[]
  decks: ManilaDeck[]
  cables: [Prop, Prop][]
  walls: Quay[]
  guards: Barrier[]
  supports: Solid[]
  stops: (typeof stations)[number][]
  signs: RoadSign[]
  lights: Junction[]
}

// Keep the skyline batched. The render loop visits a few hundred 72 m blocks,
// not thousands of individual homes, street carts and cable spans.
export const manilaTiles: Tile[] = []
const cells = new Map<number, Tile>()
function cell(p: { x: number; z: number }, size = 0) {
  const i = Math.floor(p.x / 72),
    j = Math.floor(p.z / 72)
  const id = i + j * 64
  let block = cells.get(id)
  if (!block) {
    block = {
      x: i * 72 + 36,
      z: j * 72 + 36,
      reach: 0,
      tall: false,
      roof: 75,
      lots: [],
      shore: [],
      sidewalks: [],
      props: [],
      decks: [],
      cables: [],
      walls: [],
      guards: [],
      supports: [],
      stops: [],
      signs: [],
      lights: [],
    }
    cells.set(id, block)
    manilaTiles.push(block)
  }
  block.reach = Math.max(block.reach, Math.hypot(p.x - block.x, p.z - block.z) + size)
  return block
}
for (const b of manilaLots) {
  const t = cell(b, Math.hypot(b.width, b.depth) * 0.5)
  t.lots.push(b)
  t.roof = Math.max(t.roof, b.y + b.height + 4)
  if (b.height > 48) t.tall = true
}
for (const site of baySites) {
  const t = cell(site, site.reach)
  t.shore.push(site)
  if (site.kind === "gantry" || site.kind === "freighter") t.tall = true
}
for (const p of walkSites) cell(p, p.reach).sidewalks.push(p)
for (const s of spans) {
  const t = cell(s, Math.hypot(s.width, s.depth) * 0.5)
  t.decks.push(s)
  if (s.y > 17) t.tall = true
}
for (const p of streetProps) cell(p, 3).props.push(p)
for (const b of barriers) cell(b).guards.push(b)
for (const p of columns) cell(p).supports.push(p)
for (const w of retainingWalls) cell(w).walls.push(w)
for (const c of cables) cell({ x: (c[0].x + c[1].x) * 0.5, z: (c[0].z + c[1].z) * 0.5 }, 17).cables.push(c)
for (const s of stations) cell(s, 36).stops.push(s)
for (const s of roadSigns) cell(s, s.width * 0.5).signs.push(s)
for (const site of junctions) cell(site, site.reach).lights.push(site)

type ManilaDetail = Detail | "skyline"
export function manilaGeometry(t: Tile, detail: ManilaDetail) {
  const d = detail === "skyline" ? 0 : detail
  const g = new Geometry()
  for (const p of t.shore) drawBaySite(g, p, d)
  for (const b of t.lots) place(g, b.x, b.y, b.z, b.angle, (f) => tower(f.g, b, detail))
  for (const s of t.decks) platform(g, s, d)
  for (const p of t.supports) concretePier(g, p, d)
  for (const p of t.stops) station(g, p, d)
  for (const p of t.signs) overhead(g, p, d)
  for (const wall of t.walls) quay(g, wall, d)
  for (const p of t.props) {
    if (!d && p.kind !== "stack" && p.kind !== "tank" && p.kind !== "monolith") continue
    place(g, p.x, p.y, p.z, p.angle, (f) => prop(f.g, p, d))
  }
  if (d) {
    for (const walk of t.sidewalks) drawWalkSite(g, walk, d)
    for (const p of t.guards) parapet(g, p, d)
    for (const [a, b] of t.cables) droop(g, a, b, d)
    for (const site of t.lights) junction(g, site, d)
  }
  return g
}
type Cell = CityBlock & {
  tile: Tile
  level: ManilaDetail | -1
  mesh?: Mesh
}
export function streamManila(m: Material, software: boolean, cities?: CityStream) {
  const ranges = lodRanges("bgcDense", software)
  // Landmark crowns and all window grids survive in the skyline. Retire
  // the fine roof hardware and ledges once the blocks read as silhouettes.
  const skyline = software ? 540 : 810
  const trim = closeups(software)
  function closeMesh(b: Lot, center: number) {
    const g = closeGeometry(b, center)
    if (!g.indices.length) return
    const mesh = g.mesh("Metro Manila / " + b.id + " / level " + center, m)
    mesh.freezeWorldMatrix()
    return mesh
  }
  const active: Cell[] = manilaTiles.map((tile, index) => ({ tile, index, level: -1, target: -1, distance: Infinity }))
  let oldX = Infinity,
    oldZ = Infinity,
    oldY = Infinity
  let toLoad: Cell[] = []
  return (x: number, z: number, y: number) => {
    const refresh = Math.abs(x - oldX) + Math.abs(z - oldZ) + Math.abs(y - oldY)
    const jump = refresh > 80
    if (refresh > 2) {
      oldX = x
      oldZ = z
      oldY = y
      toLoad = []
      const nearby: Lot[][] = []
      for (const item of active) {
        const t = item.tile
        const distance = Math.hypot(x - t.x, z - t.z) - t.reach
        item.distance = distance
        const far = y > 130 ? 2500 : t.tall ? 1630 : 760
        const previous = item.level === "skyline" ? 0 : item.level
        if (distance > far + (previous >= 0 ? 32 : 0)) item.target = -1
        else if (distance > skyline - (item.level === "skyline" ? 50 : 0)) item.target = "skyline"
        else
          item.target = districtDetail(
            ranges,
            Math.hypot(Math.max(0, distance), Math.max(0, y - t.roof)),
            previous,
          )
        if (item.job && item.target !== item.job.detail) item.job = undefined
        if (item.target === 2 && t.lots.length) nearby.push(t.lots)
        if (item.target === item.level) continue
        if (item.target === -1) {
          item.mesh?.dispose()
          item.mesh = undefined
          item.level = -1
        } else toLoad.push(item)
      }
      toLoad.sort((a, b) => a.distance - b.distance)
      trim.survey(x, z, y, nearby)
    }
    // Load the player's immediate surroundings at once after a long jump.
    // Distant tiles and ordinary streaming have a bounded per-frame budget.
    const end = performance.now() + (software ? 3 : 5)
    trim.draw(end, jump, closeMesh)
    while (toLoad.length) {
      if (cities && !cities("metro", toLoad, jump)) break
      const item = toLoad.shift()!
      const t = item.tile
      if (item.target === -1) continue
      const buffers = item.job?.buffers ?? manilaGeometry(t, item.target).buffers()
      item.job = undefined
      item.mesh?.dispose()
      item.mesh = buffers.indices.length ? uploadMesh("Metro Manila / " + t.x + " / " + t.z, m, buffers) : undefined
      item.mesh?.freezeWorldMatrix()
      item.level = item.target
      if (performance.now() > end && (!jump || !toLoad.length || toLoad[0].distance > 32)) break
    }
  }
}

export function createManila(scene: Scene, software: boolean, cities?: CityStream) {
  const material = manilaMaterial(scene)
  material.setTexture("manilaSigns", signs(scene))
  const stream = streamManila(material, software, cities)
  const cars = new Geometry()
  train(cars)
  const trains = [0, 1].map((i) => cars.mesh("Linya Dos " + i, material))
  const update = (x: number, z: number, y: number, time: number) => {
    stream(x, z, y)
    for (const [i, car] of trains.entries()) {
      const p = trainAt(time + i * 43)
      const visible = Math.hypot(x - p.x, z - lineZ) < (software ? 235 : 495)
      if (visible) car.position.set(p.x, p.y, p.z + (i ? 2.19 : -2.19))
      car.setEnabled(visible)
    }
  }
  return { material, update }
}
