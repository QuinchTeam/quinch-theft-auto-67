import { fieldCorners, type FarmObject } from "../../../../../shared/province/adornments.js"
import { Frame } from "../../../rendering/frame.js"
import { Geometry } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { fieldShelter } from "./field-shelter.js"
import { scarecrow, stacks } from "./harvest.js"
import type { ProvinceSite } from "./sites.js"

export function cornerGeometry(p: FarmObject, d: Detail) {
  const g = new Geometry()
  const frame = new Frame(g)
  if (p.kind === "shelter") fieldShelter(frame, p, d)
  else if (p.kind === "salakot") scarecrow(frame, p, d)
  else stacks(frame, p, d)
  return g
}
export const adornments: ProvinceSite[] = fieldCorners.map((p, i) => ({
  name: "Paddy / " + p.kind + " / " + i,
  x: p.x,
  y: p.y,
  z: p.z,
  angle: p.angle,
  radius: Math.hypot(p.width, p.depth) * 0.5 + 0.7,
  minDetail: p.kind === "shelter" ? 0 : 1,
  model: (d) => cornerGeometry(p, d),
}))
