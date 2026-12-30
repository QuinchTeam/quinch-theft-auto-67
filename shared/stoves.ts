import { balcony } from "./baguio/balconies.js"
import { properties } from "./baguio/grade.js"
import { hillsideHomes } from "./baguio/homes.js"
import { furnished } from "./baguio/shops.js"
import { condominium } from "./bgc/condo.js"
import { estates } from "./bgc/estates.js"
import { plans } from "./bgc/interiors.js"
import { manilaLots, type Lot } from "./metro/blocks.js"
import { furnish } from "./metro/interiors.js"
import { residence } from "./metro/residences.js"
import { worldPoint, type Rectangle } from "./plots.js"
import { farmPlan } from "./province/homes.js"
import { homesteads } from "./province/villages.js"
import { yardParts } from "./smokey/sites.js"
import type { Station } from "./stations.js"
import { waterfrontSites } from "./waterfront/sites.js"

const names = {
  hearth: "Wood stove",
  gas: "Gas stove",
  induction: "Induction stove",
  range: "Enamel range",
  kitchen: "Farmhouse stove",
  tin: "Tin stove",
  commercial: "Kitchen range",
}
export type Stove = keyof typeof names

// Fit a 94 × 66 cm stove against a side wall first. In narrow shophouses
// work inward from the shelves. Keep the central aisle open all the way
// through and reserve an empty square in front of the controls.
function kitchen(b: Lot) {
  const furniture = furnish(b)
  const clear = (x: number, z: number, w: number, d: number) =>
    !furniture.some((f) => Math.abs(x - f.x) < w + f.width / 2 && Math.abs(z - f.z) < d + f.depth / 2)
  for (const side of [-1, 1]) {
    for (let z = -b.depth / 2 + 0.97; z < b.depth / 2 - 0.94; z += 0.35) {
      for (let r = b.width / 2 - 0.75; r > 1.64; r -= 0.33) {
        const x = side * r
        const aisle = (x - side * 1.14) / 2
        if (clear(x, z, 0.39, 0.57) && clear(aisle, z, Math.abs(aisle) + 0.32, 0.32))
          return { x, z, angle: (-side * Math.PI) / 2 }
      }
    }
  }
}

export function homeStoves() {
  const stoves: Station[] = []
  function stove(
    id: string, style: Stove, room: Rectangle & { angle: number },
    x: number, z: number, y: number, rotate = 0, outside = false,
  ) {
    stoves.push({
      kind: "stove", id, name: names[style], variant: style, ...worldPoint(room, x, z),
      y, angle: room.angle + rotate, room: outside ? undefined : room,
    })
  }

  for (const lot of manilaLots) {
    // The condo's ground-floor hall is the shared kitchen. Its tower
    // above is a solid shell with exterior stairs and galleries.
    const b = lot.use === "condo" ? residence(lot).hall : lot
    if (!b.open || (b.shop !== "home" && b.use !== "condo" && b.use !== "shophouse")) continue
    const p = kitchen(b)
    if (!p) continue
    const style = b.use === "condo" ? "induction" : b.seed % 2 ? "gas" : "range"
    stove("metro-" + b.id, style, b, p.x, p.z, b.y, p.angle)
  }
  for (const [i, b] of homesteads.entries()) {
    if (b.kind !== "kubo" && b.kind !== "silong" && b.kind !== "bungalow") continue
    // Reuse the clay burner and lidded pot on the existing kitchen bench.
    const p = farmPlan(b)
    stove("farm-" + i, "kitchen", b, p.x - p.sign * (p.w / 2 - 1.67) - 0.793, p.rear - 1.59, b.y + p.floor)
  }
  for (const { p, half, side, rear, floor } of estates) {
    stove("villa-" + p.id, p.design === "Lanai" ? "gas" : "induction", p,
      side * (half - 0.49), rear - 1.08, p.y + floor.y + floor.h, -side * Math.PI / 2)
  }
  stove("grand", "induction", condominium, -16.7, -3.5, condominium.y + condominium.podium)
  for (const [i, hut] of yardParts.entries()) {
    if (hut.kind === "hut") stove("hut-" + i, "tin", hut, 2.66, 1.98, hut.site.y)
  }
  // Manila's raised board houses are sealed. Their cookers belong to
  // the covered porches, facing the service walk.
  for (const hut of waterfrontSites) {
    if (hut.kind === "hut") stove("porch-" + hut.variant, "gas", hut, 3.62, -4.67, hut.y, 0, true)
  }
  for (const [i, b] of hillsideHomes.entries()) {
    if (b.seed % 3) continue
    // Cook under the open terrace, clear of the staircase and window planters.
    stove("patio-" + i, "hearth", b, -balcony(b).side * b.width / 4, -b.depth / 2 - 1.32, b.y, 0, true)
  }
  for (const [i, b] of properties.entries()) {
    for (const item of furnished(b)) {
      if (item.type === "stove") stove("grill-" + i, "commercial", b, item.x, item.z - 0.72, b.y)
    }
  }
  for (const [b, items] of plans) {
    for (const item of items) {
      if (item.kind === "kitchen") stove(b.open + "-" + item.x, "commercial", b, item.x, item.z - 0.72, b.y)
    }
  }
  return stoves
}
