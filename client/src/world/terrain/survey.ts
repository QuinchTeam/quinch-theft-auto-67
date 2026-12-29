import { rockyCoast } from "../../../../shared/baguio/coast.js"
import { islandRegion } from "../../../../shared/palawan/survey.js"
import { sandWidth } from "../../../../shared/province/relief.js"
import { watercourse, whitewater, type Watercourse } from "../../../../shared/province/water.js"
import { ashCover } from "../../../../shared/smokey/grade.js"
import { riverPollution } from "../../../../shared/smokey/river.js"
import { elevation, inland, paddyLevel, surveyedElevation } from "../../../../shared/terrain.js"

export type Tile = { x: number; z: number; size: number; stitch: number }
export type Survey = ReturnType<typeof surveyTile>
export type SurveyRequest = { tiles: Tile[]; resolution: number; streaming: boolean }
export type SurveyResult = { tile: Tile; survey: Survey }

// Regional pigment is cheap per vertex, even on the distant landscape.
// Alpha still holds the signed distance to the shoreline in metres.
export function pigment(x: number, z: number) {
  // The western strand and Palawan never share a tile. East of the
  // mainland the blue channel identifies the limestone islands instead.
  if (islandRegion(x, z)) return 255
  return (
    (Math.round(ashCover(x, z) * 255) << 16) |
    (Math.round(rockyCoast(x, z) * 255) << 8) |
    Math.round(sandWidth(x, z) * 4)
  )
}

export function waterPaint(x: number, z: number, h: number, course: Watercourse | undefined) {
  const rice = x < 20 && z < 655 && h > 1 ? paddyLevel(x, z) : undefined
  // Negative green distinguishes the flooded soil from pools and rivers.
  if (rice !== undefined) return { level: rice, green: -1, blue: 0 }
  // Whitewater and Smokey runoff occupy disjoint watersheds.
  if (course && course.edge < 7)
    return { level: course.level, green: 0, blue: Math.round(255 * whitewater(course, x, z)) / 255 }
  return { level: 0, green: 0, blue: -riverPollution(x, z) }
}

// The first island survey can run alongside the scene builders. Keep the
// same samples for startup, the main-thread fallback and later tile swaps.
export function surveyTile({ x, z, size }: Tile, n: number) {
  const row = n + 1
  const heights = new Float32Array(row * row)
  const coast = new Float32Array(row * row)
  const paint = new Uint32Array(row * row)
  const levels = new Float64Array(row * row)
  const water = new Float32Array(2 * row * row)
  // Four edges of n vertices, counting each corner once. Each stores the
  // two slope components which need samples from outside this tile.
  const edges = new Float64Array(8 * n)
  let edge = 0
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const u = (x * n + size * i) / n,
        v = (z * n + size * j) / n,
        k = j * row + i
      const course = watercourse(u, v)
      coast[k] = inland(u, v)
      heights[k] = surveyedElevation(u, v, coast[k], course)
      paint[k] = pigment(u, v)
      const { level, green, blue } = waterPaint(u, v, heights[k], course)
      levels[k] = level
      water[2 * k] = green
      water[2 * k + 1] = blue
      if (!i || !j || i === n || j === n) {
        edges[edge++] = elevation(u - 1, v) - elevation(u + 1, v)
        edges[edge++] = elevation(u, v - 1) - elevation(u, v + 1)
      }
    }
  return { heights, coast, edges, paint, levels, water }
}
