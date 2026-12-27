import type { PaintedGeometry } from "../../rendering/geometry.js"
import type { TreeDetail } from "../vegetation/trees/detail.js"

// Each variation has one recorded pose. The painter and the mesh builder
// both use these finish numbers, including the inside of a blossom.
export const finish = {
  boulder: 0,
  pebble: 1,
  slab: 2,
  shell: 3,
  star: 4,
  driftwood: 5,
  kelp: 6,
  pad: 7,
  flower: 8,
  pollen: 9,
} as const
export type Scenery = {
  kind: Exclude<keyof typeof finish, "pollen">
  x: number
  y: number
  z: number
  radius: number
  angle: number
  seed: number
}
export type DrawScenery = (g: PaintedGeometry, site: Scenery, detail: TreeDetail) => void
