import { Frame } from "../../../rendering/frame.js"
import { Geometry } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { banana } from "./banana.js"
import { bamboo, fern, heliconia, orchid } from "./thickets.js"
import { groves, type Clump } from "./groves.js"
import type { ProvinceSite } from "./sites.js"

const models = { banana, bamboo, fern, heliconia, orchid }

export function groveGeometry(plants: Clump[], origin: { x: number; y: number; z: number }, d: Detail) {
  const g = new Geometry(),
    f = new Frame(g)
  for (const p of plants)
    models[p.kind](f, [p.x - origin.x, p.y - origin.y - 0.048, p.z - origin.z], p.seed, d)
  return g
}

function patch(plants: Clump[]): ProvinceSite {
  const midpoint = (axis: "x" | "y" | "z") => {
    const values = plants.map((t) => t[axis])
    return (Math.min(...values) + Math.max(...values)) * 0.5
  }
  const center = { x: midpoint("x"), y: midpoint("y"), z: midpoint("z") }
  const radius =
    Math.max(...plants.map((p) => Math.hypot(p.x - center.x, p.z - center.z, p.y - center.y))) + 11.4
  return {
    ...center,
    name: "Province grove / " + Math.round(center.x) + " / " + Math.round(center.z),
    radius,
    minDetail: 1,
    model: (d) => groveGeometry(plants, center, d),
  }
}
export const provinceFlora = groves().map(patch)
