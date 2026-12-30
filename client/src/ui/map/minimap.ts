import { ARCH, BEACON, MILL, POND, SUMMIT, TOWER } from "../../../../shared/geography.js"
import { elevation } from "../../../../shared/terrain.js"
import { estateEdge, mallX } from "../../../../shared/moa/site.js"
import { availableCar, seatCount } from "../../../../shared/driving.js"
import { court, lots } from "../../../../shared/village.js"
import { harbor } from "../../../../shared/streets.js"
import type { Point } from "../../../../shared/world.js"
import type { BeaconView } from "../../../../shared/battle.js"
import { places } from "../../../../shared/places.js"
import { mayon } from "../../../../shared/province/relief.js"
import { crater, hotSpring } from "../../../../shared/province/water.js"
import { crossingAt } from "../../../../shared/metro/crossings.js"
import { manilaCenter, manilaClearance } from "../../../../shared/metro/roads.js"
import { centre as metroCenter } from "../../../../shared/bgc/roads.js"
import { summitGate } from "../../../../shared/smokey/route.js"
import type { WorldConnection } from "../../network/room.js"
import { cityCenter, cityPins } from "./baguio-map.js"
import { metroPins } from "./bgc-map.js"
import { paintBosses, pickBoss } from "./boss-map.js"
import { byTheBay, floorNames, mallDestinations, mallEntry, mallLevel } from "./mall-directory.js"
import { mallOverlay } from "./mall-overlay.js"
import { manilaPins } from "./manila-map.js"
import { accessStops, placesByName, stationStops, vehiclePins } from "./map-destinations.js"
import { mapBrush, mapTerrain } from "./map-terrain.js"
import { islandMap, showsMall } from "./map-view.js"
import { sailingPins, shorePins } from "./palawan-map.js"
import { beachPark, skylineHills, tinagoFalls, turnoutPins } from "./province-map.js"
import { paintRoute, routeFor } from "./route-guide.js"
import { mountainPins } from "./smokey-map.js"
import type { WorldMapHandle } from "./WorldMap.js"

export { carPin, islandDestinations, vehiclePins } from "./map-destinations.js"
export { islandMap } from "./map-view.js"

const ink = "#123634",
  paper = "#fff2c5"
const localRadius = 116
const centre = islandMap
const extent = islandMap.radius
const serviceIcons = {
  fishery: { tint: "#89f8e5", path: "M-11-6L-5-2Q3-11 12 0Q3 11-5 2L-11 6ZM5-2V1H8V-2Z" },
  casino: { tint: "#ffcded", path: "M-8-10H8V-6L0 10H-5L3-6H-8Z" },
  fire: { tint: "#ffb972", path: "M0-11L6-4V-7L10-1V5L5 10H2L4 5L0 0L-4 5L-2 10H-5L-10 5V-3L-6 0Z" },
}
const services = new Map(stationStops.map((point) => [
  point.name, { point, name: point.name, ...serviceIcons[point.kind] },
]))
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
  },
  {
    point: BEACON,
    name: "Lighthouse",
    path: "M-6 10L-4 -2H4L6 10ZM-5 -4V-7H5V-4ZM-7 -8L0 -12L7 -8ZM-7 -6L-12 -9V-3ZM7 -6L12 -9V-3Z",
  },
  {
    point: SUMMIT,
    name: "Smokey Mountain",
    path: "M-11 8L-2 -10L2 -3L5 -7L12 8ZM-5 -1L-2 -3L1 -1L-2 -7Z",
  },
  {
    point: mayon,
    name: "Mayon",
    path: "M-12 8L-4 -7H4L12 8ZM-7 3L-2 -4H2L5 1L1 -1L-1 1L-3 -1Z",
  },
  {
    point: crater,
    name: "Taal",
    path: "M-12 4L-4 -6H4L12 4ZM-12 7Q-6 3 0 7T12 7V10Q6 13 0 10T-12 10Z",
  },
  {
    point: tinagoFalls,
    name: "Tinago Falls",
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
    path: "M-11-3L4-10V-2H11V9H-11ZM-7 0V5H-3V0ZM1 2V6H8V2Z",
  },
  {
    point: beachPark,
    name: beachPark.name,
    path: "M-11 0Q-8-10 0-10Q9-10 11 0H2V7H-1V0ZM-11 6L-2 8L11 5V9L-1 11L-11 9Z",
  },
  { point: metroCenter, name: "BGC", path: "M-11 10V-3H-6V10ZM-4 10V-8H-1V-12H2V-8H5V10ZM7 10V-6H11V10Z" },
  {
    point: mallEntry,
    name: mallEntry.name,
    path: "M-9 -5H9L11 9H-11ZM-5 -4V-6A5 5 0 0 1 5 -6V-4H3V-6A3 3 0 0 0-3 -6V-4Z",
  },
  {
    point: manilaCenter,
    name: "Metro Manila",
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
    path: "M-12 -1Q-5 -1 -2 5Q-6 -2 0 -10Q6 -2 2 5Q5 -1 12 -1Q10 8 0 8Q-10 8 -12 -1",
  },
  {
    point: places.plaza,
    name: "Pantalan",
    path: "M-11 -1L0 -10L11 -1H8V9H2V3H-2V9H-8V-1Z",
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

const icons = new Map<string, Path2D>()
function symbol(ctx: CanvasRenderingContext2D, site: { name: string; path: string; tint?: string }, x: number, y: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.lineJoin = "round"
  ctx.beginPath()
  ctx.arc(0, 0, 16, 0, Math.PI * 2)
  ctx.fillStyle = ink
  ctx.fill()
  ctx.strokeStyle = paper
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.fillStyle = site.tint ?? (site.name === "Camp" ? "#ffae4a" : paper)
  if (!icons.has(site.path)) icons.set(site.path, new Path2D(site.path))
  ctx.fill(icons.get(site.path)!, "evenodd")
  ctx.restore()
}

function drawChart(
  c: CanvasRenderingContext2D,
  chart: WorldMapHandle,
  width: number,
  height: number,
  scale: number,
  px: (n: number) => number,
  py: (n: number) => number,
) {
  const metres = [2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1].find((n) => n * scale <= 156) ?? 1
  const step = metres * scale
  c.save()
  // Graticule stays anchored to the island when zooming and dragging.
  c.beginPath()
  for (let x = px(0) % step; x < width; x += step) {
    c.moveTo(x, 0)
    c.lineTo(x, height)
  }
  for (let y = py(0) % step; y < height; y += step) {
    c.moveTo(0, y)
    c.lineTo(width, y)
  }
  c.strokeStyle = "#d9f6f31d"
  c.lineWidth = 1.6
  c.stroke()
  for (const { destination, x, y } of chart.markers) {
    if (destination.kind === "boss") continue
    const service = services.get(destination.name)
    if (service) {
      symbol(c, service, 2 * x, 2 * y)
      continue
    }
    const size = destination.kind === "landmark" ? 7 : 5
    c.fillStyle = "#091923"
    c.fillRect(2 * x - size - 2, 2 * y - size - 2, size * 2 + 4, size * 2 + 4)
    c.fillStyle = destination.kind === "door" ? "#ffcb6b" :
      destination.kind === "pier" || destination.kind === "dive" ? "#8affea" : paper
    c.fillRect(2 * x - size, 2 * y - size, 2 * size, 2 * size)
  }
  const bottom = height - 24
  c.beginPath()
  c.moveTo(24, bottom - 8)
  c.lineTo(24, bottom)
  c.lineTo(24 + step, bottom)
  c.lineTo(24 + step, bottom - 8)
  c.lineJoin = "round"
  c.lineWidth = 7
  c.strokeStyle = "#0c2130"
  c.stroke()
  c.lineWidth = 3
  c.strokeStyle = paper
  c.stroke()
  c.font = '800 22px "Manrope Variable", sans-serif'
  c.lineWidth = 5
  c.strokeStyle = "#0c2130"
  c.fillStyle = paper
  c.strokeText(metres + " m", 24, bottom - 14)
  c.fillText(metres + " m", 24, bottom - 14)
  c.restore()
}

export function createMap(
  canvas: HTMLCanvasElement,
  room: WorldConnection,
  workerUrl: string,
  sightings?: { current: BeaconView[] },
  worldMap?: { current: WorldMapHandle | null },
  signal?: AbortSignal,
) {
  const hud = mapBrush(canvas)
  const terrain = mapTerrain(workerUrl, signal)
  function prime() {
    const player = room.state?.players?.get(room.sessionId)
    if (!player) return false
    terrain.prime(player)
    return true
  }
  // The first snapshot and the scene builders can complete in either
  // order. Start the spawn sheet as soon as we know the player's location.
  if (!prime() && signal && !signal.aborted) {
    const onSpawn = () => {
      if (prime()) room.onStateChange.remove(onSpawn)
    }
    room.onStateChange(onSpawn)
    signal.addEventListener("abort", () => room.onStateChange.remove(onSpawn), { once: true })
  }
  const inside = mallOverlay(terrain.directions)
  const background = mapBrush(document.createElement("canvas"))
  const crystal = new Path2D("M0 -13L9 -3L0 10L-9 -3Z")
  const pickups = Object.values(vehiclePins)
  let hudWidth = canvas.clientWidth || 200
  if (signal && !signal.aborted) {
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width) hudWidth = entry.contentRect.width
    })
    observer.observe(canvas)
    signal.addEventListener("abort", () => observer.disconnect(), { once: true })
  }
  let lastChart: WorldMapHandle | null | undefined
  let lastRevision = -1
  let lastRoute: Point[] | undefined
  let last = 0
  return (facingYaw: number, now: number) => {
    const players = room.state.players,
      me = players.get(room.sessionId)
    if (!me) return
    const chart = worldMap?.current
    const full = !!chart
    const focus = chart?.view ?? me
    const radius = me.car ? 185 : localRadius
    // Use a stable logical coordinate system for glyphs. The backing store
    // follows physical pixels independently of the menu and HUD dimensions.
    const width = chart ? chart.view.width * 2 : 320
    const height = chart ? chart.view.height * 2 : 320
    const scale = chart ? chart.view.scale * 2 : width / (2 * radius)
    const ratio = chart ? Math.min(1, window.devicePixelRatio / 2, Math.sqrt(2600000 / (width * height)))
      : Math.max(1, Math.min(2, hudWidth * window.devicePixelRatio / 320))
    const kind = chart ? "detail" : "nearby"
    const revision = terrain.update(kind, focus, Math.max(width, height) / (2 * scale), scale * ratio)
    const change = lastChart !== chart || lastRevision !== revision
    if (!change && now - last < (full ? 0.075 : 0.046)) return
    last = now
    const ctx = chart ? mapBrush(chart.canvas) : hud
    const pixelsX = Math.round(ratio * width), pixelsY = Math.round(ratio * height)
    const resized = ctx.canvas.width !== pixelsX || ctx.canvas.height !== pixelsY
    if (resized) {
      ctx.canvas.width = pixelsX
      ctx.canvas.height = pixelsY
    }
    ctx.setTransform(pixelsX / width, 0, 0, pixelsY / height, 0, 0)
    const px = (x: number) => width / 2 + (x - focus.x) * scale
    const py = (z: number) => height / 2 - (z - focus.z) * scale
    const selected = ctx.canvas.dataset.destination ?? ""
    const inMall = estateEdge(me.x, me.z) <= 0
    const here = inMall ? mallLevel(elevation(me.x, me.z) + me.lift) : 1
    const floor = chart?.floor ?? here
    const deck = chart ? showsMall(chart.view) : inMall
    const target = mallDestinations.get(selected)
    const route = target && inMall ? undefined : routeFor(selected, me)
    const edgeRatio = (dx: number, dy: number, pad: number) =>
      Math.min(1, (width / 2 - pad) / Math.abs(dx), (height / 2 - pad) / Math.abs(dy))

    if (chart) {
      // Only resample the large chart when its camera, floor, terrain or
      // route changes. Player movement uses a single unscaled bitmap copy.
      if (change || resized || route !== lastRoute) {
        if (background.canvas.width !== pixelsX || background.canvas.height !== pixelsY) {
          background.canvas.width = pixelsX
          background.canvas.height = pixelsY
        }
        background.setTransform(pixelsX / width, 0, 0, pixelsY / height, 0, 0)
        const ready = terrain.paint(background, kind, focus, width, height, scale)
        if (chart.canvas.ariaBusy !== String(!ready)) chart.canvas.ariaBusy = String(!ready)
        if (deck) inside.nearby(background, floor, px, py, scale)
        if (route) paintRoute(background, route, px, py, true)
        drawChart(background, chart, width, height, scale, px, py)
      }
      ctx.drawImage(background.canvas, 0, 0, width, height)
    } else {
      if (lastChart) background.canvas.width = background.canvas.height = 1
      terrain.paint(ctx, kind, focus, width, height, scale)
      if (deck) inside.nearby(ctx, floor, px, py, scale)
      if (route) paintRoute(ctx, route, px, py, false)
      for (const site of nearbySites) {
        const x = px(site.point.x),
          y = py(site.point.z)
        if (x > -16 && y > -16 && x < width + 16 && y < height + 16) symbol(ctx, site, x, y)
      }
      for (const site of services.values()) {
        if (site.point.floor !== undefined && site.point.floor !== here) continue
        const x = px(site.point.x), y = py(site.point.z)
        if (x > -16 && y > -16 && x < width + 16 && y < height + 16) symbol(ctx, site, x, y)
      }
    }
    lastChart = chart
    lastRevision = revision
    lastRoute = route
    if (!chart || chart.view.zoom >= 1.5) paintBosses(ctx, room.state, px, py, scale, width, height)
    if (deck) inside.directions(ctx, me, here, floor, selected, full, px, py)
    let destination: Point | undefined = deck && target && target.floor !== floor ? undefined : placesByName.get(selected)
    let nearest = Infinity
    if (!full || pickups.includes(selected)) {
      for (const car of room.state.cars.values()) {
        if (!availableCar(car)) continue
        const d = (car.x - me.x) ** 2 + (car.z - me.z) ** 2
        if (selected === vehiclePins[car.kind] && d < nearest) {
          destination = car
          nearest = d
        }
        if (full || d > 2 * radius * radius) continue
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
      const dx = px(destination.x) - width / 2,
        dy = py(destination.z) - height / 2
      const ratio = edgeRatio(dx, dy, full ? 28 : 16)
      const x = width / 2 + ratio * dx,
        y = height / 2 + ratio * dy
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
        const tx = Math.max(margin, Math.min(x, width - margin)),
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

    for (const [id, friend] of players) {
      if (id === room.sessionId) continue
      const car = friend.car && room.state.cars.get(friend.car)
      // One marker per GT. The local crew shares the player's heading arrow.
      if (car && (friend.car === me.car || car.driver !== id)) continue
      const count = car ? seatCount(car) : 1
      const dx = px(car ? car.x : friend.x) - width / 2,
        dy = py(car ? car.z : friend.z) - height / 2
      const radius = count > 1 ? (full ? 15 : 12) : full ? 8 : 6
      const ratio = edgeRatio(dx, dy, radius + 3)
      const x = width / 2 + ratio * dx,
        y = height / 2 + ratio * dy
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
      if (x >= 0 && x <= width && y >= 0 && y <= height) {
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
        ctx.stroke(crystal)
        ctx.fill(crystal)
        ctx.restore()
      }
    }
    ctx.save()
    const dx = px(me.x) - width / 2,
      dy = py(me.z) - height / 2
    const inset = edgeRatio(dx, dy, full ? 25 : 20)
    ctx.translate(width / 2 + inset * dx, height / 2 + inset * dy)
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
