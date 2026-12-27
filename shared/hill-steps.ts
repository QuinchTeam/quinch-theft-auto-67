import { plot, lotDistance } from "./plots.js"
import { roads, roadside } from "./streets.js"
import { elevation } from "./terrain.js"

// Take the grade at both edges of each tread, so the downhill lip is always
// visible. Keep the hairpin and the two crossing streets at ground level.
export const hillStairs = roads
  .filter((s) => s.name === "Hagdán")
  .map((s, i) => {
    const length = Math.sqrt(s.length2)
    const start = [2.3, 7.86, 2.2, 1.8][i]
    const end = length - [8.18, 2.28, 1.59, 4.27][i]
    const count = Math.round((end - start) / 0.578)
    const run = (end - start) / count
    const angle = Math.atan2(s.dz, s.dx)
    const center = roadside(s, (start + end) / 2, 0)
    const flight = plot(center.x, center.z, end - start, s.width, angle)
    const steps = Array.from({ length: count }, (_, n) => {
      const p = roadside(s, start + run * (n + 0.5), 0)
      const grade = (side: number) => {
        const { x, z } = roadside(s, start + run * n, (side * s.width) / 2)
        return elevation(x, z)
      }
      const y = Math.max(grade(1), grade(0), grade(-1)) + 0.045 - (n === count - 1 ? 0.12 : 0)
      return { ...plot(p.x, p.z, run, s.width, angle), y }
    })
    return { flight, steps }
  })

export function hillStep(x: number, z: number) {
  if (x < -372 || x > -341 || z < -803 || z > -669) return -Infinity
  for (const { flight, steps } of hillStairs) {
    if (lotDistance(flight, x, z) > 0) continue
    const u = (x - flight.x) * flight.cos + (z - flight.z) * flight.sin
    const i = Math.floor((u / flight.width + 0.5) * steps.length)
    return steps[Math.max(0, Math.min(steps.length - 1, i))].y
  }
  return -Infinity
}
