import { rideOffset, type RidePose } from "./coaster.js"
import { bayCarousel, bayShip, baySwing, parkDeck } from "./layout.js"

const tau = Math.PI * 2

// Two staggered rows of painted horses pass the west loading platform.
export const horseCount = 16
export const carouselPeriod = tau / 0.38
export const ponyBase = 1.11
export const carouselAngle = (time: number) => (time % carouselPeriod) * 0.38
export const horseRadius = (seat: number) => (seat % 2 ? 6.1 : 8.54)
export const horseLift = (time: number, seat: number) => Math.sin(time * 2.33 + (seat % 2) * Math.PI) * 0.346
export function horsePose(time: number, seat: number): RidePose {
  const angle = carouselAngle(time) + (seat * tau) / horseCount,
    radius = horseRadius(seat)
  const pony = {
    x: bayCarousel.x + radius * Math.cos(angle),
    z: bayCarousel.z + radius * Math.sin(angle),
    y: parkDeck + ponyBase + horseLift(time, seat),
    yaw: -angle,
    pitch: 0,
    roll: 0,
  }
  return { ...pony, ...rideOffset(pony, 0, 0.916, -0.119) }
}

export function carouselGroup(time: number) {
  const pairs = horseCount / 2,
    interval = carouselPeriod / pairs
  const next = Math.round(time / interval + 0.25)
  const pair = (pairs + pairs / 2 - (next % pairs)) % pairs
  return { first: pair * 2, count: 2, until: (next - 0.25) * interval + 2 * carouselPeriod }
}

export const shipPivot = 17.12
export const shipBenchY = -15.216
export const shipRows = 8
export const seatsAcross = 3
export const benchRise = (z: number) => (z / 8) ** 4 * 2.16
export const shipDwell = 4.25
export const shipPeriod = shipDwell + (2 * tau) / 0.77
export const waitForShip = (time: number) => Math.ceil(shipPeriod - (time % shipPeriod))

// The ship starts still at the dock and ramps down to a complete stop
// over the final half swing. All three places on each bench move together.
export function shipPitch(time: number) {
  const t = time % shipPeriod
  if (t < shipDwell) return 0
  const a = (t - shipDwell) * 0.77
  const k = Math.min(1, (t - shipDwell) / 3.5, (shipPeriod - t) / 3.5)
  return k * k * (3 - 2 * k) * (1.03 * Math.sin(a) + 0.016 * Math.sin(a * 3))
}

export function shipSeat(seat: number) {
  const row = Math.floor(seat / seatsAcross)
  const z = (row % 2 ? 1 : -1) * (1 + 2 * Math.floor(row / 2))
  const x = ((seat % seatsAcross) - 1) * 1.128
  return { x, y: shipBenchY + benchRise(z), z }
}

export function shipPose(time: number, seat: number): RidePose {
  const pitch = shipPitch(time)
  const { x, y, z } = shipSeat(seat)
  const pivot = { x: bayShip.x, y: parkDeck + shipPivot, z: bayShip.z, yaw: 0, pitch, roll: 0 }
  // The two ends of the boat face one another across the central aisle.
  return { ...rideOffset(pivot, x, y, z), yaw: z > 0 ? Math.PI : 0, pitch: z > 0 ? -pitch : pitch, roll: 0 }
}

export function shipGroup(time: number) {
  const t = time % shipPeriod
  if (t < shipDwell - 0.25) return { first: 0, count: shipRows * seatsAcross, until: time - t + shipPeriod }
}

export const flyerCount = 14
export const flyerDwell = 4
export const flyerDeck = 1.156
export const flyerHubRadius = 6.64
export const chainLength = 8.126
const turns = 2,
  topSpeed = 0.726,
  ramp = 5.45
const running = (turns * tau) / topSpeed + ramp
export const flyerPeriod = flyerDwell + running
export const waitForFlyers = (time: number) => Math.ceil(flyerPeriod - (time % flyerPeriod))

// Integrate a smooth acceleration ramp, then mirror it on the approach
// to the deck. Every chair comes back to its own loading mark at rest.
export function flyerMotion(time: number) {
  const t = Math.max(0, (time % flyerPeriod) - flyerDwell)
  const remaining = Math.min(t, running - t)
  const s = Math.min(1, remaining / ramp)
  const speed = topSpeed * s * s * (3 - 2 * s)
  const distance = topSpeed * (remaining < ramp ? ramp * s ** 3 * (1 - s / 2) : remaining - ramp / 2)
  const braking = t > running / 2
  const angle = braking ? turns * tau - distance : distance
  const rise = Math.min(1, remaining / 3.7)
  const y = parkDeck + flyerDeck + 0.072 + chainLength + 3.046 * rise * rise * (3 - 2 * rise)
  // The radius grows as the chairs swing out. Resolve the chain angle
  // against that wider circle, including fore/aft lag while speeding up.
  let radius = flyerHubRadius
  for (let i = 0; i < 4; i++) {
    radius = flyerHubRadius + chainLength * Math.sin(Math.atan((speed * speed * radius) / 9.81))
  }
  const roll = Math.atan((speed * speed * radius) / 9.81)
  const pitch = Math.atan(((braking ? -1 : 1) * radius * topSpeed * 6 * s * (1 - s)) / (ramp * 9.81))
  return { y, angle, pitch, roll }
}

export function flyerPose(time: number, seat: number): RidePose {
  const { y, angle, pitch, roll } = flyerMotion(time)
  const a = angle + Math.PI + (seat * tau) / flyerCount
  const pivot = {
    x: baySwing.x + flyerHubRadius * Math.cos(a),
    z: baySwing.z + flyerHubRadius * Math.sin(a),
    y,
    yaw: -a,
    pitch,
    roll,
  }
  return { ...pivot, ...rideOffset(pivot, 0, -chainLength) }
}

export function flyerGroup(time: number) {
  const t = time % flyerPeriod
  if (t < flyerDwell - 0.25) return { first: 0, count: flyerCount, until: time - t + flyerPeriod }
}
