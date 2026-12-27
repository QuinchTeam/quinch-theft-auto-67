import { lodRanges } from "../../../rendering/lod.js"

export type Detail = "near" | "light" | "middle"
export type TreeDetail = Detail | "far"

// Keep the same transition distances and hysteresis for woodland and regional
// trees. An individual mesh can animate and move out of the camera's way.
export function treeDetail(software: boolean) {
  const { near, middle, retain } = lodRanges("trees", software)
  return {
    closeMesh: software ? "light" : "near",
    near: (distance: number, wasNear = false) => distance < near + (wasNear ? retain.near : 0),
    individual: (distance: number, wasIndividual: boolean) =>
      distance <= middle + (wasIndividual ? retain.middle : 0),
  } as const
}
