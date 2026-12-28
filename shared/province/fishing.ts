import type { Solid } from "../baguio/city.js"
import { inland } from "../geography.js"
import { plot, worldPoint, type Rectangle } from "../plots.js"
import { elevation } from "../terrain.js"
import { taal } from "./water.js"

export type FishingSite = Rectangle & {
  kind: "pen" | "banca" | "rack"
  y: number
  angle: number
  variant: number
  beached: boolean
}
export const fishingSites: FishingSite[] = []
export const fishingSolids: Solid[] = []

function register(s: FishingSite) {
  fishingSites.push(s)
  function block(u: number, v: number, w: number, d: number, h: number, low = -1.3) {
    const p = worldPoint(s, u, v)
    const body: Solid = { ...plot(p.x, p.z, w, d, s.angle), y: s.y + h, bottom: s.y + low }
    fishingSolids.push(body)
    return body
  }
  if (s.kind === "banca") {
    block(0, 0, 5.68, 1.14, 0.62)
    if (s.variant % 3 === 0) block(-0.065, 0, 2.45, 1.88, 2.33, 1.96)
    for (const a of [-1, 1]) {
      block(a * 3.18, 0, 1.02, 0.58, 0.89)
      block(0, a * 2.12, 5.2, 0.19, 0.16)
      block(a * 1.61, 0, 0.15, 4.2, 0.54)
    }
    return
  }
  if (s.kind === "rack") {
    block(0, 0, 5.18, 0.21, 2.21)
    block(1.59, -0.6, 1.42, 0.84, 0.63)
    return
  }
  // The middle channel remains open for swimmers at both ends. Each
  // net wall covers a single bay rather than the whole water parcel.
  for (const a of [-1, 1]) {
    for (const x of [1.8, 10.8]) block(x * a, 0, 0.18, 14.4, 1.06, -3)
    for (const z of [-7.2, 0, 7.2]) block(a * 6.3, z, 9, 0.18, 1.06, -3)
  }
  block(-6.3, 0, 4.36, 3.08, 0.72, -0.36)
  for (const x of [-8.25, -4.35]) for (const z of [-1.33, 1.33]) block(x, z, 0.16, 0.16, 3.05, -10)
  const hut = block(-6.3, 0, 5.3, 4, 4.05, 3)
  hut.climb = true
  hut.climbBase = s.y - 1.3
}

// The Taal Overlook faces the unnetted channel between two pairs of
// fish pens. The two boats alongside are lashed to the outer stakes.
const pen: FishingSite = {
  ...plot(taal.x + 115, taal.z - 18, 21.6, 14.4, 1.34),
  y: taal.level,
  angle: 1.34,
  kind: "pen",
  variant: 0,
  beached: false,
}
register(pen)
function boat(x: number, z: number, angle: number, variant: number, beached = false) {
  const y = beached ? elevation(x, z) + 0.396 : taal.level
  register({ ...plot(x, z, 7.72, 4.52, angle), y, angle, variant, kind: "banca", beached })
}
for (const [u, v, angle, variant] of [
  [-6.3, -10, 0, 0],
  [13.6, 2, Math.PI / 2, 1],
  [-23, 17, 0.24, 2],
]) {
  const p = worldPoint(pen, u, v)
  boat(p.x, p.z, pen.angle + angle, variant)
}

// Follow the shoreline tangent, not the radial bearing. The keel rests
// on two wooden rollers above the tide. Racks sit farther up the beach.
function beach(degrees: number, shore: number) {
  const ray = (degrees * Math.PI) / 180,
    dx = Math.sin(ray),
    dz = Math.cos(ray)
  const r = inland(dx, dz) + 1 - shore,
    x = r * dx,
    z = r * dz
  const angle = Math.atan2(
    inland(x - 0.25, z) - inland(x + 0.25, z),
    inland(x, z + 0.25) - inland(x, z - 0.25),
  )
  return { x, z, angle }
}
for (const [i, a] of [-85.9, -100, -110.5, -110.94, -120.35].entries()) {
  const p = beach(a, 6.4)
  boat(p.x, p.z, p.angle + (i % 2) * Math.PI, 3 + i, true)
}
for (const [i, a] of [-85.9, -100.29, -110.7, -120.07].entries()) {
  const { x, z, angle } = beach(a, 15.6)
  register({
    ...plot(x, z, 5.4, 2.04, angle),
    y: elevation(x, z),
    angle,
    variant: i,
    kind: "rack",
    beached: true,
  })
}
