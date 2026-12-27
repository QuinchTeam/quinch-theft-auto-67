import type { Area } from "./streets.js"

export type Form =
  "cottage" | "stone" | "deco" | "terraced" | "shed" | "gable" | "shop" | "tenement" | "bamboo"
export type Kind = "home" | "store" | "chapel" | "inn" | "florist" | "spa" | "cinema"
export type Fence = "wall" | "scrap" | "none"

function home(form: Form, floors: number, width: number, depth: number, yard: number, gate: Fence = "none") {
  return { form, floors, width, depth, yard, gate, kind: "home" as Kind, board: -1 }
}

function store(board: number, floors = 2, width = 7.2, form: Form = "shop", kind: Kind = "store") {
  return { ...home(form, floors, width, 8.4, 1.5), board, kind }
}

// Width, depth and yard are metres. A family can bring the same trade to a
// different street, but rents, setbacks and roof construction follow the place.
export const families = {
  // Homes with part of the lot set aside for work.
  orchids: home("terraced", 2, 10.6, 9.4, 3.9, "wall"),
  garland: home("cottage", 1, 7.8, 7.9, 2.5),
  seeds: home("gable", 2, 8.6, 8.2, 2.8, "scrap"),
  potter: home("shed", 1, 9.7, 9.3, 3.1),
  glaze: home("stone", 2, 9.2, 8.1, 2.4),
  clay: home("bamboo", 1, 6.4, 6.8, 2.2, "scrap"),
  frames: home("gable", 2, 7.9, 7.2, 2.1),
  parol: home("shop", 2, 6.8, 7.9, 1.3),
  bamboo: home("shed", 1, 7.2, 7.6, 2.5, "scrap"),
  rattan: home("bamboo", 1, 6.9, 6.4, 1.9),
  dye: home("terraced", 2, 8.6, 8.6, 2.1),
  tailor: home("stone", 2, 7.4, 9.4, 1.6),
  loom: home("gable", 1, 7.5, 7.7, 1.8),
  kite: home("gable", 2, 7.7, 7.1, 2.3),
  sail: home("cottage", 1, 8.6, 6.1, 2.1),
  carver: home("shed", 2, 8.1, 8.7, 1.9),
  boatwright: home("gable", 1, 10.2, 11, 3.2),
  repair: home("shed", 1, 7.3, 8.5, 2.6, "scrap"),
  joiner: home("shop", 2, 7.6, 8.6, 1.6),
  nets: home("bamboo", 1, 5.8, 7.7, 1.15),
  diver: home("shed", 2, 5.4, 6.4, 1.2),
  crab: home("cottage", 1, 6.2, 7.6, 1.1),
  fish: home("gable", 1, 7.7, 7.7, 2.5),
  salt: home("bamboo", 1, 6.4, 6.4, 1.75),
  baskets: home("cottage", 1, 6.6, 7.3, 1.3),
  tide: home("terraced", 2, 6.2, 7.9, 1.45),
  pump: home("shed", 1, 5.9, 6.1, 1.35),
  wheels: home("tenement", 2, 7.5, 8.6, 2.7),
  radio: home("deco", 3, 6.8, 7.8, 1.35),
  pedals: home("shop", 1, 6.6, 7.3, 1.44),
  drums: home("gable", 2, 8.1, 7.5, 2.2),
  team: home("terraced", 2, 7.4, 8.7, 2.1),
  coach: home("tenement", 3, 7.75, 8.6, 1.6),
  class: home("stone", 2, 9.3, 9.6, 3.3, "wall"),
  paint: home("terraced", 3, 7.3, 6.9, 1.4),
  signs: home("shop", 2, 7.1, 7.9, 1.65),
  portrait: home("deco", 2, 9.4, 9.4, 2.6, "wall"),
  choir: home("stone", 2, 10.2, 10, 2.7, "wall"),
  herbs: home("cottage", 1, 7.1, 7.9, 3.4, "scrap"),
  healer: home("bamboo", 2, 8.4, 8.2, 3.5),
  grove: home("gable", 1, 10.6, 8.7, 4.5, "wall"),
  // Back rooms, family compounds, walk-ups and boarding houses.
  cradle: home("cottage", 1, 6.6, 6.9, 2.05),
  scholar: home("terraced", 2, 6.3, 7.2, 1.4),
  wash: home("tenement", 2, 5.6, 6.9, 1.21),
  lodgers: home("tenement", 3, 7.4, 8.7, 1.3),
  rooms: home("terraced", 4, 9.8, 9.1, 1.9),
  flats: home("tenement", 5, 10.5, 10.6, 1.8),
  retiree: home("stone", 2, 11.6, 10.4, 3.4, "wall"),
  captain: home("deco", 3, 11.1, 10.5, 3.8, "wall"),
  patio: home("terraced", 2, 9.3, 8.8, 3.2, "wall"),
  mason: home("gable", 2, 7.7, 8.6, 2.4, "scrap"),
  // Street shops. The sign and the goods on display belong to the occupant.
  nena: store(0),
  bread: store(1, 2, 9.2, "stone"),
  kitchen: store(2, 1, 8.7),
  luz: store(3, 1),
  barber: store(4, 3, 7.9, "deco"),
  rice: store(5, 2, 8.6, "shed"),
  water: store(6, 2, 6.5),
  wifi: store(7, 3, 6.5),
  drugstore: store(8, 3, 9.9, "deco"),
  tapsi: store(9, 1, 8.4),
  cafe: store(10, 2, 9.4, "stone"),
  snacks: store(11, 1, 6.4),
  cold: store(26, 1, 7.1, "shed"),
  cakes: store(27, 2, 7.5),
  ukay: store(29, 2, 7.7),
  motors: store(30, 2, 9.7, "shed"),
  catch: store(24, 1, 7.3, "bamboo"),
  // Named buildings have surveyed addresses of their own.
  chapel: { ...home("stone", 2, 18, 18, 4.1), kind: "chapel" as Kind },
  cinema: { ...home("deco", 3, 18, 12, 2.4), kind: "cinema" as Kind },
  florist: store(12, 2, 11, "terraced", "florist"),
  hilot: store(13, 2, 10.6, "stone", "spa"),
  inn: store(14, 4, 12.4, "deco", "inn"),
}
export type Household = keyof typeof families

export const frontage: Record<Area, { width: number; depth: number; gap: number }> = {
  nursery: { width: 1.22, depth: 1.06, gap: 2.65 },
  plaza: { width: 1.12, depth: 1.21, gap: 0.32 },
  lantern: { width: 0.92, depth: 0.93, gap: 0.8 },
  river: { width: 0.94, depth: 1.08, gap: 0 },
  court: { width: 1.02, depth: 1, gap: 1.17 },
  kilns: { width: 1.12, depth: 1.07, gap: 1.91 },
  hill: { width: 0.89, depth: 0.91, gap: 0.94 },
  yard: { width: 1.14, depth: 1.14, gap: 1.88 },
  drying: { width: 1.18, depth: 1.06, gap: 3.62 },
  port: { width: 1.15, depth: 1.12, gap: 0.3 },
  market: { width: 0.96, depth: 1.03, gap: 0.06 },
  storm: { width: 1.08, depth: 1, gap: 1.66 },
  cloth: { width: 0.96, depth: 1.02, gap: 0.56 },
  cinema: { width: 1.04, depth: 1.1, gap: 0.36 },
  tree: { width: 1.15, depth: 1, gap: 3.5 },
  kites: { width: 1.11, depth: 1.03, gap: 2.84 },
  terrace: { width: 1.07, depth: 1.1, gap: 1.32 },
}
