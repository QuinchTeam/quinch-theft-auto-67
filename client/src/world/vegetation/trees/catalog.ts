import type { TreeGeometry } from "./branches.js"
import { treeGeometry } from "./foliage.js"
import { regionalDesigns } from "./sites.js"
import { species, woodland } from "./species.js"

// Inspection only. The game builds regional meshes on demand, never the whole catalog.
type Builder = (variant?: number) => TreeGeometry
type Design = {
  group: "Woodland" | (typeof regionalDesigns)[number]["group"]
  name: string
  placements: number
  impostor: boolean
  variants?: number
  near: Builder
  light: Builder
  middle: Builder
  far?: Builder
}

export function treeCatalog(): Design[] {
  const designs: Design[] = species.map(({ name }, type) => ({
    group: "Woodland",
    name,
    placements: woodland.filter((tree) => tree.type === type).length,
    impostor: true,
    near: () => treeGeometry(type, "near"),
    light: () => treeGeometry(type, "light"),
    middle: () => treeGeometry(type, "middle"),
  }))
  for (const { group, name, sites } of regionalDesigns) {
    const models = [...new Set(sites.map((site) => site.build))]
    designs.push({
      group,
      name,
      placements: sites.length,
      impostor: !!sites[0].silhouette,
      variants: models.length,
      near: (i = 0) => models[i]("near"),
      light: (i = 0) => models[i]("light"),
      middle: (i = 0) => models[i]("middle"),
      far: group === "Smokey Mountain" ? (i = 0) => models[i]("far") : undefined,
    })
  }
  return designs
}
