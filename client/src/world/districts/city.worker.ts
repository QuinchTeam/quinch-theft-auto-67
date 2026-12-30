import { Geometry } from "../../rendering/geometry.js"
import { metroBlocks } from "./bgc/district.js"
import type { CityRequest, CityResult } from "./city-stream.js"
import { manilaGeometry, manilaTiles } from "./metro/district.js"

// Run the same deterministic builders as the asset audit and fallback path.
// The scene owns its materials and receives only transferable vertex buffers.
self.onmessage = ({ data }: MessageEvent<CityRequest>) => {
  const { id, district, index, detail } = data
  const geometry = district === "metro" ? manilaGeometry(manilaTiles[index], detail) : new Geometry()
  if (district === "bgc") metroBlocks[index].build(geometry, detail)
  const buffers = geometry.buffers()
  self.postMessage({ id, buffers } satisfies CityResult, {
    transfer: Object.values(buffers).map((array) => array.buffer),
  })
}
self.postMessage("ready" satisfies CityResult)
