import { lake } from "./lake.js"
import { basinAt } from "../basins.js"
import { provinceLevel } from "../province/water.js"
import { paddyLevel } from "../terrain.js"

export { lake, lakeBed, lakeEdge, lakeShore, parkLevel } from "./lake.js"
export const FLOAT_DEPTH = 1.12

// The margin is on level dry land, so no part of the lake can flood a lower hillside.
export function waterLevel(x: number, z: number, height?: number) {
  if (Math.abs(x - lake.x) <= lake.rx + 12 && Math.abs(z - lake.z) <= lake.rz + 12) return lake.level
  if (x < 20 && z < 655) {
    const rice = paddyLevel(x, z)
    if (rice !== undefined) return rice
    if (x < -357 && z < 480) return provinceLevel(x, z)
  }
  // The coast, both fords, the river and the large lily pond share sea level.
  return basinAt(x, z, height)?.level ?? 0
}

export function afloat(x: number, z: number, feet: number, dive = 0) {
  return Math.max(feet, waterLevel(x, z, feet) - FLOAT_DEPTH - dive)
}

// At this depth a swimmer can duck under a beam instead of jumping.
export function swimming(x: number, z: number, feet: number) {
  return feet <= waterLevel(x, z) - 0.8
}
