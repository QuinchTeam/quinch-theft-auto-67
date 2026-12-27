type Point = { x: number; z: number }
export type Segment = ReturnType<typeof segments>[number]

export function segments(paths: Point[][]) {
  return paths.flatMap((path) =>
    path.slice(1).map((b, i) => {
      const { x, z } = path[i]
      const dx = b.x - x,
        dz = b.z - z
      return { x, z, dx, dz, length2: dx * dx + dz * dz }
    }),
  )
}

export function projection(s: Segment, x: number, z: number) {
  return Math.min(1, Math.max(0, ((x - s.x) * s.dx + (z - s.z) * s.dz) / s.length2))
}

export function pathDistance(lines: Segment[], x: number, z: number) {
  let best = Infinity
  for (const s of lines) {
    const t = projection(s, x, z)
    best = Math.min(best, (x - s.x - t * s.dx) ** 2 + (z - s.z - t * s.dz) ** 2)
  }
  return Math.sqrt(best)
}
