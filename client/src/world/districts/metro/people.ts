import { manilaLots } from "../../../../../shared/metro/blocks.js"
import { streetHeight } from "../../../../../shared/metro/estero.js"
import { plazas } from "../../../../../shared/metro/roads.js"
import { stations, upperSquare } from "../../../../../shared/metro/transit.js"
import { worldPoint } from "../../../../../shared/plots.js"
import { circuit, type Resident } from "../people.js"

// Concentric walking lanes let the two streams pass each other without
// stepping through the vendor tables. Each group has a single stride speed.
export function commuters() {
  const people: Resident[] = []
  function group(
    x: number,
    z: number,
    half: number,
    radius: number,
    count: number,
    y = streetHeight,
    reverse = false,
    angle = 0,
  ) {
    const length = 4 * half + 2 * Math.PI * radius
    const speed = reverse ? 1.29 : 1.48
    const offset = length / count
    for (let i = 0; i < count; i++) {
      const look = 70 + people.length
      const start = (i + ((look * 0.37) % 1) * 0.36) * offset
      people.push(
        circuit({
          region: "metro",
          floor: y,
          x,
          z,
          half,
          radius,
          reverse,
          speed,
          look,
          offset: start,
          angle,
        }),
      )
    }
  }
  for (const { x, z, name } of plazas) {
    switch (name) {
      case "Hagdan Plaza":
      case "Pamilihang Gabi":
        group(x, z, 33, 1.1, 9)
        group(x, z, 33, 2.45, 10, streetHeight, true)
        if (name === upperSquare.name) {
          group(x, z, 34, 1.8, 9, upperSquare.y)
          group(x, z, 34, 4.1, 12, upperSquare.y, true)
        }
        break
      case "Junction":
        group(x, z, 0, 30.85, 8)
        break
      case "Pabrika 12":
      case "Bagsakan":
        group(x, z, 29, 1.7, 4, streetHeight, false, Math.PI / 2)
        break
      default:
        group(x, z, 20, 3.3, 6)
        group(x, z, 20, 6.1, 7, streetHeight, true)
    }
  }
  for (const station of stations) group(station.x, station.z, 22, 1.26, 6, station.y)
  for (const b of manilaLots) {
    if (!b.landmark) continue
    const p = worldPoint(b, 0, -b.depth / 2 - 2.8)
    group(p.x, p.z, b.width * 0.29, 0.81, 5, streetHeight, false, b.angle)
  }
  return people
}
