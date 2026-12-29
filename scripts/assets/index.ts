import { auditGroundCover } from "./cover.js"
import { auditDistricts } from "./districts.js"
import { auditLandscape } from "./landscape.js"
import { auditManila } from "./manila.js"
import { auditMall } from "./mall.js"
import { auditReef } from "./reef.js"
import { auditRegions } from "./regions.js"
import { auditSources } from "./sources.js"
import { auditThickets } from "./thickets.js"
import { auditTrees } from "./trees.js"
import { auditWater } from "./water.js"

const sources = auditSources()
console.log(`Registered ${sources.modules} rendering and asset modules, ${sources.publicFiles} public files.`)
const trees = auditTrees()
console.log(
  `Trees passed — ${trees.designs} designs, ${trees.variants} generated forms, ${trees.meshes} meshes.`,
)
const landscape = auditLandscape()
console.log(
  `Landscape passed — ${landscape.designs} designs, ${landscape.variants} generated forms, ${landscape.meshes} meshes.`,
)
const thickets = auditThickets()
console.log(`Thickets passed — ${thickets.designs} plant forms across ${thickets.meshes} meshes.`)
console.log(`Ground cover passed — ${auditGroundCover()} thin-instance meshes.`)
const water = auditWater()
console.log(`Water passed — ${water.sites} sites and ${water.meshes} meshes.`)
const reef = auditReef()
console.log(`Seabed passed — ${reef.sites} patches and ${reef.meshes} meshes.`)
const manila = auditManila()
console.log(`Metro Manila passed — ${manila.sites} tiles and ${manila.meshes} sampled meshes.`)
const mall = auditMall()
console.log(`Mall of Asia passed — ${mall.sites} exhibits, ${mall.meshes} meshes and ${mall.signs} signs.`)
const districts = [...auditDistricts(), ...auditRegions()]
console.table(
  districts.map(({ name, entries, maxima, culled }) => ({
    district: name,
    entries,
    ...maxima,
    middleCulled: culled.middle,
    farCulled: culled.far,
  })),
)
console.log("Triangle counts are per-tier maxima per site.")
console.log("Source checks only for independent renderers in " + sources.independent.join(", ") + ".")
