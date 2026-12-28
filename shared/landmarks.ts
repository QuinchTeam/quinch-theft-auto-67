import type { Solid } from "./baguio/city.js"
import { BEACON, MILL, TOWER } from "./geography.js"
import { plot } from "./plots.js"

export const landmarkSolids: Solid[] = []

// The same broken courses determine both the mesh and the standing height.
export function watchtowerCrown(a: number) {
  return 13 + 5.5 * Math.cos(a - 0.9) + 1.7 * Math.cos(a * 4) + 1.3 * Math.sin(a * 9)
}
for (let i = 0; i < 24; i++) {
  const a = (i * Math.PI) / 12
  const row = Math.round(watchtowerCrown(a))
  landmarkSolids.push({
    ...plot(
      TOWER.x + TOWER.radius * Math.sin(a),
      TOWER.z + TOWER.radius * Math.cos(a),
      2 * TOWER.radius * Math.tan(Math.PI / 24),
      1.06,
      -a,
    ),
    bottom: Math.abs(a - Math.PI) < 0.39 ? TOWER.height + 3.72 : -Infinity,
    y: TOWER.height + row * 0.65 + 0.457,
    climb: true,
  })
}

// Radial strips meet along the axis. Their outer ends are the actual wall
// faces, leaving a walkable gallery around the narrower lantern and mill cap.
function round(site: typeof MILL, radius: number, bottom: number, eaves: number, rise = 0) {
  const n = site === MILL ? 20 : 24
  const run = radius * Math.cos(Math.PI / n)
  const span = 2 * radius * Math.sin(Math.PI / n)
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n
    landmarkSolids.push({
      ...plot(site.x + (Math.cos(a) * run) / 2, site.z + (Math.sin(a) * run) / 2, run, span, a),
      bottom: site.height + bottom,
      y: site.height + eaves + rise / 2,
      slope: -rise / run,
      climb: true,
    })
  }
}
round(MILL, 5.1, -Infinity, 6.34)
round(MILL, 4.5, 6.34, 12.16, 3.84)
round(BEACON, BEACON.radius, -Infinity, 3.9)
round(BEACON, 4.11, 3.9, 23.68)
round(BEACON, 2.98, 23.68, 28.1, 3.9)
