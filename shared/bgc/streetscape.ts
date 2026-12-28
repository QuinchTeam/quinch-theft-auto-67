import { plot } from "../plots.js"
import { curbSupport } from "../curbs.js"
import { FORDS, riverHalfWidth, riverX } from "../geography.js"
import { eastEnd, riverLinks, sideWidth } from "../metro/crossings.js"
import {
  avenues,
  cityY,
  avenuesNS,
  streets,
  streetsEW,
  atDistance,
  descentLanes,
  skyline,
  parkwayLength,
  campLanes,
  pathLength,
  highStreet,
} from "./roads.js"
import { parks, portal } from "./blocks.js"

const sizes = {
  lamp: [0.36, 0.36, 7.4],
  signal: [0.45, 0.45, 6.6],
  board: [3.4, 0.64, 3],
  palm: [0.84, 0.84, 9.8],
  rain: [1, 1, 7],
  bench: [4.6, 1, 1.11],
  box: [6, 2.9, 0.82],
  stop: [8.8, 2.3, 3.6],
  line: [0.26, 0.26, 1.1],
  bike: [3.5, 1.52, 1.5],
  taxi: [2.1, 4.7, 1.68],
  van: [2.3, 5.3, 2.35],
  shuttle: [2.6, 10, 3.5],
  kiosk: [5.2, 3.5, 3.7],
  news: [1.8, 1, 2.5],
  arch: [0.5, 0.5, 5],
  flower: [3.2, 3.2, 1.2],
  marble: [4, 4, 2.3],
  bin: [1.36, 0.78, 1.18],
  monolith: [3.7, 1.3, 5],
  shade: [4.2, 4.2, 3],
  key: [1.2, 1, 1.5],
  fountain: [1, 1, 0.25],
  grove: [11.35, 4.25, 1.35],
} as const
export type Fixture = keyof typeof sizes
export type StreetItem = ReturnType<typeof plot> & {
  kind: Fixture
  y: number
  angle: number
  top: number
  label: string
  variant: number
}
export const streetItems: StreetItem[] = []
const west = -Math.PI / 2,
  east = Math.PI / 2,
  north = Math.PI
function place(kind: Fixture, x: number, z: number, angle = 0, label = "", variant = 0) {
  const [w, d, h] = sizes[kind]
  const y = Math.max(cityY, curbSupport(x, z))
  streetItems.push({ ...plot(x, z, w, d, angle), kind, angle, y, top: h, label, variant })
}

// The long axis of the garden stays free for an uninterrupted 960 metre stroll.
for (let i = 0; i < avenues.length; i++) {
  const x = avenues[i],
    road = avenuesNS[i],
    hw = road.width / 2
  for (let j = 0; j < streets.length; j++) {
    const z = streets[j],
      cross = streetsEW[j]
    const wide = i === 4 || j === 4
    const name = j === 4 && i >= 2 ? "High Street" : cross.name
    for (const side of [-1, 1]) {
      if (wide || ((i + j) % 2 === 0 && j > 0 && j < 8)) {
        // The west corners of First Avenue frame the full bridge deck.
        // The narrower city street starts across the junction.
        const link = x === eastEnd && side < 0 ? riverLinks.find((b) => b.z === z) : undefined
        const offset = link ? sideWidth(link) + 1.2 : cross.width / 2 + 1.8
        place("signal", x + side * (hw + 1.2), z - side * offset, side === 1 ? 0 : north, name, i)
        if (wide)
          place("signal", x + side * (hw + 1.2), z + side * offset, side === 1 ? west : east, road.name, j)
      }
      if (j === 8) continue
      const sign = side === 1 ? west : east,
        v = x + side * (hw + 2)
      const high = j === 3 || j === 4
      for (const u of [26, 80]) place("lamp", v, z + u, sign, road.name, i)
      for (const u of high ? (j === 3 ? [41, 69] : [38, 63]) : [18, 43, 72, 95]) {
        if (i === 4 && side < 0 && j === 3 && u === 69) continue
        place(i === 4 || i === 0 || i === 9 ? "palm" : "rain", v, z + u, sign, "", u + i + j)
      }
      if (!high && (j + 2 * i + side + 3) % 4 === 0) {
        place("stop", v, z + 55, sign, road.name, i)
      } else if (i === 4 || i === 7) {
        place("bench", v, z + 53, sign)
        place("bin", v, z + 58, sign)
      } else if ((i + j + side) % 3 === 1) {
        place("bike", v, z + 54, sign)
      } else place("box", v, z + 54, sign, "", i + j)
    }
  }
}
for (let j = 0; j < streets.length; j++) {
  if (j === 4) continue
  const z = streets[j]
  for (let i = 0; i < avenues.length - 1; i++) {
    const x = (avenues[i] + avenues[i + 1]) / 2
    for (const s of [-1, 1]) {
      const v = z + s * (streetsEW[j].width / 2 + 2.1),
        angle = s === 1 ? 0 : north
      for (const u of [-40, 40]) place(j === 8 ? "palm" : "rain", x + u, v, angle, "", i + j)
      for (const u of [-24, 24]) place("lamp", x + u, v, angle)
      if ((i + j + s) % 3 === 1) place("bench", x - 13, v, angle)
      if ((i + 2 * j + s) % 4 === 0) place("news", x + 12, v, angle)
    }
  }
}
for (let block = 2; block < 9; block++) {
  const x = (avenues[block] + avenues[block + 1]) / 2
  const length = (avenues[block + 1] - avenues[block]) / 2
  for (const side of [-1, 1]) {
    const angle = side < 0 ? north : 0
    const atPortal = block === 4 && side === 1
    // Frame the Portal and the play fountain without blocking their approaches.
    for (const off of [-21, 21]) {
      if (atPortal && off < 0) continue
      if (block === 2 || block === 6 || block === 8) {
        if (Math.sign(off) !== side) continue
      }
      place(
        "grove",
        x + off,
        highStreet + side * (block === 5 ? 10.3 : 8.45),
        angle,
        "",
        block * 4 + (off > 0 ? 1 : 0) + (side > 0 ? 2 : 0),
      )
    }
    for (const off of [-42, -14, 14, 42]) {
      if (atPortal && off === -14) continue
      place("palm", x + off, highStreet + side * 18, angle, "", block + off)
    }
    for (const off of [-35, -8, 8, 35]) {
      if (atPortal && off < 0) continue
      place("box", x + off, highStreet + side * 11, angle, "", block)
      place("bench", x + off, highStreet + side * 8.7, angle)
    }
    for (const off of [-31, 31]) {
      if (atPortal && off < 0) continue
      place("rain", x + off, highStreet + side * 17, angle, "", block + off)
    }
    if (block !== 5 && block !== 4 && block !== 8)
      place("kiosk", x + side * 22, highStreet + side * 24, angle, side > 0 ? "Halo Halo" : "Zest", block)
    if (block === 4 || block === 5 || block === 8) {
      for (const k of [-1, 1]) place("shade", x + k * 30, highStreet + side * 24, angle, "", block)
    }
    const u = x + side * (length - 18.5)
    if (!(block === 3 && side === 1))
      place(
        "board",
        u,
        highStreet + side * 15,
        side > 0 ? west : east,
        block === 4 ? "Bonifacio" : "High Street",
        block,
      )
  }
  for (const s of [-1, 1]) {
    const edge = x + s * (length - avenuesNS[block + (s > 0 ? 1 : 0)].width / 2 - 5.5)
    for (const k of [-6, -4, -2, 2, 4, 6]) place("line", edge, highStreet + k)
  }
}
place("key", 936, 1297, 0, "PLAY")
place("key", 1172, 1311, north, "JETS")
place("key", 764, 1034, north, "SPIN")
place("monolith", 985, 1309, west, "High Street")
place("monolith", 1640, 1331, west, "Bonifacio")
place("board", portal.x + 4, portal.z + 3, west, "The Portal")
for (let i = 0; i < 6; i++) {
  const p = parks[i]
  for (const side of [-1, 1]) {
    for (const k of [-31, -16, 0, 16, 31])
      place(i === 2 || i === 4 ? "palm" : "rain", p.x + side * 41, p.z + k, 0, "", i + k)
    place("bench", p.x + side * 36, p.z, side < 0 ? east : west)
    place("board", p.x + side * 26, p.z + side * 34, side > 0 ? north : 0, p.name, i)
    for (const s of [-1, 1]) {
      place("bench", p.x + s * 16, p.z + side * 35, side < 0 ? north : 0)
      place("rain", p.x + s * 8, p.z + side * 34, 0, "", 13 * i + side + s)
      if (i === 0 || i === 2 || i === 4) {
        place("flower", p.x + s * 18, p.z + side * 17, 0, "", i)
        place("rain", p.x + s * 23, p.z + side * 21, 0, "", 16 * i - side)
        place("box", p.x + s * 27, p.z + side * 6.43, side < 0 ? north : 0)
        place("bench", p.x + s * 27, p.z + side * 3.9, side < 0 ? north : 0)
      }
    }
  }
}
// Parked service vehicles have no illuminated roof key.
for (const [x, z, angle, kind] of [
  [899, 977, east, "van"],
  [877, 977, east, "taxi"],
  [938, 1372, 0, "taxi"],
  [938, 1391, 0, "van"],
  [1292, 1523, west, "taxi"],
  [1514, 1706, 0, "van"],
  [1556, 912, 0, "shuttle"],
  [1556, 951, 0, "shuttle"],
  [1628, 924, 0, "van"],
  [846, 1485, 0, "taxi"],
  [612, 1741, east, "taxi"],
  [686, 949, 0, "taxi"],
] as const)
  place(kind, x, z, angle)

export const highwayRails: ReturnType<typeof plot>[] = []
// Reflectors mark the shallow channel through the two river crossings.
export const fordMarkers = FORDS.flatMap((z, i) =>
  [-1, 1].flatMap((side) =>
    Array.from({ length: 11 }, (_, n) => ({
      x: riverX(z) + ((n - 5) * (riverHalfWidth(z) + 2)) / 5,
      z: z + side * (i === 0 ? 4.6 : 5.3),
    })),
  ),
)
export const motorwaySigns: {
  x: number
  z: number
  angle: number
  label: string
  side: number
  sub: string
}[] = []
// A pair of faces on each weathered service-road marker. The final turn
// goes to the breach, while through traffic can still reach the north ford.
export const ridgeBoards = [
  { x: 1208, z: 365, angle: Math.PI, front: "Tip turn", back: "City ascent" },
  { x: 835, z: 373, angle: 1.62, front: "Service turn", back: "City east" },
  { x: 789, z: 402, angle: 0.84, front: "Tip west", back: "City east" },
  { x: 729, z: 410, angle: Math.PI / 2, front: "No through road", back: "Service east" },
  { x: 592, z: 378, angle: 1.84, front: "Tip gate", back: "Service east" },
  { x: 584, z: 388, angle: Math.PI, front: "Fork east", back: "No through road" },
  { x: 563, z: 369, angle: -1.01, front: "Gate ahead", back: "North ford" },
]
for (const side of [-1, 1]) {
  for (let i = 54; i < parkwayLength - 92; i += 6) {
    const a = atDistance(descentLanes, i, 13.2 * side),
      b = atDistance(descentLanes, i + 6, 13.2 * side)
    if (skyline.exit((a.x + b.x) / 2, (a.z + b.z) / 2)) continue
    highwayRails.push(
      plot(
        (a.x + b.x) / 2,
        (a.z + b.z) / 2,
        Math.hypot(b.x - a.x, b.z - a.z) + 0.09,
        0.3,
        Math.atan2(b.z - a.z, b.x - a.x),
      ),
    )
  }
}
for (const [path, s, side, label, sub] of [
  [descentLanes, 92, 1, "BGC", "Skyline Parkway  /  1.2 km"],
  [descentLanes, 161, -1, "Baguio", "Ridge Road   /   Market"],
  [descentLanes, 380, 1, "East Bend", "Slow   /   45 km/h"],
  [descentLanes, 610, -1, "Skyline Parkway", "Baguio   /   Pantalan"],
  [descentLanes, 736, 1, "Bonifacio Global City", "5th Avenue   /   Straight"],
  [descentLanes, 1070, -1, "Baguio", "Mountain ascent"],
  [descentLanes, 1185, 1, "Ernesto Global City", "High Street via 5th Ave"],
  [campLanes, 25, 1, "Camp Drive", "South ford   /   Baguio"],
  [campLanes, 412, 1, "Kennon Road", "Baguio   /   BGC"],
  [campLanes, 613, 1, "South ford", "Shallow crossing   /   Slow"],
  [campLanes, pathLength(campLanes) - 74, -1, "Camp", "Via Camp Drive"],
] as const) {
  const p = atDistance(path, s, (path === descentLanes ? 12 : 5.85) * side)
  motorwaySigns.push({ ...p, side, label, sub })
}
// Continuous directions on the route from Victory Circle to the city grid.
for (const [x, z, label, sub] of [
  [1231, 231, "BGC   ↑", "Skyline Parkway  /  via Magsaysay"],
  [1228, 323, "BGC   ↑", "Continue on Ridge Road"],
  [1232, 477, "5th Avenue   ↑", "Skyline Parkway   /   1.3 km"],
  [970, 968, "High Street   ↑", "28th Street  /  350 m"],
] as const)
  motorwaySigns.push({ x, z, angle: Math.PI / 2, side: 1, label, sub })
