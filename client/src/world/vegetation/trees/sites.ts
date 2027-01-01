import { plans } from "../../../../../shared/bgc/interiors.js"
import { cityY } from "../../../../../shared/bgc/roads.js"
import { streetItems } from "../../../../../shared/bgc/streetscape.js"
import { manilaTrees } from "../../../../../shared/metro/blocks.js"
import { waterfrontTrees } from "../../../../../shared/waterfront/sites.js"
import { mallTrees } from "../../../../../shared/moa/boulevard.js"
import { places } from "../../../../../shared/places.js"
import { baleteOrigin } from "../../../../../shared/balete.js"
import { worldPoint } from "../../../../../shared/plots.js"
import { treesOnTip } from "../../../../../shared/smokey/sites.js"
import { streetCrowns, streetTrees } from "./bgc.js"
import type { TreeGeometry } from "./branches.js"
import { indoorTrees } from "./indoor.js"
import { baleteTree, floweringTree, floweringTrees } from "./pantalan.js"
import { snag } from "./smokey.js"
import { species } from "./species.js"
import type { TreeDetail } from "./detail.js"

type Builder = (detail: TreeDetail) => TreeGeometry
export type RegionalSite = {
  x: number
  y: number
  z: number
  angle: number
  height: number
  radius: number
  crownBase: number
  bare?: boolean
  scale?: number
  silhouette?: { type: number; width: number; scale: number }
  distantRange?: "mall"
  build: Builder
}

// Woodland occupies the first slots. Each street design and each park
// palette contributes one more middle mesh to the same distant atlas.
export const regionalModels: Builder[] = []
function register(build: Builder) {
  const type = species.length + regionalModels.length
  regionalModels.push(build)
  return type
}
const mallTreeSites = new Set(mallTrees.map((tree) => tree.x + "/" + tree.z + "/" + tree.kind))

type Collection = {
  group: "BGC" | "Pantalan" | "Smokey Mountain" | "Indoor"
  name: string
  sites: RegionalSite[]
}

// These local models share their world origins with the street, landmark,
// collision and room data. Only the renderer chooses a level of detail.
function streetSites(kind: keyof typeof streetTrees) {
  const sites: RegionalSite[] = []
  const { trunk, radius, height } = streetCrowns[kind]
  const palm = kind === "palm",
    rain = kind === "rain"
  const forms = Array.from(
    { length: 5 },
    (_, key): Builder =>
      (detail) =>
        streetTrees[kind](detail, key),
  )
  const type = register(forms[0])
  // Manila's raised courts and BGC's street beds share one atlas entry per
  // species. Use the surveyed floor for every court instead of sea-level BGC.
  for (const item of [...streetItems, ...manilaTrees, ...waterfrontTrees, ...mallTrees]) {
    if (item.kind !== kind) continue
    const { x, z, angle, variant } = item
    const key = ((variant % forms.length) + forms.length) % forms.length
    const variation = palm
      ? 1.5 * Math.sin(variant * 2.71)
      : rain
        ? 1.1 * Math.sin(variant * 1.97)
        : Math.cos(variant) * 0.86
    const scale = 1 + variation / trunk
    sites.push({
      x,
      y: "y" in item ? item.y : cityY,
      z,
      angle: angle + (variant - key) * (palm ? -0.61 : rain ? 2.4 : 1),
      height: height * scale,
      radius,
      crownBase: palm ? 0.53 : 0.32,
      scale,
      silhouette: { type, width: 1, scale },
      distantRange: mallTreeSites.has(x + "/" + z + "/" + kind) ? "mall" : undefined,
      build: forms[key],
    })
  }
  return sites
}

const flowers: RegionalSite[] = []
for (const place of ["plaza", "garden", "spring"] as const) {
  const p = places[place]
  const sample = floweringTrees[place][0]
  const type = register((detail) => floweringTree(sample, detail))
  for (const tree of floweringTrees[place]) {
    const scale = tree.h / sample.h
    flowers.push({
      x: p.x + tree.x,
      y: p.y,
      z: p.z + tree.z,
      angle: 0,
      height: tree.h * 1.19,
      radius: tree.h * 0.67,
      crownBase: 0.35,
      silhouette: { type, width: scale, scale },
      build: (detail) => floweringTree(tree, detail),
    })
  }
}

const balete: RegionalSite = {
  ...baleteOrigin,
  angle: 0,
  height: 21,
  radius: 14,
  crownBase: 0.39,
  build: baleteTree,
  silhouette: { type: register(baleteTree), width: 1, scale: 1 },
}

const standing: RegionalSite[] = [],
  fallen: RegionalSite[] = []
for (const t of treesOnTip) {
  const sites = t.fallen ? fallen : standing
  sites.push({
    x: t.x,
    y: t.y,
    z: t.z,
    angle: t.angle,
    height: t.fallen ? 0 : t.h,
    radius: t.fallen ? (3 * t.h) / 7 : t.leaf ? 3.1 : 0.79,
    crownBase: 0.36,
    bare: !t.leaf,
    build: (detail) => snag(t, detail),
  })
}

const rooms: Record<keyof typeof indoorTrees, RegionalSite[]> = { tree: [], bonsai: [] }
for (const [building, items] of plans) {
  for (const { kind, x, z } of items) {
    if (kind !== "tree" && kind !== "bonsai") continue
    rooms[kind].push({
      ...worldPoint(building, x, z),
      y: building.y + 0.077,
      angle: building.angle,
      height: kind === "tree" ? 4.8 : 4,
      radius: kind === "tree" ? 1.8 : 2.3,
      crownBase: 0.49,
      build: indoorTrees[kind],
    })
  }
}

export const regionalDesigns: Collection[] = [
  { group: "BGC", name: "palm", sites: streetSites("palm") },
  { group: "BGC", name: "rain", sites: streetSites("rain") },
  { group: "BGC", name: "grove", sites: streetSites("grove") },
  { group: "Pantalan", name: "flowering", sites: flowers },
  { group: "Pantalan", name: "Balete", sites: [balete] },
  { group: "Smokey Mountain", name: "standing", sites: standing },
  { group: "Smokey Mountain", name: "fallen", sites: fallen },
  { group: "Indoor", name: "potted", sites: rooms.tree },
  { group: "Indoor", name: "bonsai", sites: rooms.bonsai },
]
