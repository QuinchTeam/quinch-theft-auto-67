import { smooth } from "../geography.js"
import { localPoint, plot, worldPoint } from "../plots.js"
import type { Solid } from "../baguio/city.js"

// Kayangan is enclosed. Hike up from the eastern pool of Twin Lagoon,
// cross the viewing deck and descend the other side to the lake.
const angle = Math.atan2(-25, 68)
export const pass = {
  ...plot(2046, -1119.5, Math.hypot(68, 25), 2.86, angle), angle, name: "Kayangan Steps",
  base: 0.62, count: 84, rise: 0.19, platform: 8,
}
export const passRun = (pass.width - pass.platform) / (2 * pass.count)
export const lookout = pass.base + pass.count * pass.rise
const ledge = 4.52

function survey(x: number, z: number) {
  if (Math.abs(x - pass.x) > 46 || Math.abs(z - pass.z) > 24) return
  const p = localPoint(pass, x, z)
  const along = pass.width / 2 - Math.abs(p.x)
  const edge = Math.max(-along, Math.abs(p.z) - pass.depth / 2)
  const top = Math.max(Math.abs(p.x) - pass.platform / 2, Math.abs(p.z) - ledge)
  const distance = Math.min(edge, top)
  if (distance > 6) return
  const steps = Math.max(0, Math.min(pass.count, along / passRun))
  return { distance, steps }
}
export function passGrade(x: number, z: number, ground: number) {
  const sample = survey(x, z)
  if (!sample) return ground
  const target = pass.base + sample.steps * pass.rise - 0.17
  return ground + (target - ground) * (1 - smooth(0.32, 6, sample.distance))
}
export function passStep(x: number, z: number) {
  const sample = survey(x, z)
  return sample && sample.distance <= 0
    ? pass.base + Math.ceil(sample.steps - 1e-7) * pass.rise
    : -Infinity
}
export function nearPass(x: number, z: number) {
  return (survey(x, z)?.distance ?? Infinity) < 2.35
}

export const passSolids: Solid[] = []
for (const s of [-1, 1]) {
  const roof = worldPoint(pass, 0, s * ledge)
  passSolids.push({ ...plot(roof.x, roof.z, pass.platform, 0.11, angle), y: lookout + 1, bottom: lookout })
  for (const side of [-1, 1]) {
    const span = passRun * pass.count
    const p = worldPoint(pass, side * (pass.platform + span) / 2, s * pass.depth / 2)
    passSolids.push({
      ...plot(p.x, p.z, span, 0.12, angle),
      y: (pass.base + lookout) / 2 + 1, bottom: pass.base, slope: -side * pass.rise / passRun, slab: 1,
    })
    const corner = worldPoint(pass, side * 3.68, s * 3.91)
    passSolids.push({ ...plot(corner.x, corner.z, 0.22, 0.22, angle), y: lookout + 3.31, bottom: lookout })
  }
}
passSolids.push({ ...plot(pass.x, pass.z, 9.44, 9.97, angle), bottom: lookout + 3.29, y: lookout + 5.87 })
