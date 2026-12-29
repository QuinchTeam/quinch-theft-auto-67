import type { RegionalSite } from "../../sites.js"
import { carabaos } from "../../../../../shared/province/herds.js"
import { homesteads } from "../../../../../shared/province/villages.js"
import { carabao, farmhouse } from "./houses.js"

export type ProvinceSite = RegionalSite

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
