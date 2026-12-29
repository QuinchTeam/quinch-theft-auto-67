import { regionalDesigns } from "./sites.js"
import { woodland, species, conifer } from "./species.js"

type Stamp = (x: number, z: number, radius: number, strength: number, dx: number, dz: number) => void
type Footprint = { x: number; z: number; height: number; radius: number }

export type ShadowSide = -1 | 0 | 1

export function stampTreeShadows(stamp: Stamp, side: ShadowSide = 1) {
  const east = 0.76 * side
  function project({ x, z, height, radius }: Footprint, centre: number, depth: number, leafy = true) {
    const crown = height * centre
    // Sweep one continuous stem along the sun ray. Project the crown
    // as a single soft footprint, stretched by the depth of the live boughs.
    stamp(x, z, 1.51, 166, crown * east, -crown * 0.53)
    if (!leafy) return
    const span = Math.max(0, height * depth - radius * 0.86)
    const start = crown - span / 2
    stamp(x + start * east, z - start * 0.53, radius * 1.12, 204, span * east, -span * 0.53)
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
        const dx = Math.cos(site.angle) * site.radius,
          dz = Math.sin(site.angle) * site.radius
        stamp(site.x - dx, site.z - dz, 1.36, 167, 2 * dx, 2 * dz)
      } else {
        project(site, name === "palm" ? 0.83 : 0.69, 0.32, !site.bare)
      }
    }
  }
}
