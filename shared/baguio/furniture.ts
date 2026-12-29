import { plot, type Rectangle } from "../plots.js"
import { elevation } from "../terrain.js"
import { curbSupport } from "../curbs.js"
import { lakeShore } from "./water.js"

export type Fixture = Rectangle & {
  kind: keyof typeof sizes
  y: number
  height: number
  angle: number
  color: number
  label: string
}
const sizes = {
  bench: [3, 0.88, 1.2],
  lamp: [0.45, 0.45, 6.5],
  sign: [0.39, 0.39, 2.7],
  tub: [3.5, 0.89, 0.82],
  cart: [4.3, 2.26, 1.38],
  cafe: [3.19, 2.94, 1.12],
  stage: [8.4, 4.6, 0.34],
  rack: [6, 1.15, 1.42],
  easel: [1.7, 1, 2.21],
  flag: [0.27, 0.27, 10],
  kiosk: [6.8, 2.46, 1.28],
  taxi: [2.76, 5.9, 2.16],
  jeep: [2.73, 6.7, 2.63],
  pergola: [1, 1, 0],
  busStop: [6, 1, 2.64],
  bicycle: [2.1, 0.74, 1.17],
  statue: [2.96, 2.96, 5.26],
  signal: [0.32, 0.32, 5.52],
}
export const furniture: Fixture[] = []

export function sessionLamp({ x }: Fixture) {
  return x === 1209.5 || x === 1230.5
}

function furnish(kind: keyof typeof sizes, x: number, z: number, degrees = 0, color = 0x8d502f, label = "") {
  const [width, depth, height] = sizes[kind],
    angle = (degrees * Math.PI) / 180
  const y = Math.max(elevation(x, z), curbSupport(x, z))
  const object = { ...plot(x, z, width, depth, angle), y, angle, height, kind, color, label }
  furniture.push(object)
  return object
}

const red = 0xc23b3e,
  green = 0x24674d,
  blue = 0x285d84,
  yellow = 0xf2b844,
  pink = 0xe96882
// The boat landing and rose garden lookouts have open centre lines.
for (const angle of [
  1, 12, 24, 35, 43, 53, 61, 68, 76, 82, 98, 105, 114, 123, 132, 146, 157, 169, 180, 192, 203, 213, 224, 233,
  289, 298, 308, 319, 328, 339, 351,
]) {
  const a = (angle * Math.PI) / 180
  const p = lakeShore(a, 15.8),
    q = lakeShore(a + 0.05, 15.8)
  const face = (Math.atan2(-(Math.cos(a) ** 3) / 94, Math.sin(a) ** 3 / 122) * 180) / Math.PI
  furnish("lamp", q.x, q.z, face)
  if (angle % 3) furnish("bench", p.x, p.z, face)
  else furnish("tub", p.x, p.z, face, angle % 2 ? pink : yellow)
}
for (const [x, z, name, angle] of [
  [895, -185, "Burnham Lake", 0],
  [812, -171, "Boats", 0],
  [894, 114, "Rose Garden", 0],
  [732, -91, "Orchidarium", 0],
  [699, 66, "Children’s Park", 90],
  [1076, -106, "Melvin Jones", 0],
  [981, -229, "Skating Rink", 0],
  [795, -214, "Athletic Bowl", 180],
  [721, -181, "Bikes", 0],
  [693, 149, "Kisad Road", 90],
  [1129, 71, "Abanao Street", -90],
  [1233, -60, "Cathedral Steps", -90],
  [1172, -62, "Calderon Street", -90],
  [1101, 148, "Harrison Road", -90],
  [1094, 197, "Shanum Street", 180],
  [1207, 259, "Session Road", 0],
  [1230, -303, "Session Road", 0],
  [1064, 310, "Upper Market Lane", 180],
  [1331, 200, "Botanical Garden", -90],
  [1315, -239, "The Mansion", -90],
  [1456, 142, "Mines View", -90],
  [900, -297, "Baguio Dairy", 180],
  [1277, -339, "OUTLOOK DRIVE", -90],
  [1160, -337, "BURNHAM PARK", 90],
  [1210, -391, "SESSION ROAD", 0],
  [1207, 225, "UPPER SESSION", 180],
  [1024, 388, "Aurora Steps", 0],
  [1038, 471, "Sunrise Terrace", 0],
] as const)
  furnish("sign", x, z, angle, green, name)

for (const [x, z, d, c, name] of [
  [802, -190, 0, red, "Taho"],
  [871, -191, 0, yellow, "Ice Cream"],
  [899, -194, -25, blue, "Boats"],
  [932, -182, 12, green, "Kape"],
  [1008, -152, 90, red, "Puto Bumbong"],
  [724, 112, 7, yellow, "Fresh Corn"],
  [935, 150, -46, pink, "Ice Cream"],
  [999, 119, 72, green, "Taho"],
  [773, 97, -6, red, "Bikes"],
  [1130, -45, 10, yellow, "Habi"],
  [1196, -46, 0, red, "Kape"],
  [1210, 59, 90, green, "Sundays"],
  [1230, -105, -90, pink, "Taho"],
  [1230, -181, -90, red, "Puto Bumbong"],
  [1211, -251, 90, blue, "Kape"],
  [1192, 267, -90, green, "Habi"],
  [1101, 316, 0, blue, "Chimes"],
  [892, 257, 0, yellow, "Fresh Corn"],
  [1438, 217, 62, pink, "Ice Cream"],
  [1361, -226, 0, green, "Kape"],
  [616, -207, 0, red, "Habi"],
] as const)
  furnish("cart", x, z, d, c, name)
for (const [x, z, d, c] of [
  [804, -201, -9, green],
  [814, -202, 13, red],
  [863, -207, 0, blue],
  [907, -217, -22, yellow],
  [1017, -144, 24, green],
  [1028, -153, 12, red],
  [1018, 100, 31, pink],
  [1001, 113, 0, red],
  [837, 119, 23, yellow],
  [936, 103, 7, pink],
  [751, 144, 0, green],
  [720, 124, -19, blue],
  [712, -125, 19, red],
  [729, -121, 0, pink],
  [1208, -147, -90, green],
  [1208, -127, -90, red],
  [1232, -96, 90, red],
  [1232, -75, 90, yellow],
  [1126, -122, 90, green],
  [1125, -140, 90, pink],
  [932, 196, 0, red],
  [946, 196, 0, green],
  [1474, -194, 78, yellow],
  [1438, -213, -21, green],
  [1291, 212, 15, blue],
  [1515, 121, -39, red],
  [1508, 127, -32, green],
  [1323, 279, 12, yellow],
] as const)
  furnish("cafe", x, z, d, c)

// Lights, seasonal ribbons and staggered planters leave both footways free at the crossings.
for (const x of [1209.5, 1230.5]) {
  const face = x < 1220 ? 90 : -90
  for (const z of [
    -306, -270, -241, -213, -189, -144, -116, -91, -69, -33, -9, 14, 42, 64, 97, 122, 153, 171, 201, 227,
  ]) {
    furnish("lamp", x, z, face, green)
  }
  for (const z of [-263, -204, -87, -24, 48, 109, 165, 213]) furnish("tub", x, z, face, z % 2 ? yellow : pink)
  for (const z of [-222, -105, -15, 32, 115, 155, 219])
    if (!(x > 1220 && z === -105)) furnish("bench", x, z, face)
}
for (const [x, from, to] of [
  [690, -270, 180],
  [1103, -269, 180],
  [1121, -329, 230],
  [1294, -336, -178],
  [1473, -137, 88],
  [554, -210, 170],
]) {
  for (let z = from; z < to; z += 34) {
    if ([-284, -196, -162, -134, -52, 33, 78, 123, 185].some((a) => Math.abs(a - z) < 8)) continue
    furnish("lamp", x, z, 90)
  }
}
for (const z of [176, -275, 237])
  for (let x = 715; x < 1102; x += 34)
    if (Math.abs(x - 884) > 7 && (z !== 237 || x > 751)) furnish("lamp", x, z)
for (const z of [-284, -162, 78, 185]) {
  for (const s of [-1, 1]) furnish("signal", 1220 + 11.6 * s, z + 8 * s, s === 1 ? 0 : 180)
}
for (const z of [-47, -57])
  for (const x of [1138, 1147, 1158, 1167, 1183]) {
    furnish("easel", x, z, z === -47 ? 0 : 180, ((x + z) % 4) + 4)
  }
furnish("stage", 1175, -47, 0, green)
for (const [x, z, d] of [
  [1208, 96, 90],
  [1232, 37, -90],
  [1208, -29, 90],
  [1229, -136, -90],
  [1121, -82, -90],
  [1210, -193, 90],
  [1229, 137, -90],
  [1131, 192, 0],
])
  furnish("bicycle", x, z, d, red)
for (const [x, z, d, c] of [
  [1124, -297, 180, red],
  [1126, -399, 1, green],
  [1103, 93, 2, blue],
  [671, 43, 1, yellow],
  [1246, 249, 115, blue],
  [1311, -206, 179, red],
  [1492, -114, -4, green],
])
  furnish("jeep", x, z, d, c)
for (const [x, z, d] of [
  [1226, 144, 0],
  [1214, -200, 180],
  [1117, 161, 0],
  [1107, -135, 180],
  [1323, -170, 90],
  [1038, 237, -90],
  [1086, -419, 180],
  [1093, -417, 180],
  [1100, -419, 180],
  [676, -29, 180],
  [1469, -265, 0],
])
  furnish("taxi", x, z, d, 0xf4eee0)
for (const [x, z, d] of [
  [1085, 175, 0],
  [1101, 103, 90],
  [674, -101, -90],
  [1122, -307, -90],
  [1313, -194, -90],
  [1254, 253, -25],
])
  furnish("busStop", x, z, d, green, "Day Trip")
for (const [x, z, d, c, name] of [
  [1009, -212, -90, red, "Skate Hire"],
  [754, -183, 0, green, "Bikes"],
  [874, -240, 90, blue, "Fresh Corn"],
  [734, 2, 180, red, "Orchidarium"],
  [1065, 63, 0, yellow, "Kape"],
  [1290, -298, 90, pink, "Ice Cream"],
  [973, 303, -90, green, "Baguio 2600"],
  [1119, -364, 0, blue, "Day Trip"],
  [890, -453, 0, red, "Taho"],
] as const)
  furnish("kiosk", x, z, d, c, name)
for (const [x, z, d] of [
  [740, -186, 0],
  [767, -187, 0],
  [827, -192, 0],
  [1052, 50, 0],
  [1009, -203, 90],
  [1541, 109, -30],
])
  furnish("rack", x, z, d)
for (const [x, z] of [
  [869, 295],
  [899, 295],
  [922, 283],
  [958, 283],
  [1078, -97],
  [1078, -86],
  [1078, 13],
  [1078, 23],
  [1397, -259],
  [1397, -245],
  [1321, -66],
  [1321, -38],
])
  furnish("flag", x, z, 0, red)
for (const [x, z, d] of [
  [772, 43, -90],
  [703, -157, 90],
  [793, 145, 0],
  [958, 143, 180],
  [998, 36, 90],
  [993, -125, 90],
  [852, -205, 0],
  [1292, 26, -90],
  [1460, -42, 90],
  [1374, 238, 0],
  [1324, -268, 90],
])
  furnish("pergola", x, z, d)
furnish("statue", 884, 287, 0, 0x967144)

for (const [x, z] of [
  [871, 376],
  [913, 384],
  [942, 387],
  [978, 387],
  [1017, 387],
  [1046, 387],
  [1087, 387],
  [1121, 387],
  [1158, 381],
  [1191, 365],
  [844, 421],
  [876, 425],
  [908, 427],
  [944, 427],
  [973, 427],
  [1007, 427],
  [1055, 427],
  [1087, 427],
  [1120, 427],
  [1152, 426],
  [1195, 419],
  [841, 465],
  [877, 470],
  [924, 470],
  [961, 470],
  [1001, 470],
  [1023, 477],
  [1039, 477],
  [1060, 470],
  [1103, 470],
  [1141, 470],
  [1177, 466],
  [1215, 460],
])
  furnish("lamp", x, z)
for (const x of [1014, 1049]) {
  furnish("bench", x, 470)
  furnish("tub", x, 471.5, 0, pink)
}
furnish("easel", 952, 389, -15, green)
furnish("easel", 967, 390, 18, blue)
furnish("bicycle", 1155, 431, 5, yellow)
furnish("bicycle", 1167, 431, -10, red)
furnish("cafe", 997, 474, 9, green)
furnish("cafe", 976, 474, -12, yellow)
furnish("cart", 1070, 473, 0, red, "Taho")
