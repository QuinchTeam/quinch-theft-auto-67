import type { Survey } from "./fabric.js"
import { ends } from "./galleries.js"
import { levelY, plaza, atMall } from "./site.js"

export type Trade =
  "style" | "sports" | "tea" | "dining" | "books" | "design" | "games" | "tech" | "jewel" | "toy" | "kitchen"
export type Shop = {
  u: number
  v: number
  w: number
  d: number
  angle: number
  floor: number
  id: number
  name: string
  trade: Trade
  door: number
}
export const rink = { u: 85, v: 0, w: 30, d: 60, gate: 17.5, opening: 5.8 }

type Row = [Trade, string][]
// Public-facing anchor tenants are grouped by their shopping wing and floor.
// Smaller bays make room for local shops and food stalls along the galleries.
const brands: Row[] = [
  [
    ["tea", "Kape Luntian"],
    ["tech", "Bay Services"],
    ["kitchen", "Pandesal"],
    ["books", "Papeleria"],
  ],
  [
    ["style", "BENCH/"],
    ["style", "MANGO"],
    ["jewel", "SWATCH"],
    ["books", "National Book Store"],
    ["sports", "The Travel Club"],
    ["style", "H&M"],
    ["toy", "Toy Kingdom"],
    ["tea", "BreadTalk"],
    ["dining", "Jollibee"],
    ["kitchen", "Mang Inasal"],
    ["tea", "Little Flour"],
    ["style", "Bershka"],
    ["dining", "Ramen Nagi"],
    ["jewel", "Perlas"],
    ["tea", "Krispy Kreme"],
    ["design", "Bahay"],
    ["kitchen", "Pizza Hut"],
    ["style", "Cotton On"],
    ["dining", "Lugang Café"],
    ["sports", "Lakbay"],
    ["tech", "Lente"],
    ["tea", "Greyhound Café"],
    ["design", "Manila Loom"],
    ["kitchen", "KFC"],
    ["style", "Benlai"],
    ["books", "Bookmark"],
    ["dining", "Shakey’s"],
    ["games", "Play Bay"],
  ],
  [
    ["style", "UNIQLO"],
    ["style", "ZARA"],
    ["tea", "Coffee Bean"],
    ["sports", "LACOSTE"],
    ["dining", "YAYOI"],
    ["jewel", "TIMEX"],
    ["style", "Calvin Klein"],
    ["style", "ARMANI"],
    ["design", "Beyond The Vines"],
    ["sports", "Hush Puppies"],
    ["dining", "Santouka"],
    ["style", "8 Seconds"],
    ["tech", "Objekt"],
    ["jewel", "Oro"],
    ["sports", "La Sole Manila"],
    ["design", "Studio Norte"],
    ["tea", "June & July"],
    ["style", "Calliope"],
    ["books", "Libro"],
    ["tea", "Tsokolate"],
    ["design", "Tahanan"],
    ["games", "Level Two"],
    ["jewel", "Coral"],
    ["sports", "Court Side"],
    ["tech", "Hifi Corner"],
    ["style", "Clube Melissa"],
    ["dining", "Cocina"],
    ["toy", "Aviator"],
  ],
  [
    ["design", "MUJI"],
    ["books", "Fully Booked"],
    ["tea", "Café Mary Grace"],
    ["games", "TIMEZONE"],
    ["style", "BAYO"],
    ["style", "BOCU"],
    ["tea", "MUJI Coffee"],
    ["sports", "CLN"],
    ["design", "The Tannery"],
    ["style", "Collezione"],
    ["tech", "Analog"],
    ["jewel", "Mirasol"],
    ["books", "Stationery"],
    ["design", "Papier"],
    ["toy", "Makers"],
    ["style", "Apple & Eve"],
    ["tea", "Taho Manila"],
    ["kitchen", "Sushi Nori"],
    ["kitchen", "Bibingka Manila"],
    ["kitchen", "Sisig"],
    ["kitchen", "Bicol Express"],
    ["kitchen", "Inihaw"],
    ["tea", "Halo-halo"],
    ["kitchen", "Sinigang"],
    ["tea", "Fruit Bar"],
    ["kitchen", "La Paz Batchoy"],
    ["dining", "Panciteria"],
    ["style", "Sikat"],
  ],
]
const waterfront: Row[] = [
  [],
  [
    ["sports", "adidas"],
    ["sports", "NIKE"],
    ["tea", "Bo’s Coffee"],
    ["dining", "Gerry’s Grill"],
    ["sports", "PUMA"],
    ["kitchen", "Cabalen"],
    ["tea", "Starbucks"],
    ["dining", "Ramen Kuroda"],
    ["kitchen", "Botejyu"],
    ["sports", "ASICS"],
    ["tea", "Dunkin’"],
    ["dining", "Watami"],
    ["kitchen", "Burger King"],
    ["tea", "Kumori"],
    ["sports", "Sports Central"],
    ["dining", "Rossopomodoro"],
  ],
  [
    ["sports", "NBA Store"],
    ["style", "Allbirds"],
    ["tea", "Hoshino Coffee"],
    ["dining", "The Alley"],
    ["design", "Alon"],
    ["style", "RVCA"],
    ["tea", "Candid Coffee"],
    ["dining", "Café Adriatico"],
    ["sports", "DC"],
    ["games", "Virtual Bay"],
    ["dining", "Mediterranean"],
    ["style", "Surplus Shop"],
    ["books", "Komiks"],
    ["tea", "Mochi Cream"],
    ["tech", "Cam Lab"],
    ["tea", "Kenangan"],
  ],
  [
    ["jewel", "Silverworks"],
    ["sports", "5.11 Tactical"],
    ["tea", "But First, Coffee"],
    ["dining", "Burger Beast"],
    ["jewel", "Tala by Kyla"],
    ["tea", "Katherine’s Café"],
    ["dining", "Eat Pizza"],
    ["books", "St Paul’s"],
    ["games", "Rhythm Nation"],
    ["kitchen", "Taqueria"],
    ["tech", "Game Gear"],
    ["style", "Lala & Co"],
    ["toy", "Toys at Sea"],
    ["tea", "Café Kulture"],
    ["design", "Print Studio"],
    ["jewel", "Everlove"],
  ],
]

function surveyShops() {
  const shops: Shop[] = []
  for (let floor = 0; floor <= 3; floor++) {
    let index = 0,
      catalogue = brands[floor]
    function shop(u: number, v: number, w: number, d: number, face: number) {
      const [trade, name] = catalogue[index++ % catalogue.length]
      shops.push({
        u,
        v,
        w,
        d,
        angle: (face * Math.PI) / 2,
        floor,
        id: shops.length,
        name,
        trade,
        door: Math.min(w * 0.65, 9),
      })
    }
    if (floor === 0) {
      for (const s of ends) for (const side of ends) shop(35 * side, 17 * s, 23, 12, s < 0 ? 2 : 0)
      continue
    }
    // Two long internal shop islands and lower arcades on either side of
    // the central cross-axis. All entrances face a public concourse.
    if (floor < 3)
      for (const s of ends)
        for (const v of [17, 32, 47]) {
          shop(-21.6, s * v, 14.84, 24.8, -1)
          shop(3.6, s * v, 14.84, 24.8, 1)
        }
    for (const s of ends) {
      for (const v of [24, 43]) shop(-117, s * v, 18.6, 24, 1)
      if (floor < 3) for (const v of [17, 32]) shop(82, s * v, 14.6, 30, -1)
      if (floor < 3) for (const v of [18, 35, 52]) shop(119, s * v, 16.45, 18, -1)
      for (const u of [-94, -25, 25, 94]) {
        shop(u, 100 * s, 22, 32, s > 0 ? 0 : 2)
      }
    }
    if (floor === 3) {
      for (const s of ends)
        for (const v of [16, 30, 44]) {
          shop(-26, s * v, 13.75, 13, 1)
          shop(13, s * v, 13.75, 13, -1)
        }
    }
    catalogue = waterfront[floor]
    index = 0
    for (const s of ends) {
      for (const v of [24, 48, 91, 115]) {
        shop(178, v * s, 22.6, 36, 1)
        if (v > 60) shop(256, v * s, 22.6, 33, -1)
      }
      for (const u of [251, 270]) shop(u, 43 * s, u === 270 ? 10 : 20, 24, s < 0 ? 0 : 2)
    }
  }
  return shops
}
export const shops = surveyShops()
export const shopCeiling = (floor: number) => (floor === 0 ? 5.37 : 6.32)
export const dining = (trade: Trade) => trade === "tea" || trade === "kitchen" || trade === "dining"
export function showcases({ w, d, trade, id }: Shop) {
  if (w < 13 || d < 16 || dining(trade)) return []
  const span = trade === "style" ? 2.4 : 1.45
  return ends.flatMap((s) =>
    (d > 22 ? ends : [s]).map((t) => ({
      x: s * Math.max(2.83, w * 0.5 - 4.16),
      z: t * d * 0.184,
      s,
      width: span,
      depth: trade === "style" ? 0.93 : 3.5,
      seed: id + s + 2 * t,
    })),
  )
}

function room(p: Survey, k: Shop) {
  const { u, v, w, d, angle: a, door } = k,
    c = Math.cos(a),
    s = Math.sin(a),
    y = levelY(k.floor)
  const h = k.floor === 0 ? 5.95 : 7.65
  const local = (x: number, z: number) => ({ u: u + x * c - z * s, v: v + x * s + z * c })
  function furnishing(x: number, z: number, width: number, depth: number, height: number, bottom = 0) {
    const pt = local(x, z)
    p.solids.push({
      ...atMall(pt.u, pt.v),
      width,
      depth,
      cos: c,
      sin: s,
      bottom: y + bottom,
      y: y + bottom + height,
    })
  }
  furnishing(0, 0, w - 0.24, d - 0.2, 0.18, shopCeiling(k.floor))
  if (dining(k.trade)) {
    furnishing(0, d * 0.5 - 2.25, w * 0.69, 1.37, 1.25)
    furnishing(0, d * 0.5 - 0.7, w - 0.5, 1.18, 1.43)
  } else furnishing(0, d * 0.5 - 2.05, Math.min(6, w * 0.54) + 0.14, 1.35, 1.15)
  for (const row of showcases(k)) {
    furnishing(row.x, row.z, row.width, row.depth, k.trade === "style" ? 1.92 : 1.21)
  }
  const back = local(0, d / 2)
  p.box("wall", back.u, y, back.v, w, h, 0.18, a)
  for (const side of ends) {
    const end = local((side * w) / 2, 0),
      frontage = local((side * (w + door)) / 4, -d / 2)
    p.box("wall", end.u, y, end.v, 0.15, h, d, a)
    p.box("window", frontage.u, y, frontage.v, (w - door) / 2, 4.48, 0.12, a)
    // Protect the camera at the proud mullions, door pulls and jambs.
    furnishing(side * (w / 2 - 0.17), -d / 2, 0.4, 0.72, h)
    furnishing((side * door) / 2, -d / 2 - 0.09, 0.18, 0.76, 4.48)
    if (k.id % 3 === 0) furnishing(side * (door * 0.5 + 0.94), -d / 2 - 0.84, 0.73, 0.73, 0.92)
    const sign = local(0, -d / 2)
    if (side === 1) {
      p.box("wall", sign.u, y + 4.48, sign.v, w, h - 4.48, 0.45, a)
      furnishing(0, -d / 2 - 0.33, w, 0.46, h - 4.36, 4.36)
      if (k.id % 3 === 0 || dining(k.trade)) furnishing(0, -d / 2 - 0.67, w - 0.29, 1.56, 0.23, 4.16)
    }
    // Keep the real doorway and a wide interior path down the middle.
    furnishing(
      side * (w * 0.5 - 1.04),
      0,
      1.48,
      d * 0.62,
      dining(k.trade) ? 1.28 : k.trade === "style" ? 1.76 : 2.78,
    )
    if (dining(k.trade)) {
      const n = Math.max(2, Math.floor(d / 5))
      for (let i = 0; i < n; i++)
        furnishing(side * (w * 0.5 - 2.59), d * 0.56 * ((i + 0.5) / n - 0.5), 2.34, 1.58, 1.01)
    } else if (k.trade === "style") furnishing((w + door) * 0.25 * side, -d / 2 + 1.44, 1.14, 1.15, 1.98)
  }
}

export function retail(p: Survey) {
  for (const shop of shops) room(p, shop)
  for (const s of ends) {
    for (const a of [-1, 1]) {
      // A clear path straight through each atrium and bridge.
      for (const v of [58, 80, 120]) p.box("column", a * 42, plaza, s * v, 1.06, 24, 1.06)
      for (const v of [58, 80, 120]) p.box("column", a * 106, plaza, s * v, 1.06, 24, 1.06)
      for (const v of [59, 80, 126]) p.box("column", 218 + a * 17, plaza, s * v, 1.1, 24, 1.1)
    }
    p.box("column", -59, plaza, s * 32, 5, 23.9, 5)
    // A round light column surrounds the structural core.
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 8
      p.solids.push({
        ...atMall(-59 + Math.sin(a) * 3.67, s * 32 - Math.cos(a) * 3.67),
        width: 1.58,
        depth: 0.48,
        cos: Math.cos(a),
        sin: Math.sin(a),
        bottom: plaza,
        y: plaza + 23.9,
      })
    }
    // The main rink is regulation size with four walk-through gates.
    p.partition(
      "rink",
      "v",
      85 + 15.2 * s,
      -30,
      30,
      levelY(3),
      1.08,
      ends.map((side) => [side * rink.gate, rink.opening]),
      0.4,
    )
    p.box("rink", 85, levelY(3), 30.16 * s, 30.8, 1.08, 0.32)
    // Low terraces with clear paths either side of the stage.
    for (let i = 0; i < 5; i++) {
      p.box("steps", 231.5 + 1.2 * i, plaza, s * 16, 1.2, (i + 1) * 0.24, 11)
    }
  }
  p.box("ice", 85, levelY(3), 0, 30, 0.052, 60)
  p.box("stage", 256, plaza, 0, 13, 0.93, 24)
  for (let i = 0; i < 4; i++) p.box("steps", 247.75 + i * 0.5, plaza, 0, 0.5, (i + 1) * 0.23, 11)
}
