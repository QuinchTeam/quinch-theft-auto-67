import {
  boardingTime,
  coasterPeriod,
  coasterPose,
  rideOffset,
  trainCars,
  trainCount,
  trainPhase,
} from "./coaster.js"
import { moaEye, parkDeck, rideStations, type RideKey } from "./layout.js"
import { carouselGroup, flyerGroup, flyerPose, horsePose, shipGroup, shipPose } from "./midway.js"
export {
  bayCarousel,
  bayCoaster,
  bayShip,
  baySwing,
  moaEye,
  parkDeck,
  rideStations,
  type RideKey,
} from "./layout.js"

export const cabinCount = 36
export const eyeRadius = 27.5
export const eyeHub = parkDeck + 30.85
export const eyePeriod = 90
const cabinInterval = eyePeriod / cabinCount
export const wheelAngle = (time: number) => ((time % eyePeriod) / eyePeriod) * 2 * Math.PI

export function cabinPose(time: number, cabin: number) {
  const a = wheelAngle(time) - (cabin * 2 * Math.PI) / cabinCount
  return {
    x: moaEye.x,
    y: eyeHub - eyeRadius * Math.cos(a) - 2.54,
    z: moaEye.z + eyeRadius * Math.sin(a),
    yaw: Math.PI / 2,
    pitch: 0,
    roll: 0,
  }
}
export function ridePose(key: RideKey, seat: number, time: number) {
  if (key === "carousel") return horsePose(time, seat)
  if (key === "ship") return shipPose(time, seat)
  if (key === "flyers") return flyerPose(time, seat)
  const unit = Math.floor(seat / 2)
  const side = seat % 2 ? 1 : -1
  if (key === "eye") {
    const cabin = cabinPose(time, unit)
    return { ...cabin, ...rideOffset(cabin, side * 0.51, 0, -0.23) }
  }
  const car = coasterPose(time, Math.floor(unit / trainCars), unit % trainCars)
  return { ...car, ...rideOffset(car, side * 0.423, 0.17, -0.125) }
}

export function rideGate(x: number, z: number, feet: number) {
  if (Math.abs(feet - parkDeck) > 0.64) return
  return rideStations.find((gate) => Math.hypot(gate.x - x, gate.z - z) < 3.35)
}

// The wheel loads continuously through a five-metre platform. A train has
// to complete its brake run and dwell before anyone may take a seat.
export function boardingGroup(key: RideKey, time: number) {
  if (key === "carousel") return carouselGroup(time)
  if (key === "ship") return shipGroup(time)
  if (key === "flyers") return flyerGroup(time)
  if (key === "eye") {
    const i = Math.round(time / cabinInterval)
    return { first: 2 * (i % cabinCount), count: 2, until: i * cabinInterval + eyePeriod - 0.65 }
  }
  for (let train = 0; train < trainCount; train++) {
    const t = trainPhase(time, train)
    if (t < boardingTime - 0.25) {
      return { first: train * trainCars * 2, count: trainCars * 2, until: time - t + coasterPeriod }
    }
  }
}
export function waitForTrain(time: number) {
  const interval = coasterPeriod / trainCount
  return Math.ceil(interval - (time % interval))
}
