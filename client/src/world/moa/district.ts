import type { Scene } from "@babylonjs/core/scene.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import { glass } from "../../rendering/frame.js"
import { Geometry } from "../../rendering/geometry.js"
import { districtDetail, lodRanges } from "../../rendering/lod.js"
import { mallX, mallZ } from "../../../../shared/moa/site.js"
import { bayMaterial } from "./material.js"
import { mallInRange, mallSkyline } from "./far.js"
import { landingExhibits, structureExhibits } from "./structure.js"
import type { Detail, Exhibit } from "./kit.js"
import { fronts } from "./frontage.js"
import { globeExhibit } from "./globe.js"
import { boulevardExhibits } from "./boulevard.js"
import { storeExhibits } from "./stores.js"
import { skyExhibits } from "./sky.js"
import { anchorsExhibits } from "./anchors.js"
import { garageExhibits } from "./garages.js"
import { cinemaExhibits } from "./cinema.js"
import { entertainmentExhibits } from "./entertainment.js"
import { rinkExhibits } from "./rink.js"
import { atriumExhibits } from "./atriums.js"
import { seasideExhibits } from "./seaside.js"
import { arcadeExhibits } from "./arcade.js"
import { terminalExhibits } from "./terminal.js"
import { shuttleExhibits } from "./shuttle.js"
import { baywalkExhibits } from "./baywalk.js"

type Cluster = Exhibit & { previous: number; mesh?: Mesh; panes?: Mesh }

// Glazing is drawn after opaque furnishings. Keep the two passes local to a
// cluster, so sorting remains stable between floors and opposite storefronts.
export function separatePanes(g: Geometry) {
  const panes = new Geometry()
  const map = new Map<number, number>()
  let count = 0
  for (let i = 0; i < g.indices.length; i += 3) {
    if (g.colors[g.indices[i] * 4 + 3] !== glass) {
      for (let j = 0; j < 3; j++) g.indices[count++] = g.indices[i + j]
      continue
    }
    for (let j = 0; j < 3; j++) {
      const id = g.indices[i + j]
      let index = map.get(id)
      if (index === undefined) {
        index = map.size
        map.set(id, index)
        for (let k = 0; k < 3; k++) {
          panes.positions.push(g.positions[id * 3 + k])
          panes.normals.push(g.normals[id * 3 + k])
        }
        for (let k = 0; k < 4; k++) panes.colors.push(g.colors[id * 4 + k])
      }
      panes.indices.push(index)
    }
  }
  g.indices.length = count
  return panes
}
export function mallExhibits(): Exhibit[] {
  return [
    ...structureExhibits(),
    ...landingExhibits(),
    globeExhibit,
    ...fronts,
    ...boulevardExhibits,
    ...storeExhibits,
    ...anchorsExhibits,
    ...skyExhibits,
    ...garageExhibits,
    ...cinemaExhibits,
    ...entertainmentExhibits,
    ...rinkExhibits,
    ...atriumExhibits,
    ...seasideExhibits,
    ...arcadeExhibits,
    ...terminalExhibits,
    ...shuttleExhibits,
    ...baywalkExhibits,
  ]
}

// Group nearby rooms on a single floor. Moving through one doorway cannot
// evict the level above the player or rebuild the entire building.
export function mallClusters(): Cluster[] {
  const cells = new Map<string, Exhibit[]>()
  for (const e of mallExhibits()) {
    const step = e.zone === "inside" ? 52 : 128
    const key = [Math.floor(e.u / step), Math.floor(e.v / step), Math.floor((e.y + 2) / 8), e.zone].join(":")
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key)!.push(e)
  }
  return Array.from(cells, ([name, group]) => {
    let u = 0,
      v = 0,
      y = 0
    for (const e of group) {
      u += e.u
      v += e.v
      y += e.y
    }
    u /= group.length
    v /= group.length
    y /= group.length
    const radius = Math.max(...group.map((e) => Math.hypot(e.u - u, e.v - v) + e.radius))
    return {
      name,
      u,
      v,
      y,
      radius,
      zone: group[0].zone,
      previous: -1,
      draw(g, detail) {
        for (const item of group) item.draw(g, detail)
      },
    }
  })
}

export function createBayCity(scene: Scene, software: boolean) {
  const { material, glazing, flush } = bayMaterial(scene)
  const ranges = lodRanges("bgcDense", software)
  const rooms = { ...ranges, near: software ? 24 : 38, middle: software ? 68 : 100 }
  const distant = mallSkyline().mesh("MOA distant painted silhouette", material)
  const district = new TransformNode("MOA streets and galleries", scene)
  for (const root of [distant, district]) {
    root.position.set(mallX, 0, mallZ)
    root.freezeWorldMatrix()
  }
  district.setEnabled(false)
  let clusters: Cluster[] | undefined
  const pending: { cluster: Cluster; detail: number; score: number }[] = []
  let lastX = Infinity,
    lastZ = Infinity,
    lastY = Infinity,
    active = false
  function update(x: number, z: number, y: number) {
    const dx = x - mallX,
      dz = z - mallZ
    const around = mallInRange(x, z, software, active)
    if (!active && !around && !pending.length) return
    if (!clusters) clusters = mallClusters()
    // All wings change together. Build behind the silhouette in normal time
    // slices and hide the district before retiring the first cluster.
    if (active && !around) {
      distant.setEnabled(true)
      district.setEnabled(false)
    }
    if (Math.hypot(x - lastX, z - lastZ) > 2.8 || Math.abs(y - lastY) > 1.8 || around !== active) {
      active = around
      pending.length = 0
      for (const cluster of clusters) {
        const { u, v, radius, zone, previous } = cluster
        const dist = Math.hypot(u - dx, v - dz) - radius
        const height = Math.abs(y - cluster.y)
        let target = -1
        if (around && zone === "inside") {
          if (height < 18 + (previous > 0 ? 2 : 0)) {
            const level = districtDetail(rooms, dist, previous)
            if (level) target = height > 11 ? 1 : level
          }
        } else if (around) {
          target = districtDetail(ranges, Math.hypot(Math.max(0, dist), height * 0.8), previous)
          if (zone === "roof" && y < 13 && dist > 35) target = Math.min(1, target)
        }
        if (previous !== target)
          pending.push({
            cluster,
            detail: target,
            score: target < 0 ? -2000 : Math.max(0, dist) + height * 0.55,
          })
      }
      pending.sort((a, b) => b.score - a.score)
      lastX = x
      lastZ = z
      lastY = y
    }
    if (!pending.length && (!active || district.isEnabled())) return
    const end = performance.now() + (software ? 2.2 : 3.2)
    while (pending.length) {
      const { cluster, detail } = pending.pop()!
      const g = new Geometry()
      if (detail >= 0) cluster.draw(g, detail as Detail)
      cluster.mesh?.dispose()
      cluster.panes?.dispose()
      cluster.mesh = undefined
      cluster.panes = undefined
      const panes = separatePanes(g)
      if (panes.indices.length) {
        const window = panes.mesh("Mall glass " + cluster.name, glazing, district)
        window.freezeWorldMatrix()
        cluster.panes = window
      }
      if (g.indices.length) {
        const mesh = g.mesh("MOA " + cluster.name, material, district)
        mesh.freezeWorldMatrix()
        cluster.mesh = mesh
      }
      cluster.previous = detail
      if (performance.now() >= end) break
    }
    if (active) flush()
    if (active && !pending.length && !district.isEnabled()) {
      district.setEnabled(true)
      distant.setEnabled(false)
    }
  }
  return { update, material, glazing }
}
