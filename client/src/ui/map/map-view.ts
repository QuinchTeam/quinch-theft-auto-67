import type { Point } from "../../../../shared/world.js"
import { ARCH, BEACON, MILL, POND, SUMMIT, TOWER } from "../../../../shared/geography.js"
import { mayon } from "../../../../shared/province/relief.js"
import { crater, hotSpring } from "../../../../shared/province/water.js"
import { estateEdge, mallX, mallZ } from "../../../../shared/moa/site.js"
import { mallDoors, mallView, shopAt } from "./mall-directory.js"
import { mapDestinations, type MapDestination } from "./map-destinations.js"
import { tinagoFalls } from "./province-map.js"

export const islandMap = { x: 346, z: -30, radius: 2700 }
export const islandRaster = { samples: 810, pixels: 2688, preview: 896 }
export const overview = { x: islandMap.x, z: islandMap.z, zoom: 1 }
export const maxZoom = 64
export type MapSize = { width: number; height: number }
export type Camera = Point & { zoom: number }
export type MapView = Camera & MapSize & { scale: number }
export type ScreenPoint = { x: number; y: number }
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))

export function camera(point: Point, level: number): Camera {
  const zoom = clamp(level, 1, maxZoom)
  // Allow a little overscroll so the outermost reefs and labels can be
  // brought clear of the controls, even on tall and narrow screens.
  const limit = islandMap.radius * (1 - 0.86 / zoom)
  return {
    x: clamp(point.x, islandMap.x - limit, islandMap.x + limit),
    z: clamp(point.z, islandMap.z - limit, islandMap.z + limit),
    zoom,
  }
}

export function project(size: MapSize, position: Camera): MapView {
  const scale = (Math.min(size.width, size.height) * position.zoom) / (2 * islandMap.radius)
  return { ...size, ...position, scale }
}

export function screenPoint(view: MapView, point: Point): ScreenPoint {
  return {
    x: view.width / 2 + (point.x - view.x) * view.scale,
    y: view.height / 2 - (point.z - view.z) * view.scale,
  }
}

export function worldPoint(view: MapView, point: ScreenPoint): Point {
  return {
    x: view.x + (point.x - view.width / 2) / view.scale,
    z: view.z - (point.y - view.height / 2) / view.scale,
  }
}

// A drag, a wheel step and a two-finger pinch all carry the world point
// beneath the previous cursor/centroid to the new one.
export function transformView(view: MapView, from: ScreenPoint, to: ScreenPoint, factor: number) {
  const zoom = clamp(view.zoom * factor, 1, maxZoom)
  if (factor < 1 && zoom === 1) return overview
  const anchor = worldPoint(view, from)
  const scale = (zoom / view.zoom) * view.scale
  return camera({
    x: anchor.x - (to.x - view.width / 2) / scale,
    z: anchor.z + (to.y - view.height / 2) / scale,
  }, zoom)
}

export function inView(view: MapView, p: Point, margin = 0) {
  return Math.abs(p.x - view.x) < view.width / (2 * view.scale) + margin &&
    Math.abs(p.z - view.z) < view.height / (2 * view.scale) + margin
}

export function showsMall(view: MapView) {
  // Keep the floor controls near the estate. Seeing a sliver of its
  // waterfront at the edge of a widescreen city view isn't enough.
  return view.zoom >= 3.5 &&
    Math.abs(mallView.x - view.x) < Math.min(520, view.width / (3 * view.scale)) + 408 &&
    Math.abs(mallView.z - view.z) < Math.min(440, view.height / (3 * view.scale)) + 350
}

// A natural landmark is labelled at the summit, lake or falls. Its route
// and navigation ring still end at the corresponding safe turnout.
const features: Record<string, Point> = {
  Mayon: mayon, Taal: crater, Pansol: hotSpring, "Tinago Falls": tinagoFalls,
  "Smokey Mountain": SUMMIT, "Sea Arch": ARCH, Watchtower: TOWER, Windmill: MILL,
  "Lily Pond": POND, Lighthouse: BEACON,
}
export type Marker = ScreenPoint & { destination: MapDestination }

export function markersInView(view: MapView, floor: number): Marker[] {
  if (view.zoom < 1.1) return []
  const markers: Marker[] = []
  const shownFloor = showsMall(view) ? floor : 1
  for (const destination of mapDestinations) {
    if (destination.minZoom > view.zoom) break
    if (destination.floor !== undefined && destination.floor !== shownFloor) continue
    const feature = features[destination.name]
    const point = feature && view.zoom < 5 ? feature : destination
    if (!inView(view, point)) continue
    markers.push({ ...screenPoint(view, point), destination })
  }
  return markers
}

export function pickMarker(
  view: MapView,
  floor: number,
  markers: Marker[],
  tap: ScreenPoint,
  tolerance = 12,
) {
  if (showsMall(view)) {
    const p = worldPoint(view, tap)
    if (estateEdge(p.x, p.z) <= 0) {
      const shop = mallDoors.find((d) => d.floor === floor && shopAt(d.shop, p.x - mallX, p.z - mallZ))
      if (shop) return shop.name
    }
  }
  let distanceSquared = tolerance ** 2
  let nearest = ""
  for (const marker of markers) {
    const d = (marker.x - tap.x) ** 2 + (marker.y - tap.y) ** 2
    if (d < distanceSquared) {
      nearest = marker.destination.name
      distanceSquared = d
    }
  }
  return nearest
}
