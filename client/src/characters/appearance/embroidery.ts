import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"

export function seam(g: Geometry, path: XYZ[], r: number, color: number) {
  for (let i = 1; i < path.length; i++) g.tube(path[i - 1], path[i], r, r, color, 5)
}

// A tapered fabric fold around a sleeve or trouser leg. The raised edge
// and its shadow share the same ridge and bend with the surrounding cloth.
export function creaseFold(
  g: Geometry, side: number, [height, width, depth]: XYZ,
  start: number, end: number, rise: number, light: number, shade: number,
) {
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 8; i++) {
      const t = i / 8
      const angle = start + (end - start) * t
      const dx = side * Math.sin(angle), dz = Math.cos(angle)
      const fold = Math.sin(Math.PI * t)
      const y = height + (t - 0.5) * rise - 0.008 * fold
      const color = sign > 0 ? light : shade
      const k = g.point(dx * (width + 0.008 * fold), y, dz * (depth + 0.008 * fold), color, dx, sign * 0.52, dz)
      g.point(dx * width, y + sign * 0.015 * fold, dz * depth, color, dx, sign * 0.52, dz)
      if (i) g.quad(k - 2, k - 1, k + 1, k)
    }
  }
}

// Flower faces out from local +Z, so one pattern fits sleeves, bodice and hairpins.
export function flower(g: Geometry, x: number, y: number, z: number, r: number, tint: number, yaw = 0) {
  const petals = new Geometry()
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    const dx = Math.sin(a) * r,
      dy = Math.cos(a) * r
    const base = petals.point(0, 0, 0, 0xd89a6f, 0, 0, 1)
    for (const side of [-1, 1]) {
      petals.point(
        dx * 0.69 + side * dy * 0.35,
        dy * 0.69 - side * dx * 0.35,
        r * 0.07,
        tint,
        side * 0.22,
        0.12,
        1,
      )
    }
    petals.point(dx, dy, r * 0.19, tint, 0, 0.35, 1)
    petals.quad(base, base + 1, base + 3, base + 2)
  }
  petals.oval([0, 0, r * 0.15], [r * 0.29, r * 0.29, r * 0.15], 0xe6a448, 6)
  g.append(petals, x, y, z, -yaw)
}
