import type { Solid } from "../baguio/city.js"
import type { Basin } from "../basins.js"
import { plot } from "../plots.js"
import { buildingsBGC } from "./blocks.js"

export const condominium = buildingsBGC.find((b) => b.name === "Bonifacio Grand")!
const { x: cx, y: base, z: cz, podium, width, depth } = condominium
export const grandTower = { x: 0, z: 17.5, w: 68, d: 22 }
export const grandStair = { from: -23, to: 1, half: 3.6, risers: 80 }
export const grandLobby = { half: 10, door: 4.9, ceiling: 7.8 }
export const poolDeck = { x: 19, z: -13, rx: 12.5, rz: 5, steps: 6, tread: 0.52, rise: 0.3 }
export const grandPool: Basin = {
  x: cx + poolDeck.x,
  z: cz + poolDeck.z,
  rx: poolDeck.rx,
  rz: poolDeck.rz,
  level: base + podium - 0.09,
  bed: base + podium - poolDeck.steps * poolDeck.rise,
  shape: "rectangle",
}

type Slab = { x: number; z: number; w: number; d: number; top: number }
export const terrace: Slab[] = []
export const wetSteps: Slab[] = []
export const grandSolids: Solid[] = []

function solid(x: number, z: number, w: number, d: number, top: number, bottom = -Infinity, climb = false) {
  grandSolids.push({ ...plot(cx + x, cz + z, w, d), y: base + top, bottom: base + bottom, climb })
}

// The same pieces cut the real pool and staircase out of the podium in
// the renderer and in the collision map. No hidden roof crosses either void.
function slab(left: number, right: number, front: number, back: number, top = podium, bottom = -Infinity) {
  const x = (left + right) / 2,
    z = (front + back) / 2
  const w = right - left,
    d = back - front
  const dry = top === podium
  const pieces = dry ? terrace : wetSteps
  pieces.push({ x, z, w, d, top })
  solid(x, z, w, d, top, bottom, dry)
}

const w = width / 2,
  d = depth / 2
const { from, to, half } = grandStair
const { half: lobby, door, ceiling } = grandLobby
slab(-w, w, to, d)
slab(-w, -half, from, to)
slab(-w, -lobby, -d, from)
slab(lobby, w, -d, from)
slab(-lobby, lobby, -d, from, podium, ceiling)
for (const side of [-1, 1]) solid((side * (lobby + door)) / 2, -d + 0.2, lobby - door, 0.4, ceiling)

// Walk on a continuous slope beneath the tread noses. This also works
// in reverse, with long network ticks and for saved positions mid-flight.
grandSolids.push({
  ...plot(cx, cz + (from + to) / 2, to - from, half * 2, Math.PI / 2),
  y: base + podium / 2,
  bottom: -Infinity,
  slope: podium / (to - from),
})

const p = poolDeck
let left = half,
  right = w,
  front = from,
  back = to
for (let i = 0; i <= p.steps; i++) {
  const y = podium - i * p.rise
  if (i === p.steps) {
    slab(left, right, front, back, y)
    break
  }
  const u = p.rx - i * p.tread,
    v = p.rz - i * p.tread
  slab(left, p.x - u, front, back, y)
  slab(p.x + u, right, front, back, y)
  left = p.x - u
  right = p.x + u
  slab(left, right, front, p.z - v, y)
  slab(left, right, p.z + v, back, y)
  front = p.z - v
  back = p.z + v
}

export const terraceRails = [
  [0, -d + 0.15, width, 0.14],
  [0, d - 0.15, width, 0.14],
  [-w + 0.15, 0, 0.14, depth],
  [w - 0.15, 0, 0.14, depth],
  [0, from - 0.1, half * 2, 0.14],
  [-half - 0.04, (to + from) / 2, 0.14, to - from],
  [half + 0.04, (to + from) / 2, 0.14, to - from],
] as const
export const railHeight = 1.32
for (const [x, z, w, d] of terraceRails) solid(x, z, w, d, podium + railHeight, podium)

export const loungers = [8, 11, 16, 19, 24, 27, 30]
export const cabanas = [-34, -19]
export const palms = [
  [-42, -26],
  [-42, -4],
  [-9, -27],
  [40, -26],
  [34, -20],
  [34, -7],
]
export const gym = [-17, -13, -9]
for (const x of loungers) solid(x, -22, 1.3, 2.7, podium + 0.92, podium)
for (const x of cabanas) {
  solid(x, -18.9, 7.4, 2.4, podium + 1.2, podium)
  solid(x, -15.5, 3.4, 1.5, podium + 0.69, podium)
  solid(x, -17, 10.6, 7.4, podium + 4.4, podium + 4)
  for (const side of [-1, 1])
    for (const z of [-20.2, -13.8]) solid(x + side * 4.8, z, 0.24, 0.24, podium + 4, podium)
}
for (const [x, z] of palms) solid(x, z, 2.6, 2.6, podium + 1.1, podium)
for (const z of gym) solid(39.5, z, 2.35, 1.12, podium + 1.5, podium)
solid(-25, -3.5, 13, 2, podium + 1.31, podium)
solid(-25, 0.5, 13, 1.3, podium + 3.3, podium)
for (const side of [-1, 1]) solid(side * 7, -25, 4.5, 1.7, 1.15)
