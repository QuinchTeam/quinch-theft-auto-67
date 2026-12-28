import { bends, grid, type Route } from "../baguio/roads.js"
import { groundRelief } from "../erosion.js"
import { projection, segments } from "../paths.js"
import { lotDistance, type Rectangle } from "../plots.js"
import { smooth } from "../geography.js"

export type Survey = { x: number; z: number; y: number }
export type TerraceRoad = Route & { points: Survey[] }
type Control = [x: number, z: number, height: number]

export function stations(points: Survey[]) {
  let length = 0
  const spans = segments([points]).map((p, i) => {
    const start = length
    const size = Math.sqrt(p.length2)
    length += size
    return { ...p, start, size, y: points[i].y, rise: points[i + 1].y - points[i].y }
  })
  function at(distance: number) {
    const s = spans.find((p) => p.start + p.size >= distance) ?? spans[spans.length - 1]
    const t = Math.max(0, Math.min(1, (distance - s.start) / s.size))
    return { x: s.x + t * s.dx, z: s.z + t * s.dz, y: s.y + s.rise * t }
  }
  function control(distance: number): Control {
    const { x, z, y } = at(distance)
    return [x, z, y]
  }
  return { at, length, spans, control }
}

// Survey the turn-offs on the road itself. The same exits cut the rails
// and define the first and last points of every neighbourhood street.
export function contours(descent: Survey[]) {
  const roads: TerraceRoad[] = []
  const drive = stations(descent)
  const exit = drive.control
  function street(name: string, width: number, ...via: Control[]) {
    const points = bends(via)
    const route: TerraceRoad = { name, width, walk: 1.83, style: "street", points }
    roads.push(route)
    return stations(points)
  }
  const skyline = street(
    "Pinecrest Drive",
    8.8,
    exit(53),
    [1214, 562, 102.4],
    [1164, 569, 98.5],
    [1100, 565, 95.3],
    [1037, 559, 91.1],
    [980, 563, 87.4],
    [947, 590, 82.1],
    [948, 623, 78.3],
    [975, 642, 73.1],
    [1027, 623, 68.2],
    [1083, 615, 65.4],
  )
  street(
    "Mirador Crescent",
    9.6,
    exit(217),
    [1400, 570, 80.4],
    [1432, 596, 74],
    [1481, 599, 66.5],
    [1535, 615, 62.1],
    [1524, 657, 57],
    [1486, 671, 53.4],
    [1420, 648, 49.3],
    [1367, 631, 43.8],
    [1336, 640, 38.4],
    exit(789),
  )
  const valley = street(
    "Magnolia Boulevard",
    10.8,
    exit(1010),
    [1102, 710, 19.7],
    [1150, 747, 16.3],
    [1202, 754, 16.8],
    [1250, 739, 19.2],
    [1307, 747, 21.1],
    [1365, 780, 16.8],
    [1388, 826, 8.4],
    [1388, 854, 8],
    [1388, 880, 8],
  )
  street(
    "Jasmine Row",
    8.4,
    [1100, 880, 8],
    [1100, 845, 8],
    [1105, 806, 9.3],
    [1133, 771, 13.5],
    valley.control(91),
  )
  street(
    "Hibiscus Close",
    8.4,
    [1244, 880, 8],
    [1244, 845, 8],
    [1221, 806, 11.2],
    [1225, 774, 14.6],
    valley.control(166),
  )
  const outlook = street(
    "Pacific Outlook",
    9.8,
    exit(448),
    [1615, 631, 57.8],
    [1648, 653, 51.2],
    [1656, 707, 41.7],
    [1642, 756, 32.2],
    [1607, 792, 24.2],
    [1547, 810, 14.3],
    [1532, 836, 9.2],
    [1532, 848, 8],
    [1532, 880, 8],
  )
  street(
    "Palm Vista",
    8.8,
    exit(651),
    [1432, 771, 41.5],
    [1458, 792, 34.7],
    [1502, 788, 30.5],
    [1541, 772, 28.8],
    outlook.control(outlook.length - 114),
  )
  street(
    "Orchid Lane",
    8.2,
    [1660, 880, 8],
    [1660, 850, 8],
    [1647, 826, 10.5],
    [1611, 819, 17],
    outlook.control(outlook.length - 114),
  )
  street(
    "Laurel Place",
    8.1,
    exit(1216),
    [993, 794, 8.9],
    [1035, 785, 11.1],
    [1073, 765, 12.6],
    valley.control(40),
  )
  const turning = skyline.at(skyline.length)
  return { roads, drive, turning }
}

type Span = ReturnType<typeof stations>["spans"][number] & { route: number }
export function ribbons(roads: TerraceRoad[]) {
  const index = grid<Span>(22)
  for (const [route, road] of roads.entries())
    for (const s of stations(road.points).spans)
      index.add(s.x + s.dx / 2, s.z + s.dz / 2, Math.abs(s.dx) / 2 + 24, Math.abs(s.dz) / 2 + 24, {
        ...s,
        route,
      })
  const gap = new Float64Array(roads.length)
  const levels = new Float64Array(roads.length)
  function cut(x: number, z: number) {
    gap.fill(Infinity)
    let best = 24 * 24,
      main = -1
    for (const s of index.near(x, z)) {
      const t = projection(s, x, z)
      const distance = (s.x + t * s.dx - x) ** 2 + (s.z + t * s.dz - z) ** 2
      if (distance >= gap[s.route]) continue
      gap[s.route] = distance
      levels[s.route] = s.y + s.rise * t
      if (distance < best) {
        best = distance
        main = s.route
      }
    }
    // Blend surveys through a junction so its diagonal has no vertical step.
    let sum = 0,
      total = 0,
      edge = Infinity
    if (main >= 0)
      for (let i = 0; i < roads.length; i++) {
        if (gap[i] >= 24 * 24) continue
        const w = (1 - smooth(50, 576, gap[i])) / (42 + gap[i])
        total += w
        sum += levels[i] * w
        edge = Math.min(edge, Math.sqrt(gap[i]) - roads[i].width / 2 - roads[i].walk)
      }
    return {
      distance: main >= 0 ? Math.sqrt(best) : Infinity,
      y: total > 0 ? sum / total : 0,
      road: roads[main],
      edge,
    }
  }
  return cut
}

// Fit one continuous hillside to the roads and building pads. A one-time
// relaxation spreads the rise between switchbacks over the entire available
// bank, instead of stacking separate abrupt embankments against one another.
export function hillside(roads: TerraceRoad[], descent: Survey[], sites: (Rectangle & { y: number })[]) {
  const size = 4,
    originX = 896,
    originZ = 408,
    cols = 201,
    rows = 113
  const nodes = new Float32Array(cols * rows)
  const fixed = new Uint8Array(nodes.length)
  const X = (i: number) => originX + i * size
  const Z = (j: number) => originZ + j * size
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = X(i),
        z = Z(j)
      const crest = 101 - 68 * smooth(1230, 1690, x)
      const base = 8 + (crest - 8) * (1 - smooth(493, 843, z))
      nodes[j * cols + i] = base
    }
  function pin(p: Survey, r: number, inside: (x: number, z: number) => boolean) {
    const col = (p.x - originX) / size,
      row = (p.z - originZ) / size,
      n = r / size
    for (let j = Math.max(1, Math.ceil(row - n)); j < rows - 1 && j <= row + n; j++) {
      for (let i = Math.max(1, Math.ceil(col - n)); i < cols - 1 && i <= col + n; i++) {
        if (!inside(X(i), Z(j))) continue
        const k = j * cols + i
        fixed[k] = 1
        nodes[k] = p.y
      }
    }
  }
  for (const p of sites) pin(p, Math.hypot(p.width, p.depth) / 2, (x, z) => lotDistance(p, x, z) <= 0.75)
  for (const road of [...roads, { points: descent, width: 20, walk: 3.6 }]) {
    const path = stations(road.points)
    const r = road.width / 2 + road.walk
    for (let i = 0; i < path.length; i += 2.5) {
      const p = path.at(i)
      pin(p, r, (x, z) => (x - p.x) ** 2 + (z - p.z) ** 2 < r * r)
    }
  }
  for (let pass = 0; pass < 73; pass++) {
    for (let j = 1; j < rows - 1; j++)
      for (let i = 1; i < cols - 1; i++) {
        const k = j * cols + i
        if (fixed[k]) continue
        const mean = (nodes[k - 1] + nodes[k + 1] + nodes[k - cols] + nodes[k + cols]) * 0.25
        nodes[k] += 1.63 * (mean - nodes[k])
      }
  }
  for (let j = 1; j < rows - 1; j++)
    for (let i = 1; i < cols - 1; i++) {
      const x = X(i),
        z = Z(j)
      nodes[j * cols + i] += 1.04 * Math.sin(x * 0.052 + z * 0.041) + 0.73 * Math.cos(z * 0.078 - x * 0.048)
    }
  return (x: number, z: number, base: number) => {
    const u = (x - originX) / size,
      v = (z - originZ) / size,
      i = Math.floor(u),
      j = Math.floor(v)
    const a = u - i,
      b = v - j,
      k = j * cols + i
    const height =
      (1 - b) * (nodes[k] * (1 - a) + nodes[k + 1] * a) +
      b * (nodes[k + cols] * (1 - a) + nodes[k + cols + 1] * a)
    // The unbuilt saddle east of the Baguio approach can borrow a longer
    // transition without disturbing the houses along Ridge Road.
    const saddle = smooth(1250, 1330, x) * (1 - smooth(1480, 1565, x))
    const edge =
      smooth(900, 933, x) * (1 - smooth(1666, 1690, x)) * smooth(505 - 94 * saddle, 537 - 6 * saddle, z)
    return base + (height + groundRelief(x, z, 0.31) - base) * edge
  }
}
