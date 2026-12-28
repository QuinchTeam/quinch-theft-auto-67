import type { Survey } from "./fabric.js"
import { ends } from "./galleries.js"
import { basement, levelY, atMall } from "./site.js"

export type ParkingRow = { u: number; v: number; floor: number; slots: number; side: 1 | -1 }
export function bays() {
  const rows: ParkingRow[] = []
  for (const s of ends) {
    for (const v of [42, 65, 130, 153, 178, 213])
      for (const u of [-89, -30, 30, 89]) {
        rows.push({ u, v: s * v, floor: 0, slots: 13, side: v % 2 === 0 ? s : s === 1 ? -1 : 1 })
      }
    for (let floor = 0; floor <= 7; floor++) {
      for (const u of [-33, 33]) {
        rows.push({ u, v: s * 262, floor, slots: 15, side: s })
        rows.push({ u, v: s * 227, floor, slots: 15, side: s === 1 ? -1 : 1 })
      }
      if (floor >= 4)
        for (const v of [159, 187, 196, 217])
          for (const u of [-114, -31, 31, 114])
            rows.push({
              u,
              v: s * v,
              floor,
              slots: Math.abs(u) > 105 ? 7 : 11,
              side: v % 2 === 0 ? s : s === 1 ? -1 : 1,
            })
    }
  }
  return rows
}
export const parkingRows = bays()

export function parkedModel(row: ParkingRow, i: number) {
  const n = Math.abs(row.u * 883 + row.floor * 437 + row.v * 83 + i * 127)
  const post =
    row.floor === 7 &&
    Math.abs(row.u) === 31 &&
    [159, 217].includes(Math.abs(row.v)) &&
    i === (row.slots - 1) / 2
  const u = row.u + (i - (row.slots - 1) / 2) * 3.25
  const skyDoor = row.floor === 4 && Math.abs(row.v) === 159 && Math.abs(u) < 106 && Math.abs(u) > 90
  const occupied =
    !post &&
    !skyDoor &&
    (n * 17 + Math.floor(n / 61) * 7 + i * i * 17) % 41 < (row.floor === 0 ? 12 : row.floor === 7 ? 5 : 8)
  return { u, v: row.v, occupied, model: n % 7 }
}

export function parking(p: Survey) {
  // Below the footprint, a bright longitudinal pedestrian concourse runs
  // between the two banks of parked cars. Cars turn before the escalators.
  for (const s of ends) {
    for (const u of [-120, -60, 60, 120]) {
      for (const v of [42, 65, 130, 153, 178, 213]) {
        p.box("column", u, basement, v * s, 0.94, 6.4, 0.94)
      }
    }
    for (let floor = 1; floor <= 6; floor++) {
      for (const u of [-61, -7, 7, 61])
        for (const v of [227, 263]) p.box("column", u, levelY(floor), v * s, 0.86, 8, 0.86)
      if (floor >= 4)
        for (const u of [-96, -56, -7, 7, 56, 96])
          for (const v of [159, 187, 217]) p.box("column", u, levelY(floor), v * s, 0.86, 8, 0.86)
    }
    for (const u of [-96, -31, 31, 96]) {
      const bottom = levelY(7) + 4.34
      p.solids.push({ ...atMall(u, 188 * s), width: 55, depth: 65, sin: 0, cos: 1, bottom, y: bottom + 0.16 })
      for (const v of [159, 217]) p.box("column", u, levelY(7), v * s, 0.45, 4.34, 0.45, 0, true)
    }
  }
  for (const row of parkingRows) {
    for (let i = 0; i < row.slots; i++) {
      const car = parkedModel(row, i)
      if (car.occupied) p.solids.push(parkedBody(car.u, car.v, row.floor, car.model))
    }
  }
}
function parkedBody(u: number, v: number, floor: number, model: number) {
  const y = levelY(floor)
  return {
    ...atMall(u, v),
    width: 1.99,
    depth: 4.62,
    y: y + (model % 3 === 0 ? 1.73 : 1.43),
    bottom: y,
    cos: 1,
    sin: 0,
  }
}
