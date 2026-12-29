import type { Scene } from "@babylonjs/core/scene.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import { isStreetTree } from "../vegetation/trees/bgc.js"
import { stampTreeShadows, type ShadowSide } from "../vegetation/trees/shade.js"
import { boulders, buildings, LAND_RADIUS, smooth } from "../../../../shared/terrain.js"
import { parking, walks, walkWidth } from "../../../../shared/village.js"
import type { Rectangle } from "../../../../shared/plots.js"
import { places } from "../../../../shared/places.js"
import { structures } from "../../../../shared/passages.js"
import { hasPavedBed, roads, type Road } from "../../../../shared/streets.js"
import { TOWER, monuments, trails, trailWidth } from "../../../../shared/geography.js"
import { projection, segments, type Segment } from "../../../../shared/paths.js"
import { townMask } from "../../rendering/lighting.js"
import { landmarks as baguio, properties } from "../../../../shared/baguio/grade.js"
import { haulRoad } from "../../../../shared/smokey/route.js"
import { mounds, yardParts, lookDeck } from "../../../../shared/smokey/sites.js"
import { buildingsBGC } from "../../../../shared/bgc/blocks.js"
import { estateShadows } from "../../../../shared/bgc/estates.js"
import { homesteads } from "../../../../shared/province/villages.js"
import { carabaos } from "../../../../shared/province/herds.js"
import { fishingSites } from "../../../../shared/province/fishing.js"
import { fieldCorners } from "../../../../shared/province/adornments.js"
import { viewpoints, waitingSheds } from "../../../../shared/province/laybys.js"
import { hillsideHomes } from "../../../../shared/baguio/homes.js"
import { waterfrontSites } from "../../../../shared/waterfront/sites.js"
import { manilaLots } from "../../../../shared/metro/blocks.js"
import { streetItems } from "../../../../shared/bgc/streetscape.js"

// Transform each sun angle once per roof. The projected footprint is a
// rectangle swept along the ray. Its edges follow the lot's two axes and
// the ray itself, so three pairs of parallel lines cover the entire shadow
// without stepping along the ray or leaving gaps behind towers. This covers
// both the island and the higher resolution Pantalan mask.
function roofPainter(pixels: Uint8Array, size: number, channel: number, side: ShadowSide) {
  const village = channel >= 2
  const { x: cx, z: cz, radius } = village ? townMask : { x: 0, z: 0, radius: LAND_RADIUS }
  const density = size / (2 * radius)
  const umbra = village ? 0.05 : 0.1,
    edge = village ? 0.63 : 1.85,
    strength = village ? 255 : 218
  return ({ x, z, cos, sin, width, depth }: Rectangle, height: number) => {
    const dx = 0.76 * side * height,
      dz = -0.53 * height
    const du = dx * cos + dz * sin,
      dv = dz * cos - dx * sin
    const halfU = (width + Math.abs(du)) / 2,
      halfV = (depth + Math.abs(dv)) / 2
    // Normalise by the total expansion of both eaves per metre of blur.
    const span = Math.abs(du) + Math.abs(dv) || 1
    const nu = dv / span,
      nv = -du / span,
      halfN = (width * Math.abs(nu) + depth * Math.abs(nv)) / 2
    const u0 = (x + dx / 2 - cx + radius) * density - 0.5,
      v0 = (z + dz / 2 - cz + radius) * density - 0.5
    const a = Math.abs(cos),
      b = Math.abs(sin)
    const rx = ((width / 2 + edge) * a + (depth / 2 + edge) * b + Math.abs(dx) / 2) * density,
      rz = ((width / 2 + edge) * b + (depth / 2 + edge) * a + Math.abs(dz) / 2) * density
    const left = Math.max(0, Math.ceil(u0 - rx)),
      right = Math.min(size - 1, u0 + rx),
      bottom = Math.max(0, Math.ceil(v0 - rz)),
      top = Math.min(size - 1, v0 + rz)
    for (let j = bottom; j <= top; j++) {
      const pz = (j - v0) / density
      for (let i = left; i <= right; i++) {
        const k = (j * size + i) * 4 + channel
        if (pixels[k] >= strength) continue
        const px = (i - u0) / density
        const u = px * cos + pz * sin,
          v = pz * cos - px * sin
        const gap = Math.max(Math.abs(u) - halfU, Math.abs(v) - halfV, Math.abs(u * nu + v * nv) - halfN)
        if (gap < edge) pixels[k] = Math.max(pixels[k], strength * (1 - smooth(umbra, edge, gap)))
      }
    }
  }
}

// Bake soft overlapping tree shadows in world coordinates once. Grass samples
// this map too, so the canopy shade follows the hills under the blades.
function shadowLayer(pixels: Uint8Array, size: number, channel: 0 | 1, side: ShadowSide) {
  const density = size / (2 * LAND_RADIUS)
  function stamp(x: number, z: number, radius: number, strength: number, dx = 0, dz = 0) {
    // Subpixel stems still touch at least one texel on the smaller map.
    const u = (x + LAND_RADIUS) * density - 0.5,
      v = (z + LAND_RADIUS) * density - 0.5,
      r = Math.max(0.9, radius * density)
    const opacity = strength * ((radius * density) / r)
    const du = dx * density,
      dv = dz * density,
      length2 = du * du + dv * dv
    const left = Math.max(0, Math.ceil(u + Math.min(0, du) - r))
    const right = Math.min(size - 1, u + Math.max(0, du) + r)
    const bottom = Math.max(0, Math.ceil(v + Math.min(0, dv) - r))
    const top = Math.min(size - 1, v + Math.max(0, dv) + r)
    for (let j = bottom; j <= top; j++) {
      for (let i = left; i <= right; i++) {
        const t = length2 ? Math.min(1, Math.max(0, ((i - u) * du + (j - v) * dv) / length2)) : 0
        const d = ((i - u - t * du) ** 2 + (j - v - t * dv) ** 2) / (r * r)
        if (d >= 1) continue
        const index = (j * size + i) * 4 + channel
        pixels[index] = Math.max(pixels[index], opacity * (1 - smooth(0.23, 1, d)))
      }
    }
  }
  stampTreeShadows(stamp, side)
  // Anchor each outcrop with a dark foot and a softer sunward silhouette.
  for (const { x, z, radius: r } of boulders) {
    stamp(x, z, r + 0.56, 196)
    stamp(x + side * 0.77 * r, z - 0.52 * r, r + 0.49, 166)
  }
  // Project the surveyed blocks along the same moving sun as the pines.
  for (const m of mounds) stamp(m.x + side * m.r * 0.38, m.z - m.r * 0.3, m.r + 1, 183)
  for (const p of [...yardParts, lookDeck])
    stamp(p.x + side * 0.5, p.z - 0.3, Math.max(1.2, Math.max(p.width, p.depth) * 0.57), 175)
  for (const f of streetItems) {
    if (!isStreetTree(f.kind) && f.width > 1.6)
      stamp(f.x + side * 0.5, f.z - 0.3, Math.min(4, Math.max(f.width, f.depth) * 0.57), 124)
  }
  for (const s of waterfrontSites) {
    if (s.kind === "parasol") {
      stamp(s.x, s.z, 2.16, 138)
      stamp(s.x + side * 1.81, s.z - 1.25, 2.55, 214)
    } else if (s.kind === "bench" || s.kind === "planter" || s.kind === "lantern") {
      stamp(s.x + side * 0.47, s.z - 0.26, s.kind === "lantern" ? 0.85 : 1.72, 162)
    }
  }
  const { garden } = places
  for (let i = -4; i <= 4; i++) stamp(garden.x + i * 3.9 + side * 2, garden.z - 1.5 + Math.abs(i) * 0.45, 3.5, 178)
  for (const m of [TOWER, ...monuments]) {
    const h = "top" in m ? m.top : 11
    stamp(m.x, m.z, m.radius + 1, 216)
    for (let step = 1; step <= 12; step++) {
      const distance = (h * step) / 12
      stamp(m.x + side * distance * 0.73, m.z - distance * 0.52, m.radius * (1 - step / 30) + 1, 160)
    }
  }
  return {
    country: roofPainter(pixels, size, channel, side),
    village: roofPainter(pixels, size, channel + 2, side),
  }
}

export function canopyShade(scene: Scene) {
  const size = scene.getEngine().needPOTTextures ? 2048 : 3072
  const pixels = new Uint8Array(size * size * 4)
  // Retain the afternoon map and both paving channels. One half-size RGBA
  // texture holds morning/noon in RG for the island and BA for Pantalan.
  const half = size / 2
  const extra = new Uint8Array(half * half * 4)
  const layers = [
    shadowLayer(pixels, size, 0, 1),
    shadowLayer(extra, half, 0, -1),
    shadowLayer(extra, half, 1, 0),
  ]
  for (const b of [
    ...properties,
    ...estateShadows,
    ...homesteads.map((b) => ({ ...b, height: b.roof })),
    ...carabaos.map((b) => ({ ...b, height: 1.45 })),
    ...fieldCorners.map((b) => ({ ...b, height: b.kind === "shelter" ? 3.25 : 1.54 })),
    ...[...viewpoints, ...waitingSheds].map((b) => ({ ...b, height: 3.36 })),
    ...fishingSites
      .filter((s) => s.beached)
      .map((s) => ({
        ...s,
        depth: s.kind === "rack" ? 0.65 : 1.31,
        height: s.kind === "rack" ? 1.7 : 0.95,
      })),
    ...hillsideHomes.map((b) => ({ ...b, height: b.h + b.pitch })),
    ...waterfrontSites
      .filter((s) => ["hut", "warehouse", "kiosk", "rescue", "awning", "letters"].includes(s.kind))
      .map((s) => ({ ...s, height: s.kind === "rescue" ? 6.2 : 4.1 })),
    ...manilaLots.map((b) => ({ ...b, height: Math.min(65, b.height) })),
    ...buildingsBGC.map((b) => ({
      ...b,
      width: b.width * 0.89,
      depth: b.depth * 0.88,
      height: Math.min(98, b.height),
    })),
    baguio.cathedral,
    baguio.mansion,
    baguio.cityHall,
    baguio.market,
    baguio.bazaar,
    baguio.terminal,
    baguio.orchids,
    baguio.grandstand,
    baguio.boats,
  ]) {
    const h = "height" in b ? b.height : b === baguio.cathedral ? 29 : b === baguio.cityHall ? 19 : 10
    for (const layer of layers) layer.country(b, h)
  }
  // Reuse the green and blue channels for street distance and roof shadows.
  // Sampling the ground itself keeps the paving flush on both terrain grids.
  // Country tracks use the full island UVs. Center the denser street mask on the south coast.
  function paint(paths: Segment[], width: number, channel: number, radius: number, blur: number, tone = 255) {
    const scale = size / (2 * radius)
    const cx = channel === 1 ? townMask.x : 0,
      cz = channel === 1 ? townMask.z : 0
    const texel = (n: number) => Math.floor((n + radius) * scale)
    const margin = width / 2 + blur
    for (const s of paths) {
      const left = texel(Math.min(s.x, s.x + s.dx) - margin - cx)
      const right = texel(Math.max(s.x, s.x + s.dx) + margin - cx)
      const bottom = texel(Math.min(s.z, s.z + s.dz) - margin - cz)
      const top = texel(Math.max(s.z, s.z + s.dz) + margin - cz)
      for (let j = bottom; j <= top; j++)
        for (let i = left; i <= right; i++) {
          const x = (i + 0.5) / scale - radius + cx,
            z = (j + 0.5) / scale - radius + cz
          const t = projection(s, x, z)
          const d2 = (x - s.x - t * s.dx) ** 2 + (z - s.z - t * s.dz) ** 2
          if (d2 >= margin * margin) continue
          const gap = Math.sqrt(d2) - width / 2
          const k = (j * size + i) * 4 + channel
          pixels[k] = Math.max(pixels[k], tone * smooth(-blur, blur, -gap))
        }
    }
  }
  const { radius } = townMask
  // The working yards wear down to earth. Their smaller footpaths remain
  // legible above the soft edge of the yard.
  for (const name of ["racks", "kiln", "shipyard", "wreck", "dyers", "ice", "veranda"] as const) {
    const p = places[name]
    const along = p.width >= p.depth
    const width = Math.min(p.width, p.depth)
    const length = Math.max(1, Math.max(p.width, p.depth) - width)
    const dx = along ? length : 0,
      dz = along ? 0 : length
    paint([{ x: p.x - dx / 2, z: p.z - dz / 2, dx, dz, length2: length * length }], width, 1, radius, 4, 60)
  }
  for (const s of roads)
    paint([s], s.width, 1, radius, 0.5, s.type === "avenue" ? 255 : s.type === "alley" ? 158 : 197)
  paint(segments(walks), walkWidth, 1, radius, 0.51, 146)
  paint(segments(trails), trailWidth, 3, LAND_RADIUS, 1.48)
  paint(segments([haulRoad]), 7.6, 3, LAND_RADIUS, 1.45)
  const roofs = structures
    .filter((s) => s.width * s.depth > 4)
    .map((s) => ({ ...s, eaves: Math.min(10, s.y - places[s.place].y) }))
  for (const house of [...buildings, ...parking.map((b) => ({ ...b, eaves: 2.43 })), ...roofs])
    for (const layer of layers) layer.village(house, house.eaves)
  return {
    shade: RawTexture.CreateRGBATexture(pixels, size, size, scene, true, false),
    shadows: RawTexture.CreateRGBATexture(extra, half, half, scene, true, false),
  }
}

// Main roads retain asphalt. The four channels mark the local finishes that
// continue from a particular lane onto the first few metres of its doorsteps.
function finish(s: Road) {
  if (s.type === "avenue" || s.type === "bridge") return
  if (
    s.name === "Ladrilyo" ||
    s.name === "Banga" ||
    s.name === "Pugon" ||
    s.name === "Burda" ||
    s.name === "Kampana"
  )
    return 0
  if (
    s.area === "plaza" ||
    s.area === "terrace" ||
    s.name === "Kape" ||
    s.name === "Sukî" ||
    s.name === "Sine"
  )
    return 1
  if (
    s.area === "drying" ||
    s.name === "Dagat" ||
    s.name === "Sulyap" ||
    s.name === "Katig" ||
    s.name === "Sagwan"
  )
    return 2
  if (
    s.area === "kilns" ||
    s.area === "tree" ||
    s.area === "nursery" ||
    s.name === "Tulay na Lupa" ||
    s.name === "Daungan"
  )
    return 3
}

export function pavingMap(scene: Scene) {
  const w = 1024,
    h = 512
  const data = new Uint8Array(w * h * 4)
  const { x, z, radius } = townMask
  const scale = w / (radius * 2)
  for (const road of roads) {
    const channel = finish(road)
    if (channel === undefined) continue
    const inner = hasPavedBed(road) ? road.width / 2 : 0
    const r = road.width / 2 + 2.5
    const left = (road.x - x) * scale + w / 2,
      bottom = (road.z - z) * scale + h / 2
    const u = left + road.dx * scale,
      v = bottom + road.dz * scale
    for (let j = Math.floor(Math.min(bottom, v) - r * scale); j <= Math.max(bottom, v) + r * scale; j++)
      for (let i = Math.floor(Math.min(left, u) - r * scale); i <= Math.max(left, u) + r * scale; i++) {
        const dx = (i + 0.5 - left) / scale,
          dz = (j + 0.5 - bottom) / scale
        const t = projection(road, road.x + dx, road.z + dz)
        const d = Math.hypot(dx - t * road.dx, dz - t * road.dz)
        // Keep local finishes on the doorsteps when the close road atlas fades out.
        if (d < inner) continue
        const k = (j * w + i) * 4 + channel
        data[k] = Math.max(data[k], 255 * (1 - smooth(r - 2.1, r, d)))
      }
  }
  return RawTexture.CreateRGBATexture(data, w, h, scene, true, false)
}
