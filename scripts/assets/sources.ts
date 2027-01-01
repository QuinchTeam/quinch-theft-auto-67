import { readdirSync, readFileSync } from "node:fs"
import { join, posix, relative, sep } from "node:path"
import { fileURLToPath } from "node:url"
import ts from "typescript"
import type { LodProfile } from "../../client/src/rendering/lod.js"

// Register each renderer once. Its imported builders and helpers travel with
// it. New models inside a catalog are measured by the matching mesh audit.
const tiered = {
  trees: [
    "world/vegetation/trees/branches",
    "world/vegetation/trees/catalog",
    "world/vegetation/trees/forest",
    "world/vegetation/trees/impostors",
    "world/vegetation/trees/material",
    "world/vegetation/trees/regional",
    "world/vegetation/trees/shade",
  ],
  meadow: ["world/vegetation/grass/meadow", "world/vegetation/grass/cover", "world/vegetation/grass/shade"],
  thickets: ["world/vegetation/grass/thickets"],
  baguio: ["world/districts/baguio/district"],
  pantalan: [
    "world/districts/pantalan/district",
    "world/districts/province/district",
    "world/districts/palawan/district",
    "world/districts/stations",
    "world/districts/region",
  ],
  bgc: ["world/districts/bgc/district"],
  bgcDense: [
    "world/districts/city-stream",
    "world/districts/city.worker",
    "world/moa/district",
    "world/moa/football",
    "world/moa/material",
    "world/moa/signs",
    "world/infrastructure/bgc-streets",
    "world/infrastructure/lanes",
    "world/districts/metro/district",
    "world/districts/metro/material",
    "world/districts/bgc/estates",
    "world/districts/waterfront/district",
    "world/districts/by-the-bay/district",
    "world/districts/moa/visitors",
  ],
  smokey: ["world/districts/smokey-mountain/district"],
} satisfies Record<LodProfile, [string, ...string[]]>

const surfaces = {
  landscape: [
    "world/terrain/grid",
    "world/terrain/survey.worker",
    "world/terrain/ground",
    "world/terrain/material",
    "world/landmarks",
    "world/vegetation/flowers/water-lilies",
  ],
  water: [
    "world/water/ocean",
    "world/water/jets",
    "world/water/splashes",
    "world/water/cascades",
    "world/water/reef",
    "world/districts/baguio/breakers",
    "world/districts/baguio/reflection",
  ],
}

// These existing features have different visibility and material rules.
// Keep the exceptions explicit so a new standalone model needs an owner.
const independent = {
  shared: ["world/sites", "rendering/geometry", "rendering/shaders", "rendering/pixels"],
  materials: ["rendering/materials/architecture", "rendering/materials/painted", "world/terrain/masks", "world/terrain/lamps"],
  signs: ["world/props/signs/atlas", "world/props/signs/bgc", "world/props/signs/smokey-mountain"],
  paving: [
    "world/terrain/paving/baguio",
    "world/terrain/paving/bgc",
    "world/terrain/paving/detail",
    "world/terrain/paving/smokey-mountain",
    "world/terrain/paving/manila",
    "world/terrain/paving/province",
  ],
  scenery: [
    "world/buildings/landmarks/destinations",
    "world/buildings/landmarks/watchtower",
    "world/districts/pantalan/community",
    "world/districts/pantalan/landmarks",
    "world/infrastructure/curbs",
    "world/infrastructure/harbor",
    "world/infrastructure/pantalan-streets",
    "world/props/camp",
    "world/props/beacons",
  ],
  background: ["world/atmosphere/horizon", "world/atmosphere/clouds", "effects/mountain-weather"],
  actors: [
    "bosses/art",
    "bosses/effects",
    "bosses/index",
    "characters/preview",
    "characters/appearance/face",
    "characters/appearance/shabu",
    "characters/appearance/wardrobe",
    "characters/weapons",
    "characters/tackle",
    "rendering/character-ink",
    "vehicles/cars",
    "vehicles/boats",
    "effects/combat",
    "effects/fishing",
    "effects/shards",
    "effects/visibility",
    "effects/beacon",
    "effects/heavy",
    "effects/ranged",
    "world/districts/people",
    "world/districts/bgc/people",
    "world/districts/metro/people",
    "world/districts/waterfront/people",
  ],
  installations: [
    "world/districts/bgc/cat",
    "world/districts/bgc/parade",
    "world/districts/bgc/plazas",
    "world/districts/bgc/portal",
    "world/buildings/bgc/elevator",
    "world/buildings/bgc/exhibits",
  ],
}
const roots: string[] = Object.values({ ...tiered, ...surfaces, ...independent }).flat()
const managed = /^(world|characters|vehicles|effects|rendering|bosses)\//

const publicFiles = [
  "_headers",
  "assets/ui/67.svg",
  "assets/ui/crest.svg",
  "assets/ui/city-chase.webp",
  "assets/ui/quinch-theft-auto-67.webp",
]

// A type annotation cannot make an otherwise unused model reachable. Keep
// runtime imports, re-exports and lazy imports, including those outside the
// asset folders so rendering cannot depend on the UI or game controllers.
export function assetDependencies(file: string, source: string) {
  const name = file.replace(/\.tsx?$/, "")
  const deps: string[] = []
  // A renderer that creates its own shaders, meshes or textures needs an
  // explicit policy, even if a registered renderer imports it as a helper.
  function requireRenderer(api: string) {
    if (!roots.includes(name))
      throw new Error(`Register renderer ${name} in scripts/assets/sources.ts before using ${api}`)
  }
  function add(specifier: ts.Expression) {
    if (!ts.isStringLiteralLike(specifier)) return
    const path = specifier.text
    const local = path.startsWith(".")
    const dep = local ? posix.join(posix.dirname(file), path).replace(/\.js$/, "") : path
    if (dep === "rendering/shaders" || /^@babylonjs\/core\/(Materials\/|Meshes\/(mesh|Builders\/))/.test(dep))
      requireRenderer(dep)
    if (local && !dep.startsWith("../../shared/")) deps.push(dep)
  }
  function onlyTypes(bindings?: ts.NamedImportBindings | ts.NamedExportBindings) {
    return (
      bindings &&
      (ts.isNamedImports(bindings) || ts.isNamedExports(bindings)) &&
      bindings.elements.length > 0 &&
      bindings.elements.every((s) => s.isTypeOnly)
    )
  }
  function visit(node: ts.Node) {
    if (ts.isImportDeclaration(node)) {
      const clause = node.importClause
      if (clause?.isTypeOnly || (!clause?.name && onlyTypes(clause?.namedBindings))) return
      add(node.moduleSpecifier)
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
      if (!node.isTypeOnly && !onlyTypes(node.exportClause)) add(node.moduleSpecifier)
    } else {
      if (ts.isCallExpression(node)) {
        const call = node.expression
        if (call.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0]) add(node.arguments[0])
        if (ts.isPropertyAccessExpression(call) && call.name.text === "mesh")
          requireRenderer("Geometry.mesh()")
      }
      ts.forEachChild(node, visit)
    }
  }
  visit(ts.createSourceFile(file, source, ts.ScriptTarget.Latest))
  return deps
}

function files(root: string) {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).replaceAll(sep, "/"))
    .sort()
}

export function checkSources(graph: ReadonlyMap<string, string[]>, roots: string[]) {
  const seen = new Set<string>()
  function visit(name: string) {
    if (seen.has(name)) return
    const deps = graph.get(name)
    if (!deps) throw new Error(`Missing asset module ${name}`)
    seen.add(name)
    for (const dep of deps) {
      if (name.startsWith("rendering/") && !dep.startsWith("rendering/"))
        throw new Error(`Rendering cannot import ${dep} from ${name}`)
      if (!name.startsWith("world/districts/") && dep.startsWith("world/districts/"))
        throw new Error(`Move reusable code out of the district before importing ${dep} from ${name}`)
      if (managed.test(dep)) visit(dep)
    }
  }
  for (const root of roots) visit(root)
  const missing = [...graph.keys()].filter((name) => !seen.has(name))
  if (missing.length)
    throw new Error(
      `Unregistered asset modules: ${missing.join(", ")}. Connect them to a catalog or register their renderer in scripts/assets/sources.ts.`,
    )
  return seen.size
}

export function checkPublicFiles(found: string[]) {
  const extra = found.filter((file) => !publicFiles.includes(file))
  if (extra.length) throw new Error(`Unregistered public assets: ${extra.join(", ")}`)
  for (const file of publicFiles) if (!found.includes(file)) throw new Error(`Missing public asset ${file}`)
}

export function auditSources() {
  const client = fileURLToPath(new URL("../../client", import.meta.url))
  const source = client + "/src"
  const assets = files(client + "/public")
  checkPublicFiles(assets)
  const graph = new Map<string, string[]>()
  for (const file of files(source)) {
    // Documentation and tree catalog previews are never loaded by the game.
    if (file.endsWith(".md") || /^world\/vegetation\/trees\/(catalog|pine|pixels)\.webp$/.test(file)) continue
    if (!/\.tsx?$/.test(file)) {
      if (managed.test(file)) throw new Error(`Unregistered asset file ${file}`)
      continue
    }
    // Scan all client code for new renderers, even if someone places one
    // outside the feature folders. Only asset modules belong to this graph.
    const deps = assetDependencies(file, readFileSync(source + "/" + file, "utf8"))
    if (managed.test(file)) graph.set(file.replace(/\.tsx?$/, ""), deps)
  }
  const modules = checkSources(graph, roots)
  return { modules, publicFiles: assets.length, independent: Object.keys(independent) }
}
