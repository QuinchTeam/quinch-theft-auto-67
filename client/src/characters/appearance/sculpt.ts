import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { mix } from "../../animation/motion.js"

// A flatter front than an ellipse keeps the lids, eyebrows and painted lines
// on the cheeks as the head turns. Use the same profile for skin and details.
export function faceProfile(profile: number[][], skin: number, shadow: number, scale = 1) {
  function surface(x: number, y: number) {
    const hi = profile.findIndex((row) => row[0] >= y)
    const [loY, loW, loF, loB] = profile[hi - 1]
    const [hiY, hiW, hiF, hiB] = profile[hi]
    const t = (y - loY) / (hiY - loY)
    const f = mix(loF, hiF, t)
    const b = mix(loB, hiB, t)
    const w = mix(loW, hiW, t)
    return (f - b + (f + b) * Math.max(0, 1 - (x / w) ** 2) ** 0.34) * 0.5
  }

  function sculpt(g: Geometry) {
    const steps = 48
    for (const [row, [y, w, f, b]] of profile.entries()) {
      for (let j = 0; j <= steps; j++) {
        const angle = (TAU * j) / steps
        const dx = Math.sin(angle),
          dz = Math.cos(angle)
        const z = (f - b + (f + b) * Math.sign(dz) * Math.abs(dz) ** 0.68) * 0.5
        // Keep the painted cheeks and eyes in a single cel-shaded light band.
        const forward = Math.max(0, dz)
        const chin = Math.max(0, -y / scale - 0.08) * 9
        const k = g.point(
          w * dx,
          y,
          z,
          y < -0.11 * scale ? shadow : skin,
          dx * (1 - forward * 0.65),
          forward * 0.51 - chin + (y / scale) * 0.98,
          dz,
        )
        if (j && row) g.quad(k - steps - 2, k - steps - 1, k, k - 1)
      }
    }
  }

  function stroke(g: Geometry, points: XYZ[], color: number, depth: number) {
    for (const [i, [x, y, r]] of points.entries()) {
      const k = g.point(x, y - r, surface(x, y - r) + depth, color, (x / scale) * 3, 0.36, 1)
      g.point(x, y + r, surface(x, y + r) + depth, color, (x / scale) * 3, 0.4, 1)
      if (i) g.quad(k - 2, k - 1, k + 1, k)
    }
  }
  return { surface, sculpt, stroke }
}

type Profile = ReturnType<typeof faceProfile>

// Narrow eyes under a level brow. Clip every iris band to both lids so
// the brow and the visible part of the iris keep the same line of sight.
export function sternEye(
  g: Geometry,
  { surface, stroke }: Profile,
  side: number,
  center: number,
  width: number,
  height: number,
  iris: number,
) {
  function edge(t: number) {
    const arc = Math.max(0, Math.sin(t * Math.PI))
    const tilt = (t - 0.5) * 0.86
    return [height * (tilt - arc ** 0.77), height * (tilt + arc ** 0.68)]
  }
  const upper: XYZ[] = []
  const lower: XYZ[] = []
  for (let j = 0; j <= 20; j++) {
    const t = j / 20
    const x = side * (center + width * (t - 0.5))
    const [a, b] = edge(t)
    const k = g.point(x, a, surface(x, a) + 0.002, 0xf5e5d1, 0, 0.4, 1)
    g.point(x, b, surface(x, b) + 0.002, 0xa2847c, 0, 0.4, 1)
    if (j) g.quad(k - 2, k - 1, k + 1, k)
    upper.push([x, b, height * (0.09 + 0.19 * Math.sin(t * Math.PI))])
    lower.push([x, a, height * (0.05 + 0.06 * Math.sin(t * Math.PI))])
  }
  for (const [radius, shade, depth] of [
    [1.39, 0x201822, 0.003],
    [1.1, iris, 0.004],
    [0.72, 0x181319, 0.005],
  ]) {
    for (let i = 0; i <= 16; i++) {
      const t = i / 8 - 1
      const offset = radius * height * t
      const x = side * (center + offset)
      const extent = radius * height * Math.sqrt(1 - t * t)
      const [bottom, top] = edge(0.5 + offset / width)
      const a = Math.max(-extent, bottom)
      const b = Math.min(extent, top)
      const k = g.point(x, a, surface(x, a) + depth, shade, 0, 0.34, 1)
      g.point(x, b, surface(x, b) + depth, 0x211b23, 0, 0.34, 1)
      if (i) g.quad(k - 2, k - 1, k + 1, k)
    }
  }
  const glint = side * center - height * 0.42
  g.oval([glint, 0.003, surface(glint, 0) + 0.007], [0.0023, 0.0023, 0.001], 0xffedcb, 7)
  stroke(g, upper, 0x251820, 0.007)
  stroke(g, lower, 0x6c4033, 0.006)
}
