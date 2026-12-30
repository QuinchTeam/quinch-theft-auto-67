import { regions } from "./map-destinations.js"
import { screenPoint, type MapView, type Marker } from "./map-view.js"

type Box = { x: number; y: number; width: number; height: number }
type Measure = (text: string) => number

// Branch labels to opposite sides of the island. Spreading each bank as
// a whole also fits all seven names in a short landscape phone viewport.
export function regionLabels(view: MapView, measure: Measure) {
  const { width, height } = view
  const compact = width < 560 || height < 270
  const gap = compact ? 3 : 7
  const padding = compact ? 6 : 14
  const icon = compact ? 0 : 26
  const mid = width / 2
  const labels = regions.map((region) => {
    const point = screenPoint(view, region)
    const max = mid - padding - gap
    const needed = Math.ceil(measure(region.name)) + icon + (compact ? 16 : 24)
    const w = Math.min(max, needed)
    const h = (compact ? 24 : 34) + (needed > max ? 12 : 0)
    // Place the names over open water when the tab has wide margins.
    const reach = Math.min(width * 0.235, height * 0.45)
    const offset = compact ? 14 : 32
    const x = region.side === -1
      ? Math.max(padding, Math.min(point.x - offset, mid - reach) - w)
      : Math.min(width - padding - w, Math.max(point.x + offset, mid + reach))
    return { region, point, x: Math.round(x), y: Math.round(point.y - h / 2), width: w, height: h }
  })
  for (const side of [-1, 1]) {
    const bank = labels.filter((label) => label.region.side === side)
    let top = gap
    for (const label of bank) {
      label.y = Math.max(label.y, top)
      top = label.y + label.height + gap
    }
    let bottom = height - gap
    for (const label of bank.reverse()) {
      label.y = Math.max(0, Math.min(label.y, bottom - label.height))
      bottom = label.y - gap
    }
  }
  return labels
}

export function boxesOverlap(a: Box, b: Box, gap = 2) {
  return a.x < b.x + b.width + gap && b.x < a.x + a.width + gap &&
    a.y < b.y + b.height + gap && b.y < a.y + a.height + gap
}

const districtLandmarks = new Set([
  "SM Mall of Asia", "Skyline Hills", "Sea Arch", "Pantalan Pier", "Baguio Landing",
])

// Keep the selected pin and the major landmarks legible. Occluded doors
// keep a selectable marker until there's space for their name.
export function detailLabels(
  view: MapView,
  markers: Marker[],
  selected: string,
  measure: Measure,
  reserved: Box[] = [],
) {
  const placed: (Box & { marker: Marker })[] = []
  const occupied = [...reserved]
  const chosen = markers.find((marker) => marker.destination.name === selected)
  const spacing = view.width >= 640 && view.height >= 360 ? 8 : 3
  if (chosen) occupied.push({ x: chosen.x - 11, y: chosen.y - 11, width: 22, height: 22 })
  function add(marker: Marker) {
    const { x, y, destination } = marker
    const prominent = destination.name === selected || destination.kind === "boss"
    const gap = prominent ? 14 : 7
    const height = 22
    const width = Math.min(view.width - 12, Math.ceil(measure(destination.name)) + 14)
    for (const [dx, dy] of [
      [gap, -height / 2], [-width - gap, -height / 2],
      [-width / 2, -height - gap], [-width / 2, gap],
      [gap, -height - gap], [-width - gap, -height - gap],
      [gap, gap], [-width - gap, gap],
    ]) {
      const box = { x: Math.round(x + dx), y: Math.round(y + dy), width, height }
      if (box.x < 3 || box.y < 3 || box.x + width > view.width - 3 || box.y + height > view.height - 3) continue
      if (occupied.some((b) => boxesOverlap(b, box, marker === chosen ? 2 : spacing))) continue
      occupied.push(box)
      placed.push({ ...box, marker })
      return
    }
  }
  if (chosen) add(chosen)
  for (const first of [true, false]) {
    for (const marker of markers) {
      if (marker !== chosen && districtLandmarks.has(marker.destination.name) === first) add(marker)
    }
  }
  return placed
}
