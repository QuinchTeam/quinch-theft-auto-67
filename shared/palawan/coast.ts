import { noise } from "../erosion.js"

type Oval = [x: number, z: number, rx: number, rz: number, angle?: number]
type Coast = { x: number; z: number; rx: number; rz: number; cos: number; sin: number }

function oval([x, z, rx, rz, angle = 0]: Oval): Coast {
  return { x, z, rx, rz, cos: Math.cos(angle), sin: Math.sin(angle) }
}

// The outlines are unions of headlands with cuts for lagoons and their
// entrances. Keep the contour analytic so even a narrow pass stays open
// when the server and terrain worker sample different grids.
function island(name: string, land: Oval[], cuts: Oval[] = []) {
  return { name, land: land.map(oval), cuts: cuts.map(oval) }
}

export const islands = [
  island("Miniloc", [
    [1134, -1190, 244, 180, -0.39], [1008, -1088, 94, 125, 0.26],
    [1248, -1287, 144, 136], [1323, -1108, 92, 64, 0.58], [1071, -1323, 87, 75],
  ], [
    // Big Lagoon, the hooked entrance and the smaller pool to its north.
    [1158, -1201, 106, 61, -0.56], [1224, -1285, 39, 72, 0.12],
    [1199, -1361, 17, 82, 0.35], [1045, -1099, 38, 51, 0.79],
    [1096, -1140, 50, 10, -0.66], [1256, -1035, 47, 35],
    [926, -1214, 70, 38, -0.58], [1341, -1236, 44, 25, 0.32],
  ]),
  island("Coron", [
    [2004, -1098, 302, 173, -0.28], [1838, -1065, 156, 175, -0.64],
    [2112, -1206, 223, 151, -0.42], [2224, -1040, 99, 149, 0.54],
    [1927, -909, 130, 71, 0.14], [2010, -1275, 95, 112, -0.25],
  ], [
    // A narrow reef separates the two basins. Its submerged passage has a solid roof.
    [1792, -1095, 76, 56, -0.35], [1948, -1095, 69, 51, 0.22],
    [1698, -1080, 85, 20, -0.1], [2113, -1171, 43, 87, -0.52],
    [2178, -957, 38, 63, -0.53], [2256, -1288, 72, 31, 0.42],
    [1989, -1298, 21, 109, 0.35], [1825, -905, 41, 61, 0.5],
  ]),
  island("Pangulasian", [
    [1545, -1703, 173, 147, -0.18], [1433, -1648, 94, 99, 0.65],
    [1651, -1769, 98, 65, -0.46], [1668, -1655, 97, 63, 0.5],
  ], [[1416, -1759, 49, 61, -0.18], [1740, -1717, 42, 56]]),
  island("Matinloc", [
    [733, -1681, 97, 244, -0.43], [666, -1793, 103, 102, 0.32],
    [808, -1536, 104, 65, -0.51], [811, -1700, 78, 86, 0.48],
  ], [
    [785, -1661, 49, 55, -0.32], [844, -1643, 47, 8, 0.31],
    [653, -1726, 39, 37, 0.42], [592, -1753, 61, 15, 0.41],
    [791, -1858, 66, 105, 0.42],
  ]),
  island("Malcapuya", [
    [2085, -1772, 212, 84, 0.21], [1939, -1849, 103, 49, 0.52],
    [2246, -1730, 105, 51, -0.31], [2271, -1782, 54, 32, 0.3],
  ], [[2107, -1875, 136, 52, 0.14], [2030, -1673, 96, 42, 0.09]]),
  island("Shimizu", [
    [1168, -1928, 113, 93, 0.7], [1234, -1918, 48, 79, 0.12], [1092, -1993, 66, 44, 0.35],
  ], [[1137, -1851, 58, 35, -0.28], [1180, -1987, 23, 68, -0.34]]),
  // Small islands interrupt the long crossings. Sand spits are deliberately
  // asymmetric, with several low shelves wide enough to beach a kayak.
  island("Entalula", [[888, -1398, 66, 29, 0.36], [918, -1368, 24, 31]]),
  island("Seven Stones", [[1513, -976, 60, 29, -0.61], [1475, -915, 19, 39, 0.35]]),
  island("Ditaytayan", [[1839, -2015, 59, 43, -0.1], [1919, -2038, 82, 13, -0.24]]),
  island("Banana", [[1779, -1434, 113, 33, -0.5], [1687, -1415, 37, 25, 0.2]]),
  island("Lagen", [[1421, -1430, 55, 51, -0.39], [1460, -1387, 19, 45, 0.66]]),
  island("Bulog Dos", [[2294, -1520, 38, 34], [2236, -1518, 22, 23], [2263, -1517, 39, 7, -0.08]]),
  island("Cadlao", [[1112, -847, 102, 46, -0.18], [1182, -881, 51, 37]], [[1128, -891, 41, 21]]),
  island("Dibutunay", [[987, -1760, 27, 22], [963, -1777, 38, 11, 0.53]]),
  island("CYC", [[2129, -811, 42, 22, 0.33], [2170, -805, 41, 10, -0.21]]),
  island("Sands of Linapacan", [[493, -1410, 67, 26, 0.44], [551, -1387, 39, 12, 0.04]]),
]

const cells = new Map<number, typeof islands>()
const cell = (n: number) => Math.floor(n / 96)
for (const site of islands) {
  const keys = new Set<number>()
  for (const { x, z, rx, rz, cos, sin } of site.land) {
    const w = Math.hypot(rx * cos, rz * sin) + 154
    const d = Math.hypot(rx * sin, rz * cos) + 154
    for (let i = cell(x - w); i <= cell(x + w); i++)
      for (let j = cell(z - d); j <= cell(z + d); j++) keys.add(i + j * 64)
  }
  for (const key of keys) {
    const group = cells.get(key)
    if (group) group.push(site)
    else cells.set(key, [site])
  }
}

function contour(shapes: Coast[], x: number, z: number) {
  let best = -Infinity
  for (const o of shapes) {
    const dx = x - o.x, dz = z - o.z
    const u = (dx * o.cos + dz * o.sin) / o.rx
    const v = (dz * o.cos - dx * o.sin) / o.rz
    const r2 = u * u + v * v
    const r = Math.sqrt(r2)
    // First-order distance in metres at the waterline. Cap the interior
    // radius so a long, narrow point never produces an inland needle.
    const slope = Math.sqrt((u / o.rx) ** 2 + (v / o.rz) ** 2)
    const distance = r < 0.001 ? Math.min(o.rx, o.rz) : (r - r2) / slope
    best = Math.max(best, Math.min(distance, Math.min(o.rx, o.rz) * (1 - r * 0.55)))
  }
  return best
}

export function nearIslands(x: number, z: number) {
  return x > 285 && x < 2540 && z < -662 && z > -2220
}

// Measure how far the water lies inside the uncut headlands. Even a
// deep lagoon has little fetch behind the limestone rim. Fade smoothly
// through the entrance so hulls do not snap as they clear a gate.
export function lagoonShelter(x: number, z: number) {
  if (!nearIslands(x, z)) return 0
  const group = cells.get(cell(x) + 64 * cell(z))
  if (!group) return 0
  let depth = 0
  for (const island of group) {
    if (island.cuts.length) depth = Math.max(depth, contour(island.land, x, z))
  }
  const t = Math.min(1, depth / 29)
  return 0.84 * t * t * (3 - 2 * t)
}

// The offshore contour bottoms out once the seabed reaches the deep plain.
// No distant contour can mask another district's mainland shoreline.
export function islandShore(x: number, z: number) {
  const group = cells.get(cell(x) + 64 * cell(z))
  if (!group) return -115
  const u = x + 8 * noise(x, z, 48) + 3.1 * noise(z, x, 19)
  const v = z + 9 * noise(z, x, 53) + 2.6 * noise(x, z, 15)
  let coast = -124
  for (const site of group) {
    const edge = contour(site.land, u, v)
    if (edge > coast) coast = Math.max(coast, Math.min(edge, -contour(site.cuts, u, v)))
  }
  coast += 1.34 * noise(x, z, 7.4) + 0.37 * noise(z, x, 2.9)

  // Sheltered half-moon strand in front of the hotel. The timber jetty
  // meets a known tide line even as the western point curves back out.
  if (Math.abs(x - 1540) < 120 && z > -1650 && z < -1460) {
    const t = Math.max(0, Math.min(1, (120 - Math.abs(x - 1540)) / 53, (z + 1650) / 48, (-1460 - z) / 40))
    coast += (-1558 + 0.00137 * (x - 1540) ** 2 - z - coast) * t * t * (3 - 2 * t)
  }
  return Math.max(-115, coast)
}

export function onPalawan(x: number, z: number) {
  return nearIslands(x, z) && islandShore(x, z) > 0
}
