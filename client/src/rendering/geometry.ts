import { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Geometry as VertexBuffers } from "@babylonjs/core/Meshes/geometry.js"
import type { Scene } from "@babylonjs/core/scene.js"

export type XYZ = [number, number, number]
type Ring = [height: number, radiusX: number, radiusZ: number, x?: number, z?: number]
export const TAU = Math.PI * 2

export type MeshBuffers = ReturnType<Geometry["buffers"]>

// A worker can transfer the final typed arrays straight to the renderer.
// Babylon keeps the same index width and vertex format on either path.
export function uploadMesh(name: string, material: Material, buffers: MeshBuffers, parent?: TransformNode) {
  const data = Object.assign(new VertexData(), buffers)
  const mesh = new Mesh(name, material.getScene())
  data.applyToMesh(mesh)
  mesh.material = material
  mesh.isPickable = false
  if (parent) mesh.parent = parent
  return mesh
}

// Keep static silhouettes in one draw per tile. Changing a building or a
// street-tree cell edits only the index list, once per affected tile per
// frame. The vertex buffer and the bounds of the whole tile never change.
export function silhouetteBatches() {
  const dirty = new Set<() => void>()
  function add(mesh: Mesh, counts: number[]) {
    const indices = mesh.getIndices()
    if (!(indices instanceof Uint16Array || indices instanceof Uint32Array))
      throw new Error(mesh.name + " needs a typed index buffer")
    const active = indices.slice()
    let from = 0
    const parts = counts.map((count) => {
      const part = { indices: indices.subarray(from, from + count), visible: false }
      from += count
      return part
    })
    if (from !== indices.length) throw new Error(mesh.name + " has incomplete silhouette coverage")
    mesh.setEnabled(false)
    function upload() {
      let count = 0
      for (const part of parts) {
        if (!part.visible) continue
        active.set(part.indices, count)
        count += part.indices.length
      }
      if (count) mesh.updateIndices(active.subarray(0, count))
      mesh.setEnabled(count > 0)
    }
    return parts.map((part) => (visible: boolean) => {
      if (part.visible === visible) return
      part.visible = visible
      dirty.add(upload)
    })
  }
  function flush() {
    for (const upload of dirty) upload()
    dirty.clear()
  }
  return { add, flush }
}

// Share only immutable vertex/index buffers. Every mesh keeps its own
// transform, skeleton, material, visibility, and disposal lifetime. Babylon
// frees the buffers when the last owner leaves the scene.
export function reuseMesh(name: string, material: Material, source: VertexBuffers, parent?: TransformNode) {
  const mesh = new Mesh(name, material.getScene())
  source.applyToMesh(mesh)
  mesh.material = material
  mesh.isPickable = false
  if (parent) mesh.parent = parent
  return mesh
}

export function fixedMesh(name: string, build: () => Geometry) {
  const cache = new WeakMap<Scene, VertexBuffers>()
  return (material: Material, parent?: TransformNode) => {
    const scene = material.getScene()
    const buffers = cache.get(scene)
    if (buffers && !buffers.isDisposed()) return reuseMesh(name, material, buffers, parent)
    const mesh = build().mesh(name, material, parent)
    cache.set(scene, mesh.geometry!)
    return mesh
  }
}

// Combine static shapes or pieces of a moving joint into one draw call.
// RGB stores the painted colour. The fourth component is a shader-specific weight.
export class Geometry {
  positions: number[] = []
  normals: number[] = []
  colors: number[] = []
  indices: number[] = []

  point(x: number, y: number, z: number, color: number, nx = 0, ny = 1, nz = 0, weight = 0) {
    this.positions.push(x, y, z)
    this.normals.push(nx, ny, nz)
    this.colors.push((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, weight)
    return this.positions.length / 3 - 1
  }

  quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, a, c, d)
  }

  append(part: Geometry, x: number, y: number, z: number, angle = 0) {
    const start = this.positions.length / 3,
      c = Math.cos(angle),
      s = Math.sin(angle)
    const p = part.positions,
      n = part.normals
    for (let i = 0; i < p.length; i += 3) {
      this.positions.push(x + c * p[i] - s * p[i + 2], y + p[i + 1], z + s * p[i] + c * p[i + 2])
      this.normals.push(c * n[i] - s * n[i + 2], n[i + 1], s * n[i] + c * n[i + 2])
    }
    for (const value of part.colors) this.colors.push(value)
    for (const index of part.indices) this.indices.push(start + index)
  }

  private join(start: number, sides: number) {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      this.quad(start + i - sides, start + j - sides, start + j, start + i)
    }
  }

  loft(rings: Ring[], color: number, sides = 12, wind = 0) {
    rings.forEach(([y, rx, rz, x = 0, z = 0], row) => {
      const first = this.positions.length / 3
      const before = rings[Math.max(0, row - 1)]
      const after = rings[Math.min(rings.length - 1, row + 1)]
      const slope = (before[1] - after[1]) / Math.max(0.001, after[0] - before[0])
      for (let i = 0; i < sides; i++) {
        const a = (TAU * i) / sides
        const dx = Math.sin(a),
          dz = Math.cos(a)
        this.point(x + rx * dx, y, z + rz * dz, color, dx, slope, dz, wind)
      }
      if (row) this.join(first, sides)
    })
  }

  oval([x, y, z]: XYZ, [rx, ry, rz]: XYZ, color: number, sides = 10, wind = 0) {
    const rings: Ring[] = []
    const rows = Math.ceil(sides * 0.6)
    for (let i = 0; i <= rows; i++) {
      const a = Math.PI * (i / rows - 0.5)
      rings.push([y + ry * Math.sin(a), rx * Math.cos(a), rz * Math.cos(a), x, z])
    }
    this.loft(rings, color, sides, wind)
  }

  tube(from: XYZ, to: XYZ, base: number, tip: number, color: number, sides = 7, wind = 0, baseWeight = 0) {
    const dx = to[0] - from[0],
      dy = to[1] - from[1],
      dz = to[2] - from[2]
    const length = Math.hypot(dx, dy, dz)
    const flat = Math.hypot(dx, dz)
    const ux = flat ? dz / flat : 1,
      uz = flat ? -dx / flat : 0
    const vx = (dy * uz) / length,
      vy = (dz * ux - dx * uz) / length,
      vz = (-dy * ux) / length
    for (const center of [from, to]) {
      const radius = center === from ? base : tip
      for (let i = 0; i < sides; i++) {
        const a = (TAU * i) / sides
        const nx = Math.cos(a) * ux + Math.sin(a) * vx
        const ny = Math.sin(a) * vy
        const nz = Math.cos(a) * uz + Math.sin(a) * vz
        this.point(
          center[0] + nx * radius,
          center[1] + ny * radius,
          center[2] + nz * radius,
          color,
          nx,
          ny,
          nz,
          center === from ? baseWeight : wind,
        )
      }
    }
    this.join(this.positions.length / 3 - sides, sides)
  }

  buffers() {
    return {
      positions: new Float32Array(this.positions),
      normals: new Float32Array(this.normals),
      colors: new Float32Array(this.colors),
      indices: this.positions.length / 3 > 65535 ? new Uint32Array(this.indices) : new Uint16Array(this.indices),
    }
  }

  mesh(name: string, material: Material, parent?: TransformNode) {
    return uploadMesh(name, material, this.buffers(), parent)
  }
}

// The texture projects in metres. Local UVs locate fine painted details
// such as the midrib of a leaf, shell ribs or the snow line on a boulder.
export class PaintedGeometry extends Geometry {
  uvs: number[] = []

  point(x: number, y: number, z: number, color: number, nx = 0, ny = 1, nz = 0, weight = 0, u = 0, v = 0) {
    this.uvs.push(u, v)
    return super.point(x, y, z, color, nx, ny, nz, weight)
  }

  append(part: PaintedGeometry, x: number, y: number, z: number, angle = 0) {
    super.append(part, x, y, z, angle)
    for (const coord of part.uvs) this.uvs.push(coord)
  }

  mesh(name: string, material: Material, parent?: TransformNode) {
    const mesh = super.mesh(name, material, parent)
    mesh.setVerticesData("uv", new Float32Array(this.uvs))
    return mesh
  }
}
