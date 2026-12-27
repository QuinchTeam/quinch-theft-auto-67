/**
 * Estero de Salamin cuts east through the city. The old tidal basins at
 * either end are still open. Its middle and the rectangular flood bypass
 * under Avenida Central have been roofed over by the newer streets.
 * No terrain imports here. The island's bank test uses this survey, too.
 */
export const canalZ = 1152
export const floodway = { west: -1152, east: -878, z: 1320, half: 4 }
export const culvert = { west: -1240, east: -796 }
export const quayHeight = 0.86
export const streetHeight = 8
export const quaySetback = 6.75

export function canalWidth(x: number) {
  return (
    12 +
    Math.max(
      0,
      Math.min(8, (90 - Math.abs(x + 365)) * 0.27, (x + 520) * 0.25),
      Math.min(6, (90 - Math.abs(x + 1445)) * 0.28),
    )
  )
}

export function canalCentre(x: number) {
  if (x < -1572) return canalZ - 25 * Math.sin((x + 1572) * 0.021)
  if (x > 0) return canalZ + 18 * Math.sin(x * 0.018)
  return canalZ
}

export function manilaWaterEdge(x: number, z: number) {
  if (x < -1920 || x > 315 || z < 1074 || z > 1356) return Infinity
  let edge = Math.abs(z - canalCentre(x)) - canalWidth(x)
  if (x < floodway.west - 36 || x > floodway.east + 36 || z < canalZ) return edge
  const north = z - floodway.z
  for (const leg of [floodway.west, floodway.east])
    edge = Math.min(edge, Math.max(Math.abs(x - leg), north) - floodway.half)
  return Math.min(edge, Math.max(Math.abs(north), floodway.west - x, x - floodway.east) - floodway.half)
}

// Keep the transition inside the 42 cm concrete wall. The ledge continues
// uninterrupted into the drains and the paved side reaches the coping.
export function quayGrade(edge: number) {
  if (edge <= 0) return 0
  if (edge < 2.7) return (quayHeight * edge) / 2.7
  if (edge < quaySetback - 0.2) return quayHeight
  return Math.min(streetHeight, quayHeight + ((edge - quaySetback + 0.2) * (streetHeight - quayHeight)) / 0.4)
}
