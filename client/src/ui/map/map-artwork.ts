import { MILL, swimBoundary, trails, trailWidth } from "../../../../shared/geography.js"
import { inland, randomSequence, surveyedElevation, trees } from "../../../../shared/terrain.js"
import { court, walks, walkWidth } from "../../../../shared/village.js"
import { harbor, roads as villageRoads } from "../../../../shared/streets.js"
import { citySand } from "../../../../shared/waterfront/dunes.js"
import { sandWidth } from "../../../../shared/province/relief.js"
import { watercourse } from "../../../../shared/province/water.js"
import { eastEnd, riverLinks, westEnd } from "../../../../shared/metro/crossings.js"
import { ashCover } from "../../../../shared/smokey/grade.js"
import { rockyCoast } from "../../../../shared/baguio/coast.js"
import { islandRegion } from "../../../../shared/palawan/survey.js"
import type { Point } from "../../../../shared/world.js"
import { paintMetro } from "../../world/terrain/paving/bgc.js"
import { paintManila } from "../../world/terrain/paving/manila.js"
import { paintFields, paintProvince } from "../../world/terrain/paving/province.js"
import { paintBaguio } from "./baguio-map.js"
import { paintMall } from "./mall-map.js"
import { paintPantalan } from "./pantalan-map.js"
import { paintSmokey } from "./smokey-map.js"
import { paintWaterfront } from "./waterfront-map.js"
import { islandColour, paintPalawan } from "./palawan-map.js"

export type MapArea = Point & { radius: number; samples: number; pixels: number }
export type MapRequest = { area: MapArea } & (
  { kind: "overview" } | { kind: "nearby" | "detail"; id: number }
)
export type CancelLocal = { kind: "cancel" }
export type MapResult = MapRequest & { bitmap: ImageBitmap }
type Brush = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

// North is +Z. Finish a row before yielding so the slope sample and
// seeded colour sequence are identical regardless of the frame budget.
function* relief(brush: Brush, centre: MapArea) {
  const size = centre.samples
  const step = (2 * centre.radius) / size
  const image = brush.createImageData(size, size)
  const random = randomSequence(238),
    above = new Float32Array(size)
  for (let j = 0; j < size; j++) {
    let previous = 0
    for (let i = 0; i < size; i++) {
      const x = centre.x + (i + 0.5 - size / 2) * step,
        z = centre.z + (size / 2 - j - 0.5) * step
      const coast = inland(x, z),
        course = watercourse(x, z),
        h = surveyedElevation(x, z, coast, course)
      const base =
        islandRegion(x, z) || (coast <= 0 && h <= 0)
          ? islandColour(h, coast)
          : h <= (course && course.edge < 7 ? course.level : 0)
            ? [50, 146, 154]
          : ashCover(x, z) > 0.47
            ? h > 248
              ? [215, 230, 231]
              : h > 171
                ? [144, 138, 126]
                : [126, 107, 86]
            : coast < 15 + sandWidth(x, z)
              ? rockyCoast(x, z) > 0.5
                ? [103, 113, 112]
                : [248, 215, 149]
              : x < -400 && h > 92
                ? h > 207
                  ? [134, 91, 70]
                  : [122, 123, 99]
                : h < 48
                  ? [119 + h * 0.88, 166 + h * 0.39, 86 + h * 0.55]
                  : h < 94
                    ? [161 + (h - 48) * 0.62, 185 - (h - 48) * 0.45, 112 + (h - 48) * 0.38]
                    : h < 128
                      ? [188, 169, 138]
                      : [225, 236, 225]
      if (!i) previous = h
      if (!j) above[i] = h
      const slope = (h - 0.5 * (previous + above[i])) / step
      const line =
        h > 10 &&
        (Math.floor(h / 14) !== Math.floor(previous / 14) || Math.floor(h / 14) !== Math.floor(above[i] / 14))
      const shade = h > 0 ? Math.max(-43, Math.min(43, slope * 68)) - (line ? 16 : 0) : 0
      const k = (j * size + i) * 4
      // The sea continues beyond the square survey on a wide display.
      const grain = random() * 10 - 5
      const tint = shade + (base[0] === 23 && base[2] === 111 ? 0 : grain)
      const dune = h > 0 ? citySand(x, z, coast) : 0
      const strand = x < 180 ? [222, 222, 214] : [249, 241, 216]
      for (let channel = 0; channel < 3; channel++)
        image.data[k + channel] = base[channel] * (1 - dune) + dune * strand[channel] + tint
      image.data[k + 3] = 255
      previous = above[i] = h
    }
    yield
  }
  brush.putImageData(image, 0, 0)
  return brush.canvas
}

function roads(ctx: CanvasRenderingContext2D, paths: Point[][], width: number, fill: string) {
  ctx.beginPath()
  for (const [a, ...b] of paths) {
    ctx.moveTo(a.x, a.z)
    for (const p of b) ctx.lineTo(p.x, p.z)
  }
  ctx.strokeStyle = "#795632ba"
  ctx.lineWidth = width + 1.6
  ctx.stroke()
  ctx.strokeStyle = fill
  ctx.lineWidth = width
  ctx.stroke()
}

export function* renderMap(area: MapArea, surface: Brush, underlay: Brush) {
  const background = yield* relief(underlay, area)
  const size = area.pixels, extent = area.radius
  surface.drawImage(background, 0, 0, size, size)
  yield
  // Painter functions shared with 3D paving use only the common 2D API.
  const brush = surface as CanvasRenderingContext2D
  const centre = area
  const overlaps = (west: number, south: number, east: number, north: number) =>
    area.x - extent < east && area.x + extent > west &&
    area.z - extent < north && area.z + extent > south
  brush.translate(size / 2, size / 2)
  brush.scale(size / (2 * extent), -size / (2 * extent))
  brush.translate(-centre.x, -centre.z)
  brush.lineJoin = brush.lineCap = "round"
  const rural = overlaps(-1850, -1000, 250, 900)
  if (rural) paintFields(brush, true)
  brush.fillStyle = "#e8bd57"
  brush.fillRect(MILL.x - 69, MILL.z - 47, 138, 94)
  for (const [x, z] of trees) {
    if (Math.abs(x - area.x) > extent + 5 || Math.abs(z - area.z) > extent + 5) continue
    brush.fillStyle = "#236143bb"
    brush.beginPath()
    brush.arc(x, z, 4.2, 0, 2 * Math.PI)
    brush.fill()
    brush.fillStyle = "#69a34c"
    brush.fillRect(x - 2.1, z + 0.1, 2.9, 2.5)
  }
  roads(brush, trails, trailWidth, "#ffe1a0")
  const village = overlaps(-540, -1200, 950, -480)
  if (village) roads(brush, walks, walkWidth, "#eacf91")
  if (village) for (const s of villageRoads)
    roads(brush, [[s, { x: s.x + s.dx, z: s.z + s.dz }]], s.width, s.type === "alley" ? "#e2c698" : "#ffeac8")
  brush.fillStyle = "#528984"
  brush.fillRect(court.x - 7, court.z - 12, 14, 24)
  brush.fillStyle = "#af7742"
  brush.fillRect(harbor.x - 3.6, harbor.z - 12, 7.2, 23)
  brush.fillRect(harbor.x - 15, harbor.z - 15, 30, 7)
  yield
  if (rural) paintProvince(brush, true)
  if (village) paintPantalan(brush)
  if (overlaps(120, -1000, 2000, 830)) paintBaguio(brush)
  yield
  if (overlaps(-100, -660, 1900, 1850)) paintMetro(brush, true)
  yield
  if (overlaps(-1820, 440, 120, 2020)) paintManila(brush, true)
  if (overlaps(-120, 680, 1830, 2050)) paintWaterfront(brush)
  if (overlaps(-100, -2420, 2600, -480)) paintPalawan(brush)
  if (overlaps(1500, 890, 2620, 1750)) paintMall(brush)
  for (const { z, width, walk } of riverLinks) {
    const span = [
      [
        { x: westEnd, z },
        { x: eastEnd, z },
      ],
    ]
    roads(brush, span, width + walk * 2, "#c0bab0")
    roads(brush, span, width, "#454c59")
    roads(brush, span, 2.8, "#ffd386")
  }
  if (overlaps(200, 220, 965, 960)) paintSmokey(brush)
  brush.save()
  brush.beginPath()
  for (let i = 0; i <= 4096; i++) {
    const p = swimBoundary((i * Math.PI) / 2048)
    brush.lineTo(p.x, p.z)
  }
  brush.setLineDash([24, 23])
  brush.strokeStyle = "#0d4158bc"
  brush.lineWidth = 10
  brush.stroke()
  brush.strokeStyle = "#cff6eb"
  brush.lineWidth = 5
  brush.stroke()
  brush.restore()
  brush.resetTransform()
}
