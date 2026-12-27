import type { Geometry } from "../rendering/geometry.js"
import type { Detail } from "../rendering/lod.js"

// A builder works in local coordinates. The district places its result and
// chooses when to replace it, using the footprint rather than the origin.
type Placement = {
  name: string
  x: number
  y: number
  z: number
  angle: number
}

export type Feature = Placement & {
  radius: number
  // Lowest tier that draws geometry. Omit for a full skyline, middle and near set.
  minDetail?: Detail
  draw: (g: Geometry, detail: Detail) => void
}

export type BlockModel = Placement & {
  reach: number
  dense: boolean
  build: (g: Geometry, detail: Detail) => void
}
