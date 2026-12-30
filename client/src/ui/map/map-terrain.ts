import { renderMap, type CancelLocal, type MapArea, type MapRequest, type MapResult } from "./map-artwork.js"
import { islandMap, islandRaster } from "./map-view.js"
import type { MallStop } from "./mall-directory.js"
import { mallPathfinder, routeRequest, type MallRouteRequest, type MallRouteResult } from "./mall-route.js"
import type { Point } from "../../../../shared/world.js"

// Keep both ends of frequent canvas copies on the CPU. Otherwise a
// discarded GPU atlas can leave only live markers over a blank map.
export function mapBrush(image: HTMLCanvasElement) {
  return image.getContext("2d", { willReadFrequently: true })!
}
function layer(size: number) {
  const image = document.createElement("canvas")
  image.width = image.height = size
  return mapBrush(image)
}

type Sheet = { area: MapArea; bitmap: HTMLCanvasElement | ImageBitmap | HTMLImageElement }
type Detail = "nearby" | "detail"
const recovery = { ...islandMap, samples: 240, pixels: 1792 }

function release(sheet?: Sheet) {
  if (sheet && "close" in sheet.bitmap) sheet.bitmap.close()
}
function* fallback(request: MapRequest) {
  const { area } = request
  const output = layer(area.pixels)
  yield* renderMap(area, output, layer(area.samples))
  return { ...request, bitmap: output.canvas }
}
function synchronous(area: MapArea): Sheet {
  const source = fallback({ kind: "nearby", id: 0, area })
  let next = source.next()
  while (!next.done) next = source.next()
  return next.value
}
const offset = (area: MapArea, focus: Point) => Math.max(Math.abs(area.x - focus.x), Math.abs(area.z - focus.z))
const covers = (area: MapArea, focus: Point, span: number) => offset(area, focus) + span <= area.radius

// Small, rolling high-resolution sheets keep the HUD sharp without
// allocating a multi-hundred-megabyte island at the same pixel density.
export function detailArea(kind: Detail, focus: Point, span: number, density: number, cached?: MapArea) {
  if (kind === "detail" && (density < 0.64 || span > 840)) return
  const radius = kind === "nearby" ? 320
    : span > 480 ? 1120 : span > 240 ? 640 : span > 120 ? 320 : span > 60 ? 160 : 80
  const spacing = radius / 8
  const x = Math.round(focus.x / spacing) * spacing
  const z = Math.round(focus.z / spacing) * spacing
  if (cached && cached.radius === radius) {
    if (cached.x === x && cached.z === z) return
    if (offset(cached, focus) + span < radius - spacing * 1.75) return
  }
  return {
    x, z,
    radius,
    samples: kind === "nearby" ? 256 : 320,
    pixels: kind === "nearby" ? 1280 : 1792,
  }
}

export function mapTerrain(workerUrl: string, signal?: AbortSignal) {
  let worker: Worker | undefined
  let island: Sheet | undefined
  const details: Partial<Record<Detail, Sheet>> = {}
  let survey: ReturnType<typeof fallback> | undefined
  let pending: Extract<MapRequest, { kind: Detail }> | undefined
  let sequence = 0
  let local: ReturnType<typeof fallback> | undefined
  let warming = true
  let warmTimer: ReturnType<typeof setTimeout> | undefined
  let revision = 0
  let requestedDetail = false
  let recovering = false
  let lastRoute: MallRouteRequest | undefined
  let path: MallRouteResult["path"] = []
  let find: ReturnType<typeof mallPathfinder> | undefined

  function stop() {
    if (warmTimer !== undefined) clearTimeout(warmTimer)
    worker?.terminate()
    worker = undefined
    local = survey = undefined
    pending = undefined
    release(island)
    release(details.nearby)
    release(details.detail)
  }
  // The first image is small enough to load alongside the scene. Fetch
  // the large one only when zoom or display density needs more pixels.
  async function loadIsland(large: boolean) {
    if (signal?.aborted || (large && requestedDetail)) return
    if (large) requestedDetail = true
    const bitmap = new Image()
    bitmap.decoding = "async"
    bitmap.src = large
      ? new URL("./island.generated.webp", import.meta.url).href
      : new URL("./overview.generated.webp", import.meta.url).href
    try {
      await bitmap.decode()
      if (signal?.aborted || (island && island.area.pixels >= bitmap.naturalWidth)) return
      accept({ kind: "overview", area: { ...islandMap, pixels: bitmap.naturalWidth, samples: islandRaster.samples }, bitmap })
    } catch {
      if (signal?.aborted || island) return
      if (!large) return void loadIsland(true)
      // Both requests failed. Keep the chart usable without an asset server.
      recovering = true
      const request: MapRequest = { kind: "overview", area: recovery }
      if (worker) worker.postMessage(request)
      else {
        survey = fallback(request)
        scheduleWarmUp()
      }
    }
  }
  function accept(result: MapRequest & Sheet) {
    const { kind, area, bitmap } = result
    // A finished bitmap may already be on its way when the camera moves.
    // Never let it evict the sheet we just returned to or clear a newer job.
    if (signal?.aborted || (result.kind !== "overview" && result.id !== pending?.id)) {
      release({ area, bitmap })
      return
    }
    if (kind === "overview") {
      recovering = false
      survey = undefined
      release(island)
      island = { area, bitmap }
    } else {
      release(details[kind])
      details[kind] = { area, bitmap }
      pending = undefined
    }
    revision++
  }
  function useMainThread() {
    worker?.terminate()
    worker = undefined
    if (signal?.aborted) return
    if (pending) local = fallback(pending)
    if (recovering) survey = fallback({ kind: "overview", area: recovery })
    scheduleWarmUp()
  }
  signal?.addEventListener("abort", stop, { once: true })
  if (signal && !signal.aborted && typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined" && navigator.hardwareConcurrency >= 4) {
    try {
      worker = new Worker(workerUrl, { type: "module" })
      worker.onmessage = ({ data }: MessageEvent<MapResult | MallRouteResult>) => {
        if (data.kind !== "route") accept(data)
        else if (lastRoute?.id === data.id) path = data.path
      }
      worker.onerror = (e) => {
        e.preventDefault()
        useMainThread()
      }
      worker.onmessageerror = useMainThread
    } catch {
      useMainThread()
    }
  } else useMainThread()
  void loadIsland(false)

  function directions(me: Point, floor: number, target: MallStop) {
    if (!worker) {
      find ??= mallPathfinder()
      return find(me, floor, target)
    }
    const request = routeRequest(me, floor, target, lastRoute)
    if (request) {
      if (lastRoute?.target !== request.target || lastRoute?.floor !== request.floor) path = []
      lastRoute = request
      worker.postMessage(request)
    }
    return path
  }

  function request(kind: Detail, focus: Point, span: number, density: number) {
    const area = detailArea(kind, focus, span, density, details[kind]?.area)
    if (!area) {
      if (!pending) return
      pending = undefined
      local = undefined
      worker?.postMessage({ kind: "cancel" } satisfies CancelLocal)
      return
    }
    // Finish a usable sheet even if the focus has crossed a snap boundary.
    // A different zoom tier or a jump outside it replaces the work in place.
    if (pending?.kind === kind && pending.area.radius === area.radius && covers(pending.area, focus, span)) return
    pending = { kind, area, id: ++sequence }
    if (worker) worker.postMessage(pending)
    else {
      local = fallback(pending)
      scheduleWarmUp()
    }
  }

  function advance(end: number) {
    while (local || survey) {
      const task = (local ?? survey)!
      const next = task.next()
      if (next.done) {
        if (task === local) local = undefined
        else survey = undefined
        accept(next.value)
      }
      if (performance.now() >= end) break
    }
  }
  // Browsers without workers can use the gaps between scene builders to
  // prepare the first map. Return to the smaller frame budget on entry.
  function scheduleWarmUp() {
    if (!signal || signal.aborted || !warming || worker || warmTimer !== undefined || (!local && !survey)) return
    warmTimer = setTimeout(warmUp, 0)
  }
  function warmUp() {
    warmTimer = undefined
    if (signal?.aborted || !warming || worker) return
    advance(performance.now() + 10)
    scheduleWarmUp()
  }

  function prime(focus: Point) {
    request("nearby", focus, 185, 1)
  }

  function update(kind: Detail, focus: Point, span: number, density: number) {
    warming = false
    request(kind, focus, span, density)
    if (kind === "detail" && !requestedDetail && density * (2 * islandMap.radius) > islandRaster.preview)
      void loadIsland(true)
    // Normally the worker finishes during the 3D loading screen. On a cold
    // module cache still show crisp vector roads and rooftops from frame one.
    if (kind === "nearby" && !details.nearby) {
      details.nearby = synchronous({ x: focus.x, z: focus.z, radius: 208, samples: 64, pixels: 832 })
    }
    // Browsers without OffscreenCanvas refine a row at a time. Prioritize
    // the player's immediate surroundings and cap work between frames.
    if (local || survey) advance(performance.now() + 1.4)
    return revision
  }

  function paint(c: CanvasRenderingContext2D, kind: Detail, focus: Point, width: number, height: number, scale: number) {
    c.fillStyle = "#17566f"
    c.fillRect(0, 0, width, height)
    const detail = details[kind]
    const span = Math.max(width, height) / (2 * scale)
    const sheet = detail && covers(detail.area, focus, span) ? detail : island
    if (!sheet) return false
    const { area, bitmap } = sheet
    const ratio = area.pixels / (2 * area.radius)
    c.drawImage(
      bitmap,
      (focus.x - area.x + area.radius - width / (2 * scale)) * ratio,
      (area.radius + area.z - focus.z - height / (2 * scale)) * ratio,
      (width * ratio) / scale,
      (height * ratio) / scale,
      0, 0, width, height,
    )
    return true
  }
  return { prime, update, paint, directions }
}
