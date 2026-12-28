import type { Geometry } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { carabaos } from "../../../../../shared/province/herds.js"
import { homesteads } from "../../../../../shared/province/villages.js"
import { carabao, farmhouse } from "./houses.js"

export type ProvinceSite = {
  name: string
  x: number
  y: number
  z: number
  radius: number
  angle?: number
  model: (detail: Detail) => Geometry
  minDetail?: Detail
  stone?: boolean
}

export const farms: ProvinceSite[] = homesteads.map((lot) => ({
  ...lot,
  name: lot.title,
  radius: Math.hypot(lot.width, lot.depth) * 0.5,
  model: (detail) => farmhouse(lot, detail),
}))
for (const b of carabaos) {
  farms.push({
    ...b,
    name: "Carabao",
    radius: 2,
    minDetail: 1,
    model: (detail) => carabao(b.seed, detail),
  })
}
