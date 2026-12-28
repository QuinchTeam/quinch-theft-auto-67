import { region } from "./plan.js"
import { terminalBays, terminalY } from "./terminal.js"

// A few stands are vacant. Keep the vehicles and their destination boards
// tied to the terminal plan, including on the opposite side of the island.
const south = ["jeepney", "bus", null, "jeepney", null, "jeepney", "bus", null] as const
const north = ["bus", null, "jeepney", "jeepney", null, "jeepney", null, "bus"] as const
export const shuttles = terminalBays.flatMap((bay) => {
  const service = bay.centerV < 0 ? south : north
  const kind = service[bay.number - 1]
  if (!kind) return []
  const paint = service.slice(0, bay.number - 1).filter((s) => s === kind).length + (bay.centerV > 0 ? 3 : 0)
  return [{ ...bay, kind, paint }]
})
export type Shuttle = (typeof shuttles)[number]

// The nose points along local -V. Dimensions include the roof but exclude
// the wing mirrors, bumpers and other narrow trim.
export const busBody = { width: 2.56, length: 11.78, height: 3.27 }
export const busVent = { width: 1.876, length: 3.52, z: 2.491, height: 0.087 }
export const jeepBody = { width: 2.14, nose: -3.15, front: -1.63, rear: 3.02, height: 2.53, hood: 1.338 }
const fleet = region()
export const shuttleSolids = fleet.solids
for (const { u, v, kind, angle } of shuttles) {
  function body(width: number, from: number, to: number, height: number, offset = 0, base = 0) {
    const z = (from + to) / 2
    const c = Math.cos(angle),
      s = Math.sin(angle)
    fleet.box(
      u + c * offset - s * z,
      terminalY + base,
      v + s * offset + c * z,
      width,
      height,
      to - from,
      angle,
      base === 0,
    )
  }
  if (kind === "bus") {
    const { width, length, height } = busBody
    body(width, -length / 2, length / 2, height)
    body(
      busVent.width,
      busVent.z - busVent.length / 2,
      busVent.z + busVent.length / 2,
      busVent.height,
      0,
      height,
    )
  } else {
    const { width, nose, front, rear, height, hood } = jeepBody
    body(width, front, rear, height)
    body(1.23, nose, front, hood)
    const fender = (width - 1.23) / 2
    for (const s of [-1, 1]) body(fender, nose, front, 1.087, (s * (width - fender)) / 2)
  }
}
