import type { Material } from "@babylonjs/core/Materials/material.js"
import { elevation, inland, LAND_RADIUS, smooth } from "../../../shared/terrain.js"
import { WORLD_NAME } from "../../../shared/world.js"
import { Geometry } from "./geometry.js"

const smallest = 40
const largest = 640
const west = 1,
  east = 2,
  south = 4,
  north = 8
type Tile = { x: number; z: number; size: number; stitch: number }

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
function buildTile({ x, z, size, stitch }: Tile, n: number, land: Material, ocean: Material) {
  const ground = new Geometry(),
    water = new Geometry()
  const step = size / n,
    row = n + 1
  const heights = new Float32Array(row * row),
    coast = new Float32Array(row * row)
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const u = (x * n + size * i) / n,
        v = (z * n + size * j) / n,
        k = j * row + i
      coast[k] = inland(u, v)
      heights[k] = elevation(u, v, coast[k])
    }
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const u = (x * n + size * i) / n,
        v = (z * n + size * j) / n,
        k = j * row + i
      const edge = !i || !j || i === n || j === n
      const nx = edge ? elevation(u - 1, v) - elevation(u + 1, v) : heights[k - 1] - heights[k + 1]
      const nz = edge ? elevation(u, v - 1) - elevation(u, v + 1) : heights[k - row] - heights[k + row]
      ground.point(u, heights[k], v, 0xffffff, nx, edge ? 2 : 2 * step, nz, coast[k])
      water.point(u, 0, v, Math.round(smooth(0, 10, coast[k]) * 255) << 16, 0, 1, 0, heights[k])
      if (!i || !j) continue
      const a = gridIndex(i, j, n, stitch),
        b = gridIndex(i - 1, j, n, stitch)
      const c = gridIndex(i - 1, j - 1, n, stitch),
        d = gridIndex(i, j - 1, n, stitch)
      if (Math.max(heights[a], heights[b], heights[c], heights[d]) > -2) ground.quad(a, b, c, d)
      if (Math.min(heights[a], heights[b], heights[c], heights[d]) < 1.3) water.quad(a, b, c, d)
    }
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
  let desired = new Set<string>()
  return (x: number, z: number) => {
    const position = Math.floor(x / (2 * smallest)) + "," + Math.floor(z / (2 * smallest))
    if (position !== current) {
      current = position
      const tiles = terrainTiles(x, z)
      desired = new Set(tiles.map(key))
      pending = tiles.filter((t) => !loaded.has(key(t)))
    } else if (!pending.length) return
    const until = loaded.size ? performance.now() + 3 : Infinity
    while (pending.length) {
      const tile = pending.pop()!
      loaded.set(key(tile), buildTile(tile, resolution, land, ocean))
      if (performance.now() >= until) break
    }
    if (pending.length) return
    for (const [id, meshes] of loaded) {
      if (desired.has(id)) {
        for (const mesh of meshes) mesh.setEnabled(true)
      } else {
        for (const mesh of meshes) mesh.dispose()
        loaded.delete(id)
      }
    }
  }
}
