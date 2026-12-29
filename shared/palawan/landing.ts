import { smooth } from "../geography.js"
import { ports } from "./ports.js"
import { plot, lotDistance } from "../plots.js"
import type { Solid } from "../baguio/city.js"

// The mountain road has a gap in its guardrail above the landing. Six
// stone flights, with a landing between each, follow the cut in the cliff.
export const cliff = {
  x: ports[1].x, z: -629.2, y: ports[1].y,
  width: 2.88, flights: 6, count: 36, landing: 1.12,
  rise: (46.84 - ports[1].y) / 216, run: 0.225,
}
export const flightSpan = cliff.count * cliff.run + cliff.landing
export const stairEnd = cliff.z + cliff.flights * flightSpan - cliff.landing

function flightHeight(z: number, snap: boolean) {
  const d = Math.max(0, z - cliff.z)
  const flight = Math.min(cliff.flights - 1, Math.floor(d / flightSpan))
  const t = Math.min(cliff.count, (d - flightSpan * flight) / cliff.run)
  return cliff.y + cliff.rise * (cliff.count * flight + (snap ? Math.ceil(t - 1e-8) : t))
}

export function landingGrade(x: number, z: number, base: number) {
  if (Math.abs(x - cliff.x) > 5.5 || z < cliff.z - 1.6 || z > stairEnd + 2) return base
  const blend = (1 - smooth(1.7, 5.5, Math.abs(x - cliff.x))) *
    smooth(cliff.z - 1.6, cliff.z, z) * (1 - smooth(stairEnd, stairEnd + 2, z))
  return base + (flightHeight(z, false) - 0.14 - base) * blend
}

export const jettyDecks: Solid[] = []
export const jettySolids: Solid[] = []
export const swimSteps = { count: 10, rise: 0.209, run: 0.45, width: 3.2 }
export const kioskOffset = 7
// Keep the sign above the chase camera when facing inland at the ferry desk.
export const gate = { offset: 2.41, eaves: 5.31 }
for (const p of ports) {
  const { x, z, side, length, y } = p
  function slab(u: number, v: number, width: number, depth: number) {
    const plate = plot(x + u, z - side * v, width, depth)
    const body = { ...plate, bottom: y - 0.28, y }
    jettyDecks.push(body)
    jettySolids.push(body)
  }
  slab(0, 0, 22, 6)
  slab(0, (length + 3) / 2, 5, length - 3 + 0.02)
  slab(0, 9, 20, 7)
  const roof = y + gate.eaves, arch = z + side * gate.offset
  jettySolids.push({ ...plot(x, arch, 9.43, 2.36), y: roof + 0.89, bottom: roof })
  if (side < 0) jettySolids.push({ ...plot(x - 2.8, z + 0.74, 2.14, 0.51), y: y + 1.04, bottom: y })
  for (const s of [-1, 1]) {
    jettySolids.push({ ...plot(x + s * 4.1, arch, 0.21, 0.21), y: roof, bottom: y })
    const u = x + s * kioskOffset, v = z - side * 9
    jettySolids.push({ ...plot(u, v, 4.5, 4.8), bottom: y + 2.75, y: y + 3.95 })
    jettySolids.push({ ...plot(u - s * 1.1, v, 0.8, 3.72), bottom: y, y: y + 1 })
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      jettySolids.push({ ...plot(u + a * 1.84, v + b * 1.92, 0.16, 0.16), bottom: y, y: y + 2.8 })
    }
  }
  // A low flight at the seaward end lets swimmers and passengers reboard
  // the pier without having to find the original beach.
  for (let i = 1; i <= swimSteps.count; i++) {
    const v = 3 + swimSteps.run * (i - 0.5)
    jettySolids.push({
      ...plot(x, z + side * v, swimSteps.width, swimSteps.run + 0.002),
      y: y - i * swimSteps.rise, bottom: -Infinity,
    })
  }
}

export function pierDeck(x: number, z: number, feet?: number) {
  if (z > -615 || x < 65 || (x > 96 && x < 1234) || x > 1554) return -Infinity
  for (const p of jettyDecks)
    if ((feet === undefined || feet >= p.y - 0.39) && lotDistance(p, x, z) <= 0) return p.y
  return -Infinity
}

export function landingStep(x: number, z: number) {
  if (Math.abs(x - cliff.x) > cliff.width / 2 || z < cliff.z || z > stairEnd) return -Infinity
  return flightHeight(z, true)
}
