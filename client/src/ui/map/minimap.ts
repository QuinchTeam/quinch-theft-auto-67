import {
  ARCH,
  BEACON,
  MILL,
  POND,
  SUMMIT,
  TOWER,
  swimBoundary,
  villageEntry,
  trails,
  trailWidth,
} from "../../../../shared/geography.js"
import { surveyedElevation, inland, randomSequence, trees, elevation } from "../../../../shared/terrain.js"
import { estateEdge, mallX } from "../../../../shared/moa/site.js"
import { byTheBay, floorNames, mallDestinations, mallEntry, mallLevel, mallView } from "./mall-directory.js"
import { paintMall, paintMallGuide } from "./mall-map.js"
import { bossSites, paintBosses, pickBoss } from "./boss-map.js"
import { mallOverlay } from "./mall-overlay.js"
import { availableCar, seatCount } from "../../../../shared/driving.js"
import { cityCenter, cityPins, destinations, districtMap, paintBaguio, paintGuide } from "./baguio-map.js"
import { court, lots, walks, walkWidth } from "../../../../shared/village.js"
import { harbor, roads as villageRoads } from "../../../../shared/streets.js"
import type { Point } from "../../../../shared/world.js"
import type { BeaconView } from "../../../../shared/battle.js"
import { places } from "../../../../shared/places.js"
import { paintPantalan } from "./pantalan-map.js"
import { paintMetro } from "../../world/terrain/paving/bgc.js"
import { paintManila } from "../../world/terrain/paving/manila.js"
import { paintWaterfront } from "./waterfront-map.js"
import { citySand } from "../../../../shared/waterfront/dunes.js"
import { paintFields, paintProvince } from "../../world/terrain/paving/province.js"
import { mayon, sandWidth } from "../../../../shared/province/relief.js"
import { crater, watercourse, hotSpring } from "../../../../shared/province/water.js"
import { beachPark, provinceStops, skylineHills, tinagoFalls, turnoutPins } from "./province-map.js"
import { bridgeStops, manilaDestinations, manilaPins, manilaView, paintManilaGuide } from "./manila-map.js"
import { crossingAt, eastEnd, riverLinks, westEnd } from "../../../../shared/metro/crossings.js"
import { manilaCenter, manilaClearance } from "../../../../shared/metro/roads.js"
import { metroDestinations, metroPins, metroView, paintMetroGuide } from "./bgc-map.js"
import { mountainStops, paintSmokey, mountainPins } from "./smokey-map.js"
import { centre as metroCenter } from "../../../../shared/bgc/roads.js"
import { summitGate } from "../../../../shared/smokey/route.js"
import { ashCover } from "../../../../shared/smokey/grade.js"
import { rockyCoast } from "../../../../shared/baguio/coast.js"
import type { WorldConnection } from "../../network/room.js"
import { paintRoute, routeFor } from "./route-guide.js"
import { islandRegion } from "../../../../shared/palawan/survey.js"
import {
  dives, islandColour, paintPalawan, paintPalawanGuide, palawanSites, palawanView, sailingPins, shorePins,
} from "./palawan-map.js"

const ink = "#123634",
  paper = "#fff2c5"
const localRadius = 116
export const islandMap = { x: 346, z: -30, radius: 2410 }
const centre = islandMap
const extent = islandMap.radius
const sites = [
  {
    point: { x: 0, z: 0 },
    name: "Camp",
    path: "M0 -11Q1 -6 6 -3Q12 4 4 9L1 10Q5 5 0 2Q-4 6 -2 10Q-12 7 -7 -4L-4 -1Q-1 -4 0 -11Z",
  },
  {
    point: TOWER,
    name: "Watchtower",
    path: "M-9 -9H-5V-5H-2V-9H2V-5H5V-9H9V-2L7 0V9H2V4Q0 1 -2 4V9H-7V0L-9 -2Z",
  },
  {
    point: MILL,
    name: "Windmill",
    path: "M-10 -6L-6 -10L1 -1L7 -10L10 -6L1 1L10 7L6 10L0 2L-7 10L-10 6L-1 0Z",
    left: true,
  },
  {
    point: BEACON,
    name: "Lighthouse",
    lift: 7,
    path: "M-6 10L-4 -2H4L6 10ZM-5 -4V-7H5V-4ZM-7 -8L0 -12L7 -8ZM-7 -6L-12 -9V-3ZM7 -6L12 -9V-3Z",
  },
  {
    point: SUMMIT,
    name: "Smokey Mountain",
    left: true,
    path: "M-11 8L-2 -10L2 -3L5 -7L12 8ZM-5 -1L-2 -3L1 -1L-2 -7Z",
  },
  {
    point: mayon,
    name: "Mayon",
    left: true,
    lift: -34,
    path: "M-12 8L-4 -7H4L12 8ZM-7 3L-2 -4H2L5 1L1 -1L-1 1L-3 -1Z",
  },
  {
    point: crater,
    name: "Taal",
    left: true,
    lift: -9,
    path: "M-12 4L-4 -6H4L12 4ZM-12 7Q-6 3 0 7T12 7V10Q6 13 0 10T-12 10Z",
  },
  {
    point: tinagoFalls,
    name: "Tinago Falls",
    lift: 17,
    path: "M-11 -8H3Q8 -8 8 -1V5H5V-1Q5 -5 2 -5H-11ZM-11 -3H0V6H-4V0H-11ZM-11 8H12V10H-11Z",
  },
  {
    point: hotSpring,
    name: "Pansol",
    path: "M-10 2Q0 7 10 2L8 8H-8ZM-7 1L-5 -3L-7 -7L-4 -10L-5 -7L-3 -3L-5 1ZM1 1L3 -3L1 -7L4 -11L3 -7L6 -3L3 1Z",
  },
  {
    point: skylineHills,
    name: skylineHills.name,
    left: true,
    lift: 14,
    path: "M-11-3L4-10V-2H11V9H-11ZM-7 0V5H-3V0ZM1 2V6H8V2Z",
  },
  {
    point: beachPark,
    name: beachPark.name,
    left: true,
    lift: 17,
    path: "M-11 0Q-8-10 0-10Q9-10 11 0H2V7H-1V0ZM-11 6L-2 8L11 5V9L-1 11L-11 9Z",
  },
  { point: metroCenter, name: "BGC", path: "M-11 10V-3H-6V10ZM-4 10V-8H-1V-12H2V-8H5V10ZM7 10V-6H11V10Z" },
  {
    point: mallEntry,
    name: mallEntry.name,
    alias: "MOA",
    path: "M-9 -5H9L11 9H-11ZM-5 -4V-6A5 5 0 0 1 5 -6V-4H3V-6A3 3 0 0 0-3 -6V-4Z",
  },
  {
    point: manilaCenter,
    name: "Metro Manila",
    left: true,
    path: "M-12 10V-4L-6-8V10ZM-4 10V-12L3-8V10ZM5 10V-4H10V10ZM-9-2H9V2H-9Z",
  },
  {
    point: cityCenter,
    name: "Baguio",
    path: "M-8 -1L-3 -10L2 -1H0L5 6H-1V11H-5V6H-11L-6 -1ZM3 -3L7 -10L12 0H9L13 6H7Z",
  },
  { point: ARCH, name: "Sea Arch", path: "M-11 8L-9 -5L-5 -9H5L9 -5L11 8H5V1Q0 -8 -5 1V8Z" },
  {
    point: POND,
    name: "Lily Pond",
    lift: -18,
    path: "M-12 -1Q-5 -1 -2 5Q-6 -2 0 -10Q6 -2 2 5Q5 -1 12 -1Q10 8 0 8Q-10 8 -12 -1",
    left: true,
  },
  {
    point: places.plaza,
    name: "Pantalan",
    path: "M-11 -1L0 -10L11 -1H8V9H2V3H-2V9H-8V-1Z",
    left: true,
  },
  ...sailingPins,
]
const nearbySites = [
  { point: harbor, name: "Fish Port", path: "M-11 1H11L6 8H-6ZM-1 -10H1V0H-1ZM2 -9L9 -1H2ZM-2 -7V-1H-8Z" },
  ...shorePins,
  ...sites.filter(
    (site) => !["Pantalan", "Baguio", "BGC", "Metro Manila", "Smokey Mountain"].includes(site.name),
  ),
  ...manilaPins,
  ...mountainPins,
  ...turnoutPins,
  ...metroPins,
  ...cityPins,
  { point: court, name: "Court", path: "M-10 -7H10V7H-10ZM-8 -5V5H-1V-5ZM1 -5V5H8V-5Z" },
  { point: places.market, name: "Palengke", path: "M-8 -9H8L11 -2H-11ZM-9 0H-5V6H5V0H9V10H-9Z" },
  { point: places.lantern, name: "Parol", path: "M0 -12L3 -4H12L5 2L7 11L0 6L-7 11L-5 2L-12 -4H-3Z" },
  {
    point: places.terminal,
    name: "Rotonda",
    path: "M0 -11A11 11 0 1 1 0 11A11 11 0 1 1 0 -11M-1 -8H1V-1H8V1H-1Z",
  },
  { point: places.school, name: "Paaralan", path: "M-12 -5L0 -10L12 -5L0 1ZM-7 0L0 3L7 0V6L0 9L-7 6Z" },
  { point: places.shipyard, name: "Gawaan", path: "M-11 1H11L6 8H-6ZM-1 -10H1V0H-1ZM2 -9L9 -1H2Z" },
  { point: places.kiln, name: "Hurno", path: "M-9 -9H9V-6L6 -5Q14 0 6 10H-6Q-14 0 -6 -5L-9 -6Z" },
  { point: places.veranda, name: "Azotea", path: "M-11 7V-1L-6 -6H6L11 -1V7H6V1Q0 -5 -6 1V7Z" },
  ...lots
    .filter((b) => b.kind === "chapel" || b.kind === "inn")
    .map((b) => ({
      point: b,
      name: b.kind,
      path:
        b.kind === "chapel"
          ? "M-2 -11H2V-6H7V-2H2V9H-2V-2H-7V-6H-2Z"
          : "M-11 -7H-8V1H-2V-5H8L11 -2V8H8V5H-8V8H-11ZM-7 -4H-3V0H-7Z",
    })),
]

export const carPin = "Nearest available car"
export const vehiclePins = {
  car: carPin,
  speedboat: "Nearest available speedboat",
  kayak: "Nearest available kayak",
}
const accessStops = [{ name: "Pantalan", ...villageEntry }, ...provinceStops]
export const islandDestinations = [
  { name: "Camp", x: 0, z: -3 },
  { name: "Camp Drive", x: 38, z: -30 },
  { name: "South ford", x: 329, z: -548 },
  ...accessStops,
  beachPark,
  skylineHills,
  { name: "Baguio", x: 1220, z: -52 },
  { name: "Ridge Road", x: 1220, z: 475 },
  { name: "BGC", ...metroCenter },
  mallEntry,
  byTheBay,
  { name: "Metro Manila", ...manilaCenter },
  ...bridgeStops,
  ...sailingPins.map(({ point }) => point),
]
const placesByName = new Map<string, Point>([
  ...mallDestinations,
  ...destinations,
  ...metroDestinations,
  ...manilaDestinations,
  ...[...islandDestinations, ...mountainStops, ...bossSites, ...palawanSites, ...dives].map((p) => [p.name, p] as const),
])
export function pickIsland(u: number, v: number) {
  const x = centre.x + (u - 0.5) * 2 * extent,
    z = centre.z + (0.5 - v) * 2 * extent
  const distance = (p: Point) => Math.hypot(x - p.x, z - p.z)
  const boss = pickBoss(x, z)
  if (boss) return boss
  const site = sites.reduce((a, b) => (distance(a.point) < distance(b.point) ? a : b))
  const turnout = accessStops.reduce((a, b) => (distance(a) < distance(b) ? a : b))
  if (distance(turnout) < Math.min(48, distance(site.point))) return turnout.name
  if (distance(site.point) < 84 && placesByName.has(site.name)) return site.name
  if (Math.hypot(x - summitGate.x, z - summitGate.z) < 72) return "Smokey Mountain"
  const crossing = crossingAt(x, z, 36)
  if (crossing) return crossing.name
  if (manilaClearance(x, z) <= 0) return "Metro Manila"
  if (estateEdge(x, z) <= 0) return x > mallX + 295 ? byTheBay.name : mallEntry.name
  if (Math.abs(x - metroCenter.x) < 614 && Math.abs(z - metroCenter.z) < 453) return "BGC"
  return ""
}
// Keep both ends of the frequent canvas copies on the CPU. Otherwise a
// discarded GPU atlas can leave only the live markers over a blank map.
function mapBrush(image: HTMLCanvasElement) {
  return image.getContext("2d", { willReadFrequently: true })!
}
function layer(size: number) {
  const image = document.createElement("canvas")
  image.width = image.height = size
  return mapBrush(image)
}

// North is +Z. Finish a row before yielding so the slope sample and
// seeded colour sequence are identical regardless of the frame budget.
function* relief(size: number) {
  const step = (2 * extent) / size
  const brush = layer(size),
    image = brush.createImageData(size, size)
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
      const slope = (h - 0.5 * (previous + above[i])) / step
      const line =
        h > 10 &&
        (Math.floor(h / 14) !== Math.floor(previous / 14) || Math.floor(h / 14) !== Math.floor(above[i] / 14))
      const shade = h > 0 ? Math.max(-43, Math.min(43, slope * 68)) - (line ? 16 : 0) : 0
      const k = (j * size + i) * 4,
        tint = shade + random() * 10 - 5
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

function landscape() {
  const size = 3072,
    brush = layer(size)
  brush.translate(size / 2, size / 2)
  brush.scale(size / (2 * extent), -size / (2 * extent))
  brush.translate(-centre.x, -centre.z)
  brush.lineJoin = brush.lineCap = "round"
  paintFields(brush, true)
  brush.fillStyle = "#e8bd57"
  brush.fillRect(MILL.x - 69, MILL.z - 47, 138, 94)
  for (const [x, z] of trees) {
    brush.fillStyle = "#236143bb"
    brush.beginPath()
    brush.arc(x, z, 4.2, 0, 2 * Math.PI)
    brush.fill()
    brush.fillStyle = "#69a34c"
    brush.fillRect(x - 2.1, z + 0.1, 2.9, 2.5)
  }
  roads(brush, trails, trailWidth, "#ffe1a0")
  roads(brush, walks, walkWidth, "#eacf91")
  for (const s of villageRoads)
    roads(brush, [[s, { x: s.x + s.dx, z: s.z + s.dz }]], s.width, s.type === "alley" ? "#e2c698" : "#ffeac8")
  brush.fillStyle = "#528984"
  brush.fillRect(court.x - 7, court.z - 12, 14, 24)
  brush.fillStyle = "#af7742"
  brush.fillRect(harbor.x - 3.6, harbor.z - 12, 7.2, 23)
  brush.fillRect(harbor.x - 15, harbor.z - 15, 30, 7)
  paintProvince(brush, true)
  paintPantalan(brush)
  paintBaguio(brush)
  paintMetro(brush, true)
  paintManila(brush, true)
  paintWaterfront(brush)
  paintPalawan(brush)
  paintMall(brush)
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
  paintSmokey(brush)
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

  // Roads, trees, coastline fixtures and buildings are sharp immediately.
  // Replace only the terrain underlay once the full survey is ready.
  const coarse = relief(270)
  let row = coarse.next()
  while (!row.done) row = coarse.next()
  let preview: HTMLCanvasElement | undefined = row.value
  const survey = relief(810)
  function refine() {
    if (!preview) return false
    const end = performance.now() + 3
    do {
      const next = survey.next()
      if (next.done) {
        brush.globalCompositeOperation = "destination-over"
        brush.drawImage(next.value, 0, 0, size, size)
        preview = undefined
        return true
      }
    } while (performance.now() < end)
    return false
  }
  function paint(ctx: CanvasRenderingContext2D, focus: Point, radius: number) {
    const width = ctx.canvas.width
    function draw(image: HTMLCanvasElement) {
      const ratio = image.width / (2 * extent)
      ctx.drawImage(
        image,
        (focus.x - centre.x + extent - radius) * ratio,
        (extent + centre.z - focus.z - radius) * ratio,
        2 * radius * ratio,
        2 * radius * ratio,
        0,
        0,
        width,
        width,
      )
    }
    if (preview) draw(preview)
    draw(brush.canvas)
  }
  return { refine, paint }
}

function symbol(
  ctx: CanvasRenderingContext2D,
  site: { name: string; path: string; left?: boolean; alias?: string; lift?: number },
  x: number,
  y: number,
  labelSize = 0,
) {
  ctx.save()
  ctx.translate(x, y)
  if (labelSize) ctx.scale(labelSize / 23, labelSize / 23)
  ctx.lineJoin = "round"
  ctx.beginPath()
  ctx.arc(0, 0, 16, 0, Math.PI * 2)
  ctx.fillStyle = ink
  ctx.fill()
  ctx.strokeStyle = paper
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.fillStyle = site.name === "Camp" ? "#ffae4a" : paper
  ctx.fill(new Path2D(site.path), "evenodd")
  if (labelSize) {
    ctx.lineWidth = 6
    ctx.font = "bold 23px Georgia,serif"
    ctx.textAlign = site.left ? "right" : "left"
    const dx = site.left ? -24 : 24
    ctx.strokeStyle = ink
    const dy = 7 - (site.lift ?? 0)
    ctx.strokeText(site.alias ?? site.name, dx, dy)
    ctx.fillStyle = paper
    ctx.fillText(site.alias ?? site.name, dx, dy)
  }
  ctx.restore()
}

export function createMap(
  canvas: HTMLCanvasElement,
  room: WorldConnection,
  sightings?: { current: BeaconView[] },
) {
  const ctx = mapBrush(canvas)
  const terrain = landscape(),
    atlas = layer(1024)
  const project = (n: number) => 512 + (n * 512) / extent
  let lastLabelSize = 0
  let lastRoute: Point[] | undefined
  let lastManilaRoute: Point[] | undefined
  const guides = new Map<string, HTMLCanvasElement>()
  const inside = mallOverlay()
  let lastFloor = -1
  let lastPage = 0
  let last = 0
  return (facingYaw: number, now: number) => {
    if (terrain.refine()) {
      lastLabelSize = 0
      guides.clear()
    }
    if (now - last < 0.046) return
    const players = room.state.players,
      me = players.get(room.sessionId)
    if (!me) return
    last = now
    const chartName = canvas.dataset.map
    const moa = chartName === "moa"
    const palawan = chartName === "palawan"
    const district = chartName === "baguio" || chartName === "bgc" || chartName === "manila" || moa || palawan
    const view = palawan ? palawanView : moa
      ? mallView
      : chartName === "bgc"
        ? metroView
        : chartName === "manila"
          ? manilaView
          : districtMap
    const full = district || canvas.dataset.map === "island"
    const focus = district ? view : full ? centre : me
    const size = canvas.width,
      radius = district ? view.radius : full ? extent : me.car ? 185 : localRadius
    const scale = size / (2 * radius)
    const px = (x: number) => size / 2 + (x - focus.x) * scale
    const py = (z: number) => size / 2 - (z - focus.z) * scale
    const selected = canvas.dataset.destination ?? ""
    const inMall = estateEdge(me.x, me.z) <= 0
    const here = inMall ? mallLevel(elevation(me.x, me.z) + me.lift) : 1
    const floor = moa ? Number(canvas.dataset.mallFloor ?? 1) : here
    const target = mallDestinations.get(selected)
    const route = target && (moa || (!full && inMall)) ? undefined : routeFor(selected, me)
    // Keep off-map pins clear of the stamp book and numbered shop index.
    const mapTop = palawan ? 127 : moa ? 93 : chartName === "bgc" ? 101 : chartName === "manila" ? 142 : 0
    const mapBottom = palawan ? 896 : moa ? 907 : chartName === "bgc" ? 812 : chartName === "manila" ? 875 : size
    const edgeRatio = (dx: number, dy: number, pad: number) => {
      const spaceY = dy < 0 ? size / 2 - mapTop : mapBottom - size / 2
      return Math.min(1, (size / 2 - pad) / Math.abs(dx), (spaceY - pad) / Math.abs(dy))
    }
    const labelSize = full ? Math.min(36, Math.max(23, Math.round((12 * size) / canvas.clientWidth))) : 0
    // Every frame replaces the previous markers, even when a cached chart
    // is transparent or the local view extends past the map boundary.
    ctx.fillStyle = "#17566f"
    ctx.fillRect(0, 0, size, size)
    if (district) {
      if (moa && floor !== lastFloor) {
        lastFloor = floor
        guides.delete("moa")
      }
      const page = Number(canvas.dataset.stamps) || 0
      if (lastPage !== page) {
        lastPage = page
        guides.delete("bgc")
      }
      let guide = guides.get(chartName)
      if (!guide || (chartName === "manila" && route !== lastManilaRoute)) {
        const chart = guide ? mapBrush(guide) : layer(1024)
        terrain.paint(chart, focus, radius)
        if (moa) paintMallGuide(chart, floor)
        else if (palawan) paintPalawanGuide(chart)
        else if (chartName === "bgc") paintMetroGuide(chart, page)
        else if (chartName === "manila") {
          // Draw the route over the roads, beneath the labels and pins.
          lastManilaRoute = route
          paintManilaGuide(chart, () => {
            if (route) paintRoute(chart, route, px, py, true)
          })
        } else paintGuide(chart)
        guide = chart.canvas
        guides.set(chartName, guide)
      }
      ctx.drawImage(guide, 0, 0, size, size)
    } else if (full) {
      if (lastLabelSize !== labelSize || lastRoute !== route) {
        lastLabelSize = labelSize
        lastRoute = route
        terrain.paint(atlas, centre, extent)
        if (route) paintRoute(atlas, route, px, py, true)
        // Draw the camp and the broken watchtower as inked map symbols.
        for (const site of sites)
          symbol(atlas, site, project(site.point.x - centre.x), project(centre.z - site.point.z), labelSize)
      }
      ctx.drawImage(atlas.canvas, 0, 0, size, size)
    } else {
      terrain.paint(ctx, me, radius)
      if (inMall) inside.nearby(ctx, floor, px, py, scale)
      if (route) paintRoute(ctx, route, px, py, false)
      for (const site of nearbySites) {
        const x = px(site.point.x),
          y = py(site.point.z)
        if (x > -16 && y > -16 && x < size + 16 && y < size + 16) symbol(ctx, site, x, y)
      }
    }

    if (!moa && !palawan) paintBosses(ctx, room.state, px, py, scale, full && !district, district)
    if (moa || (!full && inMall)) inside.directions(ctx, me, here, floor, selected, full, px, py)
    let destination = moa && target && target.floor !== floor ? undefined : placesByName.get(selected)
    let nearest = Infinity
    if (!full || Object.values(vehiclePins).includes(selected)) {
      for (const car of room.state.cars.values()) {
        if (!availableCar(car)) continue
        const d = Math.hypot(car.x - me.x, car.z - me.z)
        if (selected === vehiclePins[car.kind] && d < nearest) {
          destination = car
          nearest = d
        }
        if (full || d > radius * 1.42) continue
        const x = px(car.x),
          y = py(car.z)
        ctx.save()
        ctx.translate(x, y)
        ctx.fillStyle = car.kind === "kayak" ? "#ffdc72" : car.kind === "speedboat" ? "#9ee7ff" : "#7dffe9"
        ctx.strokeStyle = "#083836"
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.arc(0, 0, 9, 0, 2 * Math.PI)
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        if (car.kind === "kayak") {
          ctx.ellipse(0, 0, 6, 2.5, -0.55, 0, 2 * Math.PI)
          ctx.moveTo(-2.7, -4.6)
          ctx.lineTo(2.7, 4.6)
        } else if (car.kind === "speedboat") {
          ctx.moveTo(-5, 0)
          ctx.lineTo(6, -1)
          ctx.lineTo(3, 3)
          ctx.lineTo(-4, 3)
          ctx.closePath()
          ctx.moveTo(-3, -3.5)
          ctx.lineTo(0, -3.5)
          ctx.lineTo(2, -0.5)
        } else {
          ctx.arc(-2.6, 0, 2.56, 0, 2 * Math.PI)
          ctx.moveTo(0.5, 0)
          ctx.lineTo(6, 0)
          ctx.lineTo(6, 3.1)
        }
        ctx.stroke()
        ctx.restore()
      }
    }
    if (destination) {
      const dx = px(destination.x) - size / 2,
        dy = py(destination.z) - size / 2
      const ratio = edgeRatio(dx, dy, full ? 28 : 16)
      const x = size / 2 + ratio * dx,
        y = size / 2 + ratio * dy
      const distance = Math.round(Math.hypot(destination.x - me.x, destination.z - me.z))
      ctx.save()
      ctx.beginPath()
      ctx.arc(x, y, full ? 20 : 11, 0, Math.PI * 2)
      ctx.strokeStyle = ink
      ctx.lineWidth = full ? 11 : 8
      ctx.stroke()
      ctx.lineWidth = full ? 5 : 4
      ctx.strokeStyle = "#62ffde"
      ctx.stroke()
      if (!full) {
        const label = distance + " m" + (target && inMall ? " · " + floorNames[target.floor] : "")
        const margin = target && inMall ? 69 : 42
        const tx = Math.max(margin, Math.min(x, size - margin)),
          ty = y < 46 ? y + 39 : y - 19
        ctx.textAlign = "center"
        ctx.font = "bold 20px sans-serif"
        ctx.lineWidth = 5
        ctx.strokeStyle = ink
        ctx.strokeText(label, tx, ty)
        ctx.fillStyle = "#b0ffee"
        ctx.fillText(label, tx, ty)
      }
      ctx.restore()
    }

    const metres = district ? 200 : full ? 500 : 50
    const bottom = mapBottom - 18
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(18, bottom - 8)
    ctx.lineTo(18, bottom)
    ctx.lineTo(18 + metres * scale, bottom)
    ctx.lineTo(18 + metres * scale, bottom - 8)
    ctx.lineJoin = "round"
    ctx.lineWidth = 6
    ctx.strokeStyle = ink
    ctx.stroke()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = paper
    ctx.stroke()
    ctx.font = `bold ${full ? labelSize - 2 : 17}px sans-serif`
    ctx.lineWidth = 4
    ctx.strokeStyle = ink
    ctx.fillStyle = paper
    ctx.strokeText(metres + " m", 18, bottom - 14)
    ctx.fillText(metres + " m", 18, bottom - 14)
    ctx.restore()
    for (const [id, friend] of players) {
      if (id === room.sessionId) continue
      const car = friend.car && room.state.cars.get(friend.car)
      // One marker per GT. The local crew shares the player's heading arrow.
      if (car && (friend.car === me.car || car.driver !== id)) continue
      const count = car ? seatCount(car) : 1
      const dx = px(car ? car.x : friend.x) - size / 2,
        dy = py(car ? car.z : friend.z) - size / 2
      const radius = count > 1 ? (full ? 15 : 12) : full ? 8 : 6
      const ratio = edgeRatio(dx, dy, radius + 3)
      const x = size / 2 + ratio * dx,
        y = size / 2 + ratio * dy
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.strokeStyle = "#1c3444"
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.fillStyle = "#fff0a3"
      ctx.fill()
      if (count > 1) {
        ctx.save()
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.font = `bold ${radius + 4}px sans-serif`
        ctx.fillStyle = "#1c3444"
        ctx.fillText(String(count), x, y + 1)
        ctx.restore()
      }
    }
    const home = sightings?.current.find((b) => b.mine)
    if (home) {
      const x = px(home.x),
        y = py(home.z)
      if (x >= 0 && x <= size && y >= mapTop && y <= mapBottom) {
        ctx.save()
        ctx.translate(x, y)
        if (!full) ctx.scale(0.8, 0.8)
        ctx.lineWidth = 3
        ctx.strokeStyle = "#13393a"
        ctx.fillStyle = "#59ffe1"
        ctx.beginPath()
        ctx.arc(0, 0, 20, 0, 2 * Math.PI)
        ctx.stroke()
        ctx.lineWidth = 2
        ctx.strokeStyle = ctx.fillStyle
        ctx.stroke()
        ctx.translate(0, -28)
        ctx.strokeStyle = "#13393a"
        ctx.lineWidth = 3
        const crystal = new Path2D("M0 -13L9 -3L0 10L-9 -3Z")
        ctx.stroke(crystal)
        ctx.fill(crystal)
        ctx.restore()
      }
    }
    ctx.save()
    const dx = px(me.x) - size / 2,
      dy = py(me.z) - size / 2
    const inset = edgeRatio(dx, dy, full ? 25 : 20)
    ctx.translate(size / 2 + inset * dx, size / 2 + inset * dy)
    ctx.rotate(facingYaw)
    if (full) ctx.scale(1.19, 1.19)
    ctx.beginPath()
    ctx.moveTo(0, -15)
    ctx.lineTo(10, 10)
    ctx.lineTo(0, 6)
    ctx.lineTo(-10, 10)
    ctx.closePath()
    ctx.lineJoin = "round"
    ctx.lineWidth = 8
    ctx.strokeStyle = "#153031"
    ctx.stroke()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = "#fff5ce"
    ctx.stroke()
    ctx.fillStyle = "#fa5535"
    ctx.fill()
    ctx.restore()
  }
}
