import { createCanvas } from "@napi-rs/canvas"
import { writeFile } from "node:fs/promises"
import { renderMap } from "../../client/src/ui/map/map-artwork.js"
import { islandMap, islandRaster } from "../../client/src/ui/map/map-view.js"

// Bake the static island once per build. Vite fingerprints the result and
// serves the same map in development. Routes, pins, labels and moving
// players are still drawn in the browser, along with close street views.
export async function buildIslandMap() {
  const area = { ...islandMap, ...islandRaster }
  const sheet = createCanvas(area.pixels, area.pixels)
  const relief = createCanvas(area.samples, area.samples)
  // The shared painters use only the common Canvas 2D subset.
  const paint = renderMap(
    area,
    sheet.getContext("2d") as unknown as CanvasRenderingContext2D,
    relief.getContext("2d") as unknown as CanvasRenderingContext2D,
  )
  while (!paint.next().done) { /* finish all rows before encoding */ }
  const preview = createCanvas(islandRaster.preview, islandRaster.preview)
  const brush = preview.getContext("2d")
  brush.imageSmoothingQuality = "high"
  brush.drawImage(sheet, 0, 0, preview.width, preview.height)
  const dir = new URL("../../client/src/ui/map/", import.meta.url)
  await Promise.all([
    sheet.encode("webp", 88).then((bytes) => writeFile(new URL("island.generated.webp", dir), bytes)),
    preview.encode("webp", 86).then((bytes) => writeFile(new URL("overview.generated.webp", dir), bytes)),
  ])
}
