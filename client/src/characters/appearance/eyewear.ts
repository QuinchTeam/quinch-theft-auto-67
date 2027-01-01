import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { seam } from "./embroidery.js"

const onyx = 0x0c0d13,
  wire = 0xb76725
const lensDepth = (x: number) => 0.125 - 0.031 * (x / 0.113) ** 2

export function glasses(g: Geometry, clear: boolean) {
  const frame = clear ? wire : onyx
  const radius = clear ? 0.0027 : 0.0054
  const center = clear ? -0.006 : -0.007
  const half = clear ? 0.047 : 0.044
  const height = clear ? 0.036 : 0.023
  const rounded = (a: number) => Math.sign(a) * Math.abs(a) ** (clear ? 0.65 : 0.58)
  for (const s of [-1, 1]) {
    const rim: XYZ[] = []
    const hub = clear ? -1 : g.point(0.058 * s, center, lensDepth(0.058), 0x181d26, 0.17 * s, 0, 1)
    for (let i = 0; i <= 32; i++) {
      const a = (TAU * i) / 32
      const u = rounded(Math.cos(a)),
        v = rounded(Math.sin(a))
      const x = s * (0.058 + half * u + (clear ? 0 : 0.004 * v))
      const y = center + height * v + (clear ? 0.002 : 0.006) * u
      const z = lensDepth(x)
      rim.push([x, y, z])
      if (!clear) {
        const k = g.point(x, y, z, v < 0 ? 0x302e44 : 0x090a15, 3 * x, 0.14 * v, 1)
        if (i) g.indices.push(hub, k - 1, k)
      }
    }
    seam(g, rim, radius, frame)
    seam(
      g,
      [
        [s * 0.1, center + 0.012, 0.101],
        [s * 0.116, 0.006, 0.088],
        [s * 0.117, 0.001, -0.007],
        [s * 0.109, -0.022, -0.035],
      ],
      radius * 1.22,
      frame,
    )
    g.oval([s * 0.104, center + 0.013, 0.104], [0.004, 0.002, 0.002], 0xffeac3, 6)
    if (clear) {
      seam(
        g,
        rim.slice(4, 13).map(([x, y, z]) => [x, y, z + 0.0026]),
        0.0015,
        0xffd267,
      )
      g.oval([s * 0.014, -0.019, 0.121], [0.003, 0.006, 0.002], 0xdaa987, 6)
    } else {
      // Narrow streak of sky reflected in both lenses.
      for (const [off, w] of [
        [0, 0.0034],
        [0.011, 0.0016],
      ]) {
        const x = s * 0.068 + off
        g.tube(
          [x, 0.009, lensDepth(x) + 0.001],
          [x - 0.021, -0.011, lensDepth(x - 0.021) + 0.001],
          w,
          0.00025,
          0x56677a,
          5,
        )
      }
    }
  }
  seam(
    g,
    [
      [-0.014, center + 0.011, 0.124],
      [0, center + 0.015, 0.125],
      [0.014, center + 0.011, 0.124],
    ],
    radius,
    frame,
  )
}
