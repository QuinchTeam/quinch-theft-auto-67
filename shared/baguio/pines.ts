import { bank, inland, riverHalfWidth, riverX, trailDistance } from "../geography.js"
import { randomSequence } from "../random.js"
import { mountainEdge, rockClearance, shoreDistance } from "./coast.js"
import { homeClearance } from "./homes.js"
import { lotDistance, worldPoint, type Rectangle } from "../plots.js"
import { landmarks, properties, stops } from "./grade.js"
import { closestRoute, grid, station, type Pair } from "./roads.js"
import { lakeEdge, lakeShore } from "./water.js"

type Plant = {
  x: number
  z: number
  species: "pine" | "gold" | "linden" | "spruce" | "apple"
  height: number
}
export const plantings: Plant[] = []
const spacing = grid<Plant>()
const sites = grid<Rectangle>()
for (const site of [...properties, ...Object.values(landmarks), ...stops]) {
  const r = Math.hypot(site.width, site.depth) / 2 + 2.45
  sites.add(site.x, site.z, r, r, site)
}
function tree(x: number, z: number, height: number, species: Plant["species"] = "pine") {
  if (z > 485 && Math.abs(x - 1220) < 18) return
  if (homeClearance(x, z) < 4.7 || rockClearance(x, z) < 2.7) return
  if (lakeEdge(x, z) < 4 || trailDistance(x, z) < 2 || closestRoute(x, z, 1.45).route) return
  if (sites.near(x, z).some((b) => lotDistance(b, x, z) < 2.45)) return
  if (spacing.near(x, z).some((b) => (b.x - x) ** 2 + (b.z - z) ** 2 < 7.6 ** 2)) return
  const p = { x, z, height, species }
  plantings.push(p)
  spacing.add(x, z, 8, 8, p)
}
function stand(kind: Plant["species"], heights: number[], ...positions: Pair[]) {
  for (const [i, [x, z]] of positions.entries()) tree(x, z, heights[i % heights.length], kind)
}
function row(kind: Plant["species"], a: Pair, b: Pair, number: number, heights: number[]) {
  for (let i = 0; i < number; i++) {
    const t = i / (number - 1)
    tree(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, heights[i % heights.length], kind)
  }
}

// Leave the four vistas from the lake open. The east terrace frames the cathedral.
for (const [start, end, h] of [
  [5, 35, 27],
  [50, 75, 31],
  [105, 139, 25],
  [145, 169, 28],
  [186, 214, 30],
  [224, 241, 26],
  [294, 323, 32],
  [327, 353, 28],
]) {
  for (let a = start; a <= end; a += 8) {
    const p = lakeShore((a * Math.PI) / 180, 21)
    tree(p.x, p.z, h + 3 * Math.sin(a))
  }
}
// prettier-ignore
stand("linden", [18,23,20],
  [780,54], [802,80], [827,109], [765,29], [774,-87], [784,-133],
  [854,-189], [934,-180], [948,-160], [992,-127], [1009,53], [954,94],
  [920,91],
)
// prettier-ignore
stand("gold", [15,19,17],
  [805,115], [834,155], [933,115], [942,156], [953,126], [976,109],
  [719,153], [741,161], [731,113], [710,-107], [760,-110], [771,-212],
)
row("pine", [696, -245], [696, 165], 26, [34, 30, 29, 36, 31])
row("pine", [704, 169], [1091, 169], 26, [24, 30, 28, 27])
row("spruce", [1082, 49], [1082, 161], 9, [23, 28, 21])
row("pine", [1017, 45], [1062, 98], 5, [33, 26, 29])
// prettier-ignore
stand("pine", [30,34,27,32,28],
  [1034,111], [1017,104], [1043,64], [1044,120], [1062,139], [1017,150],
  [1001,101], [984,129], [812,154], [761,156], [769,127], [718,79],
  [712,-18], [761,-92], [793,-161], [764,-169], [723,-183], [731,-208],
  [700,-221], [855,-214], [905,-201], [900,-236], [915,-257], [1032,-261],
  [1069,-239], [1095,-259], [1092,-198], [1055,-191], [1032,-139], [1085,-136],
  [1030,-203], [1040,-222], [1019,-197], [1017,-233],
)
row("linden", [718, -269], [1093, -269], 23, [16, 21, 19])
row("gold", [1014, -132], [1060, -132], 4, [14, 18, 16])

// Avenues share a rhythm. Individual courtyard trees sit just beyond the corners.
for (const b of properties) {
  if (b.x > 1110 && b.x < 1290 && b.z > -330 && b.z < 245) continue
  for (const side of [-1, 1]) {
    const p = worldPoint(b, side * (b.width / 2 + 4.4), -b.depth / 2 - 1)
    tree(p.x, p.z, side < 0 ? 24 : 31, b.trade === "home" && side === 1 ? "gold" : "pine")
  }
}
for (const x of [1202, 1238]) row("pine", [x, -288], [x, 237], 24, [25, 31, 27, 23])
for (const x of [1127, 666, 582, 549]) row("pine", [x, -260], [x, 178], 23, [24, 27, 25, 32])
row("linden", [461, 157], [697, 288], 19, [19, 23, 18])
row("spruce", [457, -218], [437, 140], 26, [27, 31, 30, 24])
row("pine", [450, -255], [585, -292], 10, [25, 33, 32])
row("pine", [622, -301], [827, -436], 15, [27, 29, 35])
row("pine", [728, 309], [813, 375], 11, [25, 27, 32])
row("pine", [820, 394], [1140, 394], 24, [28, 34, 25, 32])
row("linden", [782, 262], [991, 262], 13, [18, 25, 17])
row("gold", [865, 273], [865, 309], 4, [17, 19])
row("gold", [966, 273], [966, 317], 4, [18, 16])
row("pine", [1155, 389], [1235, 351], 7, [31, 24, 27])
row("pine", [1237, 354], [1370, 379], 11, [29, 34, 24])
row("spruce", [1417, 360], [1550, 244], 12, [23, 28, 21])
row("pine", [1547, 225], [1547, -288], 35, [32, 35, 26, 29, 32])
row("pine", [1541, -300], [1360, -405], 16, [34, 29, 31])
row("pine", [1336, -418], [1215, -433], 9, [28, 34, 36])
row("pine", [1313, -281], [1400, -281], 8, [27, 29, 33])
row("pine", [1313, -223], [1400, -223], 8, [26, 34, 28])
row("pine", [1476, -273], [1476, -174], 8, [31, 28, 33])
row("linden", [1420, -141], [1468, -139], 5, [15, 18, 21])
row("pine", [1428, -78], [1468, -78], 4, [35, 32, 31])
row("linden", [1428, 19], [1474, 19], 5, [19, 15, 20])
row("pine", [1474, 74], [1424, 89], 5, [32, 29, 30])
stand("pine", [26, 23], [1314, -83], [1314, -21])
row("gold", [1360, 17], [1400, 10], 4, [17, 22])
row("pine", [1283, -99], [1283, 174], 18, [27, 31, 30])
row("pine", [1307, 193], [1317, 272], 6, [26, 30, 23])
row("pine", [1386, 287], [1470, 245], 9, [31, 28, 29])
// prettier-ignore
stand("gold", [15,19,17],
  [1361,196], [1443,201], [1454,218], [1436,188], [1354,234], [1293,222],
  [1292,287], [1276,305], [1378,363], [1288,127], [1248,253],
)
for (const z of [-407, -432, -444]) row("apple", [824, z], [868, z], 6, [11, 13, 10])
row("pine", [922, -451], [1030, -432], 9, [26, 32, 29])
row("pine", [1132, -416], [1160, -412], 3, [26, 32, 29])
row("spruce", [1040, -359], [1105, -361], 6, [25, 22, 27])

// A windbreak behind Sunrise Terrace, with the trail and belfry kept clear.
row("pine", [819, 500], [1014, 506], 17, [29, 34, 33, 24])
row("pine", [1049, 506], [1235, 498], 16, [33, 35, 29, 26])
// prettier-ignore
stand("gold", [17,19,14],
  [851,427], [890,431], [916,431], [946,433], [984,430], [1093,431],
  [1179,428], [904,472], [1039,496], [1022,496], [1100,476], [1135,474],
)
// prettier-ignore
stand("pine", [31,30,34],
  [830,423], [832,437], [838,473], [1015,480], [1017,492], [1048,479],
  [1045,491], [1216,475], [1218,489],
)

// Kennon's cliff and valley verges alternate with clear stopping bays.
for (const [from, to, side, h] of [
  [50, 131, -23, 27],
  [164, 296, 23, 29],
  [215, 319, -39, 28],
  [327, 423, 21, 33],
  [390, 542, -32, 32],
  [530, 650, 24, 26],
  [632, 727, -24, 31],
  [726, 817, 37, 26],
  [815, 965, -24, 32],
  [895, 1070, 25, 28],
  [1055, 1150, -24, 33],
  [1160, 1340, 21, 25],
  [1290, 1420, -23, 32],
  [1440, 1528, 28, 27],
]) {
  for (let d = from; d < to; d += 13) {
    const p = station(d, side + 3 * Math.sin(d * 0.18))
    tree(p.x, p.z, h + 4 * Math.cos(d * 0.11))
  }
}
// prettier-ignore
stand("pine", [28,35,30,32],
  [411,-471], [448,-454], [475,-467], [509,-482], [533,-451], [566,-473],
  [594,-465], [558,-493], [449,-374], [480,-351], [472,-387], [512,-361],
  [548,-375], [557,-397], [430,-342], [683,-453], [753,-494], [747,-503],
  [878,-516], [951,-527], [934,-503], [1042,-511], [1122,-501],
)

// The approaches are planted in groves, with thinner wind-bent stands
// near the water and taller trees on sheltered spurs. Keep broad views
// open below the timber lookout and to either side of the ford.
function woodlands() {
  const random = randomSequence(234721)
  for (let i = 0; i < 14200; i++) {
    const west = i < 3300,
      south = i >= 3300 && i < 8300
    const x = west ? 196 + 283 * random() : south ? 697 + 1023 * random() : 1363 + 500 * random()
    const z = west ? -472 + 704 * random() : south ? -670 + 275 * random() : -481 + 1201 * random()
    if (mountainEdge(x, z) > -9 || x < riverX(z) + riverHalfWidth(z) + 9) continue
    if (x > 1500 && x < 1624 && Math.abs(z - 134) < 19 + (x - 1500) * 0.17) continue
    if (bank(x, z) < 10 || inland(x, z) < 12) continue
    if (x >= 816 && shoreDistance(x, z) < 14) continue
    const shade = Math.sin(x * 0.043 + z * 0.031) + 0.7 * Math.sin(z * 0.082 - x * 0.014)
    if (random() > 0.64 + 0.32 * shade) continue
    const exposure = Math.min(1, bank(x, z) / 54, shoreDistance(x, z) / 90)
    const height = (18 + 11.8 * random() + 2.4 * shade) * (0.64 + exposure * 0.42)
    tree(x, z, height, random() < 0.14 ? "spruce" : "pine")
  }
}
woodlands()
