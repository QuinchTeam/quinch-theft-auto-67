import { randomSequence } from "../../../../../shared/random.js"
import { regionalDesigns } from "./sites.js"
import { woodland, species, conifer } from "./species.js"

type Stamp = (x: number, z: number, radius: number, strength: number) => void
type Footprint = { x: number; z: number; height: number; radius: number }

export function stampTreeShadows(stamp: Stamp) {
  const random = randomSequence(643)
  function project({ x, z, height, radius }: Footprint, centre: number, depth: number, leafy = true) {
    stamp(x, z, 1.84, 203)
    const crown = height * centre
    for (let j = 1; j <= 6; j++) {
      const h = (crown * j) / 6
      stamp(x + h * 0.76, z - h * 0.53, 1.14, 139)
    }
    if (!leafy) return
    for (let j = 0; j < 22; j++) {
      const a = j * 2.4,
        r = radius * Math.sqrt(random()) * 0.76
      const h = crown + (random() - 0.5) * height * depth
      stamp(
        x + h * 0.76 + Math.sin(a) * r,
        z - h * 0.53 + Math.cos(a) * r,
        radius * (0.31 + random() * 0.24),
        130 + random() * 98,
      )
    }
  }
  for (const site of woodland) {
    const kind = species[site.type]
    const centre = kind.name === "pine" ? 0.72 : conifer(kind) ? 0.51 : kind.name === "palm" ? 0.9 : 0.69
    project(site, centre, conifer(kind) ? 0.7 : 0.32)
  }
  for (const { group, name, sites } of regionalDesigns) {
    if (group === "Indoor") continue
    for (const site of sites) {
      if (name === "fallen") {
        for (let i = -3; i <= 3; i++) {
          const run = (site.radius * i) / 3
          stamp(site.x + Math.cos(site.angle) * run, site.z + Math.sin(site.angle) * run, 1.36, 167)
        }
      } else {
        project(site, name === "palm" ? 0.83 : 0.69, 0.32, !site.bare)
      }
    }
  }
}
