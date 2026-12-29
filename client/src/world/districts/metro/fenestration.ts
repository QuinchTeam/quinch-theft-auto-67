import type { Frame } from "../../../rendering/frame.js"
import { roomWindow } from "../../../rendering/materials/fenestration.js"

export { glazing, grid, patterns, type Pattern } from "../../../rendering/materials/fenestration.js"

// A gallery already has a built reveal around one pane. Crop to the glass
// portion of that bay and retain the unit and floor as its room coordinates.
export function apartmentWindow(
  f: Frame,
  x: number,
  y: number,
  width: number,
  tint: number,
  unit: number,
  floor: number,
) {
  roomWindow(f, x, y, -0.03, width, 1.39, tint, unit, floor)
}
