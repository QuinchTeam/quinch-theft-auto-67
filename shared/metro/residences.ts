import type { Solid } from "../baguio/city.js"
import { plot, worldPoint } from "../plots.js"
import type { Lot } from "./blocks.js"
import { lobby } from "./interiors.js"

// A switchback occupies the end of an open-air access gallery. All distances
// below are in the lot's local axes, with the street at negative Z. The same
// plan drives the stair stringers, collision planes and addresses on the map.
export const stairWidth = 3.56
export const run = 3.72
export const landingDepth = 1.8
export const slab = 0.195
export const railHeight = 1.1
export const lane = stairWidth / 2

export const condoNames = [
  "Sampaguita",
  "Kislap",
  "Roxas Court",
  "Amihan",
  "Belmonte",
  "Duyan",
  "Casa Ninoy",
  "Bayani",
  "Habagat",
  "Santa Clara",
]

export function residenceName(b: Lot) {
  return condoNames[(b.seed >>> 4) % condoNames.length]
}

export function residenceFloor(b: Lot, feet: number) {
  const p = residence(b)
  const y = feet - b.y
  if (y >= b.height - 0.18) return "Roof terrace"
  const next = p.levels.findIndex((h) => h > y + 0.18)
  return "Floor " + Math.max(1, next)
}

export function stairEntry(b: Lot) {
  const side = b.seed % 2 ? -1 : 1
  return worldPoint(b, side * (b.width / 2 - lane / 2), -b.depth / 2 - 1.25)
}

export type Wing = {
  x: number
  z: number
  width: number
  depth: number
  bottom: number
  top: number
  first: number
  last: number
}

const plans = new WeakMap<Lot, Residence>()
export type Residence = ReturnType<typeof plan>
export function residence(b: Lot) {
  let result = plans.get(b)
  if (!result) {
    result = plan(b)
    plans.set(b, result)
  }
  return result
}

function plan(b: Lot) {
  const side = b.seed % 2 ? -1 : 1
  const well = (side * (b.width - stairWidth)) / 2
  const up = well + (side * lane) / 2
  const down = well - (side * lane) / 2
  const front = -b.depth / 2
  const galleryDepth = 2.76 + (b.seed % 4) * 0.14
  const start = front + galleryDepth
  const turn = start + run
  const end = turn + landingDepth
  // A narrow first-floor vestibule keeps both original doors on the centre
  // line, even on a through lot with the stairs on its right. Where there
  // is no street business, open a reception hall with the office furniture.
  const hall: Lot = {
    ...b,
    ...worldPoint(b, 0, galleryDepth / 2),
    width: b.width - 2 * stairWidth,
    depth: b.depth - galleryDepth,
    open: true,
    shop: b.open ? b.shop : "office",
    label: b.open ? b.label : "LOBBY",
  }
  const n = Math.max(1, Math.round((b.height - lobby) / 3.22))
  const levels = [0, ...Array.from({ length: n }, (_, i) => lobby + ((b.height - lobby) * i) / n), b.height]
  const wings: Wing[] = []
  // Set the upper penthouses back from two edges. Their access gallery
  // always reaches the same staircase. A jump down lands on the lower ledge.
  const tiers = n < 7 ? 1 : b.seed % 5 < 2 ? 3 : 2
  for (let i = 0; i < tiers; i++) {
    const first = wings.at(-1)?.last ?? 1
    const last = i === tiers - 1 ? n + 1 : 1 + Math.round(n * (i === 0 ? 0.52 + (b.seed % 5) * 0.048 : 0.82))
    const cut = i * Math.min(b.width * 0.086, 1.68)
    const back = i * Math.min(1.88, b.depth * 0.074)
    wings.push({
      first,
      last,
      bottom: levels[first],
      top: levels[last],
      x: (side * (cut - stairWidth)) / 2,
      z: (galleryDepth - back) / 2,
      width: b.width - stairWidth - cut,
      depth: b.depth - galleryDepth - back,
    })
  }
  const posts: number[] = []
  const count = Math.max(2, Math.round(b.width / 5.3))
  for (let j = 0; j <= count; j++) {
    const x = (j / count - 0.5) * (b.width - 0.19)
    if (Math.abs(x - up) >= 0.73 && Math.abs(x) >= 1.26) posts.push(x)
  }
  const top = wings.at(-1)!
  const fixtures = [
    {
      kind: "cooler",
      x: top.x - side * (top.width / 2 - 1.26),
      z: top.z + top.depth / 2 - 1.05,
      width: 1.74,
      depth: 1.16,
      height: 1.35,
    },
    {
      kind: "planter",
      x: top.x + side * (top.width / 2 - 0.59),
      z: top.z + 0.7,
      width: 0.63,
      depth: Math.min(4.3, top.depth * 0.42),
      height: 0.72,
    },
    {
      kind: "bench",
      x: top.x - side * (top.width / 2 - 0.76),
      z: top.z - 0.71,
      width: 0.67,
      depth: 1.94,
      height: 0.68,
    },
  ] as const
  // A large roof can carry a half-court. Smaller roofs get a shaded area
  // cantilevered from the parapet so the stair exit and the middle stay clear.
  const amenity = {
    kind:
      top.width > 12 && top.depth > 10 && b.seed % 2 === 1
        ? "court"
        : b.seed % 3 === 1
          ? "trellis"
          : b.seed % 3 === 0
            ? "laundry"
            : "solar",
    x: top.x + side * 0.58,
    back: top.z + top.depth / 2 - 0.073,
    width: Math.min(6.47, top.width - 4.15),
    depth: Math.min(3.54, top.depth * 0.303),
  } as const
  return {
    side,
    well,
    up,
    down,
    front,
    start,
    turn,
    end,
    galleryDepth,
    hall,
    levels,
    wings,
    posts,
    fixtures,
    amenity,
  }
}

// A gallery is level and the two flights connect it to a full half-landing.
// One sloping slab per flight keeps walking smooth on the pitched treads,
// while the space below stays traversable on every previous storey.
export function residenceSolids(b: Lot, solids: Solid[]) {
  const p = residence(b)
  function add(x: number, z: number, w: number, d: number, bottom: number, y: number) {
    const at = worldPoint(b, x, z)
    const solid: Solid = { ...plot(at.x, at.z, w, d, b.angle), y: b.y + y, bottom: b.y + bottom }
    solids.push(solid)
    return solid
  }
  const { side, well, up, down, start, turn, end, front, levels, galleryDepth, wings } = p
  for (const w of wings) {
    const shell = add(w.x, w.z, w.width, w.depth, w.bottom, w.top)
    shell.climb = true
    if (w.first === 1) shell.climbBase = b.y
  }
  const wing = wings[0]
  add(-well, wing.z, stairWidth, wing.depth, -Infinity, lobby)
  add(well, (end - front) / 2, stairWidth, -front - end, -Infinity, b.height + 2.23).climb = true
  // The two ends of the central spine are open for the return turns.
  add(well, (start + turn) / 2, 0.12, run, -Infinity, b.height + railHeight)
  add(side * (b.width / 2 - 0.065), (start + end) / 2, 0.13, end - start, -Infinity, b.height + railHeight)
  for (const x of p.posts) add(x, front + 0.119, 0.21, 0.29, -Infinity, b.height)
  for (const a of p.fixtures) add(a.x, a.z, a.width, a.depth, b.height, b.height + a.height)
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i],
      low = levels[i - 1]
    const half = (low + y) / 2
    const grade = (y - low) / (2 * run)
    for (const [x, base, slope] of [
      [up, low, grade],
      [down, half, -grade],
    ]) {
      const at = worldPoint(b, x, (start + turn) / 2)
      solids.push({
        ...plot(at.x, at.z, run + 0.004, lane, b.angle + Math.PI / 2),
        y: b.y + base + (y - low) / 4,
        bottom: b.y + base - slab,
        slope,
        slab,
      })
    }
    add(well, turn + landingDepth / 2, stairWidth, landingDepth + 0.002, half - slab, half)
    const gallery = add(0, front + galleryDepth / 2, b.width, galleryDepth + 0.002, y - slab, y)
    if (i === levels.length - 1) {
      gallery.climb = true
      gallery.climbBase = b.y
    }
    add(0, front + 0.055, b.width, 0.11, y, y + railHeight)
    for (const sign of [-1, 1])
      add(sign * (b.width / 2 - 0.055), front + galleryDepth / 2, 0.11, galleryDepth, y, y + railHeight)
    // Continue the gallery handrail around the exposed end of a setback.
    const section = wings.find((w) => w.first <= i && i < w.last) ?? wings.at(-1)!
    const gap = b.width - stairWidth - section.width
    if (gap > 0.001) add((-side * (b.width - gap)) / 2, start - 0.055, gap, 0.11, y, y + railHeight)
  }
  const top = wings.at(-1)!
  const parapet = b.height + railHeight
  add(up, start - 0.055, lane, 0.11, b.height, parapet)
  add(top.x, top.z + top.depth / 2 - 0.07, top.width, 0.14, b.height, parapet)
  for (const sign of [-1, 1])
    add(top.x + sign * (top.width / 2 - 0.07), top.z, 0.14, top.depth, b.height, parapet)
  const a = p.amenity
  if (a.kind === "court") {
    add(a.x, a.back - 0.724, 1.82, 0.148, b.height + 2.94, b.height + 4.1)
    add(a.x, a.back - 0.07, 0.175, 0.175, parapet, b.height + 3.48)
  } else {
    for (const s of [-1, 1])
      add(a.x + s * (a.width / 2 - 0.104), a.back, 0.144, 0.144, parapet, b.height + 2.98)
    if (a.kind !== "laundry")
      add(a.x, a.back - a.depth / 2, a.width, a.depth, b.height + 2.86, b.height + 3.028)
  }
}
