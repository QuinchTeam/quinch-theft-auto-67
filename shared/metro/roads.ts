import { bends, grid, oval, type Lane, type Pair, type Route } from "../baguio/roads.js"
import { smooth } from "../geography.js"
import { projection, segments } from "../paths.js"
import { overlaps, plot, type Rectangle } from "../plots.js"
import { randomSequence } from "../random.js"
import { canalZ, canalWidth, manilaWaterEdge, quayGrade, streetHeight } from "./estero.js"

export const manilaBounds = { west: -1572, east: -24, south: 704, north: 1848 }
export const manilaCenter = { x: -732, z: 1320 }
export const avenueX = [-1544, -1426, -1280, -1152, -1024, -878, -732, -598, -464, -310, -178, -52]
export const streetZ = [730, 852, 990, 1088, 1212, 1320, 1434, 1558, 1650, 1732, 1822]
export const manilaDistricts = [
  { name: "Daungang Bakal", x: -1382, z: 869 },
  { name: "Looban", x: -968, z: 883 },
  { name: "Talyer", x: -644, z: 856 },
  { name: "San Isidro", x: -268, z: 870 },
  { name: "Usok", x: -1379, z: 1280 },
  { name: "Parian", x: -1016, z: 1249 },
  { name: "Dambana", x: -671, z: 1378 },
  { name: "Silangan", x: -292, z: 1320 },
  { name: "Balumbon", x: -1375, z: 1614 },
  { name: "Bagong Bayan", x: -996, z: 1639 },
  { name: "Distrito Uno", x: -615, z: 1588 },
  { name: "Bituwin", x: -259, z: 1658 },
  { name: "Estero de Salamin", x: -556, z: canalZ },
]
export function manilaClearance(x: number, z: number) {
  const { east, west, north, south } = manilaBounds
  return Math.max(west - x, x - east, south - z, z - north)
}

export function manilaGrade(x: number, z: number, base: number) {
  const away = manilaClearance(x, z)
  if (away > 58) return base
  const edge = manilaWaterEdge(x, z)
  if (edge <= 0) return base
  const target = quayGrade(edge)
  if (away <= 0) return target
  return target + (base - target) * smooth(0, 58, away)
}

export const manilaRoads: Route[] = []
function way(
  name: string,
  width: number,
  walk: number,
  points: Route["points"],
  style: Route["style"] = "avenue",
) {
  const lane = { name, width, walk, points, style }
  manilaRoads.push(lane)
  return lane
}
const namesNS = [
  "Dagat Boulevard",
  "Kalakal",
  "Tubero",
  "Andres Bonifacio",
  "Manggagawa",
  "Calle Luna",
  "Quiapo",
  "Rizal Avenue",
  "Tandang Sora",
  "Magallanes",
  "Malaya",
  "Pampang Drive",
]
const namesEW = [
  "Bagumbayan",
  "Sampaguita",
  "Kalayaan",
  "Ilalim",
  "Ibabaw",
  "Avenida Central",
  "Aguinaldo",
  "Daang Bakal",
  "Luntian",
  "Luzviminda",
  "Aurora",
]
export const manilaAvenues = avenueX.map((x, i) =>
  way(namesNS[i], [15, 19, 16, 29, 14, 25, 23, 34, 16, 28, 14, 19][i], i === 7 ? 7 : 5.2, [
    { x, z: streetZ[0] },
    { x, z: streetZ.at(-1)! },
  ]),
)
export const manilaStreets = streetZ.map((z, i) =>
  way(namesEW[i], [19, 17, 14, 16, 14, 32, 16, 24, 14, 14, 18][i], i === 7 ? 7.5 : 5.4, [
    { x: avenueX[0], z },
    { x: avenueX.at(-1)!, z },
  ]),
)

export type Parcel = {
  col: number
  row: number
  ward: number
  west: number
  east: number
  south: number
  north: number
  side: number
  id: number
}
export const parcels: Parcel[] = []
export type Yard = {
  col: number
  row: number
  name: string
  x: number
  z: number
  width: number
  depth: number
}
export const plazas: Yard[] = []
const courts = new Map([
  ["1/1", "Bagsakan"],
  ["2/6", "Pabrika 12"],
  ["4/2", "Pamilihang Gabi"],
  ["5/5", "Hagdan Plaza"],
  ["6/8", "People's Forum"],
  ["8/1", "Junction"],
  ["9/6", "Dalisay Square"],
  ["10/8", "Mirador"],
])

const streets = [
  "Adarna",
  "Barya",
  "Crisol",
  "Dahon",
  "Eskina",
  "Filipinas",
  "Gunting",
  "Habi",
  "Isda",
  "Joya",
  "Kanto",
]
const lanes = [
  "Agos",
  "Buwan",
  "Dapithapon",
  "Estrella",
  "Flora",
  "Haraya",
  "Ilog",
  "Jasmin",
  "Lakambini",
  "Mithi",
  "Narra",
]
const alley = [
  "Banig",
  "Alambre",
  "Ulan",
  "Kuwago",
  "Kabibe",
  "Salapi",
  "Pahina",
  "Langit",
  "Habagat",
  "Alitaptap",
  "Tansan",
]
const half = (r: Route) => r.width / 2 + r.walk + 0.9
const rng = randomSequence(0xc7a57)
// The wards share the arterial grid. The narrow streets and alleys inside
// each ward follow property lines. Their offsets rarely coincide at a crossing.
for (let col = 0; col < avenueX.length - 1; col++) {
  for (let row = 0; row < streetZ.length - 1; row++) {
    const ward = (col < 3 ? 0 : col < 6 ? 1 : col < 8 ? 2 : 3) + (row < 3 ? 0 : row < 6 ? 4 : 8)
    const a = avenueX[col],
      b = avenueX[col + 1],
      c = streetZ[row],
      d = streetZ[row + 1]
    const west = a + half(manilaAvenues[col]),
      east = b - half(manilaAvenues[col + 1])
    const south = c + half(manilaStreets[row]),
      north = d - half(manilaStreets[row + 1])
    const name = courts.get(col + "/" + row)
    const lot = (w: number, e: number, s: number, n: number, side: number) => {
      if (e - w < 6 || n - s < 6) return
      parcels.push({ col, row, ward, west: w, east: e, south: s, north: n, side, id: parcels.length })
    }
    if (name) {
      plazas.push({
        col,
        row,
        name,
        x: (west + east) / 2,
        z: (south + north) / 2,
        width: east - west,
        depth: north - south,
      })
      continue
    }
    if (row === 3) {
      // Storefronts on the wharves face the tide. Keep a public towpath
      // between every loading door and the outer edge of the flood wall.
      const reach = Math.max(...[west, (west + east) / 2, east].map(canalWidth)) + 14.5
      lot(west, east, south, canalZ - reach, 2)
      lot(west, east, canalZ + reach, north, 0)
      continue
    }
    if (["8/4", "6/5", "4/5", "7/6", "8/8", "3/7", "9/4", "1/5"].includes(col + "/" + row)) {
      // The exchange towers and the arcades flanking the raised city square
      // each occupy a single superblock with an uninterrupted forecourt.
      lot(west, east, south, north, row === 4 ? 2 : 0)
      continue
    }
    const x = west + (east - west) * (0.38 + rng() * 0.24)
    const z = south + (north - south) * (0.35 + rng() * 0.3)
    const w = ward === 1 || ward === 8 || ward === 5 ? 5.4 : 7.5
    const shoulder = w * 0.5 + 2.15
    if (rng() < 0.52 && north - south > 46) {
      way(
        streets[col] + " " + lanes[row],
        w,
        1.55,
        [
          { x: a, z },
          { x: b, z },
        ],
        "street",
      )
      const split = rng() < 0.5
      const lo = split ? south : z + shoulder
      const hi = split ? z - shoulder : north
      if (hi - lo > 12) {
        way(
          "Pasilyo " + alley[col] + " " + (row + 1),
          4.2,
          0.8,
          [
            { x, z: split ? c : z },
            { x, z: split ? z : d },
          ],
          "lane",
        )
        lot(west, x - 3.5, lo, hi, 1)
        lot(x + 3.5, east, lo, hi, 3)
      } else lot(west, east, lo, hi, split ? 0 : 2)
      if (split) lot(west, east, z + shoulder, north, 0)
      else lot(west, east, south, z - shoulder, 2)
    } else {
      // Offset the two cross alleys on opposite sides of a through street.
      way(
        streets[col] + " " + lanes[row],
        w,
        1.55,
        [
          { x, z: c },
          { x, z: d },
        ],
        "street",
      )
      for (const s of [-1, 1]) {
        const left = s === -1 ? west : x + shoulder
        const right = s === -1 ? x - shoulder : east
        if (north - south < 45 || rng() < 0.38) {
          lot(left, right, south, north, s === -1 ? 1 : 3)
          continue
        }
        const t = z + (s < 0 ? 3 : -3)
        way(
          "Calle " + alley[col] + " " + (row + 1) + (s < 0 ? " W" : " E"),
          4.2,
          0.8,
          [
            { x: s < 0 ? a : x, z: t },
            { x: s < 0 ? x : b, z: t },
          ],
          "lane",
        )
        lot(left, right, south, t - 3.45, 2)
        lot(left, right, t + 3.45, north, 0)
      }
    }
  }
}
// Older roads survived the postwar grid. The lot survey cuts back both
// sides of these diagonals, including every short segment of the curves.
export const diagonals: Route[] = []
function diagonal(name: string, width: number, ...points: Pair[]) {
  const curve = bends(points.map(([x, z]) => [x, z, streetHeight]))
  diagonals.push(way(name, width, 2.48, curve, "street"))
}
diagonal(
  "Daang Pandayan",
  10.5,
  [-1426, 730],
  [-1378, 802],
  [-1280, 852],
  [-1220, 920],
  [-1152, 990],
  [-1024, 1088],
)
diagonal(
  "Lumang Bayan",
  11.2,
  [-464, 730],
  [-536, 765],
  [-598, 852],
  [-687, 906],
  [-732, 990],
  [-799, 1015],
  [-878, 1088],
)
diagonal(
  "Balumbon Road",
  9.8,
  [-1544, 1822],
  [-1426, 1732],
  [-1375, 1671],
  [-1280, 1650],
  [-1152, 1558],
  [-1108, 1504],
  [-1024, 1434],
)
diagonal("Roxas Extension", 10.8, [-52, 1822], [-112, 1749], [-178, 1732], [-236, 1668], [-310, 1650])
diagonal(
  "Manggahan",
  10.2,
  [-1544, 990],
  [-1480, 1033],
  [-1426, 1088],
  [-1280, 990],
  [-1114, 846],
  [-1024, 852],
  [-878, 730],
)
diagonal(
  "Magtanggol",
  9.3,
  [-878, 1822],
  [-819, 1764],
  [-732, 1732],
  [-598, 1822],
  [-504, 1721],
  [-464, 1732],
)
diagonal("San Andres", 9.8, [-310, 990], [-216, 1033], [-160, 983], [-135, 895], [-52, 852])

// Seven different approaches meet around an impound yard and a billboard.
export const junction = plazas.find((p) => p.name === "Junction")!
const cx = junction.x,
  cz = junction.z,
  radius = 39
diagonals.push(way("Rotonda ng Bukas", 13, 2.8, oval(cx, cz, radius, radius, 48), "street"))
const spokes: Pair[] = [
  [-464, 852],
  [-390, 852],
  [-310, 852],
  [-310, cz],
  [-310, 990],
  [-390, 990],
  [-464, cz],
]
for (const [i, [x, z]] of spokes.entries()) {
  const d = radius / Math.hypot(x - cx, z - cz)
  const end = { x: cx + (x - cx) * d, z: cz + (z - cz) * d }
  diagonals.push(way("Labasan " + (i + 1), 9.8, 2, [{ x, z }, end], "street"))
}
export const manilaLanes: Lane[] = manilaRoads.flatMap((route) => {
  let start = 0
  return segments([route.points]).map((s, index) => {
    const length = Math.sqrt(s.length2)
    const l = { ...s, length, route, index, start }
    start += length
    return l
  })
})
const roads = grid<Lane>(48)
const strips = grid<{ lane: Lane; shape: Rectangle }>(48)
for (const lane of manilaLanes) {
  const margin = lane.route.width / 2 + lane.route.walk + 12
  const x = lane.x + lane.dx * 0.5,
    z = lane.z + lane.dz * 0.5
  const dx = Math.abs(lane.dx) * 0.5 + margin,
    dz = Math.abs(lane.dz) * 0.5 + margin
  roads.add(x, z, dx, dz, lane)
  const shape = plot(x, z, lane.length, lane.route.width, Math.atan2(lane.dz, lane.dx))
  strips.add(x, z, dx + 34, dz + 34, { lane, shape })
}
const oldRoutes = new Set(diagonals)
export function inRightOfWay(p: Rectangle, gap: number, except?: Route) {
  return strips.near(p.x, p.z).some(({ lane, shape }) => lane.route !== except && overlaps(p, shape, gap))
}
export function inDiagonal(p: Rectangle) {
  return strips
    .near(p.x, p.z)
    .some(({ lane, shape }) => oldRoutes.has(lane.route) && overlaps(p, shape, lane.route.walk + 0.4))
}
export function manilaRoad(x: number, z: number, driving = false) {
  let gap = Infinity,
    route: Route | undefined
  if (manilaClearance(x, z) > 18) return { gap, route }
  for (const l of roads.near(x, z)) {
    if (driving && l.route.style === "walk") continue
    const t = projection(l, x, z)
    const d = Math.hypot(x - l.x - t * l.dx, z - l.z - t * l.dz) - l.route.width / 2
    if (d < gap) {
      gap = d
      route = l.route
    }
  }
  return { gap, route }
}
