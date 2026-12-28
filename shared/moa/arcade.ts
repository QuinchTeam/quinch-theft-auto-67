import { ends } from "./galleries.js"
import { region } from "./plan.js"
import { levelY } from "./site.js"

export const vendors = {
  coffee: "Kape Barako",
  bakery: "Pandesal at Keso",
  fruit: "Davao Fresh",
  halo: "Halo-Halo Club",
  rice: "Bibingka Bites",
  juice: "Buko sa Baybay",
  flowers: "Sampaguita",
  pots: "Vigan Clay",
  woven: "Banig Studio",
  cloth: "Habi Lokal",
  paper: "Liham",
  books: "Aklat at Iba Pa",
  audio: "Sound Lab",
  camera: "Foto Kubo",
  toys: "Laruang Kahoy",
  tech: "Pocket Tech",
  desk: "Concierge",
}
export type Vendor = keyof typeof vendors
type Stop = { u: number; v: number; floor: number; name: string }
type Kiosk = { u: number; v: number; sign: number; stock: Vendor }
type Garden = { u: number; v: number; tables: boolean; variant: number }
export type MarketCart = { u: number; v: number; sign: number; flavor: "Sorbetes" | "Taho" | "Samalamig" }
export type ArcadeBay = {
  u: number
  v: number
  floor: number
  kiosks: Kiosk[]
  gardens: Garden[]
  cart?: MarketCart
}

const market = region()
export const arcadeSolids = market.solids
export const arcadeStalls: Stop[] = []
export const arcadeBays: ArcadeBay[] = []

// Each pair faces across the lane. The ground floor has fresh food by the
// kerb, the upper levels specialise in crafts, electronics and books.
const north: Vendor[][] = [
  ["coffee", "bakery", "fruit", "juice", "flowers", "rice", "halo", "pots"],
  ["camera", "paper", "tech", "coffee", "audio", "toys", "books", "woven"],
  ["books", "pots", "cloth", "flowers", "paper", "bakery", "woven", "halo"],
]
const south: Vendor[][] = [
  ["rice", "fruit", "halo", "woven", "bakery", "flowers", "coffee", "juice"],
  ["cloth", "audio", "pots", "camera", "woven", "tech", "paper", "fruit"],
  ["toys", "books", "flowers", "cloth", "camera", "coffee", "juice", "rice"],
]

// Local -Z faces the customer. Two separate runs leave a staff aisle
// accessible from either end. Only the actual canopy blocks the camera.
function counter(bay: ArcadeBay, u: number, v: number, sign: number, stock: Vendor) {
  bay.kiosks.push({ u, v, sign, stock })
  const { floor } = bay
  const lane = v > 0 ? "North" : "South"
  const end = stock === "desk" ? (u < 0 ? " West" : " East") : ""
  const name = vendors[stock] + " · " + lane + end + " (" + (floor === 1 ? "GF" : "L" + floor) + ")"
  arcadeStalls.push({ name, u, v: v - sign * 3.12, floor })
  function body(x: number, y: number, z: number, w: number, h: number, d: number) {
    market.box(u + sign * x, levelY(floor) + y, v + sign * z, w, h, d)
  }
  if (stock === "desk") {
    body(0, 0, -1.26, 6.4, 1.09, 1.42)
    body(0, 0, 1.54, 4.2, 3.46, 0.42)
    for (const s of ends) body(s * 1.85, 1.09, -1.22, 0.84, 0.54, 0.44)
    return
  }
  body(0, 0, -1.43, 7.8, 1.03, 1.14)
  body(1.29, 1.03, -1.43, 3.96, 0.64, 0.98)
  body(-2.63, 1.03, -1.46, 0.81, 0.48, 0.49)
  body(0, 0, 1.59, 7.8, 3.26, 0.96)
  for (const side of ends) body(side * 3.76, 1.03, -1.39, 0.19, 2.23, 0.19)
  body(0, 3.26, 0, 8.7, 0.94, 4.64)
}

function seating(bay: ArcadeBay, u: number, v: number, variant: number) {
  const floor = levelY(bay.floor),
    tables = variant % 3 === 0
  bay.gardens.push({ u, v, tables, variant })
  for (const s of ends) {
    market.box(u + s * 3.76, floor, v, 1.48, 3.07, 1.48)
    if (tables) {
      const x = u + s * 1.43
      market.box(x, floor, v, 1.25, 0.77, 1.25)
      for (const end of ends) market.box(x, floor, v + end * 1.13, 0.62, 0.93, 0.59)
    } else {
      market.box(u, floor, v + s * 0.81, 5.58, 0.91, 0.74)
    }
  }
  if (!tables) market.box(u, floor, v, 5.58, 1.19, 0.88)
}

// Nothing encroaches on the 16 m bridge axis, the five 12 m doors into
// each anchor, or the north/south roads crossing the ends at ground level.
for (const side of ends) {
  for (const [i, shops] of (side > 0 ? north : south).entries()) {
    const floor = i + 1
    function group(u: number) {
      const bay: ArcadeBay = { u, v: side * 138, floor, kiosks: [], gardens: [] }
      arcadeBays.push(bay)
      return bay
    }
    for (const [j, u] of [-82, -26.5, 26.5, 82].entries()) {
      const bay = group(u)
      for (const row of ends) {
        const v = side * (138 + row * 10.65)
        const offset = side * row * ((j + i) % 2 ? -1 : 1) * (Math.abs(u) > 40 ? 9.35 : 7.64)
        const index = j * 2 + (row + 1) / 2
        counter(bay, u + offset, v, side * row, shops[index])
        seating(bay, u - offset, v, index + i + (side > 0 ? 0 : 1))
      }
      // The two longer bays have space for a wheeled display beyond the
      // main counter. Keep the open ends of the service runs accessible.
      if (Math.abs(u) > 40) {
        const sign = Math.sign(u) * side
        const x = u + Math.sign(u) * 17.65,
          v = bay.v + sign * 10.65
        const y = levelY(floor)
        const flavors = ["Sorbetes", "Taho", "Samalamig"] as const
        bay.cart = { u: x, v, sign, flavor: flavors[(i + (sign < 0 ? 1 : 0)) % 3] }
        market.box(x, y, v, 3.34, 1.29, 1.47)
        market.box(x, y + 1.29, v, 0.095, 1.27, 0.095)
        market.box(x, y + 2.56, v, 4.22, 0.76, 4.22)
      }
    }
    for (const end of ends) {
      const u = end * 124.5,
        bay = group(u)
      counter(bay, u, side * (138 + end * 10.65), side * end, "desk")
      seating(bay, u, side * (138 - end * 10.65), i + 1)
    }
  }
}
