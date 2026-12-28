import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { elevation, inland, LAND_RADIUS, smooth, surveyedElevation } from "../../../../shared/terrain.js"
import { rockyCoast } from "../../../../shared/baguio/coast.js"
import { ashCover } from "../../../../shared/smokey/grade.js"
import { riverPollution } from "../../../../shared/smokey/river.js"
import { sandWidth } from "../../../../shared/province/relief.js"
import { watercourse, whitewater, type Watercourse } from "../../../../shared/province/water.js"
import { WORLD_NAME } from "../../../../shared/world.js"
import { Geometry } from "../../rendering/geometry.js"

const smallest = 40
// Regional pigment is cheap per vertex, even on the distant landscape.
// Alpha still holds the signed distance to the shoreline in metres.
function pigment(x: number, z: number) {
  return (
    (Math.round(ashCover(x, z) * 255) << 16) |
    (Math.round(rockyCoast(x, z) * 255) << 8) |
    Math.round(sandWidth(x, z) * 4)
  )
}

function surface(
  water: Geometry,
  x: number,
  z: number,
  h: number,
  shore: number,
  course: Watercourse | undefined,
) {
  const local = course && course.edge < 7
  const level = local ? course.level : 0
  const foam = local ? Math.round(255 * whitewater(course, x, z)) : 0
  const shelter = Math.round(smooth(0, 10, shore) * 255)
  const point = water.point(x, level, z, (shelter << 16) | foam, 0, 1, 0, h - level)
  // Whitewater and Smokey runoff occupy disjoint watersheds.
  if (!local) water.colors[point * 4 + 2] = -riverPollution(x, z)
}
const largest = 640
const west = 1,
  east = 2,
  south = 4,
  north = 8
type Tile = { x: number; z: number; size: number; stitch: number }

export function terrainResolution(software: boolean) {
  return software ? 28 : 48
}

// Nearby vegetation sits on the rendered triangles. Cache their vertices
// for one patch so thousands of blade roots share a few hundred height calls.
export function groundSampler(cx: number, cz: number, radius: number, n: number) {
  const firstX = Math.floor(((cx - radius) * n) / smallest),
    firstZ = Math.floor(((cz - radius) * n) / smallest)
  const row = Math.ceil((2 * radius * n) / smallest) + 2
  const heights = new Float32Array(row * row).fill(NaN)
  function at(i: number, j: number) {
    const k = (j - firstZ) * row + i - firstX
    if (Number.isNaN(heights[k])) heights[k] = elevation((i * smallest) / n, (j * smallest) / n)
    return heights[k]
  }
  return (x: number, z: number) => {
    const u = (x * n) / smallest,
      v = (z * n) / smallest
    const i = Math.floor(u),
      j = Math.floor(v)
    const dx = u - i,
      dz = v - j
    // terrainGeometry splits every quad along the southwest–northeast diagonal.
    const third = dx > dz ? at(i + 1, j) : at(i, j + 1)
    return at(i, j) * (1 - Math.max(dx, dz)) + at(i + 1, j + 1) * Math.min(dx, dz) + third * Math.abs(dx - dz)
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
  for (let x = -LAND_RADIUS; x < LAND_RADIUS; x += largest)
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

// Give Babylon small bounds to cull offscreen terrain and water. Neighboring
// tiles sample the same edge vertices, including normals and wave phase.
export function terrainGeometry(tile: Tile, n: number, focus?: Focus, previous?: Mesh) {
  const { x, z, size, stitch } = tile
  const ground = new Geometry(),
    water = new Geometry()
  const step = size / n,
    row = n + 1
  const heights = new Float32Array(row * row),
    coast = new Float32Array(row * row)
  // Respawns and tiles with a new edge stitch reuse the original survey.
  const positions = previous?.getVerticesData("position"),
    normals = previous?.getVerticesData("normal"),
    colors = previous?.getVerticesData("color")
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const u = (x * n + size * i) / n,
        v = (z * n + size * j) / n,
        k = j * row + i
      coast[k] = colors?.[k * 4 + 3] ?? inland(u, v)
      const course = watercourse(u, v)
      heights[k] = positions?.[k * 3 + 1] ?? surveyedElevation(u, v, coast[k], course)
      surface(water, u, v, heights[k], coast[k], course)
    }
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const u = (x * n + size * i) / n,
        v = (z * n + size * j) / n,
        k = j * row + i
      const edge = !i || !j || i === n || j === n
      const nx =
        normals?.[k * 3] ??
        (edge ? elevation(u - 1, v) - elevation(u + 1, v) : heights[k - 1] - heights[k + 1])
      const nz =
        normals?.[k * 3 + 2] ??
        (edge ? elevation(u, v - 1) - elevation(u, v + 1) : heights[k - row] - heights[k + row])
      ground.point(u, heights[k], v, pigment(u, v), nx, edge ? 2 : 2 * step, nz, coast[k])
    }
  const split = focus && refine(ground, water, n, focus)
  for (let j = 1; j <= n; j++)
    for (let i = 1; i <= n; i++) {
      const a = gridIndex(i, j, n, stitch),
        b = gridIndex(i - 1, j, n, stitch)
      const c = gridIndex(i - 1, j - 1, n, stitch),
        d = gridIndex(i, j - 1, n, stitch)
      if (split) {
        split(a, b, c)
        split(a, c, d)
      } else {
        if (Math.max(heights[a], heights[b], heights[c], heights[d]) > -2) ground.quad(a, b, c, d)
        const bed = water.colors
        if (Math.min(bed[4 * a + 3], bed[4 * b + 3], bed[4 * c + 3], bed[4 * d + 3]) < 1.3)
          water.quad(a, b, c, d)
      }
    }
  return { ground, water }
}

const focusRadius = 18 // 12 m camera boom plus room to move before the next patch
type Focus = { x: number; z: number; sample: ReturnType<typeof groundSampler> }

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
    if (
      Math.max(Math.min(u, s) - x, x - Math.max(u, s), Math.min(v, t) - z, z - Math.max(v, t)) > focusRadius
    )
      return 0
    return (u - s) ** 2 + (v - t) ** 2
  }
  function midpoint(a: number, b: number) {
    const key = Math.min(a, b) + Math.max(a, b) * 65536
    const existing = midpoints.get(key)
    if (existing !== undefined) return existing
    const u = (p[3 * a] + p[3 * b]) / 2,
      v = (p[3 * a + 2] + p[3 * b + 2]) / 2
    const h = sample(u, v),
      shore = inland(u, v)
    const nx = sample(u - step, v) - sample(u + step, v)
    const nz = sample(u, v - step) - sample(u, v + step)
    const k = ground.point(u, h, v, pigment(u, v), nx, 2 * step, nz, shore)
    surface(water, u, v, h, shore, watercourse(u, v))
    midpoints.set(key, k)
    return k
  }
  function triangle(a: number, b: number, c: number) {
    if (a === b || b === c || c === a) return
    const ab = lengthSquared(a, b),
      bc = lengthSquared(b, c),
      ca = lengthSquared(c, a)
    if (Math.max(ab, bc, ca) <= 2 * step ** 2 + 1e-6) {
      const ha = p[a * 3 + 1],
        hb = p[b * 3 + 1],
        hc = p[c * 3 + 1]
      if (Math.max(ha, hb, hc) > -2) ground.indices.push(a, b, c)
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

function buildTile(tile: Tile, n: number, land: Material, ocean: Material, focus?: Focus, previous?: Mesh) {
  const { ground, water } = terrainGeometry(tile, n, focus, previous)
  const meshes = []
  if (ground.indices.length) meshes.push(ground.mesh(WORLD_NAME, land))
  if (water.indices.length) meshes.push(water.mesh("sea", ocean))
  for (const mesh of meshes) {
    mesh.freezeWorldMatrix()
    mesh.setEnabled(false)
  }
  return meshes
}

// Swap an entire matched set at once. Keep the old surface visible while rebuilding
// only changed tiles, so crossing a boundary never opens a hole in the island.
export function createTerrainGrid(land: Material, ocean: Material, resolution: number) {
  const loaded = new Map<string, ReturnType<typeof buildTile>>()
  const key = (t: Tile) => [t.x, t.z, t.size, t.stitch].join("/")
  let current = "",
    pending: Tile[] = []
  let active = new Map<string, Tile>(),
    desired = new Map<string, Tile>()
  let temporary: { x: number; z: number; clear: () => void } | undefined
  function samePatch(tile: Tile) {
    for (const [id, old] of active) {
      if (old.x === tile.x && old.z === tile.z && old.size === tile.size)
        return loaded.get(id)?.find((mesh) => mesh.material === land)
    }
  }
  function discard(id: string) {
    for (const mesh of loaded.get(id)!) mesh.dispose()
    loaded.delete(id)
  }
  return (x: number, z: number) => {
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
      pending = tiles.filter((t) => !loaded.has(key(t)))
    } else if (!pending.length) return
    const distance = temporary ? Math.hypot(x - temporary.x, z - temporary.z) : Infinity
    if (temporary && distance > focusRadius - 12) {
      temporary.clear()
      temporary = undefined
    }
    if (pending.length && active.size && !temporary) {
      const around = [...active.values()].filter(
        (t) => Math.max(t.x - x, x - t.x - t.size, t.z - z, z - t.z - t.size) <= focusRadius,
      )
      if (around.some((t) => t.size > smallest)) {
        const sample = groundSampler(x, z, focusRadius + (2 * largest) / resolution + 2, resolution)
        const fine = around.flatMap((tile) => {
          const previous = loaded.get(key(tile))!.find((mesh) => mesh.material === land)
          return buildTile(tile, resolution, land, ocean, { x, z, sample }, previous)
        })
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
      const tile = pending.pop()!
      loaded.set(key(tile), buildTile(tile, resolution, land, ocean, undefined, samePatch(tile)))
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
}
