import { grainPixels, tilePixels } from "../../../rendering/pixels.js"

// A packed companion for the four-metre albedo tile. Derive both slope
// channels from the tree grain so dents, flaking paint and highlights land
// on the same world texels. Opposite edges meet even on the coarsest octave.
export function finishPixels() {
  const grain = grainPixels()
  const data = new Uint8Array(grain.length)
  function height(u: number, v: number) {
    const i = 4 * ((u & (tilePixels - 1)) + (v & (tilePixels - 1)) * tilePixels)
    return grain[i] * 0.244 + grain[i + 1] * 0.187 + grain[i + 2] * 0.33 + grain[i + 3] * 0.239
  }
  for (let y = 0; y < tilePixels; y++)
    for (let x = 0; x < tilePixels; x++) {
      const i = 4 * (y * tilePixels + x)
      data[i] = Math.round(127.5 + 0.5 * (height(x - 1, y) - height(x + 1, y)))
      data[i + 1] = Math.round(127.5 + 0.5 * (height(x, y - 1) - height(x, y + 1)))
      data[i + 2] = Math.round(0.28 * grain[i] + 0.72 * grain[i + 2])
      data[i + 3] = Math.round(0.63 * grain[i + 3] + 0.37 * (255 - grain[i + 1]))
    }
  return data
}
