import { kioskOffset } from "../../../../../shared/palawan/landing.js"
import { ports, ferries } from "../../../../../shared/palawan/ports.js"
import { resort } from "../../../../../shared/palawan/survey.js"
import { terraceY } from "../../../../../shared/palawan/resort.js"
import type { RegionalSite } from "../../sites.js"
import { circuit, type Resident } from "../people.js"
import { pierSites } from "./piers.js"
import { gardenSites } from "./garden.js"
import { hotelSites } from "./resort.js"
import { karstSites } from "./limestone.js"
import { caveSites } from "./caverns.js"
import { kayanganSteps } from "./kayangan.js"
import { beachGroves } from "./strand.js"

export const palawanSites: RegionalSite[] = [
  ...pierSites, ...gardenSites, ...hotelSites, ...karstSites, ...caveSites, kayanganSteps, ...beachGroves,
]

export function islandResidents() {
  const people: Resident[] = []
  function host(x: number, floor: number, z: number, yaw: number, look: number) {
    people.push({
      floor, look, speed: 0, phase: (0.375 * people.length) % 1, region: "bgc",
      path: { x, z, radius: 0 }, position: () => ({ x, z, yaw }),
    })
  }
  for (const [i, p] of ferries.entries()) host(p.x, p.y, p.z, p.yaw, 10 + i * 10)
  for (const [i, p] of ports.entries()) {
    for (const s of [-1, 1])
      host(p.x + s * kioskOffset, p.y, p.z - 9 * p.side, -s * Math.PI / 2, 4 + i * 3 + s)
    people.push(circuit({
      x: p.x, z: p.z - 9 * p.side, radius: 0.84, half: 2.51, speed: 0.96,
      reverse: i === 1, offset: 0.29, floor: p.y, look: 31 + i, region: "bgc",
    }))
  }
  const { x, y, z } = resort
  for (const s of [-1, 1]) host(x + s * 2.3, y, z - 1.8, 0, 12 + s)
  for (let i = 0; i < 5; i++) {
    const upper = i > 2
    people.push(circuit({
      x, z: z + (upper ? -8 : 14), half: upper ? 11 : 19, radius: 1.14,
      speed: 1.15 + 0.16 * i, look: 18 + i, region: "bgc", floor: y + (upper ? terraceY : 0),
      reverse: !!(i % 2), offset: 0.19 * i,
    }))
  }
  return people
}
