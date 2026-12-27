import { TAU, type PaintedGeometry } from "../../../rendering/geometry.js"
import type { Detail } from "../trees/detail.js"

// UV.y 0–1 follows green blades. Petals begin at 2 and stay attached to the
// top of the stem even when a gust bends the plant.
export function wildflower(
  g: PaintedGeometry,
  x: number,
  y: number,
  z: number,
  height: number,
  tint: number,
  angle: number,
  detail: Detail,
) {
  const s = height * 0.218
  const dx = Math.cos(angle),
    dz = Math.sin(angle)
  const cx = x + s * dx * 0.51,
    cz = z + s * dz * 0.51
  const h = y + height
  const i = g.point(x - 0.013, y - 0.064, z, 0x37774a, 0, 1, 0, 0, -1)
  g.point(x + 0.013, y - 0.064, z, 0x37774a, 0, 1, 0, 0, 1)
  g.point(cx + 0.009, h, cz, 0x92b74e, 0, 1, 0, 1, 1, 1)
  g.point(cx - 0.009, h, cz, 0x92b74e, 0, 1, 0, 1, -1, 1)
  g.quad(i, i + 1, i + 2, i + 3)
  if (detail !== "middle") {
    for (const side of [-1, 1]) {
      const t = side === 1 ? 0.57 : 0.38
      const px = x + (cx - x) * t,
        pz = z + (cz - z) * t
      const k = g.point(px, y + height * t, pz, 0x45803b, 0, 1, 0, t)
      for (const w of [-1, 1]) {
        g.point(
          px + (side * dz * 0.71 + w * dx * 0.39) * s,
          y + height * t + s * 0.62,
          pz + (-side * dx * 0.71 + w * dz * 0.39) * s,
          0x6da947,
          -w * dx,
          1,
          -w * dz,
          t + 0.11,
          w,
          0.51,
        )
      }
      g.point(
        px + side * dz * s * 1.45,
        y + height * t + s * 0.88,
        pz - side * dx * s * 1.45,
        0xabc553,
        0,
        1,
        0,
        t + 0.19,
        0,
        1,
      )
      g.quad(k, k + 1, k + 3, k + 2)
    }
  }
  const petals = detail === "middle" ? 5 : 7
  const center = g.point(cx, h, cz, 0xffad22, 0, 1, 0, 1, 0, 2)
  for (let k = 0; k < petals; k++) {
    const a = angle + (TAU * k) / petals
    const u = Math.cos(a),
      v = Math.sin(a)
    const rise = s * (0.39 + 0.36 * Math.cos(a - angle))
    const j = g.positions.length / 3
    for (const side of [-1, 1]) {
      const d = detail === "middle" ? 1 : 0.68
      g.point(
        cx + s * (u * d - v * side * 0.38),
        h + rise * d + 0.018,
        cz + s * (v * d + u * side * 0.38),
        tint,
        -0.5 * u + 0.47 * v * side,
        1,
        -0.5 * v - 0.47 * u * side,
        1,
        side,
        2 + d,
      )
    }
    if (detail === "middle") {
      g.indices.push(center, j, j + 1)
      continue
    }
    g.point(cx + s * u, h + rise, cz + s * v, tint, -0.45 * u, 1, -0.45 * v, 1, 0, 3)
    g.quad(center, j, j + 2, j + 1)
  }
  if (detail === "near") {
    const k = g.point(cx, h + s * 0.43, cz, 0xffdf6b, 0, 1, 0, 1, 0, 2)
    for (let j = 0; j <= 7; j++) {
      const a = angle + (j * TAU) / 7
      const i = g.point(
        cx + Math.cos(a) * s * 0.36,
        h + s * 0.21,
        cz + Math.sin(a) * s * 0.36,
        0xf8a21f,
        Math.cos(a),
        1,
        Math.sin(a),
        1,
        0,
        2.14,
      )
      if (j) g.indices.push(k, i - 1, i)
    }
  }
}
