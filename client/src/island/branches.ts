import type { Material } from "@babylonjs/core/Materials/material.js"
import { Geometry, TAU, type XYZ } from "./geometry.js"

// Coordinates around each limb and along its centreline keep the grain aligned
// through bends. Leaves use the same channel for the midrib and the tip.
export class TreeGeometry extends Geometry {
  uvs: number[] = []
  point(x: number, y: number, z: number, color: number, nx = 0, ny = 1, nz = 0, weight = 0, u = 0, v = 0) {
    this.uvs.push(u, v)
    return super.point(x, y, z, color, nx, ny, nz, weight)
  }
  mesh(name: string, material: Material) {
    const mesh = super.mesh(name, material)
    mesh.setVerticesData("uv", new Float32Array(this.uvs))
    return mesh
  }
}

export function offset([x, y, z]: XYZ, angle: number, length: number, rise: number): XYZ {
  return [x + Math.cos(angle) * length, y + rise, z + Math.sin(angle) * length]
}
export function between(a: XYZ, b: XYZ, t: number): XYZ {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}
export function mixColor(a: number, b: number, t: number) {
  const linear = (u: number, v: number) => Math.round(u + (v - u) * t)
  return (
    (linear(a >> 16, b >> 16) << 16) |
    (linear((a >> 8) & 255, (b >> 8) & 255) << 8) |
    linear(a & 255, b & 255)
  )
}

function unit(x: number, y: number, z: number): XYZ {
  const d = Math.hypot(x, y, z)
  return [x / d, y / d, z / d]
}

// Sweep a fluted, tapered cross-section along the limb. Transport the previous
// ring's first axis onto each new plane so the bark never twists at a fork.
export function limb(
  g: TreeGeometry,
  path: XYZ[],
  radii: number[],
  color: number,
  sides: number,
  palm = false,
) {
  const [x, y, z] = path[0]
  const seed = x * 3.3 + y * 7.9 - z * 4.1
  let ux = 1,
    uy = 0,
    uz = 0,
    length = 0
  for (let j = 0; j < path.length; j++) {
    const a = path[Math.max(0, j - 1)],
      b = path[Math.min(path.length - 1, j + 1)]
    const [dx, dy, dz] = unit(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    if (j === 0 && Math.abs(dx) > 0.8) {
      ux = 0
      uz = 1
    }
    const [vx, vy, vz] = unit(dy * uz - dz * uy, dz * ux - dx * uz, dx * uy - dy * ux)
    ux = vy * dz - vz * dy
    uy = vz * dx - vx * dz
    uz = vx * dy - vy * dx
    const [cx, cy, cz] = path[j]
    if (j) length += Math.hypot(cx - a[0], cy - a[1], cz - a[2])
    const radius = radii[j]
    for (let k = 0; k <= sides; k++) {
      const theta = (TAU * k) / sides
      const wave =
        Math.sin(theta * 5 + seed + length * 0.4) * 0.064 + Math.cos(theta * 3 - seed + length * 0.8) * 0.044
      const r = radius * (1 + wave)
      const c = Math.cos(theta),
        s = Math.sin(theta)
      const nx = c * ux + s * vx,
        ny = c * uy + s * vy,
        nz = c * uz + s * vz
      const i = g.point(
        cx + nx * r,
        cy + ny * r,
        cz + nz * r,
        color,
        nx,
        ny,
        nz,
        palm ? -2 : -1,
        (k / sides) * Math.min(1, radii[0] * 1.72) + (seed % 1),
        length,
      )
      if (k && j) g.quad(i - sides - 2, i - sides - 1, i, i - 1)
    }
  }
}

// Roots widen the trunk at ground level and descend into uneven terrain.
export function roots(g: TreeGeometry, color: number, seed: number, size: number) {
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 7 + seed
    const run = size * (1.38 + 0.37 * Math.sin(i * 2.38))
    limb(
      g,
      [
        offset([0, 0, 0], a, 0.19, 0.89 + 0.29 * Math.sin(i * 4)),
        offset([0, 0, 0], a - 0.16, run * 0.52, 0.19),
        offset([0, 0, 0], a + 0.16, run, -0.13),
        offset([0, 0, 0], a, run * 1.24, -0.73),
      ],
      [0.27 * size, 0.24 * size, 0.105, 0.025],
      color,
      7,
    )
  }
}
