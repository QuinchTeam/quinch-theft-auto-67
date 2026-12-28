import { randomSequence } from "../../../../../shared/random.js"
import type { XYZ } from "../../../rendering/geometry.js"
import { TreeGeometry, between, mixColor, offset } from "./branches.js"
import type { TreeDetail } from "./detail.js"
import { blade, lance, oval, simple } from "./foliage.js"

// A spray grows from the end of an actual branch. Retain its centre, shape
// and colour at every distance, trading individual leaves for wider blades.
export function spray(
  g: TreeGeometry,
  at: XYZ,
  radius: XYZ,
  green: number,
  bark: number,
  seed: number,
  detail: TreeDetail,
  blossom?: number,
) {
  const near = detail === "near",
    light = detail === "light",
    far = detail === "far"
  const [rx, ry, rz] = radius
  const wide = Math.min(rx, rz) > 3
  const shoots = near ? (wide ? 16 : 13) : light ? (wide ? 13 : 11) : far ? 4 : 7
  const fans = near ? 3 : far ? 1 : 2
  const leaves = near || light ? 5 : 2
  const profile = near ? oval : far ? simple : lance
  // Grow more shoots on a large crown instead of stretching leaves to match
  // the age of the tree. Close blades stay near woodland leaf sizes.
  const size = Math.min(rx, rz)
  const length = near
    ? Math.min(1.58, size * 0.405)
    : light
      ? Math.min(1.74, size * 0.46)
      : size * (far ? 0.9 : 0.655)
  const dark = mixColor(green, 0x0d3531, 0.58)
  const sun = mixColor(green, 0xcce75b, 0.45)
  for (let j = 0; j < shoots; j++) {
    const random = randomSequence(seed + j * 5939)
    const a = seed * 0.31 + j * 2.4 + random() * 0.48
    const lift = j === 0 ? 0.78 : 0.55 * Math.sin(j * 1.76) + random() * 0.27
    const reach = (j === 0 ? 0.24 : 0.68 + random() * 0.21) * (far ? 0.63 : 1)
    const tip: XYZ = [at[0] + rx * Math.cos(a) * reach, at[1] + ry * lift, at[2] + rz * Math.sin(a) * reach]
    const thick = Math.min(0.055, ry * 0.041)
    if (!far) g.tube(at, tip, thick, thick * 0.27, bark, near ? 5 : 3)
    for (let f = 0; f < fans; f++) {
      const t = (f + 1) / fans
      const base = between(at, tip, t)
      for (let i = 0; i < leaves; i++) {
        const angle = a + i * 2.4 + f * 1.47 + random() * 0.69
        const len = length * (0.87 + random() * 0.49)
        const rise = Math.min(ry, len * 1.6) * (random() - 0.49) * (near ? 0.61 : 0.76)
        const exposure = Math.max(0, Math.min(1, 0.22 + 0.39 * lift + 0.32 * t + 0.48 * (random() - 0.5)))
        const tint = mixColor(dark, sun, exposure)
        const width = len * (near ? 0.39 : light ? 0.43 : far ? 0.62 : 0.55)
        blade(g, base, angle, len, width, rise, random() * 1.29 - 0.64, tint, profile)
      }
    }
    if (blossom !== undefined && j % 3 !== 2) {
      const p = offset(tip, a, 0.07 * rx, 0.06 * ry)
      const petals = near ? 7 : light ? 5 : 3
      const size = Math.min(0.53, rx * 0.23) * (near ? 1 : 1.29)
      for (let i = 0; i < petals; i++) {
        const tint = mixColor(blossom, 0xffd977, i % 3 ? 0.07 : 0.39)
        blade(g, p, i * 2.4 + a, size, size * 0.49, size * (random() - 0.4), 0.4, tint, near ? lance : simple)
      }
    }
  }
}
