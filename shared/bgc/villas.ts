import { randomSequence } from "../random.js"
import type { Parcel } from "./parcels.js"

export type Block = { x: number; z: number; w: number; d: number; y: number; h: number }

export function box(x: number, z: number, w: number, d: number, y: number, h: number): Block {
  return { x, z, w, d, y, h }
}

// Dimensions are local to the property, with the public entrance facing -Z.
// A covered passage between the two solid wings opens onto the pool terrace.
// A continuous outdoor stair connects that garden to the first-floor gallery.
export function villa(p: Parcel) {
  const random = randomSequence(p.seed)
  const side = Math.sign(p.garage)
  const w = Math.min(p.width / 2 - 5.56, Math.abs(p.garage) + 3.19 + random() * 1.24)
  const front = -5.6 - random() * 1.41,
    rear = Math.min(7.46 + random() * 1.3, p.depth * 0.5 - 6)
  const level = p.design === "Atrium" ? 4.82 : 3.82 + random() * 0.51
  const slab = 0.32
  const wall = level - slab,
    half = 2.6 + random() * 0.4
  function space(left: number, right: number, start: number, end: number, y = 0, h = wall) {
    return box((side * (left + right)) / 2, (start + end) / 2, right - left, end - start, y, h)
  }
  const cut = front + (p.design === "Gallery" ? 0.64 : 1.1 + random() * 2.17)
  const core = space(-w, -half, cut, rear)
  const utility = space(half, w, 2.72 + random() * 0.79, rear)
  const floor = space(-w, w, front, rear, 0.008, 0.185)
  const columns = [half + 0.26, w - 0.24].map((at) =>
    space(at - 0.184, at + 0.184, front + 0.26, front + 0.68),
  )
  const screen = space(-half - 2.42, -half - 0.15, front + 0.015, front + 0.432, 0.193, wall - 0.193)
  const deck = space(-w, w, front, rear, wall, slab)
  const landing = space(-w - 2.2, -w, rear - 2.37, rear, wall, slab)
  const stair = space(-w - 2.2, -w, front + 0.31, rear - 2.37, 0, level)
  const porch: Block[] = []
  if (p.design === "Limestone" || p.design === "Gallery" || p.design === "Orchard" || p.design === "Atrium") {
    const tall = p.design === "Limestone"
    const long = p.design === "Orchard"
    const h = tall ? level + 1.83 : wall - 0.24
    const depth = long ? 5.32 : tall ? 2.49 : 1.89
    for (const sign of [-1, 1]) {
      const x = sign * (tall ? 2.78 : 2.19)
      porch.push(box(x, front - depth + 0.34, tall ? 0.678 : 0.36, 0.57, 0, h))
      if (long) porch.push(box(x, front - 0.5, 0.36, 0.54, 0, h))
    }
    porch.push(box(0, front - depth * 0.5, tall ? 6.43 : 5.11, depth, h, tall ? 0.392 : 0.236))
  }

  // Different masses provide deep setbacks, corner terraces and real roof
  // silhouettes. Keep a path around all four sides, including the stair head.
  const roof: Block[] = []
  const lift = 3.19 + random() * 0.58
  const u = w - 1.79,
    back = rear - 2.23
  const top = (a: number, b: number, start: number, end: number, h = lift) =>
    roof.push(space(a, b, start, end, level, h))
  switch (p.design) {
    case "Lanai":
      top(-u, 0.48 * w, front + 2.32, back)
      top(0.48 * w, 0.87 * w, front + 4.96, back - 0.52, lift * 0.74)
      break
    case "Clerestory":
      top(-u, u, front + 3.7, back, lift + 0.45)
      roof.push(space(-0.63 * w, 0.55 * w, front + 5.7, back - 0.88, level + lift + 0.45, 1.78))
      break
    case "Butterfly":
      top(-u, u, front + 2.21, back)
      break
    case "Atrium":
      top(-u, -2.76, front + 1.84, back, lift + 1.55)
      top(2.76, u, front + 3.83, back, lift + 0.33)
      break
    case "Pavilion":
      top(-u, -0.13 * w, front + 3.68, back - 0.73, lift + 0.51)
      top(-0.13 * w, u, front + 2, back, lift - 0.21)
      break
    case "Gallery":
      top(-u, u, front + 2.66, back)
      roof.push(space(-u, -0.12 * w, front + 3.68, back - 0.61, level + lift, 2.89))
      break
    case "Orchard":
      top(-u, 0.21 * w, front + 3.07, back, lift + 0.48)
      break
    case "Limestone":
      top(-u, -0.35 * w, front + 1.93, back, lift + 2.45)
      top(-0.35 * w, u, front + 3.46, back - 0.68, lift + 0.29)
      break
  }
  const caps: (Block & { slope: number })[] = []
  for (const a of roof) {
    const y = a.y + a.h
    const drip = p.design === "Gallery" ? 0.41 : p.design === "Pavilion" ? 1.13 : 0.72
    if (p.design === "Butterfly") {
      const span = a.w * 0.5 + drip
      for (const sign of [-1, 1])
        caps.push({
          ...box(a.x + sign * span * 0.5, a.z, span, a.d + drip * 2, y + span * 0.099, 0.29),
          slope: sign * 0.198,
        })
    } else {
      const slope = p.design === "Lanai" || p.design === "Pavilion" ? side * (a.x < 0 ? -0.082 : 0.082) : 0
      const w = a.w + 2 * drip
      caps.push({ ...box(a.x, a.z, w, a.d + 2 * drip, y + Math.abs(slope) * w * 0.5, 0.25), slope })
    }
  }
  // Four independent visitor bays stay clear for the drivable fleet.
  const guest = [1, 3, 8, 11].includes(p.id)
  const car = box(p.garage, front + 3.56, 2.12, 4.7, 0.193, p.seed % 3 ? 1.36 : 1.62)
  const sitting = box(-side * (half - 0.56), 0.41, 0.95, 3.36, 0.193, 0.73)
  const table = box(-side * 0.82, 0.41, 0.76, 1.79, 0.193, 0.43)
  const railHeight = 1.04
  const rails = [
    space(-w, w, front, front + 0.11, level, railHeight),
    space(w - 0.11, w, front + 0.11, rear, level, railHeight),
    space(-w - 2.2, w - 0.11, rear - 0.11, rear, level, railHeight),
    space(-w - 2.2, -w - 2.09, rear - 2.37, rear - 0.11, level, railHeight),
    space(-w, -w + 0.11, front + 0.11, rear - 2.37, level, railHeight),
  ]
  return {
    p,
    side,
    w,
    half,
    front,
    rear,
    level,
    wall,
    core,
    utility,
    floor,
    columns,
    porch,
    screen,
    deck,
    stair,
    landing,
    roof,
    caps,
    rails,
    guest,
    car,
    sitting,
    table,
  }
}
export type Villa = ReturnType<typeof villa>
