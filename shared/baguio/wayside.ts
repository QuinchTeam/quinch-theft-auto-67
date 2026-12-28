import { trailDistance } from "../geography.js"
import { plot } from "../plots.js"
import { elevation } from "../terrain.js"
import { homeClearance } from "./homes.js"
import { along, closestRoute, scenicLanes, scenicRoutes } from "./roads.js"

type Rail = ReturnType<typeof plot> & {
  y: number
  bottom: number
  slope: number
  side: number
  startCap: boolean
  endCap: boolean
  arrow: boolean
}
const junctions = scenicRoutes.flatMap((r) => [r.points[0], r.points.at(-1)!])

// Survey both verges independently. The lower verge can change sides
// between switchbacks. Each run ends before a driveway, fork or path.
function surveyGuards() {
  const runs: Rail[][] = []
  for (const road of scenicRoutes) {
    const sections = scenicLanes.filter((s) => s.route === road)
    const end = sections.at(-1)!
    const length = end.start + end.length
    const count = Math.ceil(length / 4.6)
    function point(d: number) {
      const l = sections.find((s) => s.start + s.length >= d) ?? end
      return along(l, Math.min(1, Math.max(0, (d - l.start) / l.length)))
    }
    for (const side of [-1, 1]) {
      function verge(i: number) {
        const d = (length * i) / count
        const p = point(d),
          a = point(d - 4.6),
          b = point(d + 4.6)
        const angle = Math.atan2(b.z - a.z, b.x - a.x)
        const dx = side * Math.sin(angle),
          dz = -side * Math.cos(angle)
        const span = road.width / 2 + road.walk + 0.54
        const x = p.x + dx * span,
          z = p.z + dz * span
        const y = elevation(x, z)
        const bend = Math.sin(b.angle - a.angle) * side
        const drop = y - elevation(x + 13 * dx, z + 13 * dz)
        const clear =
          homeClearance(x, z) > 7.1 &&
          trailDistance(x, z) > 3 &&
          closestRoute(x, z).gap > 0.22 &&
          !junctions.some((j) => (j.x - x) ** 2 + (j.z - z) ** 2 < 13 ** 2)
        return { x, z, y, bend, guard: clear && (drop > 2.24 || (drop > 1 && bend > 0.14)) }
      }
      let run: Rail[] = []
      function finish() {
        if (run.length >= 3) {
          run[0].startCap = run.at(-1)!.endCap = true
          while (run.length) runs.push(run.splice(0, 14))
        }
        run = []
      }
      let a = verge(0)
      for (let i = 1; i <= count; i++) {
        const b = verge(i)
        if (a.guard && b.guard) {
          const dx = b.x - a.x,
            dz = b.z - a.z,
            w = Math.hypot(dx, dz)
          const x = (a.x + b.x) / 2,
            z = (a.z + b.z) / 2
          run.push({
            ...plot(x, z, w, 0.33, Math.atan2(dz, dx)),
            y: (a.y + b.y) / 2 + 0.94,
            slope: (b.y - a.y) / w,
            bottom: -Infinity,
            side,
            startCap: false,
            endCap: false,
            arrow: i % 3 === 1 && a.bend > 0.13,
          })
        } else finish()
        a = b
      }
      finish()
    }
  }
  return runs
}

export const guardrails = surveyGuards()
