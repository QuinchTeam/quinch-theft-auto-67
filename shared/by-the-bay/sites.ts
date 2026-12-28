import { plot } from "../plots.js"
import type { Solid } from "../baguio/city.js"
import { bayCarousel, bayShip, baySwing, moaEye, parkDeck, rideStations } from "./layout.js"

export const byTheBaySolids: Solid[] = []
function solid(x: number, z: number, width: number, depth: number, height: number, angle = 0) {
  byTheBaySolids.push({
    ...plot(x, z, width, depth, angle),
    y: parkDeck + height,
    bottom: -Infinity,
    climb: false,
  })
}

// Continuous guardrails bound the low parts of each moving attraction.
// The street and seawall promenades stay open on both sides of the park.
export const fences = [
  { x: 2357, z: 1180, width: 56, depth: 170 },
  { x: moaEye.x, z: moaEye.z, width: 18, depth: 38 },
  { x: bayShip.x, z: bayShip.z, width: 15, depth: 45 },
]
for (const { x, z, width, depth } of fences) {
  for (const s of [-1, 1]) {
    solid(x + (s * width) / 2, z, 0.21, depth, 1.84)
    solid(x, z + (s * depth) / 2, width, 0.21, 1.84)
  }
}
export const circles = [
  { ...bayCarousel, radius: 12.3 },
  { ...baySwing, radius: 13.4 },
]
for (const { x, z, radius } of circles) {
  for (let i = 0; i < 24; i++) {
    const angle = ((i + 0.5) * Math.PI) / 12
    const r = radius * Math.cos(Math.PI / 24)
    solid(
      x + r * Math.cos(angle),
      z + r * Math.sin(angle),
      0.17,
      2 * radius * Math.sin(Math.PI / 24),
      1.84,
      angle,
    )
  }
  solid(x, z, 2.7, 2.7, 9)
}
for (const gate of rideStations) {
  for (const s of [-1, 1]) solid(gate.x + 1.76, gate.z + s * 2.85, 0.48, 0.48, 4.4)
}
for (const s of [-1, 1]) solid(2327, 1320 + s * 8.2, 1.24, 1.24, 8)
solid(2335, 1178, 10.2, 20, 1.18)
solid(moaEye.x, moaEye.z, 10.1, 7.6, 0.71)

export const stalls = [
  [2325.5, 1117, "BUKO", -1],
  [2325.5, 1163, "TICKETS", -1],
  [2325.5, 1193, "POPCORN", -1],
  [2325.5, 1235, "MANGO", -1],
  [2331, 1282, "HALO HALO", 1],
  [2331, 1293, "BBQ", 1],
  [2331, 1304, "FISH BALLS", 1],
  [2383, 1299, "ICE CREAM", -1],
  [2383, 1288, "BUKO", -1],
  [2331, 1336, "TICKETS", 1],
  [2331, 1347, "CHURROS", 1],
  [2349, 1371, "TICKETS", -1],
  [2349, 1389, "CORN", -1],
  [2383, 1362, "MANGO", -1],
  [2383, 1373, "HALO HALO", -1],
  [2383, 1384, "BBQ", -1],
  [2383, 1395, "FISH BALLS", -1],
  [2330, 1449, "COTTON CANDY", 1],
  [2330, 1420, "POPCORN", 1],
  [2330, 1471, "BUKO", 1],
  [2383, 1514, "ICE CREAM", -1],
  [2383, 1525, "CALAMANSI", -1],
  [2383, 1536, "CORN", -1],
] as const
for (const [x, z] of stalls) solid(x, z, 3.4, 5.05, 3.7)

export const gardens: [number, number][] = []
export const tables: [number, number][] = []
export const lightRows: [number, number, number][] = []
for (const [x, z] of [
  [2331, 1083],
  [2380, 1083],
  [2325, 1139],
  [2325, 1213],
  [2325, 1256],
  [2331, 1272],
  [2383, 1274],
  [2346, 1305],
  [2373, 1305],
  [2384, 1312],
  [2346, 1335],
  [2373, 1335],
  [2384, 1328],
  [2331, 1359],
  [2348, 1353],
  [2383, 1348],
  [2331, 1399],
  [2348, 1408],
  [2383, 1408],
  [2331, 1431],
  [2378, 1431],
  [2378, 1454],
  [2378, 1477],
  [2331, 1489],
  [2383, 1496],
  [2343, 1505],
  [2343, 1528],
  [2343, 1551],
  [2383, 1555],
]) {
  gardens.push([x, z])
  solid(x, z, 2.55, 2.55, 0.72)
  solid(x, z, 0.52, 0.52, 6.65)
}
for (const [x, z] of [
  [2339, 1280],
  [2339, 1294],
  [2339, 1305],
  [2339, 1338],
  [2339, 1348],
  [2376.7, 1362],
  [2376.7, 1377],
  [2376.7, 1392],
  [2339, 1420],
  [2360, 1420],
  [2372, 1440],
  [2372, 1463],
  [2342, 1483],
  [2363, 1483],
  [2376, 1516],
  [2376, 1531],
]) {
  tables.push([x, z])
  solid(x, z, 2.6, 2.6, 0.94)
}
export const benches = [
  [2332, 1089],
  [2378, 1089],
  [2348, 1271],
  [2370, 1271],
  [2346, 1311],
  [2371, 1311],
  [2346, 1329],
  [2371, 1329],
  [2332, 1372],
  [2332, 1384],
  [2348, 1413],
  [2378, 1413],
  [2332, 1436],
  [2377, 1440],
  [2377, 1481],
  [2344, 1497],
  [2343, 1513],
  [2343, 1537],
  [2334, 1556],
  [2377, 1556],
] as const
for (const [x, z] of benches) solid(x, z, 3.67, 0.86, 1.04)
export const directions = [
  [2335, 1313, "BAY COASTER", 1],
  [2335, 1327, "MOA EYE", -1],
] as const
for (const [x, z] of directions) solid(x, z, 0.23, 0.23, 4.7)
for (const [x, a, b] of [
  [2324, 1076, 1154],
  [2324, 1202, 1267],
  [2388, 1076, 1267],
  [2342, 1275, 1281],
  [2342, 1295, 1308],
  [2378, 1275, 1308],
  [2342, 1332, 1362],
  [2378, 1332, 1356],
  [2334, 1362, 1404],
  [2334, 1412, 1453],
  [2334, 1467, 1484],
  [2386, 1412, 1484],
  [2334, 1496, 1560],
  [2386, 1496, 1560],
]) {
  const n = Math.ceil((b - a) / 18)
  for (let i = 0; i < n; i++) {
    const z = a + ((b - a) * i) / n
    lightRows.push([x, z, (b - a) / n])
    solid(x, z, 0.16, 0.16, 5.6)
  }
  solid(x, b, 0.16, 0.16, 5.6)
}
