import { region } from "./plan.js"
import { levelY } from "./site.js"

export type Hall = "market" | "cyber" | "commons" | "accessories" | "apparel" | "home"

export type Stock =
  | "till"
  | "grocery"
  | "bread"
  | "produce"
  | "freezer"
  | "cooler"
  | "perfume"
  | "bags"
  | "shoes"
  | "clothes"
  | "folded"
  | "mannequin"
  | "sofa"
  | "dining"
  | "bed"
  | "kitchen"
  | "phones"
  | "laptops"
  | "gaming"
  | "sound"
  | "video"
  | "photo"
  | "desk"
  | "books"
  | "coffee"
  | "plant"
  | "reception"
  | "back"
  | "divider"

export type Display = {
  stock: Stock
  u: number
  v: number
  width: number
  depth: number
  height: number
  turn: number
}

export type Department = {
  hall: Hall
  floor: number
  side: number
  index: number
  u: number
  shop: number
  span: number
  displays: Display[]
}

// Leave room between chairs. Only the table top and each individual seat
// block the player at a dining table or shared desk.
export function seats(width: number, depth: number) {
  const n = Math.floor(width / 1.4)
  return Array.from({ length: n }, (_, i) => ({ x: ((i + 0.5) / n - 0.5) * width, z: depth * 0.37 }))
}

// The four departments in each anchor run left to right as seen on entering.
// Rotate the entire southern plan, including lettering and case fronts, by pi.
const north: Hall[] = ["market", "cyber", "commons"]
const south: Hall[] = ["accessories", "apparel", "home"]
const demo: Stock[] = ["photo", "sound", "phones", "laptops"]
const rear: Record<Hall, Stock> = {
  market: "cooler",
  cyber: "video",
  commons: "books",
  accessories: "bags",
  apparel: "clothes",
  home: "kitchen",
}
const stock: Record<Hall, Stock[]> = {
  market: ["bread", "produce", "freezer", "grocery"],
  cyber: ["sound", "phones", "laptops", "gaming"],
  commons: ["coffee", "books", "desk", "reception"],
  accessories: ["bags", "perfume", "shoes", "perfume"],
  apparel: ["shoes", "clothes", "folded", "clothes"],
  home: ["kitchen", "dining", "sofa", "bed"],
}
const height: Record<Stock, number> = {
  till: 1.26,
  grocery: 2.21,
  bread: 1.28,
  produce: 1.13,
  freezer: 1.12,
  cooler: 2.84,
  perfume: 1.34,
  bags: 1.77,
  shoes: 1.83,
  clothes: 1.89,
  folded: 1.24,
  mannequin: 2.14,
  sofa: 0.94,
  dining: 1.08,
  bed: 1.22,
  kitchen: 2.02,
  phones: 1.26,
  laptops: 1.33,
  gaming: 1.83,
  sound: 1.66,
  video: 2.96,
  photo: 1.29,
  desk: 1.31,
  books: 2.25,
  coffee: 1.32,
  plant: 0.96,
  reception: 1.38,
  back: 6.23,
  divider: 6.23,
}

const plan = region()
export const anchorsSolids = plan.solids
export const departments: Department[] = []
for (const side of [1, -1]) {
  for (const [level, hall] of (side === 1 ? north : south).entries()) {
    for (const [index, u] of [-99, -33, 33, 99].entries()) {
      const floor = level + 1
      const direction = Math.sign(u)
      const end = Math.abs(u) === 99
      const shop = end ? 82 : 26.5
      const span = end ? 34 : 29
      const displays: Display[] = []
      departments.push({ hall, floor, side, index, u, shop: direction * shop, span, displays })
      const range = stock[hall][index]
      function place(kind: Stock, x: number, v: number, width: number, depth: number, turn = 0) {
        const u = direction * x,
          h = height[kind]
        displays.push({ stock: kind, u, v, width, depth, height: h, turn })
        const angle = (turn * Math.PI) / 2
        const table = kind === "desk" || kind === "dining"
        plan.box(side * u, levelY(floor), side * v, width, h, table ? depth * 0.52 : depth, angle)
        if (!table) return
        for (const seat of seats(width, depth)) {
          for (const s of [-1, 1]) {
            const x = seat.x,
              z = s * seat.z
            const a = u + x * Math.cos(angle) - z * Math.sin(angle)
            const b = v + x * Math.sin(angle) + z * Math.cos(angle)
            plan.box(side * a, levelY(floor), side * b, 0.53, 1.06, 0.52, angle)
          }
        }
      }

      // Shallow outlets between the five doors at v=154. The shop glass
      // frames two walk-in bays with an unobstructed counter-to-door axis.
      if (hall === "cyber" || hall === "commons") {
        place("back", shop, 155.8, span, 0.36, 2)
        for (const i of [-1, 0, 1]) place("divider", shop + i * (span / 2 - 0.14), 162.56, 13.16, 0.28, 1)
        for (const i of [-1, 1]) {
          const x = shop + (i * span) / 4
          const showcase = hall === "cyber" ? (i < 0 ? "video" : range) : i < 0 ? "books" : "reception"
          place(showcase, x, 157.35, span / 2 - 2.1, 1.48, 2)
          for (const j of [-1, 1]) {
            const item = hall === "cyber" && i < 0 ? demo[index] : range
            place(item, x + j * span * 0.147, 164.86, 4.02, 1.87, 2)
          }
        }
      } else if (hall === "market") {
        for (let i = 0; i < 6; i++)
          place("till", shop + ((i - 2.5) * (span - 4)) / 5, 164.3, 6.15, 1.48, direction)
        for (const i of [-1, 1]) place("bread", shop + (i * span) / 4, 156.97, span / 2 - 2.8, 2.03, 2)
      } else {
        for (const i of [-1, 1]) {
          const x = shop + i * span * 0.25
          place(hall === "home" ? "kitchen" : "mannequin", x, 157.6, span / 2 - 3, 2.39, 2)
          for (const j of [-1, 1])
            place(i === j ? "reception" : range, x + (j * span) / 8, 165.91, 5, 2.26, 2)
        }
      }
      if (end)
        place(
          hall === "market" ? "cooler" : hall === "cyber" ? "video" : "plant",
          125.5,
          162.9,
          hall === "market" || hall === "cyber" ? 11.74 : 1.65,
          1.65,
          -direction,
        )

      // The promenade goes all the way through the building at v=176.
      // Keep the escalator approaches, car park and cross aisles open.
      const front = end ? [81.75, 114.7, 123.35] : [16, 26, 36, 46]
      for (const [i, x] of front.entries()) {
        let kind = range
        if (hall === "market" && i % 2) kind = "produce"
        if (hall === "apparel" && i % 2) kind = "mannequin"
        if (hall === "commons" && !i) kind = "plant"
        if (hall === "cyber" && !i) kind = "video"
        const size = kind === "plant" ? 1.89 : 2.57
        place(kind, x, 184.5, kind === "plant" ? size : x > 110 ? 6.72 : 7.64, size)
      }
      if (hall === "market" || hall === "apparel" || hall === "accessories") {
        const aisles = end ? [111.8, 117.4, 123, 128.6] : [13.5, 19, 24.5, 30, 35.5, 41, 46.5]
        for (const [i, x] of aisles.entries()) {
          const goods =
            hall === "market" ? "grocery" : hall === "apparel" ? (i % 3 ? "clothes" : "folded") : range
          if (hall === "market" || goods === "clothes") place(goods, x, 196.5, 12.64, 1.77, direction)
          else for (const z of [192.7, 200.3]) place(goods, x, z, 5.65, 1.77, direction)
        }
      } else {
        // Room settings, demonstration tables and the reading lounge use
        // two-sided islands, with space to circle each display separately.
        for (const [i, x] of (end ? [115.5, 125.5] : [16, 26, 36, 46]).entries()) {
          const first = hall === "commons" ? (i % 2 ? "sofa" : "desk") : range
          const second =
            hall === "cyber"
              ? i % 2
                ? "gaming"
                : "laptops"
              : hall === "home"
                ? i % 2
                  ? "bed"
                  : "dining"
                : i % 2
                  ? "books"
                  : "desk"
          place(first, x, 193.02, 7.16, 3, 2)
          place(second, x, 201.27, 7.16, 3)
        }
      }
      // Behind both escalators, leave room for the moving stair and a turn
      // at either end. The gap at x=98 goes on to the parking doors.
      const bays = end ? [71, 81.5, 115.5, 125.5] : [16, 26, 36, 46, 56]
      for (const [i, x] of bays.entries()) {
        const island =
          hall === "market"
            ? i % 2
              ? "freezer"
              : range
            : hall === "commons"
              ? i % 2
                ? "coffee"
                : "sofa"
              : hall === "home"
                ? "bed"
                : i % 3
                  ? range
                  : "reception"
        place(island, x, 210.34, 7.21, 2.65)
        place(rear[hall], x, 220.04, 8, 1.69)
      }
    }
  }
}
