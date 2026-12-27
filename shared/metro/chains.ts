import { worldPoint } from "../plots.js"
import { manilaLots, type Lot } from "./blocks.js"
import type { Item } from "./interiors.js"
import { manilaDistricts, manilaRoad } from "./roads.js"

export type Branch = {
  lot: Lot
  brand: "Jollibee" | "7-Eleven"
  name: string
  variant: number
}

// Favor large storefronts that open directly onto busy streets. A chain
// shares its sign across the city, but gets a different shop fit in each ward.
export const branches: Branch[] = []
const byLot = new Map<Lot, Branch>()
for (const shop of ["store", "eatery"] as const) {
  const brand = shop === "store" ? "7-Eleven" : "Jollibee"
  const sites = manilaLots.filter(
    (b) => b.open && !b.landmark && b.use !== "condo" && b.shop === shop && b.width >= 10 && b.depth >= 9,
  )
  const frontages = sites
    .map((lot) => {
      const { x, z } = worldPoint(lot, 0, -lot.depth / 2 - 1.2)
      const { gap, route } = manilaRoad(x, z)
      return { lot, score: (route?.width ?? 0) + 0.36 * lot.width - Math.abs(gap - 2) }
    })
    .sort((a, b) => b.score - a.score || a.lot.seed - b.lot.seed)
  let sequence = 0
  const seen = new Set<number>()
  for (const { lot, score } of frontages) {
    if (!Number.isFinite(score) || seen.has(lot.ward)) continue
    if (branches.some((o) => Math.hypot(o.lot.x - lot.x, o.lot.z - lot.z) < 94)) continue
    const name = brand + " · " + manilaDistricts[lot.ward].name
    const branch = { lot, brand, name, variant: sequence++ % 3 } satisfies Branch
    branches.push(branch)
    byLot.set(lot, branch)
    seen.add(lot.ward)
  }
}

export function branchAt(lot: Lot) {
  return byLot.get(lot)
}

// Keep a generous route from the front to the back door even in the
// smallest branch. The solid table footprint includes both benches.
export function chainInterior({ lot: b, brand }: Branch) {
  const w = b.width / 2,
    d = b.depth / 2
  const plan: Item[] = []
  function put(type: Item["type"], x: number, z: number, width: number, depth: number, height: number) {
    plan.push({ type, x, z, width, depth, height })
  }
  const store = brand === "7-Eleven"
  const left = -Math.min(5.2, w - 1.79)
  const service = Math.min(d * 1.17, 7.2)
  put("counter", left, store ? -d + 2.14 : 0, store ? 1.65 : 1.14, store ? 1.03 : service, 1.05)
  if (store) {
    for (const side of [-1, 1]) {
      const count = Math.min(4, Math.max(1, Math.floor((w - 1.21) / 2.68)))
      for (let i = 0; i < count; i++) {
        const x = (2.37 + (w - 3.72) * (count === 1 ? 0.51 : i / (count - 1))) * side
        const front = -d + (side < 0 ? 3.94 : 1.94)
        const rear = d - 2.84
        put("shelf", x, (rear + front) / 2, 0.83, Math.min(6.22, rear - front), 1.58)
      }
    }
  } else {
    const rows = Math.min(5, Math.max(2, Math.floor((b.depth - 2.35) / 3.17)))
    const columns = Math.min(3, Math.max(1, Math.floor((w - 1.83) / 2.91)))
    for (let i = 0; i < columns; i++) {
      for (let j = 0; j < rows; j++) {
        const z = (j / (rows - 1) - 0.5) * (b.depth - 5.24)
        put("table", 2.04 + ((i + 0.5) * (w - 2.45)) / columns, z, 1.31, 2.12, 1.02)
      }
    }
    if (w > 7.2) {
      put("cabinet", -2.35, -d + 2.34, 0.73, 0.72, 1.87)
      put("cabinet", -2.35, -d + 3.64, 0.73, 0.72, 1.87)
    }
  }
  // Chillers at the back stay clear of rear doors and the queue for food.
  if (store)
    for (const side of [-1, 1])
      put("chiller", side * (w + 1.1) * 0.5, d - 0.94, Math.min(5.51, w - 2.22), 0.86, 2.26)
  else if (w > 7.51) put("chiller", -w + 1.03, 0, 0.89, Math.min(5.52, service), 2.26)
  return plan
}
