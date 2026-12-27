import { avenues, cityY, highStreet } from "../../../../../shared/bgc/roads.js"
import { venues, type Venue } from "../../../../../shared/bgc/blocks.js"
import { worldPoint } from "../../../../../shared/plots.js"
import { circuit, type Resident } from "../people.js"

export function promenaders() {
  const people: Resident[] = []
  for (let block = 2; block < 9; block++) {
    const x = (avenues[block] + avenues[block + 1]) / 2
    const half = (avenues[block + 1] - avenues[block]) / 2 - 27
    const count = block >= 3 && block <= 5 ? 7 : 4
    const z = highStreet + (block === 7 ? -2.17 : block === 8 ? 2.17 : 0)
    for (let j = 0; j < count; j++) {
      const i = block * 7 + j
      const lane = j % (block > 6 ? 2 : 3)
      const r = block > 6 ? 1.02 + lane * 0.85 : 0.97 + lane * 1.23
      const travel = 2 * (2 * half + Math.PI * r)
      people.push(
        circuit({
          region: "bgc",
          floor: cityY,
          x,
          z,
          half,
          radius: r,
          reverse: lane !== 1,
          speed: [1.24, 1.42, 1.57][lane],
          look: i,
          offset: travel * ((j + 0.38) / count),
        }),
      )
    }
  }
  for (const [x, z] of [
    [1316, 1485],
    [764, 1595],
  ])
    for (let i = 0; i < 3; i++)
      people.push(
        circuit({
          region: "bgc",
          floor: cityY,
          x,
          z,
          half: 9,
          radius: 19.6 + i * 1.08,
          reverse: false,
          speed: 2.87,
          look: 11 + i,
          offset: i * 53,
        }),
      )
  const counters: Record<Venue, [number, number]> = {
    lift: [-12.57, 5.93],
    gallery: [-13, 6.7],
    light: [0, 30.86],
    brew: [-12.27, 8.47],
    books: [0, 16],
    sneakers: [0, 14.91],
    noodle: [1.67, 9.56],
    garden: [-8.3, 11.6],
    sound: [-0.42, 10.96],
  }
  for (const [i, b] of venues.entries()) {
    const p = worldPoint(b, ...counters[b.open!])
    people.push({
      region: "bgc",
      floor: cityY,
      path: { ...p, radius: 0 },
      look: 7 + i,
      phase: i * 0.116,
      speed: 0,
      venue: b.open,
      position: () => ({ ...p, yaw: Math.PI - b.angle }),
    })
  }
  return people
}
