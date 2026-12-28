import type { Position } from "../actions.js"
import { parkDeck } from "./layout.js"

export type RidePose = Position & { yaw: number; pitch: number; roll: number }

// The same yaw, pitch and bank transform places the track, train and riders.
// The track tangent points along local +Z and the station faces north.
export function rideOffset(p: RidePose, right: number, up: number, forward = 0): Position {
  const bankX = right * Math.cos(p.roll) - up * Math.sin(p.roll)
  const bankY = right * Math.sin(p.roll) + up * Math.cos(p.roll)
  const along = forward * Math.cos(p.pitch) + bankY * Math.sin(p.pitch)
  return {
    x: p.x + bankX * Math.cos(p.yaw) + along * Math.sin(p.yaw),
    y: p.y + bankY * Math.cos(p.pitch) - forward * Math.sin(p.pitch),
    z: p.z - bankX * Math.sin(p.yaw) + along * Math.cos(p.yaw),
  }
}

// Flat brake run and station, a chain lift above the palms, a high banked
// turnaround, the diving S and a second camelback over the south garden.
const knots = [
  [2335, 0.86, 1183],
  [2335, 0.86, 1193],
  [2335, 3.2, 1204],
  [2335, 13.5, 1223],
  [2336, 21.7, 1239],
  [2343, 23.6, 1252],
  [2358, 22, 1258],
  [2372, 15.9, 1252],
  [2379, 5.1, 1238],
  [2377, 2.3, 1223],
  [2366, 6.1, 1210],
  [2355, 13.2, 1193],
  [2355, 12.3, 1178],
  [2368, 5.4, 1162],
  [2379, 2.5, 1145],
  [2377, 7.1, 1125],
  [2369, 13.5, 1109],
  [2354, 14.5, 1101],
  [2339, 9.9, 1107],
  [2333, 3.1, 1122],
  [2338, 5.3, 1138],
  [2337, 3.7, 1150],
  [2335, 0.86, 1161],
  [2335, 0.86, 1172],
]
const samples = 24
const count = knots.length * samples
const wrap = (x: number, length: number) => ((x % length) + length) % length
const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x))
const angle = (x: number) => Math.atan2(Math.sin(x), Math.cos(x))

function sample(i: number): Position {
  const index = Math.floor(i / samples)
  const t = (i % samples) / samples
  const coordinate = (axis: number) => {
    const at = (k: number) => knots[wrap(index + k, knots.length)][axis]
    const a = at(-1),
      b = at(0),
      c = at(1),
      d = at(2)
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  }
  return { x: coordinate(0), y: parkDeck + coordinate(1), z: coordinate(2) }
}

// Tabulate arc length and elapsed time once. Even on tight bends each car
// follows its own wheels at a fixed coupling distance behind the leader.
const path = Array.from({ length: count + 1 }, (_, i) => {
  const a = sample(wrap(i - 1, count)),
    b = sample(i + 1)
  const dx = b.x - a.x,
    dz = b.z - a.z
  return {
    ...sample(i),
    yaw: Math.atan2(dx, dz),
    pitch: -Math.atan2(b.y - a.y, Math.hypot(dx, dz)),
    roll: 0,
    distance: 0,
    speed: 0,
    time: 0,
  }
})
for (let i = 1; i <= count; i++) {
  const a = path[i - 1],
    b = path[i]
  b.distance = a.distance + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
}
export const trackLength = path[count].distance
for (const [i, p] of path.entries()) {
  const afterLift = Math.sqrt(7 ** 2 + 2 * 9.81 * Math.max(0, parkDeck + 23.6 - p.y))
  // Round off the start and brake run. On the descent gravity converts
  // the remaining height to speed, with trim brakes on the lower turns.
  p.speed = Math.min(
    18,
    i < 5 * samples ? 7 : afterLift,
    Math.sqrt(6 * p.distance),
    Math.sqrt(7 * (trackLength - p.distance)),
  )
  const a = path[wrap(i - 6, count)]
  const b = path[wrap(i + 6, count)]
  const curvature = angle(b.yaw - a.yaw) / wrap(b.distance - a.distance, trackLength)
  p.roll = clamp(-Math.atan((curvature * p.speed ** 2) / 9.81), 0.66)
  if (i) {
    const prev = path[i - 1]
    p.time = prev.time + (2 * (p.distance - prev.distance)) / (p.speed + prev.speed)
  }
}

function interval(value: number, key: "time" | "distance") {
  let lo = 0,
    hi = count
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1
    if (path[mid][key] <= value) lo = mid
    else hi = mid
  }
  return [path[lo], path[hi]]
}

export function trackPose(metres: number): RidePose {
  const distance = wrap(metres, trackLength)
  const [a, b] = interval(distance, "distance")
  const f = (distance - a.distance) / (b.distance - a.distance)
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z: a.z + (b.z - a.z) * f,
    yaw: a.yaw + angle(b.yaw - a.yaw) * f,
    pitch: a.pitch + (b.pitch - a.pitch) * f,
    roll: a.roll + (b.roll - a.roll) * f,
  }
}

export const trainCount = 3
export const trainCars = 5
export const boardingTime = 4.6
export const coasterPeriod = path[count].time + boardingTime
export function trainPhase(time: number, train: number) {
  return wrap(time - (coasterPeriod * train) / trainCount, coasterPeriod)
}
export function coasterPosition(time: number, train: number) {
  const elapsed = trainPhase(time, train) - boardingTime
  if (elapsed <= 0) return 0
  const [a, b] = interval(elapsed, "time")
  const t = elapsed - a.time
  return a.distance + t * (a.speed + (0.5 * t * (b.speed - a.speed)) / (b.time - a.time))
}
export function coasterPose(time: number, train: number, car: number) {
  return trackPose(coasterPosition(time, train) - 2.31 * car)
}
