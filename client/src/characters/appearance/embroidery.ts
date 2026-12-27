import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"

export function seam(g: Geometry, path: XYZ[], r: number, color: number) {
  for (let i = 1; i < path.length; i++) g.tube(path[i - 1], path[i], r, r, color, 5)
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
