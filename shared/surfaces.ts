import { hillStep } from "./hill-steps.js"
import { springSupport } from "./basins.js"
import { landingStep, pierDeck } from "./palawan/landing.js"
import { passStep } from "./palawan/kayangan.js"
import { cathedralStep, ridgeStep } from "./baguio/grade.js"
import { grid } from "./baguio/roads.js"
import { overlook, pontoons, surfaceOf } from "./baguio/city.js"
import { boardwalk, nearbyStructures, stairs, upperSupport, veranda } from "./passages.js"
import { crossings, harbor } from "./streets.js"
import { buildings, elevation } from "./terrain.js"
import { manilaDeck } from "./metro/transit.js"
import { waterfrontDeck } from "./waterfront/sites.js"
import { mallDeck } from "./moa/layout.js"
import { bridgeAt } from "./province/roads.js"
import { sidewalkHeight } from "./metro/sidewalks.js"
import { curbSupport } from "./curbs.js"
import { crossingAt, linkLevel } from "./metro/crossings.js"
import {
  landing,
  localPoint,
  lotDistance,
  nearbyLots,
  roofHeight,
  type Lot,
  type Rectangle,
} from "./village.js"

export const radius = 0.32
export const pierHeight = 1.32
export const bridgeDecks = crossings.map((b) => ({ ...b, y: elevation(b.x + b.reach, b.z) + 0.06 }))
export type Deck = Rectangle & { y: number }
export const pier: Deck[] = [
  { x: harbor.x, z: harbor.z - 0.5, width: 7.2, depth: 23, cos: 1, sin: 0, y: pierHeight },
  { x: harbor.x, z: harbor.z - 11.5, width: 30, depth: 7, cos: 1, sin: 0, y: pierHeight },
]
export const decks: Deck[] = [
  ...pier,
  ...boardwalk,
  ...bridgeDecks.map((b) => ({ x: b.x, z: b.z, width: b.reach * 2, depth: b.width, cos: 1, sin: 0, y: b.y })),
  overlook,
  ...pontoons,
]
// Camera and projectile probes visit this path many times per frame. Narrow
// the search first and keep the survey order for overlapping deck edges.
const deckCells = grid<Deck>()
for (const deck of decks) {
  const reach = Math.hypot(deck.width, deck.depth) * 0.5 + 1e-6
  deckCells.add(deck.x, deck.z, reach, reach, deck)
}
const landings = buildings.map((b) =>
  b.stilt && b.seed % 5 !== 0 ? { ...landing(b), y: b.y + 0.22 } : undefined,
)
export const backDeck = (b: Lot) => landings[b.id]

export function deckHeight(x: number, z: number) {
  const steps = x > 2000 ? passStep(x, z) : landingStep(x, z)
  if (steps > -Infinity) return steps
  const spring = springSupport(x, z)
  if (spring > -Infinity) return spring
  const stair = cathedralStep(x, z)
  if (stair > -Infinity) return stair
  const ridge = ridgeStep(x, z)
  if (ridge > -Infinity) return ridge
  for (const d of deckCells.near(x, z)) if (lotDistance(d, x, z) <= 0) return d.y
  if (Math.abs(z - veranda.z) <= veranda.depth / 2 && Math.abs(x - veranda.x) < 49) {
    for (const step of stairs) if (lotDistance(step, x, z) <= 1e-6) return step.y
  }
  const hill = hillStep(x, z)
  if (hill > -Infinity) return hill
  for (const b of nearbyLots(x, z)) {
    const d = backDeck(b)
    if (d && lotDistance(d, x, z) <= 0) return d.y
  }
  return -Infinity
}

export function wallHeight(b: Lot, x: number, z: number, padding = radius) {
  if (b.fence === "none") return 0
  const p = localPoint(b, x, z),
    u = Math.abs(p.x),
    v = -p.z - b.depth / 2
  if (v < -padding || v > b.yard - 0.14 + padding || u > b.width / 2 + padding) return 0
  const side = u >= b.width / 2 - 0.17 - padding
  const front = v >= b.yard - 0.38 - padding && u > 1.22 - padding
  return front || side ? (b.fence === "wall" ? 2.16 : 1.47) : 0
}

// The same footprint supports standing, falling, and landing on a lower roof.
export function roofLevel(x: number, z: number, padding = radius) {
  let top = -Infinity
  for (const s of nearbyStructures(x, z)) {
    if (s.bottom === -Infinity && lotDistance(s, x, z) <= padding) top = Math.max(top, surfaceOf(s, x, z))
  }
  for (const b of nearbyLots(x, z)) {
    if (lotDistance(b, x, z) > padding) continue
    top = Math.max(top, buildings[b.id].y + roofHeight(b, x, z))
  }
  return top
}
// A fresh location on a road starts at street level. An explicit height
// retains a lower route under the same street, such as the sewer quay.
export function streetDeck(x: number, z: number, feet?: number) {
  const jetty = pierDeck(x, z, feet)
  if (jetty > -Infinity) return jetty
  // The mall survey overlaps the east sidewalk of 10th Avenue.
  if (x > 1660 && z > 950) return Math.max(mallDeck(x, z, feet), curbSupport(x, z, feet))
  const link = crossingAt(x, z)
  if (link) {
    const top = linkLevel(link, x)
    return feet === undefined || top <= feet + 0.54 ? top : -Infinity
  }
  const dock = waterfrontDeck(x, z, feet)
  if (dock > -Infinity) return dock
  const bridge = bridgeAt(x,z)
  if (bridge && (feet === undefined || feet >= bridge.y - 0.54)) return bridge.y
  if (x < 0 && z > 500) return Math.max(manilaDeck(x, z, feet), sidewalkHeight(x, z, feet))
  return curbSupport(x, z, feet)
}
export function footing(x: number, z: number, ground = elevation(x, z), feet?: number) {
  const height = feet ?? Math.max(ground, streetDeck(x, z))
  return Math.max(ground, deckHeight(x, z), roofLevel(x, z), upperSupport(x, z, height))
}
export function liftAt(x: number, z: number, savedFeet?: number) {
  const ground = elevation(x, z)
  return footing(x, z, ground, savedFeet) - ground
}
