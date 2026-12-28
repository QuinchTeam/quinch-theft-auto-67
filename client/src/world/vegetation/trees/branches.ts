import { smooth } from "../../../../../shared/geography.js"
import { PaintedGeometry as TreeGeometry, TAU, type XYZ } from "../../../rendering/geometry.js"

// Negative material tags select a bark pattern. Positive values up to
// one encode leaf flexibility. Keep the other finishes out of that range.
export const bark = -1,
  palmBark = -2,
  fixedBark = -3
export const fruitSkin = 2,
  solid = 3,
  lamp = 4

// Coordinates around each limb and along its centreline keep the grain aligned
// through bends. Leaves use the same channel for the midrib and the tip.
export { TreeGeometry }

// Bake the light blocked by upper boughs into the shared mesh, so the distant
// atlas and all close views agree. Leave the outer rim and new shoots bright.
export function canopyLight(g: TreeGeometry, radius: number, height: number) {
  const { positions, colors } = g
  for (let p = 0, i = 0; p < positions.length; p += 3, i += 4) {
    const tag = colors[i + 3]
    if (tag > 1 || tag === fixedBark) continue
    const reach = (positions[p] ** 2 + positions[p + 2] ** 2) / (radius * radius)
    const rise = positions[p + 1] / height
    const depth = (1 - smooth(0.05, 0.86, reach)) * (1 - smooth(0.55, 0.99, rise))
    const shade = depth * (tag > 0 ? 1 : 0.42 * smooth(0.08, 0.35, rise))
    colors[i] *= 1 - 0.66 * shade
    colors[i + 1] *= 1 - 0.54 * shade
    colors[i + 2] *= 1 - 0.31 * shade
  }
  return g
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
  finish = bark,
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
        finish,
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
