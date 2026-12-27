import { bends, grid, oval, type Lane, type Pair, type Route } from "../baguio/roads.js"
import { harborEdge, inland, smooth } from "../geography.js"
import { projection, segments } from "../paths.js"
import { overlaps, plot, type Rectangle } from "../plots.js"
import { randomSequence } from "../random.js"
import { canalZ, canalWidth, manilaWaterEdge, quayGrade, streetHeight } from "./estero.js"
import { bayShore, surveyPoint, surveyedPath, urbanClearance } from "./survey.js"

export { surveyPoint }

export const manilaBounds = { west: -1572, east: -24, south: 704, north: 1848 }
export const manilaCenter = { x: -732, z: 1320 }
export const avenueX = [-1544, -1426, -1280, -1152, -1024, -878, -732, -598, -464, -310, -178, -52]
export const streetZ = [730, 852, 990, 1088, 1212, 1320, 1434, 1558, 1650, 1732, 1822]
export function straightJunction(i: number, j: number) {
  const x = avenueX[i],
    z = streetZ[j]
  const p = surveyPoint(x, z)
  return x === p.x && z === p.z
}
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
  return urbanClearance(x, z)
}

export function manilaGrade(x: number, z: number, base: number, shore?: number) {
  const away = manilaClearance(x, z)
  if (away > 58) return base
  const edge = manilaWaterEdge(x, z)
  if (edge <= 0) return base
  const target = quayGrade(edge)
  let coast = Math.min(shore ?? inland(x, z), harborEdge(x, z))
  // Bring the approach flush with the retaining wall before it falls
  // beneath the timber deck. Fade the revetment into beach at both ends.
  if (x > -1480 && x < -888 && z > 1720) {
    const edge = smooth(0, 20, Math.min(x + 1480, -888 - x))
    coast += Math.max(0, (bayShore(x) - z) * 2.8 - coast) * edge
  }
  if (away <= 0 && coast >= 17) return target
  return base + (target - base) * (1 - smooth(0, 58, away)) * smooth(0, 17, coast)
}

export const manilaRoads: Route[] = []
function way(
  name: string,
  width: number,
  walk: number,
  points: Route["points"],
  style: Route["style"] = "avenue",
) {
  const lane = { name, width, walk, points: surveyedPath(points), style }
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
        ...surveyPoint((west + east) / 2, (south + north) / 2),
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
// The old streets follow the edge of the fruit market and factory yards.
// Each chord of a bend reserves a frontage on both sides of the road.
export const diagonals: Route[] = []
function diagonal(name: string, width: number, ...points: Pair[]) {
  const curve = bends(points.map(([x, z]) => [x, z, streetHeight]))
  diagonals.push(way(name, width, 2.48, curve, "street"))
}
diagonal(
  "Daang Pandayan",
  14.8,
  [-1544, 852],
  [-1422, 857],
  [-1393, 792],
  [-1279, 784],
  [-1205, 858],
  [-1237, 987],
  [-1182, 1042],
  [-1024, 1088],
)
diagonal(
  "Lumang Bayan",
  13.2,
  [-464, 730],
  [-562, 774],
  [-663, 780],
  [-730, 854],
  [-678, 946],
  [-732, 990],
  [-799, 1015],
  [-878, 1088],
)
diagonal(
  "Balumbon Road",
  12.4,
  [-1544, 1822],
  [-1394, 1778],
  [-1334, 1738],
  [-1353, 1670],
  [-1280, 1650],
  [-1152, 1558],
  [-1108, 1504],
  [-1024, 1434],
)
diagonal("Roxas Extension", 11.8, [-52, 1822], [-102, 1765], [-142, 1732], [-255, 1725], [-310, 1650])
diagonal(
  "Manggahan",
  13.6,
  [-1544, 990],
  [-1463, 1048],
  [-1342, 1064],
  [-1196, 986],
  [-1121, 872],
  [-1037, 916],
  [-936, 928],
  [-878, 852],
)
diagonal(
  "Magtanggol",
  10.8,
  [-878, 1822],
  [-819, 1764],
  [-732, 1732],
  [-641, 1814],
  [-557, 1813],
  [-504, 1721],
  [-464, 1732],
)
diagonal("San Andres", 12.8, [-310, 990], [-225, 1040], [-151, 1005], [-172, 912], [-125, 873], [-52, 852])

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
const portRoad: Route = {
  name: "Muelle del Sur",
  style: "street",
  width: 14,
  walk: 3.6,
  points: [
    { x: -1638, z: 1362 },
    { x: -1678, z: 1362 },
  ],
}
manilaRoads.push(portRoad)
for (const side of [-1, 1])
  manilaRoads.push({
    name: side < 0 ? "Muelle Uno" : "Muelle Dos",
    style: "street",
    width: 7.6,
    walk: 1.58,
    points: bends([
      [-1656, 1362, 8],
      [-1656, 1362 + side * 33, 8],
      [-1657, 1362 + side * 45, 8],
      [-1669, 1362 + side * 45, 8],
      [-1676, 1362 + side * 45, 8],
    ]),
  })
// A small two-way loop reaches the fish port beyond Kalakal. The outer
// leg runs along the tide line, clear of the market's timber apron.
export const fishRoad: Route = {
  name: "Calle Bangus",
  style: "street",
  width: 8.5,
  walk: 2.05,
  points: bends([
    [-1426, surveyPoint(-1426, 1822).z, 8],
    [-1426, 1916, 8],
    [-1449, 1933, 8],
    [-1444, 1961, 8],
    [-1415, 1956, 8],
    [-1368, 1950, 8],
    [-1352, 1942, 8],
    [-1332, 1914, 8],
    [-1332, surveyPoint(-1332, 1822).z, 8],
  ]),
}
manilaRoads.push(fishRoad)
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
export function inRoadReservation(p: Rectangle) {
  return strips.near(p.x, p.z).some(({ lane, shape }) => overlaps(p, shape, lane.route.walk + 0.4))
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
