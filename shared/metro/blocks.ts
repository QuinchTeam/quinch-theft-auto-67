import { lotDistance, plot, type Rectangle } from "../plots.js"
import { randomSequence } from "../random.js"
import { streetHeight } from "./estero.js"
import { inDiagonal, manilaDistricts, parcels, plazas, type Parcel } from "./roads.js"
import { skyways } from "./skyways.js"

export const businesses = {
  eatery: [
    "Silog City",
    "Kusina 88",
    "Goto ni Ina",
    "Pares sa Ulap",
    "Kinilaw Express",
    "Mami 24",
    "Isaw Republic",
    "Halo-Halo Plus",
    "Tinapay 2040",
    "Inihaw Junction",
    "Tapsi King",
    "Sopas FM",
  ],
  store: [
    "Ukay Universe",
    "Bangketa Mart",
    "Botika Uno",
    "Bente Store",
    "Ginto Pawn",
    "Mura-Mura",
    "Anino Optics",
    "Palitan",
    "Suwerte Rice",
    "Kanto Express",
    "Bayad Ngayon",
    "Ani Fresh",
  ],
  repair: [
    "Garahe Dos",
    "Kable Works",
    "Tambutso",
    "Bakal Republik",
    "Pintura",
    "Piyesa 24",
    "Gulong Brothers",
    "Gawa-Gawa",
    "Buhay Motors",
    "Talyer Alon",
    "Siklo",
    "Motor Plaza",
  ],
  arcade: [
    "Neon KTV",
    "Tugtog",
    "Bagyo FM",
    "Alon Arcade",
    "Videoke",
    "Mobilidad",
    "Retina Lab",
    "Disko Daga",
    "Guhit Tattoo",
    "Bituin Net",
    "Piso Link",
    "Habi Print",
  ],
  office: [
    "Lente Capital",
    "Likha Group",
    "Agham",
    "Aguila Trust",
    "Isla Signal",
    "Bantay Systems",
    "Mataas Bank",
    "Galaw Transit",
    "Likas Energy",
    "Tala Telecom",
    "Arko Global",
    "Lakas Data",
  ],
  home: [
    "Bahay Muna",
    "Kapitbahay",
    "Pahinga",
    "Luntian Flats",
    "Balay",
    "Kaagapay",
    "Habitat 3",
    "Silong",
    "Umaga",
    "Luna Suites",
    "Tahanan",
    "Sikatan",
  ],
  factory: [
    "Harina",
    "Tanso",
    "Bodega 9",
    "Tubo Gas",
    "Semento",
    "Metal Works",
    "Pabrika Uno",
    "Papel",
    "Asido",
    "Karbon",
    "Tambakan",
    "Lata",
  ],
} as const
export type Business = keyof typeof businesses
export type BuildingUse = "house" | "shophouse" | "condo" | "tower" | "factory" | "office" | "garage"
export const landmarks = {
  "8/4": ["Araw Exchange", 347, "eclipse"],
  "6/5": ["Bahay sa Langit", 178, "twin"],
  "4/5": ["Hagdan Exchange", 245, "bridge"],
  "7/6": ["Palaso Financial", 298, "blade"],
  "8/8": ["Orbital Court", 244, "helix"],
  "3/7": ["Balikbayan Terminal", 195, "gate"],
  "9/4": ["Arkanghel", 267, "fang"],
  "1/5": ["Tubuhan", 86, "forge"],
} as const
const forms = [
  "shelf",
  "ribbon",
  "twin",
  "gate",
  "crown",
  "blade",
  "helix",
  "fang",
  "bridge",
  "eclipse",
] as const
export type Form = (typeof forms)[number] | "forge" | "flat"
export type Lot = Rectangle & {
  id: number
  ward: number
  angle: number
  y: number
  height: number
  podium: number
  name: string
  use: BuildingUse
  form: Form
  shop: Business
  label: string
  paint: number
  seed: number
  landmark: boolean
  open: boolean
  through: boolean
}
export const manilaLots: Lot[] = []
type Landmark = (typeof landmarks)[keyof typeof landmarks]
const factories = new Set([0, 4])
const dense = new Set([1, 2, 5, 8, 9])
const retail: Business[] = ["eatery", "store", "repair", "arcade"]
const mixed: Business[] = ["eatery", "office", "home", "store", "arcade"]
const randomItem = <T>(items: readonly T[], rand: () => number) => items[Math.floor(rand() * items.length)]

function occupy(
  p: Parcel,
  x: number,
  z: number,
  w: number,
  d: number,
  side: number,
  rand: () => number,
  key?: Landmark,
) {
  const seed = Math.floor(rand() * 0x7fffffff)
  const draw = randomSequence(seed)
  const id = manilaLots.length
  const size = Math.min(w, d)
  const industrial = factories.has(p.ward)
  let use: BuildingUse
  if (key) use = key[2] === "forge" ? "factory" : "tower"
  else if (industrial && size > 12 && draw() < 0.58) use = "factory"
  else if (size > 18 && draw() < 0.3) use = "tower"
  else if (size > 12 && draw() < 0.65) use = draw() < 0.5 ? "office" : "condo"
  else if ((industrial || p.ward === 2) && draw() < 0.55) use = "garage"
  else if (dense.has(p.ward) && draw() < 0.46) use = "house"
  else use = "shophouse"
  const tall = use === "tower" || use === "condo" || use === "office"
  const shop: Business =
    use === "house"
      ? "home"
      : use === "factory"
        ? "factory"
        : use === "garage"
          ? "repair"
          : use === "shophouse"
            ? randomItem(retail, draw)
            : randomItem(mixed, draw)
  const label = randomItem(businesses[shop], draw)
  let height: number
  if (key) height = key[1]
  else if (use === "tower") height = 75 + Math.floor(draw() * 36) * 3.4
  else if (tall) height = 31 + Math.floor(draw() * 21) * 3.2
  else if (use === "factory") height = 12 + Math.floor(draw() * 5) * 2
  else if (use === "house") height = 6.2 + Math.floor(draw() * 3) * 2.9
  else height = 7 + Math.floor(draw() * 5) * 3.14
  const angle = (side * Math.PI) / 2
  const footprint = plot(x, z, w, d, angle)
  if (inDiagonal(footprint)) return
  // The viaduct easements follow the curved ramps, not whole city blocks.
  for (const road of skyways) {
    if (!road.fork || Math.abs(x - road.points[16].x) > 171 || Math.abs(z - road.points[16].z) > 171) continue
    for (const p of road.points)
      if (lotDistance(footprint, p.x, p.z) < road.width / 2 + 4)
        height = Math.min(height, p.y - streetHeight - 3.6)
  }
  const podium =
    key?.[0] === "Bahay sa Langit" || key?.[0] === "Hagdan Exchange"
      ? 18.4
      : tall
        ? Math.min(height, 22, 9 + Math.floor(draw() * 4) * 3.8)
        : height
  const open = !!key || (size > 6.8 && draw() < (use === "house" ? 0.26 : 0.57))
  manilaLots.push({
    ...footprint,
    id,
    ward: p.ward,
    y: streetHeight,
    angle,
    name: key?.[0] ?? label + " · " + manilaDistricts[p.ward].name + " " + (id + 1),
    height,
    podium,
    use,
    shop,
    label,
    open,
    through: open && (!!key || draw() < 0.23),
    paint: Math.floor(draw() * 10),
    seed,
    landmark: !!key,
    form: key?.[2] ?? (tall ? randomItem(forms, draw) : use === "factory" ? "forge" : "flat"),
  })
}

function fill(p: Parcel) {
  const rand = randomSequence(0xa80cfb + p.id * 7919)
  const cx = (p.west + p.east) * 0.5,
    cz = (p.south + p.north) * 0.5
  const dx = p.east - p.west,
    dz = p.north - p.south
  const key = landmarks[(p.col + "/" + p.row) as keyof typeof landmarks]
  if (key) {
    const turn = key[0] === "Bahay sa Langit" ? 3 : key[0] === "Hagdan Exchange" ? 1 : p.side
    const w = turn % 2 ? dz : dx,
      d = turn % 2 ? dx : dz
    occupy(p, cx, cz, w - 9, d - 11, turn, rand, key)
    return
  }
  // Long narrow sites prefer a row of adjoining frontages to a very deep shop.
  const across = dx > 1.8 * dz || (dz < 1.8 * dx && p.side % 2 === 0)
  const side = across ? (p.side === 2 ? 2 : 0) : p.side === 1 ? 1 : 3
  const length = across ? dx : dz,
    breadth = across ? dz : dx
  const small = dense.has(p.ward)
  const warehouse = factories.has(p.ward) && rand() < 0.64
  const target = warehouse ? 28 : small ? 9.8 : 16.9
  const rows = Math.max(1, Math.min(4, Math.floor(breadth / (warehouse ? 28 : small ? 13.2 : 19.5) + 0.35)))
  const rowDepth = breadth / rows
  for (let row = 0; row < rows; row++) {
    const count = Math.max(1, Math.round(length / (target * (0.76 + rand() * 0.63))))
    const width = length / count
    const opposite = rows > 1 && row % 2 === 1
    const face = opposite ? (side + 2) % 4 : side
    const normal = side === 0 || side === 3 ? 1 : -1
    const offset = normal * ((row + 0.5) * rowDepth - breadth * 0.5)
    for (let i = 0; i < count; i++) {
      const at = (i + 0.5) * width - length * 0.5
      const step = rand() * 0.62
      const gap = width > 12 ? 1.6 + rand() * 1.9 : 0.7 + rand() * 0.42
      const depth = rowDepth - Math.min(4.6, (rows > 1 ? 3.2 : 1.7) + step)
      occupy(p, cx + (across ? at : offset), cz + (across ? offset : at), width - gap, depth, face, rand)
    }
  }
}
for (const p of parcels) fill(p)

export const hagdan = plazas.find((p) => p.name === "Hagdan Plaza")!
export const treesCourt = plazas.find((p) => p.name === "Dalisay Square")!
export const manilaTrees: {
  kind: "grove" | "palm" | "rain"
  x: number
  y: number
  z: number
  angle: number
  variant: number
}[] = []
for (const court of plazas) {
  if (!["Dalisay Square", "People's Forum", "Mirador"].includes(court.name)) continue
  for (const side of [-1, 1]) {
    for (let n = -2; n <= 2; n++) {
      const id = manilaTrees.length
      manilaTrees.push({
        kind: court.name === "Mirador" ? "palm" : n % 2 ? "grove" : "rain",
        x: court.x + n * court.width * 0.18,
        z: court.z + side * (court.depth * 0.5 - 6.5),
        y: streetHeight,
        angle: id * 2.37,
        variant: id % 4,
      })
    }
  }
}
