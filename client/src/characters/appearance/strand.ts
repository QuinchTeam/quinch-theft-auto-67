import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Geometry, TAU } from "../../rendering/geometry.js"

export type Knot = [x: number, y: number, z: number, width: number]

// Run a continuous lock from parting to tip. The flattened cross section
// follows the spline over the crown and around the shoulders.
export function hairStrand(
  g: Geometry,
  path: Knot[],
  angle: number,
  tint: number,
  [shadow, edge, sheen]: readonly [number, number, number],
) {
  const across = new Vector3(Math.cos(angle), 0, -Math.sin(angle))
  const curve = path.map(([x, y, z]) => new Vector3(x, y, z))
  const samples = 3
  const points: Vector3[] = []
  const widths: number[] = []
  for (let i = 1; i < curve.length; i++) {
    for (let j = 0; j < samples; j++) {
      const t = j / samples
      points.push(
        Vector3.CatmullRom(
          curve[Math.max(0, i - 2)],
          curve[i - 1],
          curve[i],
          curve[Math.min(i + 1, curve.length - 1)],
          t,
        ),
      )
      widths.push(path[i - 1][3] * (1 - t) + path[i][3] * t)
    }
  }
  points.push(curve[curve.length - 1])
  widths.push(0)
  for (let i = 0; i < points.length; i++) {
    const tangent = points[Math.min(points.length - 1, i + 1)]
      .subtract(points[Math.max(0, i - 1)])
      .normalize()
    const normal = Vector3.Cross(tangent, across).normalize()
    const wide = Vector3.Cross(normal, tangent)
    for (let j = 0; j < 8; j++) {
      const a = (j * TAU) / 8
      const r = widths[i]
      const dx = Math.sin(a),
        dz = Math.cos(a)
      const p = points[i].add(wide.scale(dx * r)).addInPlace(normal.scale(dz * r * 0.45))
      const n = normal.scale(dz).addInPlace(wide.scale(dx * 0.52))
      const glint = p.y > 0.071 && p.y < 0.094 + 0.009 * dx
      const color = dz < -0.1 ? shadow : dz < 0.3 ? edge : glint && j === 0 ? sheen : tint
      const k = g.point(p.x, p.y, p.z, color, n.x, n.y, n.z)
      if (i && j) g.quad(k - 9, k - 8, k, k - 1)
      if (i && j === 7) g.quad(k - 8, k - 15, k - 7, k)
    }
  }
}
