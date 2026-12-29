import assert from "node:assert/strict"
import { marineSites, reefGeometry, reefSize } from "../../client/src/world/water/reef.js"
import { riverX } from "../../shared/geography.js"
import { canalZ } from "../../shared/metro/estero.js"
import { resort, tideLine } from "../../shared/palawan/survey.js"
import { checkMesh } from "./mesh.js"

// Three measured detail levels per 16 m seabed patch. Marine debris
// shares the stream with the reef, but only occurs in polluted channels.
const areas = [
  ["Pangulasian reef", resort.x, tideLine + 13, [5300, 2900, 1100]],
  ["river stones", riverX(0), 0, [2100, 1100, 450]],
  ["Smokey bend", riverX(535), 535, [1900, 1100, 550]],
  ["estero", -372, canalZ, [2800, 1800, 850]],
] as const

export function auditReef() {
  let meshes = 0
  const kinds = new Set<string>()
  for (const [name, x, z, budget] of areas) {
    const survey = () => marineSites(Math.floor(x / reefSize), Math.floor(z / reefSize))
    const sites = survey()
    assert.deepEqual(sites, survey(), name + " changed between surveys")
    for (const s of sites) {
      assert.ok(s.y < 0 && s.y + s.radius < 0, name + " escaped the bed")
      kinds.add(s.kind)
    }
    let previous = Infinity
    for (const [index, level] of (["near", "light", "middle"] as const).entries()) {
      previous = checkMesh(name + " " + level, () => reefGeometry(sites, level), Math.min(previous, budget[index]))
      meshes++
    }
  }
  assert.deepEqual(kinds, new Set(["blade", "coral", "clam", "shell", "star", "scrap", "pebble"]))
  return { sites: areas.length, meshes }
}
