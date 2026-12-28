import type { Solid } from "../baguio/city.js"
import { plot, worldPoint, type Rectangle } from "../plots.js"

export type Farmstead = Rectangle & {
  angle: number
  y: number
  seed: number
  kind: "kubo" | "silong" | "bodega" | "tindahan" | "bungalow" | "kapilya"
  roof: number
}

// The parcel includes the front court and the service yard. Floors rise
// in whole treads, including the open storage space beneath the silong.
const forms = {
  kubo: { width: 12.2, depth: 11.8, treads: 4, height: 2.81, pitch: 2.37, yard: 3.9 },
  silong: { width: 15.8, depth: 15.8, treads: 12, height: 3.04, pitch: 2.42, yard: 4.1 },
  bodega: { width: 17.9, depth: 14.2, treads: 1, height: 4.26, pitch: 2.29, yard: 4.6 },
  tindahan: { width: 13.6, depth: 11.6, treads: 1, height: 3.33, pitch: 1.84, yard: 3.9 },
  bungalow: { width: 16.7, depth: 13.8, treads: 2, height: 3.21, pitch: 2.04, yard: 4.5 },
  kapilya: { width: 14.6, depth: 15.9, treads: 2, height: 4.79, pitch: 3.14, yard: 3.3 },
}
export const riser = 0.188,
  tread = 0.39

const ridgeHeight = (kind: Farmstead["kind"], seed: number) =>
  forms[kind].pitch + (kind === "kapilya" ? 0 : 0.22 * (((seed >>> 6) % 3) - 1))

export function planFarmstead(
  x: number,
  z: number,
  angle: number,
  y: number,
  seed: number,
  kind: Farmstead["kind"],
): Farmstead {
  const { width, depth, treads, height } = forms[kind]
  const roof = treads * riser + height + ridgeHeight(kind, seed) + (kind === "kapilya" ? 2.85 : 0)
  return { ...plot(x, z, width, depth, angle), angle, y, seed, kind, roof }
}

export function farmPlan(lot: Farmstead) {
  const { treads, height, yard } = forms[lot.kind]
  const pitch = ridgeHeight(lot.kind, lot.seed)
  const sign = lot.seed % 2 ? 1 : -1
  const chapel = lot.kind === "kapilya"
  const w = lot.width - yard
  const x = chapel ? 0 : -sign * (yard / 2 - 0.65)
  const rear = lot.depth / 2 - 0.94
  const apron = -lot.depth / 2 + Math.max(1.44, treads * tread + 0.47)
  const front = apron + (lot.kind === "bodega" ? 1.36 : 2.07)
  const d = rear - front
  const floor = treads * riser
  const door = lot.kind === "bodega" ? 4.72 : lot.kind === "tindahan" ? w - 1.72 : chapel ? 2.66 : 1.83
  const lintel = chapel || lot.kind === "bodega" ? 3.42 : 2.33
  const stairs = Math.max(door + 0.49, 2.64)
  const service = sign * (lot.width / 2 - yard * 0.47)
  return {
    x,
    w,
    d,
    front,
    rear,
    apron,
    floor,
    door,
    lintel,
    stairs,
    height,
    pitch,
    sign,
    service,
    treads,
    chapel,
  }
}

export function farmSolids(lot: Farmstead): Solid[] {
  const {
    x,
    w,
    d,
    front,
    rear,
    apron,
    floor,
    door,
    lintel,
    stairs,
    height,
    pitch,
    sign,
    service,
    treads,
    chapel,
  } = farmPlan(lot)
  const y = (front + rear) / 2
  const parts: Solid[] = []
  function part(u: number, v: number, width: number, depth: number, top: number, base = 0) {
    const p = worldPoint(lot, u, v)
    const block: Solid = { ...plot(p.x, p.z, width, depth, lot.angle), bottom: lot.y + base, y: lot.y + top }
    parts.push(block)
    return block
  }
  for (let i = 1; i < treads; i++)
    part(x, apron - (treads - i - 0.5) * tread, stairs, tread + 0.002, riser * i)
  const raised = lot.kind === "silong"
  part(x, (rear + apron) / 2, w, rear - apron, floor, raised ? floor - 0.162 : 0)
  const top = floor + height
  for (const side of [-1, 1]) {
    const u = x + (w / 2 - 0.096) * side
    const run = rear - front
    part(u, y, 0.19, run, top, floor)
    part(x + ((w + door) * side) / 4, front, (w - door) / 2, 0.18, top, floor)
    part(u, apron + 0.17, 0.201, 0.222, top - 0.25)
    if (raised) {
      for (const v of [front, y, rear - 0.14]) part(u, v, 0.22, 0.22, floor)
      for (let i = 1; i < treads; i++)
        part(
          x + side * (stairs / 2 + 0.04),
          apron - (treads - i - 0.5) * tread,
          0.104,
          tread,
          riser * i + 0.87,
          riser * i,
        )
    }
    if (raised || lot.kind === "kubo") {
      part(x + side * (w + stairs) * 0.25, apron + 0.18, (w - stairs) / 2, 0.108, floor + 0.91, floor)
    }
  }
  part(x, front, door, 0.188, top, floor + lintel)
  part(x, rear - 0.088, w, 0.186, top, floor)
  const roof = part(x, y, w + 1.04, d + 1.75, top + 0.03, top - 0.15)
  if (chapel) Object.assign(roof, plot(roof.x, roof.z, d + 1.75, w + 1.04, lot.angle + Math.PI / 2))
  roof.ridge = pitch - 0.03
  roof.climb = true
  roof.climbBase = lot.y
  const porch = part(x, (front + apron) / 2, w + 0.62, front - apron + 0.55, top, top - 0.51)
  porch.climb = true
  porch.climbBase = lot.y
  if (chapel) {
    part(x, apron + 0.33, 1.84, 1.28, lot.roof - 0.59, top - 0.23).climb = true
    part(x, rear - 1.36, 4, 1.48, floor + 1.02, floor)
    for (let i = 0; i < 4; i++)
      for (const side of [-1, 1])
        part(x + side * 2.9, front + 2.36 + i * 1.74, 3.48, 0.79, floor + 0.91, floor)
  } else {
    if (lot.kind === "tindahan") part(x, front + 0.57, w - 0.3, 1.17, floor + 1.12, floor)
    else if (lot.kind === "bodega") {
      for (const side of [-1, 1])
        part(x + side * (w / 2 - 1.48), rear - d * 0.34, 2.27, d * 0.58, 2.38, floor)
    } else part(x - sign * (w / 2 - 1.67), rear - 1.59, 2.79, 1.42, floor + 1.49, floor)
    part(service, rear - 1.5, 1.85, 1.85, 2.8)
    part(service, apron + 1.21, 1.4, 2.38, 1.2)
    part(x - sign * (w / 2 - 1.45), apron + 0.85, 1.92, 1.01, floor + 1.17, floor)
  }
  return parts
}
