import type { Material } from "@babylonjs/core/Materials/material.js"
import { elevation, inland, LAND_RADIUS } from "../../../../shared/terrain.js"
import { SEA_EAST } from "../../../../shared/geography.js"
import { waveShelter } from "../../../../shared/waves.js"
import { watercourse } from "../../../../shared/province/water.js"
import { WORLD_NAME } from "../../../../shared/world.js"
import { Geometry } from "../../rendering/geometry.js"
import { pigment, surveyTile, waterPaint, type Survey, type SurveyRequest, type SurveyResult, type Tile } from "./survey.js"

// The innermost ring resolves a paddy bank or road shoulder with several
// triangles. The outer five rings keep their previous sampling distances.
const smallest = 20

function surface(
  water: Geometry,
  x: number,
  z: number,
  h: number,
  shore: number,
  level: number,
  green: number,
  blue: number,
) {
  const shelter = green < 0 ? 255 : Math.round(waveShelter(x, z, shore, level) * 255)
  const point = water.point(x, level, z, shelter << 16, 0, 1, 0, h - level)
  water.colors[point * 4 + 1] = green
  water.colors[point * 4 + 2] = blue
}
const largest = 640
const west = 1,
  east = 2,
  south = 4,
  north = 8

export function terrainResolution(software: boolean) {
  return software ? 28 : 48
}

// At a sharp bend, always splitting southwest to northeast cuts teeth
// into a diagonal ridge. Estimate the centre with a cubic midpoint in
// each axis. Positive curvature puts it below the four-corner mean, so
// choose the lower diagonal there and the higher one over a crest.
// Leave the outer row alone since it may collapse onto a coarser edge.
function turnDiagonal(
  i: number, j: number, n: number, sw: number, se: number, ne: number, nw: number,
  at: (i: number, j: number) => number,
) {
  const difference = sw + ne - se - nw
  if (Math.abs(difference) < 0.04 || !(i % n) || !(j % n) || !((i + 1) % n) || !((j + 1) % n)) return false
  const outside =
    at(i - 1, j) + at(i - 1, j + 1) + at(i + 2, j) + at(i + 2, j + 1) +
    at(i, j - 1) + at(i + 1, j - 1) + at(i, j + 2) + at(i + 1, j + 2)
  return difference * (outside - 2 * (sw + se + ne + nw)) > 0
}

// Nearby vegetation sits on the rendered triangles. Cache their vertices
// for one patch so thousands of blade roots share a few hundred height calls.
export type PatchSampler = (x: number, z: number, radius: number) => ReturnType<typeof groundSampler>

export function groundSampler(
  cx: number, cz: number, radius: number, n: number, size = smallest, samples?: ReadonlyMap<string, Survey>,
) {
  // One extra vertex on each side supports the same diagonal test as the mesh.
  const firstX = Math.floor(((cx - radius) * n) / size) - 1,
    firstZ = Math.floor(((cz - radius) * n) / size) - 1
  const row = Math.ceil((2 * radius * n) / size) + 4
  const heights = new Float32Array(row * row).fill(NaN)
  // Most new grass and litter patches fall on tiles already surveyed in
  // the worker. Copy contiguous rows, including the shared border vertices.
  if (samples) {
    for (let x = Math.floor(firstX / n) * n; x < firstX + row; x += n)
      for (let z = Math.floor(firstZ / n) * n; z < firstZ + row; z += n) {
        const tile = samples.get(patch({ x: (x / n) * size, z: (z / n) * size, size }))
        if (!tile) continue
        const left = Math.max(x, firstX)
        const width = Math.min(x + n + 1, firstX + row) - left
        for (let j = Math.max(z, firstZ); j <= z + n && j < firstZ + row; j++) {
          const k = (j - z) * (n + 1) + left - x
          heights.set(tile.heights.subarray(k, k + width), (j - firstZ) * row + left - firstX)
        }
      }
  }
  function at(i: number, j: number) {
    const k = (j - firstZ) * row + i - firstX
    if (Number.isNaN(heights[k])) {
      const u = (i * size) / n, v = (j * size) / n
      heights[k] = elevation(u, v, Math.fround(inland(u, v)))
    }
    return heights[k]
  }
  return (x: number, z: number) => {
    const u = (x * n) / size,
      v = (z * n) / size
    const i = Math.floor(u),
      j = Math.floor(v)
    const dx = u - i,
      dz = v - j
    const sw = at(i, j), se = at(i + 1, j), ne = at(i + 1, j + 1), nw = at(i, j + 1)
    if (turnDiagonal(i, j, n, sw, se, ne, nw, at)) {
      return dx + dz < 1
        ? sw * (1 - dx - dz) + se * dx + nw * dz
        : ne * (dx + dz - 1) + se * (1 - dz) + nw * (1 - dx)
    }
    return sw * (1 - Math.max(dx, dz)) + ne * Math.min(dx, dz) + (dx > dz ? se : nw) * Math.abs(dx - dz)
  }
}

// At every level split the traveler's tile and its eight neighbors. Each fine edge
// therefore touches either its own level or exactly one coarser tile.
export function terrainTiles(px: number, pz: number) {
  const tiles: Tile[] = []
  function divide(x: number, z: number, size: number) {
    const dx = Math.floor(px / size) - x / size,
      dz = Math.floor(pz / size) - z / size
    if (size === smallest || Math.abs(dx) > 1 || Math.abs(dz) > 1) {
      tiles.push({ x, z, size, stitch: 0 })
      return
    }
    for (const a of [0, size / 2]) for (const b of [0, size / 2]) divide(x + a, z + b, size / 2)
  }
  for (let x = -LAND_RADIUS; x < SEA_EAST; x += largest)
    for (let z = -LAND_RADIUS; z < LAND_RADIUS; z += largest) divide(x, z, largest)
  for (const t of tiles) {
    const { x, z, size } = t
    for (const other of tiles) {
      if (other.size <= size) continue
      if (z >= other.z && z < other.z + other.size) {
        if (other.x + other.size === x) t.stitch |= west
        if (other.x === x + size) t.stitch |= east
      }
      if (x >= other.x && x < other.x + other.size) {
        if (other.z + other.size === z) t.stitch |= south
        if (other.z === z + size) t.stitch |= north
      }
    }
  }
  return tiles
}

// Collapse odd vertices onto the coarser edge. Reuse the indices on land and at sea.
export function gridIndex(i: number, j: number, n: number, stitch: number) {
  if ((j === 0 && stitch & south) || (j === n && stitch & north)) i -= i % 2
  if ((i === 0 && stitch & west) || (i === n && stitch & east)) j -= j % 2
  return j * (n + 1) + i
}

type TileSource = { focus?: Focus; survey?: Survey }

// Give Babylon small bounds to cull offscreen terrain and water. Neighboring
// tiles sample the same edge vertices, including normals and wave phase.
export function terrainGeometry(tile: Tile, n: number, { focus, survey }: TileSource = {}) {
  const { x, z, size, stitch } = tile
  // The first 160 m around the camera need a continuous bed for diving.
  // Beyond that ring the surface shader has already become opaque.
  const seabed = size <= 160
  const ground = new Geometry(),
    water = new Geometry()
  const step = size / n,
    row = n + 1
  const { heights, coast, edges, levels, water: channels, paint } = survey ?? surveyTile(tile, n)
  let border = 0
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const u = (x * n + size * i) / n,
        v = (z * n + size * j) / n,
        k = j * row + i
      const edge = !i || !j || i === n || j === n
      const nx = edge ? edges[border++] : heights[k - 1] - heights[k + 1]
      const nz = edge ? edges[border++] : heights[k - row] - heights[k + row]
      surface(water, u, v, heights[k], coast[k], levels[k], channels[k * 2], channels[k * 2 + 1])
      ground.point(u, heights[k], v, paint[k], nx, edge ? 2 : 2 * step, nz, coast[k])
    }
  const split = focus && refine(ground, water, n, focus)
  const at = (i: number, j: number) => heights[j * row + i]
  for (let j = 1; j <= n; j++)
    for (let i = 1; i <= n; i++) {
      let a = gridIndex(i, j, n, stitch),
        b = gridIndex(i - 1, j, n, stitch),
        c = gridIndex(i - 1, j - 1, n, stitch),
        d = gridIndex(i, j - 1, n, stitch)
      if (turnDiagonal(i - 1, j - 1, n, heights[c], heights[d], heights[a], heights[b], at)) {
        const first = a
        a = b
        b = c
        c = d
        d = first
      }
      if (split) {
        split(a, b, c)
        split(a, c, d)
      } else {
        if (seabed || Math.max(heights[a], heights[b], heights[c], heights[d]) > -2) ground.quad(a, b, c, d)
        const bed = water.colors
        if (Math.min(bed[4 * a + 3], bed[4 * b + 3], bed[4 * c + 3], bed[4 * d + 3]) < 1.3)
          water.quad(a, b, c, d)
      }
    }
  return { ground, water }
}

const focusRadius = 18 // 12 m camera boom plus room to move before the next patch
type Focus = { x: number; z: number; sample: ReturnType<typeof groundSampler> }

// Step down gradually outside the landing patch. A direct transition from
// 42 cm to 13 m can put a wall across a road or leave a rock in midair.
// The outer bands are only needed when arriving from another district.
function landingScale(distance: number) {
  if (distance <= focusRadius) return 1
  if (distance <= 52) return 4
  if (distance <= 112) return 8
  if (distance <= 232) return 16
  return Infinity
}

// At a distant respawn the old quadtree can span a steep cut with a single
// triangle. Bisect just the edges touching the camera's footprint until
// they reach walking detail. Adjacent faces make the same edge decisions,
// even across a stitched border. The rest of the island stays visible.
function refine(ground: Geometry, water: Geometry, n: number, focus: Focus) {
  const { x, z, sample } = focus
  const p = ground.positions
  const step = smallest / n
  const midpoints = new Map<number, number>()
  // Coarse vertices remain part of the new surface. Give those beneath
  // the camera the same fine slope as their newly inserted neighbours.
  for (let i = 0; i < p.length; i += 3) {
    const u = p[i],
      v = p[i + 2]
    if (Math.max(Math.abs(u - x), Math.abs(v - z)) > focusRadius) continue
    ground.normals[i] = sample(u - step, v) - sample(u + step, v)
    ground.normals[i + 1] = 2 * step
    ground.normals[i + 2] = sample(u, v - step) - sample(u, v + step)
  }
  function lengthSquared(a: number, b: number) {
    const u = p[3 * a],
      v = p[3 * a + 2],
      s = p[3 * b],
      t = p[3 * b + 2]
    const distance = Math.max(Math.min(u, s) - x, x - Math.max(u, s), Math.min(v, t) - z, z - Math.max(v, t))
    const length = (u - s) ** 2 + (v - t) ** 2
    return length > 2 * (step * landingScale(distance)) ** 2 + 1e-6 ? length : 0
  }
  function midpoint(a: number, b: number) {
    const key = Math.min(a, b) + Math.max(a, b) * 65536
    const existing = midpoints.get(key)
    if (existing !== undefined) return existing
    const u = (p[3 * a] + p[3 * b]) / 2,
      v = (p[3 * a + 2] + p[3 * b + 2]) / 2
    const near = Math.max(Math.abs(u - x), Math.abs(v - z)) <= focusRadius + step
    const shore = inland(u, v)
    const h = near ? sample(u, v) : elevation(u, v, shore)
    // Reuse the end slopes while the distant tiles stream. The walking
    // patch has its own shared height cache for full-resolution normals.
    const normal = ground.normals
    const slope = (j: number) => step * (normal[a * 3 + j] / normal[a * 3 + 1] + normal[b * 3 + j] / normal[b * 3 + 1])
    const nx = near ? sample(u - step, v) - sample(u + step, v) : slope(0)
    const nz = near ? sample(u, v - step) - sample(u, v + step) : slope(2)
    const k = ground.point(u, h, v, pigment(u, v), nx, 2 * step, nz, shore)
    const { level, green, blue } = waterPaint(u, v, h, watercourse(u, v))
    surface(water, u, v, h, shore, level, green, blue)
    midpoints.set(key, k)
    return k
  }
  function triangle(a: number, b: number, c: number) {
    if (a === b || b === c || c === a) return
    const ab = lengthSquared(a, b),
      bc = lengthSquared(b, c),
      ca = lengthSquared(c, a)
    if (!ab && !bc && !ca) {
      ground.indices.push(a, b, c)
      const bed = water.colors
      if (Math.min(bed[4 * a + 3], bed[4 * b + 3], bed[4 * c + 3]) < 1.3) water.indices.push(a, b, c)
      return
    }
    if (bc > ab && bc >= ca) [a, b, c] = [b, c, a]
    else if (ca > ab && ca > bc) [a, b, c] = [c, a, b]
    const m = midpoint(a, b)
    triangle(a, m, c)
    triangle(m, b, c)
  }
  return triangle
}

function buildTile(tile: Tile, n: number, land: Material, ocean: Material, source: TileSource) {
  const { ground, water } = terrainGeometry(tile, n, source)
  const meshes = []
  if (ground.indices.length) meshes.push(ground.mesh(WORLD_NAME, land))
  if (water.indices.length) meshes.push(water.mesh("sea", ocean))
  for (const mesh of meshes) {
    mesh.freezeWorldMatrix()
    mesh.setEnabled(false)
  }
  return meshes
}

const key = (t: Tile) => [t.x, t.z, t.size, t.stitch].join("/")
// Respawns and tiles with a new edge stitch reuse the original survey.
// Only the index buffer depends on how this tile meets its neighbours.
const patch = (t: Omit<Tile, "stitch">) => [t.x, t.z, t.size].join("/")

type SurveyStream = {
  samples: Map<string, Survey>
  request(tiles: Tile[], resolution: number): void
  busy(): boolean
}

// Never wait for a worker or use results from a different spawn. The first
// grid rebuild fills any missing tiles and releases the temporary survey.
// Subsequent swaps can keep drawing the old matched set while the same
// worker surveys the next ring, including its channels and paddy levels.
export function prepareTerrain(signal: AbortSignal, workerUrl: string) {
  if (signal.aborted || typeof Worker === "undefined" || navigator.hardwareConcurrency < 3) return
  const samples = new Map<string, Survey>()
  let wanted = new Set<string>()
  let stopped = false, progress = 0
  try {
    const worker = new Worker(workerUrl, { type: "module" })
    function stop() {
      stopped = true
      worker.terminate()
      signal.removeEventListener("abort", stop)
    }
    function request(tiles: Tile[], resolution: number, streaming = true) {
      if (stopped) return
      if (!wanted.size) progress = performance.now()
      wanted = new Set(tiles.map(patch))
      worker.postMessage({ tiles, resolution, streaming } satisfies SurveyRequest)
    }
    signal.addEventListener("abort", stop, { once: true })
    worker.onerror = (event) => {
      event.preventDefault()
      stop()
    }
    worker.onmessage = ({ data }: MessageEvent<SurveyResult[]>) => {
      for (const { tile, survey } of data) {
        const id = patch(tile)
        if (!wanted.delete(id)) continue
        samples.set(id, survey)
        progress = performance.now()
      }
    }
    return {
      start(x: number, z: number, resolution: number) {
        request(terrainTiles(x, z), resolution, false)
      },
      finish(): SurveyStream {
        request([], 0)
        return {
          samples, request,
          busy() {
            // A stalled or terminated worker must never strand the old mesh.
            if (!stopped && wanted.size && performance.now() - progress > 1500) stop()
            return !stopped && wanted.size > 0
          },
        }
      },
    }
  } catch {
    // A browser policy can disallow workers while still supporting WebGL.
    return
  }
}

// Swap an entire matched set at once. Keep the old surface visible while rebuilding
// only changed tiles, so crossing a boundary never opens a hole in the island.
export function createTerrainGrid(land: Material, ocean: Material, resolution: number, stream?: SurveyStream) {
  const loaded = new Map<string, ReturnType<typeof buildTile>>()
  const samples = stream?.samples ?? new Map<string, Survey>()
  let current = "",
    pending: Tile[] = []
  let active = new Map<string, Tile>(),
    desired = new Map<string, Tile>()
  let temporary: { x: number; z: number; clear: () => void } | undefined
  function discard(id: string) {
    for (const mesh of loaded.get(id)!) mesh.dispose()
    loaded.delete(id)
  }
  const sample: PatchSampler = (x, z, radius) => groundSampler(x, z, radius, resolution, smallest, samples)
  // Distant plants stand on the coarser tile drawn beneath them. After a
  // respawn they wait for its survey. The one before it can be metres off.
  const distant = (x: number, z: number, radius: number) => {
    for (const tile of desired.values())
      if (x >= tile.x && x < tile.x + tile.size && z >= tile.z && z < tile.z + tile.size)
        return samples.has(patch(tile)) ? groundSampler(x, z, radius, resolution, tile.size, samples) : undefined
  }
  function update(x: number, z: number) {
    const position = Math.floor(x / (2 * smallest)) + "," + Math.floor(z / (2 * smallest))
    if (position !== current) {
      current = position
      const tiles = terrainTiles(x, z)
      desired = new Map(tiles.map((tile) => [key(tile), tile]))
      // A second respawn can interrupt the previous rebuild. Drop only the
      // abandoned work, retaining the last complete surface until the swap.
      if (pending.length) {
        for (const id of loaded.keys()) if (!active.has(id) && !desired.has(id)) discard(id)
      }
      const keep = new Set(tiles.map(patch))
      for (const tile of active.values()) keep.add(patch(tile))
      for (const id of samples.keys()) if (!keep.has(id)) samples.delete(id)
      pending = tiles.filter((t) => !loaded.has(key(t)))
      if (active.size) {
        const missing = pending.filter((t) => !samples.has(patch(t)))
        stream?.request(missing, resolution)
        pending = pending.filter((t) => samples.has(patch(t))).concat(missing)
      }
    } else if (!pending.length) return
    const distance = temporary ? Math.hypot(x - temporary.x, z - temporary.z) : Infinity
    if (temporary && distance > focusRadius - 12) {
      temporary.clear()
      temporary = undefined
    }
    if (pending.length && active.size && !temporary) {
      const gap = (t: Tile) => Math.max(t.x - x, x - t.x - t.size, t.z - z, z - t.z - t.size)
      const old = [...active.values()]
      // Let a neighbouring 40 m tile carry a moving camera until the swap.
      // Reserve the costly landing patch for arrivals on coarser ground.
      if (old.some((t) => t.size > 2 * smallest && gap(t) <= focusRadius)) {
        // A stitched boundary can have edges twice the nominal tile step.
        const around = old.filter((t) => 2 * t.size > smallest * landingScale(gap(t)))
        const sample = groundSampler(x, z, focusRadius + 2 * smallest / resolution + 1, resolution)
        const fine = around.flatMap((tile) =>
          buildTile(tile, resolution, land, ocean, { focus: { x, z, sample }, survey: samples.get(patch(tile)) }),
        )
        const coarse = around.flatMap((tile) => loaded.get(key(tile))!)
        for (const mesh of coarse) mesh.setEnabled(false)
        for (const mesh of fine) mesh.setEnabled(true)
        temporary = {
          x,
          z,
          clear() {
            for (const mesh of fine) mesh.dispose()
            for (const mesh of coarse) mesh.setEnabled(true)
          },
        }
        // Leave the first frame to the landing patch, then keep streaming
        // even if fast movement carries the camera to another patch.
        if (distance > focusRadius) return
      }
    }
    const until = loaded.size ? performance.now() + 3 : Infinity
    while (pending.length) {
      const tile = pending[0]
      const id = patch(tile)
      let survey = samples.get(id)
      if (!survey) {
        if (stream?.busy()) return
        survey = surveyTile(tile, resolution)
        samples.set(id, survey)
      }
      pending.shift()
      loaded.set(key(tile), buildTile(tile, resolution, land, ocean, { survey }))
      if (performance.now() >= until) break
    }
    if (pending.length) return
    temporary?.clear()
    temporary = undefined
    active = desired
    for (const [id, meshes] of loaded) {
      if (desired.has(id)) {
        for (const mesh of meshes) mesh.setEnabled(true)
      } else discard(id)
    }
  }
  return Object.assign(update, { sample, distant })
}
