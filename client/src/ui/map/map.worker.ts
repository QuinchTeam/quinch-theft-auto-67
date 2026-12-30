import { renderMap, type CancelLocal, type MapRequest, type MapResult } from "./map-artwork.js"
import { mallDestinations } from "./mall-directory.js"
import { mallPathfinder, type MallRouteRequest, type MallRouteResult } from "./mall-route.js"

function* paint(request: MapRequest) {
  const { area } = request
  const output = new OffscreenCanvas(area.pixels, area.pixels)
  const background = new OffscreenCanvas(area.samples, area.samples)
  yield* renderMap(
    area,
    output.getContext("2d", { willReadFrequently: true })!,
    background.getContext("2d", { willReadFrequently: true })!,
  )
  const bitmap = output.transferToImageBitmap()
  self.postMessage({ ...request, bitmap } satisfies MapResult, { transfer: [bitmap] })
}

let island: ReturnType<typeof paint> | undefined
let local: ReturnType<typeof paint> | undefined
let find: ReturnType<typeof mallPathfinder> | undefined
let scheduled = false

// Coalesce a burst of pan/zoom messages before allocating another canvas.
function schedule() {
  if (scheduled || (!island && !local)) return
  scheduled = true
  setTimeout(advance, 0)
}

// New local views take priority over refining the whole island. Yield
// between batches so a respawn never waits for the entire survey.
function advance() {
  scheduled = false
  const end = performance.now() + 24
  do {
    if (local) {
      if (local.next().done) local = undefined
    } else if (island) {
      if (island.next().done) island = undefined
    } else return
  } while (performance.now() < end)
  schedule()
}

self.onmessage = ({ data }: MessageEvent<MapRequest | CancelLocal | MallRouteRequest>) => {
  if (data.kind === "route") {
    const { id, from, floor, target } = data
    find ??= mallPathfinder()
    const path = find(from, floor, mallDestinations.get(target)!)
    self.postMessage({ kind: "route", id, path } satisfies MallRouteResult)
    return
  }
  if (data.kind === "overview") island = paint(data)
  else local = data.kind === "cancel" ? undefined : paint(data)
  schedule()
}
