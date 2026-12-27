import { places } from "./places.js"
import { randomSequence } from "./random.js"

type XYZ = [number, number, number]
export const baleteOrigin = { x: places.spring.x + 4, y: places.spring.y, z: places.spring.z + 4 }
export const rootRadii = [0.164, 0.77] as const

// Original seed 907 after the garden walls consumed 414 draws. Keep the
// tree identical in isolation and independent of future changes to the walls.
const random = randomSequence(1733449937)
export const baleteLimbs = Array.from({ length: 14 }, (_, i) => {
  const angle = i * 2.4
  const point = (r: number, y: number, twist = 0): XYZ => [
    Math.cos(angle + twist) * r,
    y,
    Math.sin(angle + twist) * r,
  ]
  const base = point(2.153, 0.8)
  const knot = point(1.06, 5.64, 0.529)
  const fork = point(2.48, 9.23, -0.087)
  const tip = point(6 + random() * 6, 10.34 + random() * 7, 0.086)
  const root = point(7 + random() * 3, -0.22, 0.23)
  const hanging = Array.from({ length: 5 }, (_, j) => {
    const t = 0.24 + random() * 0.75
    const x = fork[0] + (tip[0] - fork[0]) * t
    const y = fork[1] + (tip[1] - fork[1]) * t
    const z = fork[2] + (tip[2] - fork[2]) * t
    const h = j === 0 ? 0.074 : random() * 5 + 2.613
    const start: XYZ = [x, y, z]
    const bend: XYZ = [x + random() * 0.843, (y + h) * 0.503, z - 0.42]
    const end: XYZ = [x + 0.432, h, z + 0.167]
    return { start, bend, end }
  })
  return { angle, base, knot, fork, tip, root, hanging }
})

// The trunk has a solid footprint. Its low roots taper out into the pool,
// where feet can land on top or pass through the gaps between them.
export function baleteRootHeight(x: number, z: number) {
  x -= baleteOrigin.x
  z -= baleteOrigin.z
  if (Math.abs(x) > 11 || Math.abs(z) > 11) return -Infinity
  let top = -Infinity
  for (const { root, base } of baleteLimbs) {
    const dx = base[0] - root[0],
      dz = base[2] - root[2]
    const u = x - root[0],
      v = z - root[2]
    const t = Math.min(1, Math.max(0, (u * dx + v * dz) / (dx * dx + dz * dz)))
    const radius = rootRadii[0] + t * (rootRadii[1] - rootRadii[0])
    const rise = radius * radius - (u - t * dx) ** 2 - (v - t * dz) ** 2
    if (rise >= 0) top = Math.max(top, root[1] + t * (base[1] - root[1]) + Math.sqrt(rise))
  }
  return baleteOrigin.y + top
}
